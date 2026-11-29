# 03 — Persistence: SQLite Authority, Redis Optional Acceleration

## Ownership and invariants

- **One `PersistenceStore` owns one long-lived `aiosqlite.Connection`.**
  Construction at lifecycle boundary, injection everywhere else, awaited
  `close/stop` in cleanup LIFO order. Never per-request connections to evade
  locks — increases contention and obscures ownership.
- **SQLite is durable authority.** Redis is optional dedupe/cache/ETag/
  list-queue/coordination. Calling an operation requiring Redis as sole
  authority is unacceptable.
- **Canonical schema and upgrade path:** `schema.sql` defines the current DDL
  installed on fresh boot. `apply_schema()` also applies the repository's ordered,
  SHA-256-checksummed `migrations/*.sql` upgrade chain before executing `schema.sql`,
  then runs additive compatibility helpers and validates the resulting schema. Some
  early migration files are historical no-ops, but the migration chain is active: it
  includes the Pons V2 durable-state migration and currently reaches
  `045_pumpfun_outcome_freshness_and_live_recovery` at this repository HEAD. Verify the
  chain at the current HEAD before relying on that version. Fresh and existing databases
  must converge on the canonical schema; do not create a parallel migration mechanism.
- **Max retention 30 days:** every day-based prune field is `Field(..., le=30)`.
  Forensic/write-heavy families prune aggressively (7–14d); EI research ledger
  14d; signal outcomes + author alpha 30d. Prefer structured logs over durable
  rows when nothing reads the table. Chunked deletes (5000) mirror
  Twitter-Fetcher `monitor_store` hygiene — SQLite remains authority (unlike
  TF’s Redis-primary model).

## SQLite connection — `persistence/sqlite.py`

```python
async def open_sqlite(path: Path) -> aiosqlite.Connection
async def apply_schema(conn) -> None
async def apply_migrations(conn) -> None
async def verify_schema_integrity(conn, schema_sql: str) -> None
```

- `open_sqlite`: mkdir parents, `aiosqlite.connect(isolation_level=None)` autocommit,
  `row_factory = Row`, chmod 0600 warn on unsupported OS, leak-safe close on
  exception.
- **Pragmas** (do not change locally; especially `busy_timeout=5000` stays):
  - `journal_mode=WAL` verified case-insensitive, warn on mismatch
  - `synchronous=NORMAL`
  - `foreign_keys=ON` verified `==1` else RuntimeError
  - `busy_timeout=5000`
  - `wal_autocheckpoint=1000`
  - `temp_store=MEMORY`
- `apply_schema`: pragmas → ordered `apply_migrations()` → `schema.sql` executescript →
  leftover no-op entity-graph helpers (tables removed) → hot-path indexes →
  trade route metadata cols → integrity verify against `schema.sql`.
- `apply_migrations`: `schema_migrations` `(version PK, checksum SHA256, applied_at)`;
  sorted SQL files are applied once and a checksum mismatch raises. For example,
  `003_pons_v2_additive_state.sql` creates Pons V2 launch, opening-buy, and execution
  attempt tables that are also declared in `schema.sql`. Add schema changes through this
  existing migration path when existing-database upgrade requires them, and keep the
  fresh-boot DDL and integrity checks convergent.
- Maintenance: WAL enables concurrent readers + one writer, NOT concurrent
  schema/maintenance. `VACUUM`/checkpoint/repair requires quiesced procedure.
  TwitterFetcher `sqlite_startup_lock.py` is reference pattern, not a dependency.
  Never raw-copy a live WAL DB.

## PersistenceStore — `persistence/store.py` (~5k LOC)

### Lifecycle and retry

```python
class PersistenceStore:
    def __init__(self, sqlite_path, redis_url, redis_enabled, event_queue_name, redis_config)
    @property conn: Connection  # guard "call start() first"
    @property list_pop_timeout_seconds
    async def start(self) -> None          # open_sqlite + apply_schema + telemetry.start + redis.start, cleanup conn on failure
    async def close(self) -> None          # stop telemetry, close sqlite, redis.close
    async def _execute_with_retry(self, query, params, retries=3) -> Cursor
    async def execute_with_retry(self, ...) -> Cursor
    async def commit(self) / rollback(self)
    @asynccontextmanager def transactional(self) -> AsyncIterator[None]
        # async with _lock: BEGIN IMMEDIATE via retry, yield, commit, rollback on exc log "store_transaction_rollback_failed"
```

