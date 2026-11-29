# TASK TITLE: Pons Chain Identity, SQLite Ledger, Redis Mirror, Retention, and Component Logging

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not**
> open `External_Projects_to_Reference/` — every schema fact, retention window, and access
> discipline you need is inlined below. **Fail closed:** if any Codebase Anchor, config key,
> or store seam does not match live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest
> proven seam instead of inventing one. No MVP, "placeholder until capable", "stub for
> future", or "defer to later prompt" language — wire **complete** ledger behavior.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_11`
- **Task Type:** `implementation`
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt (binding behavior contract)
  - `AGENTS.md` / `CLAUDE.md` (PersistenceStore authority, SQLite discipline, logging)
  - Live modules listed in Codebase Anchors
  - Series overview Hot-Path Latency Isolation contract (`00_series_overview.md`)
- **Depends on:** `pons_degenscope_port_06` (isolated process + AlertWorker wiring). Consumes
  listener launch events and vault fill/exit seams from `03`–`05`; does **not** re-implement
  buy/fire/dump.
- **Parallel track:** none that edits identity normalization, schema migrations, or store
  prune methods in the same files without coordination.
- **Finding coverage:** `PONS-LEDGER-01` … `PONS-LEDGER-05`, `PONS-LAT-01`, `PONS-LOG-01`
  (Investigation Findings Matrix).
- **Owner Intent / Done-when:**
  - Chain identity `robinhood` / `4663` registered in `normalize_chain_id` + EVM checksum
    validation so all ledger/alerts fail closed correctly (not silently drop EVM addresses).
  - Three SQLite tables (`pons_creator_launches`, `pons_first_buyers`, `pons_trade_outcomes`)
    with store/repo APIs injected via `PersistenceStore` only — no ad-hoc SQLite.
  - Optional Redis TTL mirror for creator summary — SQLite remains authority; Redis fail-open.
  - Retention/pruning wired: creators **30d**, trade outcomes **30d**, first buyers **14d**.
  - `pons` registered in component log fanout → `pons.log` + shared `errors.log`.
  - All ledger writers are **async/off hot path** — finding `PONS-LAT-01` = FAIL if violated.
  - **No Supabase** — SQLite-local only.
  - **After Done-when, run `09_post_task_verification_general.md` before starting `12`.**
- **Allowed production change:**
  - `src/degenscope_v2/contracts/identity.py` (register `4663` / `robinhood`)
  - `src/degenscope_v2/persistence/schema.sql` + migrations for three `pons_*` tables
  - `src/degenscope_v2/persistence/store.py` and/or `src/degenscope_v2/pons/repository.py`
    (store methods: upsert launch, list launches for creator, upsert first buyers, mark creator
    exit, record trade outcome, prune helpers)
  - `config/pons/chain_profile.yaml` (or extend `config/scopedex/chain_profiles.yaml`) with
    Blockscout, Pons launchpad, GMGN RH, DexScreener slug
  - `src/degenscope_v2/shared/logging_config.py` — add `"pons"` to `_OPERATIONAL_COMPONENTS`
  - `src/degenscope_v2/core/config.py` + `config/pons/*.yaml` (retention knobs, Redis TTL)
  - Focused tests under `tests/`; fixtures under `playground/out/pons_ledger_spike/` only
  - Discrepancy log entry in `03_discrepancy_log.md`
- **Out of scope:** Telegram formatters/keyboards (`12`); operator callbacks (`13`); Supabase
  sync; editing buy/fire/unlock (`04`); pool address in alert body (not required).

## 2) Objective and Business Context

The Pons lane needs durable, chain-aware memory of **creators**, **first buyers**, and **our trade
outcomes** so Telegram alerts (`12`) can show prior launches, creator exit %, and realized PnL
without blocking FCFS fire or dump. Bags uses `creator_identities` + `get_known_tokens_for_wallet`;
Pump uses `pump_creator_launch_history` with a `chain_id` column. Pons is EVM on Robinhood
(`4663`) and requires its own **`pons_*`** tables — not a reuse of Solana-only Bags tables.

