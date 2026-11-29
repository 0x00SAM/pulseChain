# SQLite Durable Retention, Pruning, and Storage Lifecycle

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_25`
- **Priority:** P0
- **Task type:** implementation (architectural; bounded multi-surface delivery)
- **Finding coverage:** `RET-AUDIT-2026-07-11` (local `data/degenscope.db` forensic audit during clean redeploy blockage); extends deferred item 11 in `14_scopedex_enrich_concurrency_hot_cold_lanes_and_storage_scaling.md`; complements `04a_redis_sqlite_hot_path_optimization_from_soak.md`, `04_local_soak_deploy_and_lifecycle_ops.md`, `16_social_substrate_tweet_working_set_armed_watch_and_local_first_search_contract.md`, `13_production_soak_pump_intelligence_implementation_overview.md`
- **Depends on:** `AGENTS.md`, `CLAUDE.md`, `pyproject.toml`, accepted SQLite authority rules in `docs/knowledge-base/03-persistence.md`; live prune hooks in `trading/coordinator.py`, `social/substrate_service.py`, `scopedex/worker.py`
- **Primary output:** Centralized, config-driven SQLite retention and pruning that caps steady-state database growth without weakening durable authority, replay safety on operator-critical tables, or hot-path correctness; optional offline compaction path that makes deploy/migrate practical on long-running dev databases
- **Allowed production change:** `src/degenscope_v2/persistence/` (store methods, optional maintenance coordinator module), `src/degenscope_v2/core/config.py`, `config/config.yaml`, domain repositories where table ownership already lives (`persistence/social_working_set_repository.py`, `pumpfun/repository.py` prune hooks only if ownership evidence supports it), lifecycle registration in `web/main.py`, bounded scripts under `scripts/`, focused tests under `tests/`, spike scripts under `playground/tests/` and machine-readable fixtures under `playground/out/sqlite_retention_audit/`
- **Reference-only (not runtime dependencies):** `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/services/sqlite_maintenance.py` for WAL-aware maintenance and exclusive-operation patterns; `sqlite_startup_lock.py` for cross-process exclusion ideas only after a DegenScope-owned spike proves need

## Prior Investigation Summary (do not re-derive from scratch)

The following conclusions were reached during a forensic audit of local `data/degenscope.db` on 2026-07-11 while `scripts/deploy_development.sh` blocked for more than twenty minutes on `scripts/migrate_sqlite.py`. The implementing agent must treat this section as authoritative context and verify each row against live code and an available database snapshot before building.

### Deploy blockage context (repo-verified)

| Observation | Detail |
| --- | --- |
| Database file size on disk | **6.51 GiB** (`6,991,974,400` bytes) at `data/degenscope.db` |
| WAL sidecar size at audit time | `degenscope.db-wal` ~57 KiB; `degenscope.db-shm` ~32 KiB |
| `PRAGMA freelist_count` | `0` — no reclaimable free pages; all allocated pages are live data |
| `PRAGMA page_count` × `page_size` | `1,707,025` × `4096` ≈ 6.51 GiB logical size |
| Migrate stall | `migrate_sqlite.py` held an exclusive connection while `apply_schema` in `persistence/sqlite.py` ran pragmas, migrations, `schema.sql` `executescript`, hot-path index helpers, and `verify_schema_integrity` |
| Full-table `COUNT(*)` latency | ~87 seconds on `token_events` alone during audit — any maintenance or migrate step touching large tables is operationally expensive at current size |
| Data age window | Nearly all high-volume rows span **2026-07-09 through 2026-07-11** (~two soak days), not months of uncleared retention |

### Root-cause conclusion (investigation-verified)

The database is large because **write amplification during soak produces hundreds of thousands of forensic rows per day**, while **retention coverage is fragmented and incomplete**. This is not primarily a failure of existing seven-day windows having already elapsed. At observed insert rates, a fully enforced seven-day retention policy would still imply a **multi-gigabyte steady state** unless the largest unpruned tables are brought under policy. `DELETE` without subsequent `VACUUM` also means file size will not shrink even when pruning eventually runs.

### Systemic storage metrics (local `data/degenscope.db`, audit date 2026-07-11)

| Metric | Value | Status |
| --- | --- | --- |
| Total tables (excluding `sqlite_%`) | 88 | repo-verified via `sqlite_master` |
| Schema migrations applied | 33 rows in `schema_migrations`; latest version `033_social_working_set_tweet_kind` | repo-verified |
| Index footprint | ~1,007 MiB (~15.1% of dbstat total) across `idx_*` and `sqlite_autoindex_*` | repo-verified |
| `source_decision_traces` rows | 624,351 | repo-verified |
| `pump_signal_decisions` rows | 497,660 | repo-verified |
| `evidence_records` rows | 461,802 | repo-verified |
| `pump_creator_launch_history` rows | 207,806 | repo-verified |
| `provider_events` rows | 161,611 | repo-verified |
| `social_search_runs` rows | 45,553 | repo-verified |
| `market_snapshots` rows | 23,896 | repo-verified |
| `scope_review_decisions` rows | 23,930 | repo-verified |
| `scopedex_requalification_decisions` rows | 23,930 | repo-verified |
| `token_events` rows | 2,807 | repo-verified |

### Daily insert rates (UTC date prefix on authoritative timestamp columns)

| Table | Timestamp column used | 2026-07-09 | 2026-07-10 | 2026-07-11 (partial) |
| --- | --- | ---: | ---: | ---: |
| `source_decision_traces` | `created_at` | 319,737 | 301,281 | 3,333 |
| `pump_signal_decisions` | `evaluated_at` | 254,300 | 240,950 | 2,410 |
| `evidence_records` | `observed_at` | 242,945 | 216,223 | 2,532 |
| `provider_events` | `ingested_at` | 89,277 | 71,508 | 826 |
| `market_snapshots` | `observed_at` | (included in 23,896 total; per-day split not required for policy) | — | — |

### On-disk concentration (dbstat `SUM(pgsize)` by object name, top contributors)

| Object / table | Approx. MiB | % of dbstat total | Rows | Avg bytes/row (table pages ÷ rows) |
| --- | ---: | ---: | ---: | ---: |
| `evidence_records` | 1,880.5 | 28.2% | 461,802 | ~4.2 KiB |
| `source_decision_traces` | 1,317.6 | 19.8% | 624,351 | ~2.2 KiB |
| `pump_creator_launch_history` | 695.3 | 10.4% | 207,806 | ~3.4 KiB |
| `scope_review_decisions` | 376.1 | 5.6% | 23,930 | ~16.1 KiB |
| `pump_signal_decisions` | 368.4 | 5.5% | 497,660 | ~0.8 KiB |
| `market_snapshots` | 333.0 | 5.0% | 23,896 | ~14.3 KiB |
| `provider_events` | 274.4 | 4.1% | 161,611 | ~1.7 KiB |
| `social_search_runs` | 188.4 | 2.8% | 45,553 | ~4.2 KiB |

### Large JSON / text payload drivers (LENGTH aggregates, investigation-verified)

| Table.column | Non-null rows | Avg payload | Approx. total payload |
| --- | ---: | ---: | ---: |
| `evidence_records.observed_value_or_value_ref` | 461,802 | ~2.4 KiB | ~1,094 MiB |
| `source_decision_traces.decision_context_json` | 624,351 | ~0.9 KiB | ~568 MiB |
| `market_snapshots.raw_json` | 23,896 | ~12.9 KiB | ~302 MiB |
| `pump_creator_launch_history.launch_json` | 207,806 | ~1.8 KiB | ~360 MiB |
| `pump_signal_decisions.evidence_ids_json` | 497,660 | ~0.4 KiB | ~177 MiB |
| `source_decision_traces.evidence_ids_json` | 624,351 | ~0.3 KiB | ~180 MiB |
| `scope_review_decisions.evidence_ids_json` | 23,930 | ~12.8 KiB | ~300 MiB |
| `social_search_runs.request_json` | 45,553 | ~2.3 KiB | ~102 MiB |

### Runtime read-path constraints (repo-verified)

| Consumer | Read pattern | Retention implication |
| --- | --- | --- |
| `PersistenceStore.list_evidence_for_subject` | `WHERE subject_ref_key = ? ORDER BY observed_at DESC LIMIT ?` (default limit 100) | Full-table retention beyond configured window is not required for ordinary runtime reads |
| `PersistenceStore.list_evidence_for_source_event` | `WHERE source_event_id = ? ORDER BY observed_at DESC LIMIT ?` | Same |
| `pumpfun/repository.py` | `SELECT * FROM pump_signal_decisions` for calibration/history reads | Audit/calibration path; not live alert enqueue hot path |
| `scopeforge/repository.py`, `analysis/entity_graph.py` | `FROM evidence_records` bounded queries | Correlation/replay; not unbounded full scans in routine operation |
| `scopedex/worker.py` | `get_latest_market_snapshot_for_candidate` and cache paths | Snapshot row needed for enrich; `raw_json` denormalized columns exist on `market_snapshots` |
| `narrative_repository.py` | `FROM scopedex_requalification_decisions` | Latest/subject-bounded reads |

### Ruled-out hypotheses

| Hypothesis | Verdict |
| --- | --- |
| Retention windows already elapsed but deletes failed | Not supported — data is ~2 days old; configured 7–14 day windows have not yet bound |
| Database bloat is mostly SQLite freelist / fragmentation | Not supported — `freelist_count = 0` |
| Primary issue is Redis cache duplication | Not supported — SQLite is authoritative; Redis was flushed during redeploy prep |
| All large tables are required unbounded for live alerting | Not supported — largest tables are forensic/audit/calibration with bounded read contracts |

## Investigation Findings Matrix

| ID | Finding | Evidence anchor | Production implication |
| --- | --- | --- | --- |
| RET-01 | 6.51 GiB DB blocks dev migrate/deploy | `data/degenscope.db` size; `scripts/deploy_development.sh` step `[4/6]` calls `migrate_sqlite.py`; `apply_schema` + `verify_schema_integrity` in `persistence/sqlite.py` | Need retention plus optional offline compaction and dev migrate posture |
| RET-02 | Write rate ~3+ GiB / 2 soak days | Daily insert table in Prior Investigation Summary | Steady-state policy must target highest-volume writers |
| RET-03 | `evidence_records` largest table, no prune path | `store.py` append/read methods; grep shows no `DELETE FROM evidence_records` maintenance | Add retention with bounded subject/event read safety |
| RET-04 | `source_decision_traces` second largest; prune exists but fragmented | `social_working_set_repository.prune_source_decision_traces`; `substrate_service.maintenance_tick` | Keep policy; centralize orchestration; consider shorter dev default |
| RET-05 | Pump audit tables unpruned | `pumpfun/repository.py` INSERT paths; no pump prune helpers in `src/` | Add pump retention family tied to `evaluated_at` / `observed_at` / `computed_at` columns from migration `010_pump_attention_intelligence.sql` |
| RET-06 | `provider_events` unpruned | `schema.sql` `ingested_at`; `record_provider_event` write path | Add retention; respect `ON DELETE SET NULL` child FKs on `evidence_records` and `wallet_evidence` |
| RET-07 | `market_snapshots` partially pruned | `ScopeDexConfig.snapshot_retention_days`; `store.prune_market_snapshots`; `scopedex/worker._maybe_prune_snapshots` | Extend policy to optional `raw_json` stripping or archive semantics |
| RET-08 | `scope_review_decisions` and `scopedex_requalification_decisions` large, unpruned | `schema.sql` `created_at` on both; `store.record_scopedex_requalification` | Add lifecycle-aligned retention with explicit deferral for authoritative review artifacts if FK/audit conflict |
| RET-09 | Pruning orchestration is scattered | Coordinator 6h `prune_old_data` (`token_events` only); substrate 5 min tick (`source_decision_traces`, `social_search_runs`, `groq_evaluations`); ScopeDex idle prune (`market_snapshots`) | Central maintenance owner with explicit table→policy map |
| RET-10 | No `VACUUM` or file compaction path in repo scripts | `AGENTS.md` maintenance rules; grep shows no production `VACUUM` caller | Add bounded offline maintenance script with documented isolation |
| RET-11 | `DELETE` does not shrink file without `VACUUM` | `freelist_count = 0` at audit; no post-delete compaction | Document and implement offline compaction after prune |
| RET-12 | Index overhead ~15% | dbstat index sum | Retention reduces index pages over time; do not drop indexes in this prompt |
| RET-13 | `social_search_runs` retains 45k rows while search disabled | `config/config.yaml` `twitterfetcher.search.enabled: false`; existing `prune_social_search_runs` | Policy remains valid; optional one-time prune spike |
| RET-14 | `groq_evaluations_retention_days` defaults in `ScopeSocialSubstrateConfig` but not in `config/config.yaml` | `core/config.py` default 14; substrate `maintenance_tick` calls `store.prune_groq_evaluations` | Surface config explicitly; include `f2_groq_shadow_evaluations` decision |
| RET-15 | Migration `013_retain_audit_history.sql` restricts delete semantics for some Pump/Runner child tables | `pump_candidate_transitions`, `pump_outcomes`, `runner_outcomes` `ON DELETE RESTRICT` | Pump pruning must not violate authoritative lifecycle/outcome retention without explicit policy |

## Objective and Business Context

Operators need local development deploys and SQLite migrations to complete in practical time while production soak continues to emit high-volume forensic rows. The current database reached 6.51 GiB in roughly two days of soak with retention windows not yet binding. Without centralized retention, the next week of operation projects tens of gigabytes, exacerbating migrate latency, lock contention risk, and disk pressure.

Business outcomes:

- Bounded steady-state SQLite size under configured retention with measured row-delete and optional compaction evidence
- No regression to alert enqueue, trading safety, ScopeDex enrich correctness, or durable replay on operator-critical tables
- Clear config surface for per-table or per-family retention days, disable flags (`0` = skip), and maintenance cadence
- Dev deploy path that does not require twenty-plus minute migrate stalls on accumulated forensic bulk
- Forensic narrative and machine-readable audit artifacts for before/after size and row counts

## Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`, `pyproject.toml`, `docs/knowledge-base/03-persistence.md`
- `data/degenscope.db` — investigation target (local; do not commit)
- `scripts/migrate_sqlite.py` — deploy migrate entrypoint
- `scripts/deploy_development.sh` — step `[4/6]` SQLite migrate; step `[6/6]` `degenscope --serve`
- `src/degenscope_v2/persistence/sqlite.py` — `open_sqlite`, `apply_schema`, `apply_migrations`, `verify_schema_integrity`
- `src/degenscope_v2/persistence/store.py` — `prune_old_data`, `prune_old_events`, `prune_market_snapshots`, `prune_groq_evaluations`, evidence/provider append and bounded list methods
- `src/degenscope_v2/persistence/social_working_set_repository.py` — `purge_expired`, `prune_source_decision_traces`, `prune_social_search_runs`
- `src/degenscope_v2/social/substrate_service.py` — `_maintenance_loop`, `maintenance_tick`, `_MAINTENANCE_POLL_SECONDS = 300`
- `src/degenscope_v2/scopedex/worker.py` — `_maybe_prune_snapshots`, `_should_prune`
- `src/degenscope_v2/trading/coordinator.py` — periodic DB pruning every 21600 seconds calling `store.prune_old_data`
- `src/degenscope_v2/core/config.py` — `ScopeSocialSubstrateConfig` retention fields; `CoordinatorConfig.data_retention_days`; `ScopeDexConfig.snapshot_retention_days`
- `config/config.yaml` — `twitterfetcher.social_substrate.source_decision_traces_retention_days`, `social_search_runs_retention_days`; `scopedex.snapshot_retention_days`; `trading.coordinator.data_retention_days`
- `src/degenscope_v2/persistence/schema.sql` — authoritative column names for retention timestamps
- `src/degenscope_v2/persistence/migrations/010_pump_attention_intelligence.sql` — Pump table timestamp columns
- `src/degenscope_v2/pumpfun/repository.py` — Pump table writers
- `src/degenscope_v2/web/main.py` — lifecycle registration for coordinator, substrate, scopedex worker
- `src/degenscope_v2/persistence/copycat_meta_repository.py` — `purge_expired_runners` pattern
- `src/degenscope_v2/scopedex/copycat_meta_worker.py` — calls `purge_expired_runners`
- `Resources/prompts/production_integrity_remediation/14_scopedex_enrich_concurrency_hot_cold_lanes_and_storage_scaling.md` — deferred item 11
- `Resources/prompts/production_integrity_remediation/04a_redis_sqlite_hot_path_optimization_from_soak.md` — SQLite authority rules
- `Resources/prompts/production_integrity_remediation/04_local_soak_deploy_and_lifecycle_ops.md` — deploy/cache clean ops
- `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md` — verification gate
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` — record behavioral retention default changes

## Scope Contract

### In Scope

- Phase 0 spike: reproduce storage audit metrics on available local DB; save sanitized JSON under `playground/out/sqlite_retention_audit/`
- Design and implement centralized SQLite retention orchestration owned by `PersistenceStore` or a dedicated persistence maintenance module registered in `web/main.py` lifecycle
- New prune contracts for: `evidence_records`, `provider_events`, Pump audit table family, `scopedex_requalification_decisions`, `scope_review_decisions` (subject to RET-15 constraints), optional `latency_samples` and `feed_coverage_windows` if investigation confirms volume growth
- Config schema extensions with validated Pydantic fields and `config/config.yaml` entries
- Preserve and wire existing prune methods rather than duplicating logic; refactor only when necessary to avoid divergent cutoff semantics
- Structured logging for each prune family: stable event name, rows deleted, cutoff ISO timestamp, retention days, duration milliseconds
- Optional `market_snapshots.raw_json` slimming policy (strip or null after persist) if spike proves denormalized columns suffice for downstream reads
- Bounded offline maintenance script under `scripts/` for prune-all + `VACUUM` or `PRAGMA incremental_vacuum` with explicit “service must be stopped” contract
- Dev migrate posture improvement: investigate fast-path for `scripts/migrate_sqlite.py` or `deploy_development.sh` when full `verify_schema_integrity` is unnecessary for unchanged schema checksums — only if spike proves safe
- Focused tests for prune methods, config validation, FK-safe delete ordering, and maintenance tick orchestration
- Update `03_discrepancy_log.md` for any retention default changes affecting operator-visible behavior
- Forensic artifact bundle in task completion chat per `AGENTS.md`

### Out of Scope

- Postgres/Timescale migration
- Redis as retention authority
- Dropping SQLite indexes to save space
- Changing `PRAGMA busy_timeout=5000` without new soak evidence
- Per-request SQLite connections
- Deleting authoritative `pump_outcomes`, `pump_candidate_transitions`, `runner_outcomes`, `trades_taken`, `alerts_sent`, or `positions` rows without a separate explicit policy prompt
- Promoting spike logic directly into `src/` before spike artifacts exist
- Remote production deploy unless explicitly authorized
- Implementing `14` forensic write sink or hot/cold enrich split (sibling; coordinate only on retention metrics)

### Non-Goals

- Do not “fix” storage by disabling forensic writes on hot paths in this prompt
- Do not run `VACUUM` against a live WAL database owned by a running `PersistenceStore` without isolation evidence
- Do not raw-copy a live WAL-mode database as proof
- Do not prune `social_tweet_working_set` TTL tables via day-based retention — they already use `expires_at` via `purge_expired`
- Do not assume `integrity_check` is the migrate bottleneck without re-measuring on target DB

## Spike Reference Matrix

Spikes are mandatory before production config or `src/` behavior that depends on unverified assumptions. Adapt investigation methodology into reusable scripts; do not import `playground/tests` from production code.

| Deliverable | Spike module (create or verify) | Artifact path | Gates |
| --- | --- | --- | --- |
| Baseline size/row/dbstat audit | `playground/tests/spike_sqlite_retention_audit.py` | `playground/out/sqlite_retention_audit/baseline_metrics.json` | Reproduce top-table MiB and row counts within tolerance of Prior Investigation Summary |
| Daily insert rate proof | same module | `playground/out/sqlite_retention_audit/daily_insert_rates.json` | Per-table UTC date histogram |
| Payload size proof | same module | `playground/out/sqlite_retention_audit/payload_size_profile.json` | Column LENGTH aggregates for listed fat JSON columns |
| FK-safe delete order | `playground/tests/spike_sqlite_retention_delete_order.py` | `playground/out/sqlite_retention_audit/fk_delete_order.json` | `PRAGMA foreign_keys=ON`; no FK violations on sample DB or transaction rollback proof |
| Steady-state projection | `playground/tests/spike_sqlite_retention_steady_state.py` | `playground/out/sqlite_retention_audit/steady_state_projection.json` | Projected MiB at 7d/14d given measured daily rates and proposed policies |
| Post-prune file size | `playground/tests/spike_sqlite_retention_vacuum.py` | `playground/out/sqlite_retention_audit/post_vacuum_metrics.json` | Service stopped; before/after file bytes and `page_count` |
| Migrate latency | `playground/tests/spike_sqlite_migrate_latency.py` | `playground/out/sqlite_retention_audit/migrate_timings.json` | Wall time for `migrate_sqlite.py` on current vs compacted DB |
| `raw_json` slimming safety | `playground/tests/spike_market_snapshot_raw_json_slim.py` | `playground/out/sqlite_retention_audit/raw_json_slim_read_paths.json` | Confirm consumers use denormalized columns or tolerate null `raw_json` |

### Investigation artifacts and code blocks to reuse (read-only reference)

The prior audit did not save a standalone spike script. The implementing agent should treat the following live modules as the canonical behavioral references when promoting logic into spikes and production:

| Reference block | Path | Reuse purpose |
| --- | --- | --- |
| Substrate maintenance tick orchestration | `src/degenscope_v2/social/substrate_service.py` (`maintenance_tick`, `_maintenance_loop`) | Pattern for periodic prune invocation and structured failure logging |
| Trace and search-run prune | `src/degenscope_v2/persistence/social_working_set_repository.py` (`prune_source_decision_traces`, `prune_social_search_runs`) | Cutoff ISO formatting and `execute_with_retry` delete pattern |
| Coordinator token_events prune | `src/degenscope_v2/trading/coordinator.py` (21600 s periodic block) and `store.prune_old_data` | Long-interval prune scheduling pattern |
| Market snapshot prune | `src/degenscope_v2/persistence/store.py` (`prune_market_snapshots`) and `scopedex/worker.py` (`_maybe_prune_snapshots`) | Domain-owned idle prune hook |
| Groq evaluation prune | `src/degenscope_v2/persistence/store.py` (`prune_groq_evaluations`) | Store-level retention method pattern |
| TTL purge (not day-based) | `social_working_set_repository.purge_expired` | Do not conflate with day retention |
| Copycat runner expiry purge | `copycat_meta_repository.purge_expired_runners` | Domain repository owning its table lifecycle |
| Schema timestamp columns | `schema.sql`, `migrations/010_pump_attention_intelligence.sql` | Authoritative cutoff column selection |
| Migrate entrypoint | `scripts/migrate_sqlite.py`, `persistence/sqlite.py` `apply_schema` | Migrate latency investigation |

## Behavior Contracts

Each item states current behavior, required behavior, contracts, integration points, and **Pattern reference**. The implementing agent must confirm current behavior in live modules before coding.

### 1. Phase 0 — Baseline audit spike (mandatory first)

**Current behavior:** No checked-in spike reproduces the 2026-07-11 audit metrics.

**Required behavior:** Run or recreate baseline audit on an available local database; save sanitized JSON artifacts; redact secrets; record runtime process ownership (no concurrent `degenscope --serve` or migrate holding the DB during destructive probes).

**Input/output contract:** Input is path to SQLite file; output is machine-readable metrics JSON and chat summary table mapping to RET IDs.

**Integration points:** `playground/tests/`, `playground/out/sqlite_retention_audit/`.

**Pattern reference:** `04a` evidence-first optimization; `AGENTS.md` spike artifact rules.

### 2. Central persistence maintenance orchestrator

**Current behavior:** Prune calls are split across `SocialSubstrateService.maintenance_tick`, `TradingCoordinator` six-hour loop, and `ScopeDexWorker._maybe_prune_snapshots`.

**Required behavior:** Introduce one lifecycle-owned maintenance coordinator (name to be chosen after grep verification) that runs on a configured interval, invokes all enabled retention policies in a documented order, emits aggregate metrics, and survives individual family failures without aborting unrelated prunes. Register start/stop in `web/main.py` consistent with existing lifecycle cleanup ordering.

**Input/output contract:** Input is loaded `AppConfig` retention map; output is per-family deleted row counts and structured logs; zero retention days means skip (matching existing `prune_*` guards).

**Integration points:** `web/main.py`, `persistence/store.py`, domain repositories already owning tables.

**Pattern reference:** `substrate_service._maintenance_loop` five-minute poll; `coordinator` six-hour prune block; `copycat_meta_worker` domain-specific purge call.

### 3. `evidence_records` retention

**Current behavior:** Append-only growth via `append_evidence_record` / related store methods; bounded reads via `list_evidence_for_subject` and `list_evidence_for_source_event`; no delete maintenance.

**Required behavior:** Add `PersistenceStore` prune method deleting rows with `observed_at` older than configured retention days. Default retention days must be justified by spike steady-state projection; investigation recommends starting at seven days aligned with `source_decision_traces_retention_days` unless spike shows replay need for longer.

**Input/output contract:** Input `retention_days: int`; output deleted row count; uses `_execute_with_retry` and `commit`; cutoff ISO matches existing prune methods.

**Integration points:** Central maintenance orchestrator; `core/config.py`; `config/config.yaml`.

**Pattern reference:** `prune_groq_evaluations` in `store.py`; `prune_source_decision_traces` cutoff semantics.

### 4. `provider_events` retention

**Current behavior:** Canonical provider event log grows unbounded; child tables `evidence_records` and `wallet_evidence` reference `provider_events(event_id) ON DELETE SET NULL`.

**Required behavior:** Add prune method using `ingested_at` cutoff. Delete ordering must respect foreign keys with `foreign_keys=ON` (delete or null-safe order proven by spike). Default retention days investigation suggests fourteen unless spike proves shorter is safe for replay.

**Input/output contract:** Input `retention_days`; output deleted count; must not raise FK errors in tests.

**Integration points:** `store.py`; maintenance orchestrator.

**Pattern reference:** `schema.sql` `idx_provider_events_ingested_at_event_id`; `get_provider_event_by_event_id` read paths.

### 5. Pump audit table family retention

**Current behavior:** `pumpfun/repository.py` inserts into `pump_signal_decisions`, `pump_feature_snapshots`, `pump_curve_snapshots`, `pump_creator_launch_history`, `pump_attention_observations`, `pump_flow_windows`, `pump_alert_materiality_decisions`, `pump_provider_route_health` without prune.

**Required behavior:** Add bounded prune family with per-table cutoff columns verified in `010_pump_attention_intelligence.sql`: `evaluated_at` for `pump_signal_decisions`; `observed_at` for tables using it; `computed_at` for `pump_feature_snapshots`. Exclude `pump_candidate_states`, `pump_candidate_transitions`, `pump_outcomes`, `pump_calibration_runs`, `pump_operator_reviews`, `pump_policy_promotion_decisions`, and `pump_closure_matrix` from automatic day-based deletion unless separate policy approval is recorded in discrepancy log (RET-15).

**Input/output contract:** Input pump retention config grouping; output per-table deleted counts.

**Integration points:** Prefer new methods on `PersistenceStore` or a `pumpfun` repository maintenance section matching existing repository ownership in `pumpfun/repository.py`.

**Pattern reference:** `prune_market_snapshots` store method; migration `010` timestamp columns.

### 6. ScopeDex and Scope memory decision retention

**Current behavior:** `scopedex_requalification_decisions` and `scope_review_decisions` grow with enrich/review cycles; `scope_review_decisions.evidence_ids_json` averages ~12.8 KiB per row.

**Required behavior:** Add prune methods using `created_at` on both tables (verify live column names). Default fourteen days unless scope lifecycle review requires longer; spike must confirm no runtime path requires unbounded historical review rows.

**Input/output contract:** Input retention days; output deleted counts; preserve rows linked to active open positions or undelivered alerts only if live code proves such linkage — otherwise defer to follow-up prompt.

**Integration points:** `store.py` (`record_scopedex_requalification`, scope review upsert paths).

**Pattern reference:** `snapshot_retention_days` scopedex policy; `scope_review_decisions` indexes on `created_at`.

### 7. Consolidate existing prune hooks

**Current behavior:** Substrate tick prunes traces, search runs, groq evaluations; coordinator prunes `token_events`; ScopeDex prunes snapshots on idle.

**Required behavior:** Either delegate existing calls to the central orchestrator or make orchestrator the single owner and reduce duplicate invocations to avoid double-delete races. If duplicate calls remain temporarily, document idempotency and acceptable overhead.

**Input/output contract:** No change to per-method contracts; orchestration only.

**Integration points:** `substrate_service.maintenance_tick`, `coordinator` prune block, `scopedex/worker._maybe_prune_snapshots`.

**Pattern reference:** Existing call sites listed in RET-09.

### 8. `market_snapshots.raw_json` slimming (optional, spike-gated)

**Current behavior:** `upsert_market_snapshot` persists full `raw_json`; rows average ~12.9 KiB in `raw_json` alone.

**Required behavior:** Only if spike confirms downstream consumers do not require retained `raw_json` after denormalized fields are written: add policy to null or replace `raw_json` with a hash/reference after successful persist, or delete `raw_json` in place for rows older than N days while retaining scalar columns.

**Input/output contract:** Input slimming enable flag and age threshold; output updated row count; reads via `get_latest_market_snapshot_for_candidate` must still satisfy `08a`/`10e` gate needs.

**Integration points:** `store.upsert_market_snapshot`, `scopedex/worker.py` cache and gate paths.

**Pattern reference:** `14` item 11 storage retention investigation; `prune_market_snapshots` age policy.

### 9. Offline compaction and maintenance script

**Current behavior:** No repository script performs `VACUUM` or incremental vacuum; `AGENTS.md` requires exclusive maintenance isolation.

**Required behavior:** Add `scripts/sqlite_maintenance.py` (name may match spike outcome) that: refuses to run if `degenscope` holds the DB (detect via lock or documented operator confirmation); runs configured prune families; runs `VACUUM` or bounded `PRAGMA incremental_vacuum`; prints before/after file size and `page_count`; exits non-zero on failure.

**Input/output contract:** CLI accepts sqlite path and policy flags; stdout JSON summary for automation.

**Integration points:** `scripts/`; documented in task chat and optionally `docs/knowledge-base/03-persistence.md` one-line cross-reference only if operator-facing.

**Pattern reference:** `AGENTS.md` maintenance isolation; Twitter-Fetcher `sqlite_maintenance.py` reference pattern only.

### 10. Dev migrate / deploy practicality

**Current behavior:** `deploy_development.sh` always runs full `migrate_sqlite.py` which calls `apply_schema` including `verify_schema_integrity` on every deploy.

**Required behavior:** Investigate and implement a dev-safe fast path only if spike proves correctness: skip full re-verify when `schema_migrations` checksums and schema hash unchanged; or document operator procedure to compact DB before deploy. Must not weaken production migrate safety defaults without explicit `DEGENSCOPE_DEV_*` opt-in flag.

**Input/output contract:** Input env flag or checksum comparison; output unchanged migrate JSON on full path; faster wall time on fast path with logged reason.

**Integration points:** `scripts/migrate_sqlite.py`, `scripts/deploy_development.sh`.

**Pattern reference:** `04_local_soak_deploy_and_lifecycle_ops.md` deploy steps; `verify_schema_integrity` in `sqlite.py`.

### 11. Configuration surface

**Current behavior:** Retention keys exist for substrate traces, search runs, coordinator `data_retention_days`, scopedex snapshots; missing keys for evidence, provider events, pump families, scope review tables.

**Required behavior:** Extend typed config with a cohesive retention section (exact nesting must match existing config layout after live read): minimum new fields for `evidence_records_retention_days`, `provider_events_retention_days`, `pump_audit_retention_days` (or per-family map), `scope_review_retention_days`, `scopedex_requalification_retention_days`, `persistence_maintenance_interval_seconds`, `vacuum_after_prune_enabled` (offline script only). Wire `groq_evaluations_retention_days` into `config/config.yaml`. Use `Field(ge=0)` where zero disables prune, matching substrate patterns.

**Input/output contract:** Pydantic-validated config loaded by `AppConfig`; YAML defaults conservative for dev soak.

**Integration points:** `core/config.py`, `config/config.yaml`.

**Pattern reference:** `ScopeSocialSubstrateConfig.source_decision_traces_retention_days`; `CoordinatorConfig.data_retention_days`; `ScopeDexConfig.snapshot_retention_days`.

### 12. Observability and operator metrics

**Current behavior:** Some prune paths log via `logger.info` (`data_pruned`, `social_working_set_purged`); no aggregate maintenance metric.

**Required behavior:** Emit stable structured events per family (`persistence_prune_completed`, `persistence_maintenance_tick_completed`, `sqlite_vacuum_completed`) with low-cardinality fields: `table_family`, `rows_deleted`, `retention_days`, `duration_ms`, `cutoff`. Optional gauge for `sqlite_file_bytes` on maintenance tick when cheap to measure.

**Input/output contract:** Logs only; no address-level labels.

**Integration points:** `structlog` module loggers per `AGENTS.md`.

**Pattern reference:** `sqlite_concurrency_retry` logging style in `store.py`; coordinator `pruning_verification_complete`.

## Configuration and Integration Considerations

- Retention defaults must be recorded in `03_discrepancy_log.md` with rollback path when dev defaults differ from production intent.
- Maintenance tick must not hold `PersistenceStore.transactional()` locks across await points that call network I/O.
- Prune DELETE batches may need chunked deletes with `LIMIT` on multi-million-row futures to avoid long write locks; spike must justify chunk size on representative DB.
- Coordinator `prune_old_data` only touches `token_events` — consider renaming in logs to `token_events_pruned` for clarity if orchestrator subsumes scheduling.
- `twitterfetcher.search.enabled: false` does not remove need for `social_search_runs` retention — historical rows remain until pruned.
- BAGS social-lead TF profile lookup and launchpad webhook teardown are unrelated to SQLite retention — do not conflate in config changes.
- After implementation, clean redeploy procedure order remains: stop service → optional `scripts/sqlite_maintenance.py` → `clean_cache.py` → `deploy_development.sh` → webhook setup scripts per `deploy_development.sh` footer comments.

## Implementation Phasing (recommended order)

| Phase | Contract items | Done when |
| --- | --- | --- |
| 0 | Item 1 | Baseline and projection JSON artifacts exist |
| 1 | Items 11, 2 | Config validates; orchestrator registered; no-op tick runs in tests |
| 2 | Items 3, 4, 5, 6 | Spike-proven FK-safe prunes; tests pass |
| 3 | Item 7 | Duplicate prune calls resolved or documented |
| 4 | Item 8 | Only if spike approves `raw_json` slimming |
| 5 | Item 9 | Offline compaction script with before/after evidence |
| 6 | Item 10 | Migrate/deploy wall time measured and acceptable or blocker documented |

## Acceptance Criteria

- Requirement traceability checklist in task completion chat mapping each RET ID and contract item to implementation, verification, and gaps per `AGENTS.md` Task completion verification gate
- Spike artifacts under `playground/out/sqlite_retention_audit/` reproduce baseline metrics within agreed tolerance
- Central maintenance orchestrator runs under `degenscope --serve` without unhandled exceptions in a fifteen-minute local soak
- Post-prune row counts drop for targeted families on a test database or sanitized fixture
- Offline maintenance script reduces file size on a copy of the audited database after prune plus vacuum — or documents blocker with evidence
- No regression in focused tests for substrate, scopedex snapshot reads, pump repository reads, and evidence list limits
- `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` pass
- `03_discrepancy_log.md` updated for config default changes
- Forensic narrative in chat; no markdown forensic bundle under `playground/out/`

## Verification Plan

1. Run `playground/tests/spike_sqlite_retention_audit.py` before and after implementation; compare `baseline_metrics.json` to Prior Investigation Summary.
2. Unit tests: each new `prune_*` method deletes only rows older than cutoff; retention_days `0` skips; FK-safe order on fixture DB.
3. Integration test: maintenance orchestrator tick invokes enabled families and returns aggregate counts.
4. Run offline `scripts/sqlite_maintenance.py` against a quiesced DB copy; capture `post_vacuum_metrics.json`.
5. Time `poetry run python scripts/migrate_sqlite.py data/degenscope.db` before and after compaction; record in `migrate_timings.json`.
6. Focused pytest suites for touched modules; do not require full suite if disproportionately slow.
7. Redaction check on all spike JSON outputs.

## Deliverables

- Production persistence maintenance code and config per accepted phases
- `scripts/sqlite_maintenance.py` (or spike-approved name)
- Spike scripts in `playground/tests/` per Spike Reference Matrix
- JSON fixtures in `playground/out/sqlite_retention_audit/`
- Tests in `tests/` covering prune contracts and orchestrator
- `03_discrepancy_log.md` entries for retention defaults
- Chat forensic bundle: updated findings matrix, before/after size table, steady-state projection, operator maintenance runbook (chat only)

## Blocking Conditions

- Spike proves FK delete order cannot be made safe without broader archival redesign — stop and document RET-15 conflicts
- Spike proves `raw_json` slimming breaks `evaluate_primary_alert_materiality_gate` or enrich cache — disable item 8
- Central orchestrator causes measurable SQLite lock retry exhaustion on hot path during soak — reduce batch size or interval
- No local database available for vacuum/migrate spike — record blocker; implement prunes with fixture tests only

## Traceability Map

| Investigation finding | Contract owner | Stop condition |
| --- | --- | --- |
| RET-01 migrate/deploy blockage | Items 9, 10 | Migrate wall time under agreed dev budget post-compaction or documented fast-path |
| RET-02 write amplification | Items 3, 4, 5 | Steady-state projection shows bounded MiB at 7d with policies enabled |
| RET-03 evidence unpruned | Item 3 | `evidence_records` prune tested and scheduled |
| RET-04 traces fragmented | Items 2, 7 | Orchestrator owns trace prune |
| RET-05 pump tables unpruned | Item 5 | Pump audit family prune tested |
| RET-06 provider_events unpruned | Item 4 | FK-safe provider prune tested |
| RET-07 snapshots partial | Items 7, 8 | Snapshot policy unified; optional raw_json slim spike passed |
| RET-08 scope/requal unpruned | Item 6 | Review table prune tested |
| RET-09 scattered orchestration | Items 2, 7 | Single maintenance owner registered |
| RET-10 no VACUUM | Item 9 | Offline script evidence |
| RET-11 DELETE without reclaim | Item 9 | File bytes drop after vacuum |
| RET-13 search runs legacy bulk | Item 7 | Existing `prune_social_search_runs` wired to orchestrator |
| RET-14 groq retention not in yaml | Item 11 | Config surfaced |
| RET-15 authoritative pump outcomes | Item 5 | Restricted pump prune scope documented |

## Sibling and Downstream Coordination

- `14` item 11 storage retention defers to this prompt — update `14` traceability only if operator requests doc sync; do not implement forensic write sink here.
- `04a` SQLite authority rules remain binding; retention must not create a second source of truth.
- If hot-path write volume remains extreme after retention, a follow-up prompt may own forensic write batching — out of scope here.
- Clean redeploy thread: after this prompt ships, operator may run maintenance script once then `scripts/deploy_development.sh` per `04`.

## Mandatory Claim Verification Gate

Before writing production code, the implementing agent must re-verify every factual claim in this prompt against the live repository and an available local database. Do not trust this document or the Prior Investigation Summary blindly.

Required verification steps:

1. Confirm `data/degenscope.db` size, `page_count`, `freelist_count`, and top-table row counts on an available snapshot; if no DB is available, state the blocker and use a sanitized fixture — do not invent audit numbers.
2. Open `persistence/store.py` and confirm existing prune methods: `prune_old_data`, `prune_old_events`, `prune_market_snapshots`, `prune_groq_evaluations` — verify signatures, cutoff columns, and commit paths match this prompt.
3. Open `social_working_set_repository.py` and confirm `prune_source_decision_traces`, `prune_social_search_runs`, and `purge_expired` semantics and timestamp columns.
4. Open `substrate_service.py` and confirm `maintenance_tick` call order and `_MAINTENANCE_POLL_SECONDS`.
5. Open `trading/coordinator.py` and confirm the 21600-second prune interval and that `prune_old_data` targets only `token_events`.
6. Open `scopedex/worker.py` and confirm `_maybe_prune_snapshots` uses `ScopeDexConfig.snapshot_retention_days`.
7. Read `schema.sql` and `migrations/010_pump_attention_intelligence.sql` to confirm cutoff column names for every table this prompt proposes to prune; flag any renamed column before implementation.
8. Grep `REFERENCES provider_events` and `REFERENCES evidence_records` in `schema.sql` to confirm FK delete ordering requirements.
9. Read `migrations/013_retain_audit_history.sql` and confirm which Pump and Runner tables are `ON DELETE RESTRICT` before adding pump prune scope.
10. Confirm `config/config.yaml` current retention keys and that `groq_evaluations_retention_days` is absent from YAML but present in `ScopeSocialSubstrateConfig` defaults in `core/config.py`.
11. Confirm `web/main.py` lifecycle registration pattern for `substrate_service.start_maintenance` and coordinator startup — orchestrator must follow same ownership rules.
12. Re-run or recreate spike Phase 0; if metrics diverge materially from Prior Investigation Summary, update the requirement traceability checklist and adjust retention defaults from spike evidence, not from this prompt’s static numbers.
13. Flag any discrepancy — module renamed, method moved, config key relocated, table dropped, or retention already implemented elsewhere — in the task plan **before** implementation proceeds.

If verification contradicts a contract item, prioritize live codebase truth, document the delta in the requirement traceability checklist, and adjust the design rather than forcing this prompt’s assumptions.