- Retry: catches `sqlite3.OperationalError` containing `"database is locked"`, exponential
  `wait = 0.1 * 2**attempt`, log `sqlite_concurrency_retry attempt/wait/query[:64]` else raise.
  `_executemany_with_retry` same for bulk.
- `transactional()` serializes local transaction ownership; keep short; no network/provider work while write lock held.
- Helpers: `_coerce_decimal` string-safe, `_serialize_decimal` `format(f)`, `_clean_json_list` via `shared/json_utils.to_json`, `_mint_unlinked_expected()` `alert_queued` expected mint=NULL.
- `TTLCache[str,str]` twitter handle→id maxsize 1000 ttl 3600.
- `MeasurementTelemetrySink(self)` owned telemetry `start()/stop()`.

### Token / identity seam

```python
def _require_solana_legacy_token(TokenDiscovered)  # chain casefold == solana else ValueError
async def _upsert_token_identity(identity: TokenIdentity, legacy_mint)
async def register_token_identity(...)
async def upsert_alert_tracking_token(identity, platform, protocol, source) # minimal row for FK
async def get_token_identity(chain_id, normalized_address) / get_legacy_token_identity(mint)
async def upsert_token_discovered(...) / bulk_upsert_tokens(...)
async def update_token_dbc_pool / creator / metadata / get_token / get_known_tokens_for_wallet
async def get_maturing_high_tier_tokens()  # Small+ tier join token_scores, excludes open positions
async def get_recipients_for_mint / get_distinct_recipients_for_mint
async def get_twitter_id_for_username() # cached
```

- Identity normalization: `_looks_like_wallet` regex `[1-9A-HJ-NP-Za-km-z]{32,44}`, `_normalize_screen_name` strip @ lower, `_build_identifier_storage_key`, `_resolve_identity_identifiers` digit→id, @→handle, wallet→lookup creator table, `_build_identity_delete_predicates`, `_delete_identity_from_table`, `_upsert_identity_in_table`, `_replace_identity_list_membership` transactional delete opposite + upsert.
- Blacklist/whitelist: `add_to_blacklist/whitelist`, `get_entity_status(identifiers)` CTE whitelist overrides blacklist, `is_identity_blacklisted`.

### Event bus

```python
async def append_event(EventPayload) -> str  # ULID lower, INSERT token_events commit, best-effort redis.push_to_list queue_name json{event_id,type,mint,payload,ts} log redis_push_success/failed/exception metrics events_appended_total
async def mark_event_processed(event_id, consumer, mint, event_type)
async def claim_event(event_id, consumer, mint, event_type, lease_seconds=60)  # transactional, validates mint exists in tokens else nullify + log event_processing_ledger_mint_unlinked
async def complete_event / fail_event(last_error trunc 1000)
async def get_consumer_cursor / update_consumer_cursor
async def get_now_cursor() -> (isoZ, "")  # sync
async def get_now_cursor_async() -> (DB strftime now, "")
async def list_events_after(cursor:(created_at,event_id), event_type, limit) ASC
async def get_new_events / get_new_events_by_payload_triggers(triggers set)  # json_extract(payload,'$.trigger') IN
async def summarize_alert_queued_backlog / count_alert_queued_since(since, trigger_filter frozenset, source_family, route_platform, route_family, chain_id) LOWER compare
async def summarize_alert_queued_by_trigger / summarize_alerts_sent_by_trigger
async def summarize_alert_queued_by_bucket(bucket_seconds=900) epoch bucketing strftime('%s')
async def get_latest_event(mint, event_type) idx_token_events_mint_type
```

- Cursors durable `(created_at, event_id)` in `event_consumer_offsets`.
- `token_events` hot indexes `(created_at,event_id)`, `(type,created_at,event_id)`, `(mint,type,created_at DESC)`.

### Canonical provider ledger