This prompt owns **identity registration**, **schema**, **store APIs**, **retention**, **Redis
optional mirror**, and **logging fanout**. It does **not** own message formatting. Every write
path must respect the series Hot-Path Latency Isolation contract: hot paths hand off minimal
durable facts only; enrichment joins happen in consumers.

**No Supabase:** Current DegenScope production build does not use Supabase for durable authority.
Do not add sync scaffolding.

## 3) Investigation Findings Matrix

| ID | Finding | Evidence | Production implication |
| --- | --- | --- | --- |
| `PONS-LEDGER-01` | Without `4663` in `normalize_chain_id`, EVM addresses fail validation or mis-route | `contracts/identity.py` chain registry | Register `robinhood`/`4663` before any ledger write |
| `PONS-LEDGER-02` | Creator history must be chain-aware like Pump, enriched like Bags prior launches | `pumpfun/repository.py`, Bags known_entities | `pons_creator_launches` keyed by `(chain_id, creator, token)` |
| `PONS-LEDGER-03` | First-N buyer census is soft analytics (N=15 from RARE spike) | `pons_rare_bundle_casestudy.json`, bundle profiler | `pons_first_buyers`; never on fire/dump path |
| `PONS-LEDGER-04` | Exit outcomes need PnL fields for Telegram (Bags auto-SELL gap) | `gainer_exit_repository.py`, manual sell formatter | `pons_trade_outcomes` with `realized_pct`, `roi_pct`, `exit_reason` |
| `PONS-LEDGER-05` | SQLite lock contention if network awaited under write lock | AGENTS.md, `PersistenceStore.transactional()` | Short transactions; centralized retry; no network in lock |
| `PONS-LAT-01` | Ledger I/O on hot path regresses FCFS | C8E2/V8 spike + AlertWorker pattern | Enqueue-only from trader/dump-watch; async workers consume |
| `PONS-LOG-01` | Pons must use component log + aggregate errors | `logging_config.py` fanout | Register `pons` in `_OPERATIONAL_COMPONENTS` |

## 4) Spike Reference Matrix (inlined facts)

| Area | Proven fact | Consumer |
| --- | --- | --- |
| Chain | `chain_id = 4663`; EVM checksum addresses | identity + all tables |
| First-N | N=15 default for soft buyer census | `pons_first_buyers`, bundle profiler |
| Creator exit | dump-watch observes creator sell → record `creator_exit_*` | `pons_creator_launches` update |
| Our exit | entry/exit tx, WETH in/out, ROI % | `pons_trade_outcomes` |
| Retention | creators 30d; outcomes 30d; first buyers 14d (owner) | `prune_pons_*` methods |

## 5) Codebase Anchors (Mandatory Claim Verification Gate — read before coding)

- `src/degenscope_v2/contracts/identity.py` — `normalize_chain_id`, address validation
- `src/degenscope_v2/persistence/schema.sql` — existing table patterns
- `src/degenscope_v2/persistence/store.py` — `transactional()`, `_execute_with_retry`,
  `prune_old_events`, `prune_market_snapshots`, `prune_pump_audit_tables` (retention pattern)
- `src/degenscope_v2/pons/repository.py` — **new** `PonsLedgerRepository` (Pons-owned history;
  do **not** overload `pumpfun/repository.py` — downstream reads Pons history only via this module
  or `PersistenceStore` Pons methods)
- `src/degenscope_v2/persistence/gainer_exit_repository.py` — exit outcome persistence
- `src/degenscope_v2/persistence/redis_cache.py` — namespaced TTL keys, fail-open semantics
- `src/degenscope_v2/shared/logging_config.py` — `_OPERATIONAL_COMPONENTS`, `errors.log` sink
- `src/degenscope_v2/scopedex/chain_profiles.py` — `gmgn_url_template`, URL render helpers
- `src/degenscope_v2/persistence/maintenance_coordinator.py` — prune job registration pattern
- `src/degenscope_v2/monitoring/pons_listener.py`, `trading/pons_vault_trader.py`,
  `trading/pons_dump_watch.py` — event seams this prompt hooks (verify exist from `03`–`06`)
- `src/degenscope_v2/pons/ledger_bridge.py` — **interim** `EventBackedPonsLedger` (prompt ``05``);
  replace with `PonsLedgerRepository` in this prompt. Preserve replay helper semantics:
  `load_creator_summary_from_events` counts **only** `pons_token_launched` rows (not
  `pons_creator_exit` / `pons_trade_outcome_patch`); timestamps from `created_at` /
  payload `source_received_at`. Bundle profiler already emits `FirstBuyerRow` with
  `tip`, `gas_limit`, `buy_wei` — durable table must store them (not zero placeholders).
- `src/degenscope_v2/persistence/pons_exit_repository.py` — exit-engine tracking table
  (`pons_exit_tracking`, owned by ``05``); `register_tracking` returns persisted
  `tracking_id` after `ON CONFLICT` (do not return unsaved UUIDs).

## 6) Behavior Contract (Changes 1–10)

### Change 1: Register chain identity `robinhood` / `4663`

- **Current:** `normalize_chain_id` may not recognize Robinhood EVM.
- **Required:** Accept aliases `robinhood`, `rh`, `4663`; validate token/creator addresses as
  EVM hex (`0x` + 40 chars). **Live pattern:** add `robinhood` / `4663` to `_EVM_CHAIN_IDS` in
  `contracts/identity.py` so `normalize_token_address` accepts them; addresses normalize to
  **lowercase** (not EIP-55 checksum — match existing `base`/`bsc`/`ethereum` behavior).
  Reject invalid addresses fail-closed at ledger boundary.
- **Pattern reference:** existing chain entries in `contracts/identity.py`; ScopeDex multi-chain
  profiles.

### Change 2: Chain profile URLs (config)

- **Required:** Typed chain profile with:
  - Blockscout: `https://robinhoodchain.blockscout.com/address/{address}`
  - Pons launchpad (locked): `https://www.ponsfamily.com/launchpad/{address}`
  - GMGN RH (locked): `https://gmgn.ai/robinhood/token/{address}`
  - DexScreener RH (locked): `https://dexscreener.com/robinhood/{address}`
- **Pattern reference:** `scopedex/chain_profiles.py` `gmgn_url_template`, `render_gmgn_url`.

### Change 3: SQLite schema — `pons_creator_launches`

- **Required columns (minimum):**
  - PK / unique: `(chain_id, creator_address, token_address)`
  - `launched_at` (UTC ISO), `initial_buy_wei`, `restrictions_end_block`
  - `symbol`, `name`, `our_entry_tx` (nullable until fill)
  - `creator_exit_at`, `creator_exit_realized_pct` (nullable until observed)
  - `our_exit_realized_pct` (nullable until we exit)
  - `provenance_json` (source_ref, listener tx, etc. — repo-relative paths only)
- **Indexes:** `(chain_id, creator_address, launched_at DESC)` for prior-launch queries.
- **Pattern reference:** Bags prior-launches enrichment shape (display only); **Pons history is
  authoritative in `pons_creator_launches`**, not Pump tables.

### Change 4: SQLite schema — `pons_first_buyers`

- **Required columns:**
  - Unique: `(chain_id, token_address, buyer_rank)`
  - `buyer_address`, `buy_wei`, `observed_at`
  - `tip`, `gas_limit` (soft bundle fingerprint from profiler)
- **Default N:** 15 ranks per token (configurable `pons.ledger.first_buyer_limit`).
- **Pattern reference:** Bags `token_recipients` first_buyer roles; bundle profiler output.