```python
# helpers building dicts ISO Z + Decimal format(f)
def _subject_ref_columns / _provider_event_columns / _evidence_columns / _wallet_evidence_columns / ...

async def _store_provider_event(...) INSERT OR IGNORE
async def record_provider_event(raw: RawProviderEvent, normalized: NormalizedEvent, evidence_records: list[EvidenceRecord])
  # transactional, validates raw_event_id/provider match, stores normalized + extras, if exists + hash mismatch creates contradiction evidence source_payload_conflict capability contradictory
async def _store_evidence_record INSERT OR IGNORE
async def record_evidence_record / append_evidence_record / wallet evidence variants
async def record_opportunity_observation / decision / tradeability / capital_allocation + source trace build_source_decision_trace
# many list methods: market snapshots, scope memory/lifecycle, review decisions, deliveries, requalification, catalyst clusters (upsert_catalyst_cluster_member durable authority, count_distinct, mark_fired), social working-set and Groq Role A/B evaluation helpers
```

- Idempotent `INSERT OR IGNORE / ON CONFLICT DO UPDATE`, append-only for events/decisions/traces.

## Schema — `persistence/schema.sql` (50+ tables)

Authoritative. Triggers `trg_*_updated_at` AFTER UPDATE WHEN NEW.updated_at=OLD equals OLD set updated_at=strftime iso.

Key tables (grouped):

- **Tokens canonical:** `tokens` PK mint, `token_identities` PK identity_key `chain|address` UQ, `legacy_mint` UQ where not null.
- **Events:** `token_events` PK event_id ULID, `provider_events` PK raw_event_id, `source_dedupe_key` UQ, `event_id` UQ, `provider+provider_event_id` UQ where not null, `subject_ref_primary_key`, `feed_coverage_windows` coverage_source_key auto hash window_id hash, `latency_samples` unique workflow.
- **Evidence:** `evidence_records`, `wallet_evidence` fact_type 9.
- **Processing:** `event_processing_ledger` PK `(event_id,consumer)` check status `processing/completed/failed`, `event_consumer_offsets` PK consumer.
- **Trading:** `alerts_sent` PK alert_id ULID `message_hash` UQ, `scope_reports` report_ref PK kind `alert|analyzer|review` check, `scope_candidate_memory_snapshots` unique subject_ref_key, `lifecycle_snapshots`, `transitions` unique decision_id, `review_decisions` unique report_ref, `report_deliveries` unique `(report_ref,dest_key,kind,msg_id)`, `trades_taken` PK trade_id FK mint execution_key unique where not null, `positions` FK mint/entry/exit status check unique `(mint,strategy,COALESCE owner)` where open, `position_lifecycle_transitions` idempotency_key UQ, `twitter_monitors` PK `(monitor_id,trade_id)`, `token_global_state` PK mint, `candidate_strategy_state` PK `(mint,strategy)`, `trade_volume_ledger`, `tradeability_decisions`, `capital_allocation_decisions`, `source_decision_traces`, `manual_policy_overrides` (historical; no runtime writer), `manual_trade_callbacks`, `sync_state`, `ata_cleanup_queue` UQ `(mint,wallet,sig)`.
- **Social:** `social_tweet_working_set` (durable TTL authority, Redis mirror
  optional) and `groq_evaluations`. The Groq table stores only Role A/B lanes
  (`pre_pair_tweet_gate`, `movement_homonym_disambiguation`) with status, model,
  prompt/usage, abstain, reason codes, and raw response. It has no v1
  market-intelligence classifier columns.
- **Fresh baseline:** migration numbers 022 and 030 are intentionally absent.
  Fresh databases do not create `social_search_requests`,
  `social_search_runs`, or a shadow-Groq table.
- **Copycat meta (retained):** `copycat_meta_alert_clusters` / pending_candidates
  unique `(candidate_key,chain,route,surfaced_at)` / signal_outcomes.
- **Removed from clean-slate DDL (no runtime writers):** legacy
  `entity_graph_*` and `narrative_cluster_*` materialization tables. Live
  narrative truth is `intelligence_narrative_clusters` (+ clusterer state).
  Offline `analysis/entity_graph.py` and ScopeForge readers that still name
  the dropped tables are residual cleanup for prompts `22`/`23` — they must
  not be treated as durable authority.