### Change 5: SQLite schema — `pons_trade_outcomes`

- **Required columns:**
  - `chain_id`, `token_address`, `entry_tx`, `exit_tx` (exit nullable until closed)
  - `weth_in`, `token_got`, `weth_out` (wei integers or decimal text — match store convention)
  - `realized_pct`, `roi_pct`, `exit_reason` enum text:
    `dump_watch` | `bundled_tp` | `organic` | `operator_sell` | `dry_run` | …
  - `created_at`, `closed_at`
- **Pattern reference:** `gainer_exit_repository.py`; manual sell PnL fields in formatter inputs.

### Change 5b: SQLite schema — `pons_operator_holds` (durable hold flags)

- **Required columns (minimum):**
  - PK / unique: `(chain_id, token_address)`
  - `held_by_chat_id` (operator audit), `held_at` (UTC ISO)
  - `expires_at` (UTC ISO; nullable when cleared)
  - `source_callback_query_id` (idempotency / audit)
  - `active` (bool; `1` while hold suppresses automated exits)
- **Indexes:** `(chain_id, active, expires_at)` for consumer sweep.
- **Owner:** schema + store CRUD in this prompt; hold **semantics** (skip dump-watch/organic exits,
  timeout, alerts) owned by prompt `13`.
- **Pattern reference:** durable operator state like `manual_trade_callbacks`; not in-memory-only.

### Change 6: Store / repository APIs (PersistenceStore-injected only)

- **Required module:** `src/degenscope_v2/pons/repository.py` — `PonsLedgerRepository` wrapping
  store methods below. **Do not** route Pons history through `pumpfun/repository.py`; Pump tables
  are a reference shape only.
- **Required methods (names may match repo convention but contracts are fixed):**
  - `upsert_pons_creator_launch(...)` — idempotent on `(chain_id, creator, token)`
  - `list_pons_creator_launches(creator, *, chain_id, limit=10)` — newest first
  - `get_pons_creator_summary(creator, *, chain_id)` — compact dict for tier/alert reads:
    `launch_count`, `last_launch_at`, `last_exit_pct`, `prior_launches` (bounded list)
  - `list_pons_first_buyers(token, *, chain_id, limit=15)` — for alert enrichment reads
  - `upsert_pons_first_buyers(token, rows: list[FirstBuyerRow])` — batch in one transaction
  - `mark_pons_creator_exit(token, creator, *, exit_at, realized_pct)`
  - `record_pons_trade_outcome(...)` — entry on fill; patch exit fields on dump
  - `get_pons_trade_outcome(token, chain_id)` — for alert enrichment
  - `upsert_pons_operator_hold(token, *, chain_id, held_by_chat_id, expires_at, ...)` /
    `clear_pons_operator_hold(...)` / `is_pons_token_held(token, *, chain_id)` — durable holds
- **Access discipline:**
  - Multi-statement mutations use `PersistenceStore.transactional()` + `BEGIN IMMEDIATE`
  - Keep transactions **short** — no `await` of HTTP/RPC/Telegram inside the lock
  - Use centralized `_execute_with_retry` for transient SQLITE_BUSY
  - **No ad-hoc `aiosqlite` connections** from Pons modules
- **Pattern reference:** `persistence/store.py`; AGENTS.md SQLite section.

### Change 7: Redis optional TTL mirror + creator summary pre-cache (fail-open)

- **Required:** Single namespaced key pattern only:
  `pons:creator:{chain_id}:{creator_address}:summary` with TTL (default 300s, configurable).
- **Payload:** compact JSON mirroring `get_pons_creator_summary`: `launch_count`, `last_launch_at`,
  `last_exit_pct`, optional truncated `prior_launches` — **versioned** if schema evolves.
- **Warm path:** on every successful `upsert_pons_creator_launch` / `mark_pons_creator_exit`
  (async, off hot path), refresh the Redis mirror **after** SQLite commit.
- **Read path:** `get_pons_creator_summary` tries Redis first; on miss/stale/unavailable reads
  SQLite and optionally backfills Redis (fail-open).
- **Consumer ownership:** prompt `05` tier classifier and prompt `12` formatters call
  `get_pons_creator_summary` only — **never** block fire/dump on cache/ledger joins (`PONS-LAT-01`).
- **Semantics:** SQLite write succeeds even if Redis unavailable. Cache miss → read SQLite.
  Never treat empty Redis as authoritative success.
- **Pattern reference:** `persistence/redis_cache.py`; AGENTS.md Redis section.

### Change 8: Retention and pruning (locked windows)

| Table | Retention | Rationale |
| --- | --- | --- |
| `pons_creator_launches` | **30 days** | Owner; align with `prune_old_events` class |
| `pons_trade_outcomes` | **30 days** | Trade audit parity |
| `pons_first_buyers` | **14 days** | Ephemeral census; align with market-snapshot-style retention |
| `pons_operator_holds` | until `expires_at` or explicit clear | Operator override; prune expired inactive rows |

- **Required:** Implement `prune_pons_ledger_tables(*, retention_days_by_table)` or three
  dedicated methods following `prune_market_snapshots` / `prune_pump_audit_tables` pattern.
- Wire into **`PersistenceMaintenanceCoordinator`** (`persistence/maintenance_coordinator.py`)
  — register Pons prune families alongside pump/market-snapshot jobs on the **API process**
  coordinator (`degenscope-api`). **Do not** start a second coordinator in `degenscope-pons`
  until prompt `06` triage (2026-07-23): `bots/pons-sniper.yaml` sets
  `persistence.maintenance.enabled: false` because DegenScope lacks cross-process SQLite lease
  (Twitter-Fetcher `sqlite_startup_lock` is reference-only). Re-enable Pons-side maintenance only
  after exclusive lease + `prune_pons_*` land in this prompt.
- Typed config rollback flags: `pons.ledger.retention.creator_launches_days`, etc.
- **Pattern reference:** `maintenance_coordinator.py` + `store.py` `prune_*` family.

### Change 9: Writer call-site ownership (this prompt = schema/APIs only)

**This prompt delivers schema, `PonsLedgerRepository`, Redis mirror, and prune registration —
not hot-path orchestration.** Each producer owns **when** it schedules async writes:

| Event | Owning prompt | Store/repo call (async, enqueue-only from hot path) |
| --- | --- | --- |
| Listener accepts launch | `03` | `upsert_pons_creator_launch` via `create_task` / ledger queue |
| Vault fill confirmed | `04` + `06` orchestration | `record_pons_trade_outcome` (entry row) |
| Tier classification post-fill | `05` | **Read** `get_pons_creator_summary` only (no write) |
| Dump-watch creator rug | `05` | `mark_pons_creator_exit` + patch `pons_trade_outcomes` |
| Bundled TP / organic exit | `05` | patch `pons_trade_outcomes` with exit fields |
| Bundle profiler census | `05` | `upsert_pons_first_buyers` (post-fill soft path) |
| Operator hold set/clear | `13` | `upsert_pons_operator_hold` / `clear_pons_operator_hold` |

- **Invariant:** listener/trader/dump-watch coroutines **must not** `await` ledger I/O or
  formatter work on the fire/dump critical path (`PONS-LAT-01`).
- **Pattern reference:** soft bundle profiler off-path rule in `05`; AlertWorker enqueue in `06`.

### Change 10: Component logging (`PONS-LOG-01`)