## Models — `persistence/models.py`

Pydantic v2 `extra="forbid"` boundaries. Literals: `SubjectKind token|wallet|launch|pair_or_market|candidate|position|trade_or_execution|route|alert_or_message|social_post|provider_route|cohort_or_entity_relation`, `CapabilityState` 8, `OpportunityDecisionKind` 17, `CoverageState healthy|degraded|gap|unknown` etc.

Helpers: `_jsonable` BaseModel→dict exclude_none, Decimal f-format, datetime iso; `_stable_json` sorted; `_stable_hash` sha256; `_clean_text` strip or None.

- `SubjectRef` version v1 kind canonical_identity_key? normalized_external_key? chain_id? display_label? legacy_mint? validator requires one identity material, `subject_ref_key` property canonical or `chain|normalized` or legacy, formatted `v1|kind|material`.
- `RawProviderEvent` auto `source_dedupe_key = v1|provider_event_id|provider|id` or `v1|source_hash|<hash>` fallback + `raw_event_id = v1|raw|dedupe`.
- `NormalizedEvent` requires sorted non-empty refs, derives `event_semantic_hash` + `event_id = v1|event|<hash>`.
- `EvidenceRecord` observed_value_hash auto, `evidence_id = v1|evidence|<hash>`.
- `OpportunityObservation` id hash subject+inclusion+source+reentry, lifecycle active, coverage.
- `MarketSnapshot` versioned ScopeDex snapshot Decimal price/liquidity/mcap/fdv/volume/price_change/txns/holder raw_json capability/data_quality projection methods `to_raw_provider_event / normalized / evidence` + subject_ref pair_or_market.
- `PositionLifecycleStatus` pending_entry/open_active/open_reconciling/exit_pending/closed/closed_empty/manual_unconfirmed, Actor STRATEGY/OPERATOR/RECONCILER/EMERGENCY, OwnerMode AUTOMATED/MANUAL.

## Redis cache — `persistence/redis_cache.py`

```python
class RedisCache:
    def __init__(self, url, enabled=True, socket_connect_timeout_seconds=2.0, socket_timeout_seconds=6.0, list_pop_timeout_seconds=3.0, max_connections=50)
    async def start(self) -> None  # Pool.from_url utf-8 decode_responses True, retry_on_timeout False, wait_for ping max(connect,2.0), on fail disable _redact_url password->[REDACTED]
    async def close(self) -> None  # client.close + pool.disconnect warn logs
    async def claim_once(self, key, ttl: int>0) -> bool  # SET key 1 NX EX → True if set else False, fail-open True when disabled/None or RedisError log claim_once_error
    async def push_to_list(self, queue_name, data) -> bool / pop_from_list(queue, timeout) -> str|None  # BLPOP ceil>=1 metrics redis_pop_total idle/success/error, CancelledError re-raised, get_list_length llen 0 on err
    async def hset / hgetall / extend_ttl / setex_json / get_json / sadd_with_ttl pipeline / smembers sorted / delete / ping
```

- Keys `ds2:*`: `mint_dedupe_key(mint)=ds2:dedupe:mint:{mint}`, `tx_dedupe_key(sig)`, `etag_bags_user_key`, `etag_bags_creator_v3_key(mint)`, `tweet_dedupe_key(user_id,tweet_id)`, `global_state_key(mint)=ds2:global_state:{mint}` hash for rug/terminal/bonded Redis-first SQLite-backup, `substrate_tweet_key`, `substrate_stem_index_key(stem)=ds2:substrate:idx:stem:{stem}` set, `substrate_ca_index_key(chain,ca)` set.

## Anti-patterns

- Do not open ad hoc `aiosqlite` connections from routes/workers/features. Bounded maintenance tool may only when documents lifecycle/isolation/non-prod impact.
- Do not change pragma values, especially `busy_timeout`, or copy TwitterFetcher longer timeout without DegenScope soak result.
- Do not translate Redis unavailable/absent/malformed into successful authoritative decision.
- Do not raw-copy live WAL DB as proof/backup.