- **Required:** Add `"pons"` to `_OPERATIONAL_COMPONENTS` in `logging_config.py`.
- **Fanout rule (live code):** `_resolve_component_name` maps logger prefix
  `degenscope_v2.<component>.*` to the first matching operational component. Therefore:
  - Code under `degenscope_v2.pons.*` → `pons.log` automatically once `"pons"` is registered.
  - Code under `monitoring/pons_listener.py` or `trading/pons_*.py` → **`monitoring.log` /
    `trading.log`** unless loggers emit `component="pons"` or modules move under `degenscope_v2.pons`.
  - **Production contract:** Pons hot-path modules SHOULD log under `degenscope_v2.pons.*` namespace
    **or** pass `component="pons"` on structlog events so operator tail gets one `pons.log`.
- Isolated Pons process (`06` runtime) must call `setup_logging(..., component_log_dir=...,
  error_log_file=...)` so ERROR/CRITICAL also land in aggregate `errors.log`.
- Emit stable events: `pons_creator_launch_upserted`, `pons_first_buyers_persisted`,
  `pons_trade_outcome_recorded`, `pons_ledger_pruned`, `pons_redis_mirror_warm_failed` (fail-open).
- **Pattern reference:** `logging_config.py` `_init_component_file_loggers`.

## 7) Hot-Path Latency Isolation (verbatim contract)

Embed in implementation and tests:

1. Enqueue-only from hot paths — no formatter, no Telegram, no ledger joins on fire/dump coroutine.
2. AlertWorker / ledger workers consume asynchronously.
3. Ledger writes scheduled after fire; never hold buy nonce lock or dump broadcast wait.
4. Fail-open secondary (log to `pons.log` + `errors.log`); fail-closed trading.
5. No network under `PersistenceStore.transactional()`.
6. Finding `PONS-LAT-01` = series FAIL if hot path awaits ledger enrichment.

## 8) Input / Output Contracts

### Inputs

- `TokenLaunched` metadata: token, creator, initial_buy_wei, restrictions_end_block, symbol, name
- Fill event: entry_tx, weth_in, token_got, hot-path metrics (for correlation only)
- Exit event: exit_tx, weth_out, realized_pct, roi_pct, exit_reason
- Profiler rows: first N buyers with tip/gas_limit

### Outputs

- Durable SQLite rows in three tables
- Optional Redis mirror (fail-open)
- Structured logs; prune counts on maintenance tick

### External dependencies

- Single `PersistenceStore` owner per process
- Optional `RedisCache` wrapper — not required for correctness

## 9) Integration and Configuration Considerations

- **No Supabase** — do not add client, env keys, or sync workers.
- **No pool address** in ledger keys or alert contracts (not required for operator UX).
- Provenance fields (`source_path`, `source_ref`) must be repo-relative strings.
- Chain id always `4663` for Pons lane — do not leak into Solana helpers.
- Prune jobs must not run exclusive maintenance concurrently with uncoordinated schema migrations
  (follow AGENTS.md maintenance discipline).

## 10) Implementation Rules

1. Absolute `degenscope_v2.*` imports; strict typing; Pydantic v2 config; `structlog` event names.
2. `@dataclass(frozen=True, slots=True)` for row/value contracts passed across modules.
3. Reuse existing prune/maintenance scheduler — no second SQLite owner.
4. Tests must prove trader/dump-watch modules do **not** import ledger repo formatters or call
   blocking enrichment on the critical path.
5. Follow AGENTS.md task completion verification gate.

### Ten hot-path invariants (verbatim — never violate)

1. Never compare `eth_blockNumber` (L2) to `unlock_arg` (L1).
2. Never `estimate_gas` on buy hot path — fixed `PONS_LANDING_BUY_GAS=350000`.
3. Never parallel multi-nonce buys — one in-flight buy until fill or deadline.
4. Never gate buy on logo/socials/`getTx` — hard reject dev buy only before fire.
5. Never tip-auction — RH FCFS; `tip=0`.
6. Never SwapRouter buy when vault env set — vault snipe/dump only.
7. Always dump-watch: `Approval`(any spender) + `Transfer`-from-creator → `vault.dump`.
8. Always presign buy before unlock wait; fire immediately on `l1_tick_gate`.
9. Always structured metrics: `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`, `rank`.
10. Competitive success = contested launch with `fill_minus_gate_open_l2 ≤ 2` — not quiet rank #1.

## 11) Acceptance Criteria and Verification Plan

### Acceptance criteria

1. `normalize_chain_id("robinhood")` and `normalize_chain_id("4663")` resolve consistently; EVM
   checksum validation accepts/rejects correctly.
2. All **four** tables exist after migration (`pons_creator_launches`, `pons_first_buyers`,
   `pons_trade_outcomes`, `pons_operator_holds`); store/repo methods round-trip in tests.
3. `get_pons_creator_summary` returns compact creator history for tier reads; Redis mirror optional.
4. `list_pons_creator_launches` returns prior launches ordered by `launched_at DESC`.
5. Prune methods delete rows older than configured retention; zero/negative retention rejected.
6. Redis mirror: write-through optional; outage does not fail SQLite upsert.
7. `"pons"` in `_OPERATIONAL_COMPONENTS`; test or doc proves fanout path.
8. Static test/grep: `pons_vault_trader.py` / `pons_dump_watch.py` do not `await` ledger repo
   enrichment on hot path (finding `PONS-LAT-01` guard).
9. No Supabase imports or config keys added.
10. No imports of `pumpfun/repository` from Pons modules for history reads/writes.

### Verification plan

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/test_pons_identity.py tests/test_pons_ledger.py tests/test_pons_ledger_prune.py -q
rg -n "supabase|Supabase" src/degenscope_v2/pons src/degenscope_v2/persistence && echo "FAIL: Supabase in Pons ledger" || echo "OK: no Supabase"
rg -n '"pons"' src/degenscope_v2/shared/logging_config.py
rg -n "aiosqlite|sqlite3.connect" src/degenscope_v2/pons src/degenscope_v2/trading/pons_*.py && echo "REVIEW: ad-hoc SQLite" || echo "OK: PersistenceStore-owned"
```

## 12) Rollback and Deliverables

### Rollback

- Config flags: `pons.ledger.enabled`, per-table retention days, Redis mirror TTL (disable mirror
  by TTL=0 or `redis_mirror_enabled=false`).
- Schema migrations remain backward-compatible; prune can be disabled via retention_days=-1 guard
  (must fail closed if misconfigured — follow existing prune patterns).

### Deliverables

1. Identity registration + chain profile config (GMGN + DexScreener + Blockscout + Pons URLs locked).
2. Schema + `PonsLedgerRepository` + store methods + prune wiring.
3. Writer call-site ownership table (§Change 9) for `03`–`05`/`13` consumers.
4. Logging component registration.
5. Focused tests + `03_discrepancy_log.md` entry for prompt `11`.
6. Completion chat: traceability table, verification summary. Then `09` before `12`.

## 13) Mandatory Claim Verification Gate

Before writing production code, confirm against live code:

1. Re-read Findings Matrix and Hot-Path Latency Isolation in `00_series_overview.md`.
2. Open `contracts/identity.py` — confirm how other EVM chains register; plan `4663` entry.
3. Open `persistence/store.py` — confirm `transactional()`, retry, and an existing `prune_*`
   method to mirror.
4. Confirm `pons/repository.py` is the Pons-owned history module — use `gainer_exit_repository.py`
   and Bags prior-launches enrichment as **shape references only**, not PumpFun tables.
5. Confirm `logging_config.py` `_OPERATIONAL_COMPONENTS` set and `setup_logging` parameters.
6. Confirm listener/trader/dump-watch modules from `03`–`06` expose events downstream prompts hook.
7. Flag discrepancies in `03_discrepancy_log.md` **before** implementing.

Every statement here is verifiable against the current repository. Treat unverified assumptions
as blockers, not implementation licenses.
