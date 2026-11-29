# ScopeDex Enrich Concurrency, Hot/Cold Lanes, and Storage Scaling

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_14`
- **Priority:** P0
- **Task type:** implementation (architectural; multi-phase within one bounded delivery)
- **Finding coverage:** SOAK-F-ENRICH-LAG (panda BSC four.meme gainer alert latency), extends `09a`, `10d`, `10e`, `04a`, `08a`, `08b`, `07c`, `07d`, `03a`
- **Depends on:** accepted `10e` primary gate contract; `10d` lineage gating; `08b` Argus enqueue contract; `04a` SQLite authority / Redis acceleration rules; `AGENTS.md` and `CLAUDE.md`
- **Primary output:** ScopeDex path capable of sustaining approximately twenty times current enrich throughput with sub-minute hot-lane latency for `argus_gainers` primary alerts, without weakening SQLite durable authority or promoting Redis to sole truth
- **Allowed production change:** `src/degenscope_v2/scopedex/` (worker, queue, client integration seams), `src/degenscope_v2/core/config.py`, `config/config.yaml`, `config/scopedex/presets.yaml`, `src/degenscope_v2/persistence/` bounded extensions (write sink, optional Redis mirror helpers), `src/degenscope_v2/shared/` telemetry patterns, focused tests, sanitized spike scripts under `playground/tests/` and machine-readable fixtures under `playground/out/scopedex_enrich_scaling/`
- **Reference-only (not runtime dependencies):** `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/services/customer_runtime_store.py` for versioned Redis mirror and atomic coordination patterns

## Prior Investigation Summary (do not re-derive from scratch)

The following conclusions were reached during a focused forensic investigation of missed early alert delivery for BSC four.meme token `0x8B2D68b507411C7c97785D57983502CbFd664444` (pair `0x7434bAD17aDD02FDd02829a0D11e93d8fc4573e5`, preset `bsc_fourmeme_gainers_m5`) on 2026-07-06. The implementing agent must treat this section as authoritative context and verify each row against live code and available SQLite evidence before building.

### Incident timeline (UTC, from `market_snapshots` and `token_events`)

| Event | Timestamp | Detail |
| --- | --- | --- |
| First WS discovery recorded (`observed_at`) | 15:57:33 | m5 approximately negative when HTTP enrich eventually ran |
| Second WS discovery (`observed_at`) | 16:03:42 | m5 +27.49% when HTTP enrich eventually ran |
| First enrich completion (`received_at`) | 16:14:23 | Gate failure on negative m5 from first discovery target |
| Alert-path enrich completion (`received_at`) | 16:26:47 | m5 +27.49%; `alert_queued` same second |
| Telegram delivery | 16:26:54–56 | Alert worker lag acceptable relative to enrich lag |

### Root-cause conclusion (investigation-verified)

The alert did not fail because of Argus delivery budget cap, primary materiality gate suppression, snapshot cache TTL alone, or momentum stall at send time. Gate evaluation and `alert_queued` emission occurred only when the single enrich consumer finally processed the target. `observed_at` on `market_snapshots` is copied from the discovery target (`ScopeDexEnrichTarget.observed_at`); `received_at` is wall-clock at HTTP persistence. A large `observed_at` versus `received_at` gap therefore measures queue backlog, not gate delay.

### Systemic soak metrics (local `data/degenscope.db`, 2026-07-06 15:00–17:00 UTC window)

| Metric | Value | Status |
| --- | --- | --- |
| Enabled ScopeDex presets | 15 total; 6 with `role: argus_gainers` in `config/scopedex/presets.yaml` | repo-verified |
| Enrich throughput (all presets) | 2,882 `market_snapshots` in 2 hours (~24/min, ~0.4/sec) | repo-verified |
| `bsc_fourmeme_gainers_m5` queue lag | median 16.4 min; mean 17.1 min; max 27.4 min; 67% of samples > 15 min (269 samples) | repo-verified |
| `bsc_fourmeme_on_curve` queue lag | mean ~3.8 min (same window) | repo-verified |
| Argus `SCOPE_ALERT` budget pressure in incident window | ~10 scopedex alerts in prior 15 min vs cap 16 per 900 s | repo-verified (not binding) |
| Panda liquidity at alert | ~$57k — WS `filters[liquidity][min]=25000` was not the binding filter for this token | repo-verified |
| SQLite DB size (local checkout) | ~1.5 GB | repo-verified |
| `evidence_records` vs `market_snapshots` | ~115,847 vs ~6,810 rows (~17×) | repo-verified |
| `source_decision_traces` vs `market_snapshots` | ~138,247 vs ~6,810 rows | repo-verified |
| Forensic writes per enrich (30 min sample) | ~16.8 `evidence_records` and heavy trace volume per snapshot on hot path | repo-verified |
| Provider scopedex HTTP admission budget | 120 requests per 60 s rolling window per route family in `config/config.yaml` | repo-verified (internal cap, not DexScreener-imposed) |

### Ruled-out hypotheses (for this incident class)

| Hypothesis | Verdict |
| --- | --- |
| Argus per-window delivery cap | Not binding in incident window |
| Missing “alert on first gate pass” latch | Misdiagnosed; alert fired immediately on first successful gate evaluation |
| `request_reuse_ttl_seconds` cache alone | Not causal when enrich had not yet run |
| Stale momentum at Telegram send | Secondary; entry window lost in enrich queue wait |
| Liquidity ≥ $25k WS filter for panda | Not binding; operator still wants $10k alignment for four.meme seed LP |

## Investigation Findings Matrix (architecture)

| ID | Finding | Evidence anchor | Status |
| --- | --- | --- | --- |
| ARCH-01 | Single enrich consumer | `ScopeDexWorker.start` creates one `_enrich_loop` task; `_handle_enrich_target` runs sequentially | repo-verified |
| ARCH-02 | Discovery fans in faster than enrich drains | Fifteen `_discover_loop` tasks enqueue to one `ScopeDexCandidateQueue`; gainers presets use `ws_page_depth: 3` and enqueue every `candidate_key` from merged WS pages | repo-verified |
| ARCH-03 | Priority inversion starves gainers | `_enqueue_observation` assigns priority 0 to `launchpad_discovery`, 1 to `argus_gainers` in `scopedex/worker.py` | repo-verified |
| ARCH-04 | Monolithic enrich unit blocks alert path | `_handle_enrich_target` chains cache load, ProviderBudget admit, HTTP fetch, holders fetch, lineage classification, venue/lineage gates, `_record_enrichment`, `_record_requalification`, optional prune before returning | repo-verified |
| ARCH-05 | Sequential HTTP then holders | `ScopeDexClient.fetch_market_snapshot` awaits token/pair HTTP then `_enrich_holders` | repo-verified |
| ARCH-06 | Synchronous forensic persistence on hot path | `_record_enrichment` calls `record_provider_event` (transactional) and `upsert_market_snapshot`; lineage and requalification append evidence and traces | repo-verified |
| ARCH-07 | In-memory queue bounded at 512 | `ScopeDexCandidateQueue` uses `asyncio.PriorityQueue(maxsize=512)` with TTL dedupe keyed by `target.dedupe_key` | repo-verified |
| ARCH-08 | Twenty× throughput gap | ~0.4 enrichments/sec observed vs ~8/sec implied at 20× (~480/min) | inferred from soak counts; needs spike confirmation under controlled load |
| ARCH-09 | SQLite write amplification | `PersistenceStore.transactional` serializes some writes via `asyncio.Lock`; single long-lived connection per `AGENTS.md` | repo-verified |
| ARCH-10 | Existing off-hot-path telemetry pattern | `MeasurementTelemetrySink` in `shared/measurement_telemetry.py` single-worker queue for measurement writes | repo-verified |
| ARCH-11 | ProviderBudget Redis coordination | `ProviderCapabilityRegistry.admit` with `shared_coordination_enabled` in config | repo-verified |
| ARCH-12 | Alert worker secondary lag | `AlertWorker._run_loop` polls batches sequentially; panda Telegram ~9 s after `alert_queued` | repo-verified |
| ARCH-13 | Rate-limited lanes must stay bounded | `GeckoTerminalRuntime` single task; `TwitterSearchWorker` semaphore from `max_concurrent_requests`; `BagsCanonicalBridge` enforces `worker_concurrency: 1` | repo-verified |

## Objective and Business Context

Operators require ScopeDex — especially DexScreener-backed `argus_gainers` presets — to deliver `primary_alert` signals within seconds of a token meeting movement and age gates, not after multi-minute queue delays. Current architecture sustains roughly twenty-four enrichments per minute across all presets while discovery loops enqueue hundreds of candidates per minute. At projected twenty-fold growth, the serial enrich loop and synchronous forensic write chain will fail without structural change.

This prompt proposes a **lane-based, concurrent worker topology** with **hot/cold path separation**, **discovery admission control**, **async forensic persistence**, and optional **Redis runtime mirrors** — anchored to patterns already present in DegenScope (`MeasurementTelemetrySink`, `ProviderCapabilityRegistry`, `AlertWorker` priority lanes, `TradingCoordinator` Redis fanout with SQLite fallback). Proposals below require deeper investigation and spike proof before each behavior is accepted as implemented.

Business outcomes:

- Hot lane: `argus_gainers` (and other operator-critical alert roles as verified in config) should target p95 queue lag under five seconds under representative soak load after implementation.
- Cold lane: holders, lineage, requalification, OG pump side paths, and full audit trail remain correct but must not block hot alert emission.
- Storage: SQLite remains durable authority; Redis accelerates optional runtime reads and coordination only.
- DexScreener HTTP and WS paths may scale aggressively subject to internal ProviderBudget caps tuned with worker pool size.
- GeckoTerminal and Twitter Fetcher paths remain rate-bounded per existing config; do not parallelize them as part of this prompt.

## Codebase Anchors

- `AGENTS.md`, `CLAUDE.md`, `pyproject.toml`
- `src/degenscope_v2/scopedex/worker.py` — `ScopeDexWorker`, `_discover_loop`, `_enqueue_observation`, `_enrich_loop`, `_handle_enrich_target`, `_record_enrichment`, `_record_requalification`, `_classify_and_record_lineage`, `_queue_argus_ravn_response`
- `src/degenscope_v2/scopedex/queue.py` — `ScopeDexCandidateQueue`
- `src/degenscope_v2/scopedex/client.py` — `discover_preset`, `fetch_market_snapshot`, `_enrich_holders`
- `src/degenscope_v2/scopedex/models.py` — `ScopeDexEnrichTarget`, `ScopeDexPreset`, dedupe key contract
- `src/degenscope_v2/social/argus_ravn_response.py` — `evaluate_primary_alert_materiality_gate`, `plan_argus_ravn_social_market_response`
- `src/degenscope_v2/alerting/argus_delivery.py` — budget admission for Argus triggers
- `src/degenscope_v2/alerting/worker.py` — `AlertWorker`, priority lanes, backlog health
- `src/degenscope_v2/core/config.py` — `ScopeDexConfig`
- `config/config.yaml` — `scopedex`, `provider_registry` scopedex route budgets
- `config/scopedex/presets.yaml` — preset roles, WS URLs, `bsc_fourmeme_gainers_m5` liquidity filter
- `src/degenscope_v2/persistence/store.py` — `PersistenceStore`, `record_provider_event`, `upsert_market_snapshot`, `transactional`
- `src/degenscope_v2/persistence/redis_cache.py` — `RedisCache`
- `src/degenscope_v2/contracts/provider.py` — `ProviderCapabilityRegistry`, `ProviderBudgetRequest`
- `src/degenscope_v2/shared/measurement_telemetry.py` — `MeasurementTelemetrySink`
- `src/degenscope_v2/web/main.py` — ScopeDex worker lifecycle registration
- `Resources/prompts/production_integrity_remediation/04a_redis_sqlite_hot_path_optimization_from_soak.md`
- `Resources/prompts/production_integrity_remediation/09a_redis_sqlite_hot_path_and_coordinator_fanout_pressure.md`
- `Resources/prompts/production_integrity_remediation/10d_launchpad_lineage_gating_registry_and_enrichment_line.md`
- `Resources/prompts/production_integrity_remediation/10e_argus_primary_gates_delivery_mix_and_budgets.md`
- `Resources/prompts/production_integrity_remediation/08b_argus_ravn_scope_alert_delivery_and_cross_chain_enqueue_contract.md`
- `Resources/prompts/production_integrity_remediation/07c_alert_delivery_priority_lanes_for_execution_and_position_events.md`
- `Resources/prompts/production_integrity_remediation/07d_alert_worker_failure_forensics_and_backlog_health_contract.md`
- `Resources-tracked/production_soak_audit.md` — ongoing soak audit context
- `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/services/customer_runtime_store.py` — reference-only Redis mirror patterns

## Scope Contract

### In Scope

- Phase 0 observability for enrich queue lag, lane depth, stage timings, and drop counters
- Proposed lane-based enrich worker pools with per-route in-flight limits coordinated through existing ProviderBudget admission
- Proposed hot/cold split of `_handle_enrich_target` so primary alert gate evaluation and `alert_queued` emission are not blocked by holders, lineage, requalification, or full forensic persistence
- Proposed discovery admission control so not every WS candidate per cycle enters the same queue
- Proposed priority or queue separation correcting gainers starvation behind `launchpad_discovery`
- Proposed `ForensicWriteSink` or equivalent extending the `MeasurementTelemetrySink` pattern for evidence, traces, and non-critical provider event writes
- Proposed optional Redis runtime mirror for latest snapshot per candidate subject (read acceleration only)
- Config schema extensions in `ScopeDexConfig` for worker counts, lane limits, admission caps, and budget scale-up proposals
- Operator-requested preset change: investigate lowering `filters[liquidity][min]` from 25000 to 10000 for `bsc_fourmeme_gainers_m5` in `config/scopedex/presets.yaml` and any aligned materiality floors in config if present
- Focused tests and bounded spike scripts reproducing queue lag metrics
- Forensic artifact bundle in task completion chat per `AGENTS.md` (not markdown under `playground/out/`)

### Out of Scope

- GeckoTerminal parallelism beyond existing rate limits
- Twitter Fetcher concurrency beyond configured `max_concurrent_requests`
- Bags canonical bridge `worker_concurrency` change from 1
- Postgres migration or Redis as sole event authority
- Residential proxy / Cloudflare browser transport remediation (note only if worker blocked at startup)
- Remote production deploy unless explicitly authorized separately
- Rewriting accepted `10e` gate thresholds without operator approval

### Non-Goals

- Do not add a second enrich loop as a permanent band-aid without lane contracts and metrics
- Do not disable `launchpad_discovery` presets to fix gainers lag
- Do not copy TwitterFetcher package layout, import namespace, or timeout values as DegenScope rules
- Do not increase SQLite `busy_timeout` locally without DegenScope soak evidence per `AGENTS.md`
- Do not skip durable `alert_queued` / `token_events` writes on the hot path without an explicit documented contract

## Behavior Contracts (proposals — investigate before implementing)

Each item states current behavior, proposed required behavior, contracts, integration points, and **Pattern reference**. The implementing agent must confirm current behavior in live modules before coding.

### 1. Phase 0 — Enrich lag and lane observability

**Current behavior:** `scopedex_queue_depth` gauge exists per preset in `_discover_loop`; no first-class metric for `received_at minus observed_at` lag or per-stage enrich duration.

**Proposed required behavior:** Emit structured low-cardinality metrics and logs for queue lag milliseconds, lane identifier, enrich stage timings (cache hit, budget deny, HTTP, holders, lineage, record, alert enqueue), and queue drops when admission rejects or queue is full.

**Input/output contract:** Input is `ScopeDexEnrichTarget` at dequeue and completion; output is runtime metrics and optional latency samples compatible with existing `runtime_metrics` and `MeasurementTelemetrySink` if used.

**Integration points:** `scopedex/worker.py`, `shared/runtime_metrics.py`, optional `measurement_telemetry.py`.

**Pattern reference:** `07d` alert worker backlog health and lag metrics; `MeasurementTelemetrySink` non-blocking measurement pattern.

### 2. Lane topology and concurrent enrich workers

**Current behavior:** One `_enrich_loop` consumer dequeues from one `ScopeDexCandidateQueue`.

**Proposed required behavior:** Introduce named lanes (minimum proposal: `hot_alert` for `argus_gainers` and other roles verified as alert-critical; `warm_enrich` for remaining enrich work; optional `cold_forensic` consumer for batched writes). Each lane runs N asyncio worker tasks sharing a per-route-family `asyncio.Semaphore` or equivalent in-flight gate. Workers must call existing `ProviderCapabilityRegistry.admit` before HTTP enrichment. Investigate whether lanes share one queue with priority metadata or use separate queue instances.

**Input/output contract:** Input is `ScopeDexEnrichTarget` with lane assignment at enqueue; output is enrich result status string consistent with current `_handle_enrich_target` return semantics where applicable.

**Integration points:** `scopedex/worker.py`, `scopedex/queue.py`, `ScopeDexConfig`, `web/main.py` lifecycle.

**Pattern reference:** `TwitterSearchWorker` bounded concurrency via `asyncio.Semaphore` and `max_concurrent_requests`; `PumpEnrichmentRuntime` sampler plus consumer queue topology; `monitoring/rpc_client.py` shared semaphore for in-flight RPC.

### 3. Hot/cold enrich path split

**Current behavior:** `_handle_enrich_target` performs holders fetch, `_classify_and_record_lineage`, venue and lineage gates, `_record_enrichment` (including primary gate and `_queue_argus_ravn_response`), and `_record_requalification` in one await chain for cache-miss path.

**Proposed required behavior:** Hot path must be able to evaluate `evaluate_primary_alert_materiality_gate` and enqueue Argus response via existing `_queue_argus_ravn_response` contract without awaiting holders, full lineage persistence, or requalification. Cold path schedules or continues those steps asynchronously. Investigate whether WS discovery payload fields suffice for provisional snapshot on hot path or whether a single DexScreener HTTP fetch remains required per `10e` gate contract. Cache-hit path must be re-audited: current path calls `_record_enrichment` on cache hit for `argus_gainers` but skips `_record_requalification` — hot/cold design must preserve or intentionally amend that contract with tests.

**Input/output contract:** Input is target plus optional cached or HTTP snapshot; hot output is `alert_queued` when gate passes; cold output is durable lineage, holders-enriched snapshot, requalification decision, and forensic rows eventual.

**Integration points:** `scopedex/worker.py`, `scopedex/client.py`, `social/argus_ravn_response.py`, `alerting/argus_delivery.py`.

**Pattern reference:** `10e` primary gate functions; `08b` Argus enqueue contract; `EnrichmentWorker._enrich_token` staged pipeline with parallel middle stage (reference for staging, not for ScopeDex logic copy).

### 4. Discovery admission control

**Current behavior:** `_enqueue_observation` enqueues every key in `observation.candidate_keys` subject to TTL dedupe.

**Proposed required behavior:** Investigate rank-aware admission: enqueue top-K candidates per WS page to hot lane and top-N per preset cycle to warm lane; defer or drop remainder until next discovery cycle. Must preserve preset contracts in `presets.yaml` and not break `launchpad_discovery` graduated alerting if those roles depend on broad enqueue.

**Input/output contract:** Input is `ScopeDexDiscoveryObservation` and preset metadata; output is bounded enqueue count per cycle with explicit drop metric.

**Integration points:** `_enqueue_observation`, `ScopeDexClient.discover_preset` page snapshot metadata (`page_snapshots` in observation payload).

**Pattern reference:** `GeckoTerminalRuntime` bounded `candidate_limit_per_network` and `max_token_info_per_cycle`; ProviderBudget `max_requests` rolling windows.

### 5. Queue priority and gainers starvation

**Current behavior:** `launchpad_discovery` priority 0, `argus_gainers` priority 1 in `_enqueue_observation`.

**Proposed required behavior:** Investigate inverting priorities or isolating queues so `bsc_fourmeme_gainers_m5` class presets are not systematically behind on-curve discovery (soak showed ~3.8 min mean lag for on-curve vs ~17 min for gainers). Any change must be justified with before/after lag spike.

**Input/output contract:** Input is preset `role`; output is stable priority or lane mapping documented in config.

**Integration points:** `scopedex/queue.py` `_QueuedTarget` ordering, preset `role` field.

**Pattern reference:** `AlertWorker` execution-critical lane cursor ahead of main `alert_queued` lane (`07c`).

### 6. ProviderBudget scale-up with worker pool

**Current behavior:** `scopedex_http_token`, `scopedex_http_pair`, and `scopedex_http_search` each allow 120 requests per 60 s rolling window in `config/config.yaml`.

**Proposed required behavior:** Investigate raising internal admission caps proportionally to configured hot plus warm worker in-flight limits so workers are not artificially idle while queue grows. Admission must remain enforced through `ProviderCapabilityRegistry.admit`; do not bypass budget on hot path.

**Input/output contract:** Input is `ProviderBudgetRequest`; output remains `allow`, `reject`, `cooldown`, or documented equivalents.

**Integration points:** `contracts/provider.py`, `config/config.yaml` provider_registry section, `scopedex/worker.py` budget calls.

**Pattern reference:** existing scopedex budget evidence records; `04a` non-goal of removing budget coordination.

### 7. Forensic write sink (cold persistence)

**Current behavior:** `record_provider_event`, `append_evidence_record`, `record_source_decision_trace`, requalification persistence, and related calls run on enrich hot await chain.

**Proposed required behavior:** Investigate a bounded async sink modeled on `MeasurementTelemetrySink` that batches forensic writes off the hot path while preserving SQLite as authority and failure visibility. Hot path must still durably emit operator-critical events (`alert_queued` via existing store append paths used by `_queue_argus_ravn_response`). Define retry, drop, and backpressure behavior when sink queue is full.

**Input/output contract:** Input is forensic write intents; output is eventual SQLite rows or explicit degraded metric — never silent success for required audit rows without documented contract.

**Integration points:** `persistence/store.py`, `shared/measurement_telemetry.py`, `scopedex/worker.py`.

**Pattern reference:** `MeasurementTelemetrySink` single-worker queue; `04a` and `09a` SQLite authority rules; Twitter-Fetcher `customer_runtime_store.py` reference-only batching and idempotency ideas.

### 8. Redis runtime mirror for latest snapshot (optional phase)

**Current behavior:** `_load_cached_snapshot` reads SQLite; cache hit path avoids HTTP but still runs lineage and gating work.

**Proposed required behavior:** Investigate TTL-backed Redis hash or string mirror for latest market snapshot per `(chain_id, candidate_key)` with version and UTC timestamp; reads fail open to SQLite on Redis outage. Mirror must not override durable SQLite truth on conflict.

**Input/output contract:** Input is subject key; output is snapshot fields needed for gate evaluation or explicit cache miss.

**Integration points:** `RedisCache`, `persistence/store.py` `get_latest_market_snapshot_for_candidate`, `scopedex/worker.py` cache load.

**Pattern reference:** `04a` Redis optional acceleration; Twitter-Fetcher versioned mirror reference pattern in `AGENTS.md`; `ProviderCapabilityRegistry` Redis state writes.

### 9. HTTP and holders concurrency in `ScopeDexClient`

**Current behavior:** Single shared `httpx.AsyncClient` per `ScopeDexClient`; sequential HTTP then holders in `fetch_market_snapshot`.

**Proposed required behavior:** Investigate parallel holders fetch only on cold path; hot path may skip holders per contract item 3. If multiple workers share one client, verify httpx async client thread-safety and connection pool limits under expected in-flight count.

**Input/output contract:** Input is enrich target and browser session; output remains `MarketSnapshot` with existing field contract.

**Integration points:** `scopedex/client.py`, worker pool semaphore.

**Pattern reference:** existing `ScopeDexClient.close` lifecycle ownership in `ScopeDexWorker.stop`.

### 10. Preset liquidity floor for BSC four.meme gainers

**Current behavior:** `bsc_fourmeme_gainers_m5` WS URL includes `filters[liquidity][min]=25000` in `config/scopedex/presets.yaml`.

**Proposed required behavior:** Investigate lowering to 10000 to align with four.meme seed LP near pump.fun and bags economics; confirm no conflict with `scopedex.primary_alert_gate`, `og_pump_gate`, or `10e` materiality floors in `config/config.yaml`. Apply only where investigation confirms single source of truth for WS discovery filter.

**Input/output contract:** Input is preset WS URL; output is unchanged discovery client behavior except broader candidate admission at WS layer.

**Integration points:** `config/scopedex/presets.yaml`, `ScopeDexClient.discover_preset`.

**Pattern reference:** `10d` preset filter probe artifacts; operator feedback from panda investigation.

### 11. Storage retention and runtime bloat

**Current behavior:** `snapshot_retention_days: 14` in scopedex config; `_maybe_prune_snapshots` in worker; large `evidence_records` and `source_decision_traces` tables relative to snapshots.

**Proposed required behavior:** Investigate enforcing retention for forensic tables or moving high-volume trace writes to cold sink with batching; measure DB size trajectory under spike. Do not delete production data paths without retention contract.

**Input/output contract:** Input is age thresholds; output is pruned row counts as metrics.

**Integration points:** `scopedex/worker.py` prune hook, `persistence/sqlite.py` schema, store maintenance methods if any.

**Pattern reference:** `snapshot_retention_days` in `ScopeDexConfig`; `AGENTS.md` maintenance isolation rules.

### 12. Alert worker throughput (secondary)

**Current behavior:** Single `AlertWorker` loop processes Telegram sends sequentially within batches.

**Proposed required behavior:** Only if hot path fixes achieve sub-minute `alert_queued` lag and soak shows alert worker cursor lag becoming binding — investigate bounded concurrent Telegram send tasks respecting `TokenBucketLimiter`. Not required for panda class if enrich lag dominated.

**Input/output contract:** Input is `alert_queued` events; output is `alert_sent` with existing claim semantics.

**Integration points:** `alerting/worker.py`, `alerting/telegram_client.py`.

**Pattern reference:** `07c` priority lanes; `07d` backlog health contract.

## Configuration and Integration Considerations

- Extend `ScopeDexConfig` in `core/config.py` with validated Pydantic fields for lane worker counts, in-flight HTTP caps, admission top-K and top-N, forensic sink queue size, and feature flags for hot/cold split. Prefer `${ENV_VAR}` interpolation only where existing config already uses it.
- Register new lifecycle tasks in `web/main.py` consistent with `ScopeDexWorker.start` and `stop` cleanup; partial startup failure must close resources per `AGENTS.md`.
- Preserve `shared_coordination_enabled` ProviderBudget Redis behavior across processes if multiple workers admit concurrently.
- Ensure `queue.join` on shutdown remains bounded; investigate per-lane join semantics if multiple consumer tasks exist.
- Document interaction with `dexscreener_events_listener` and `deprecate_profile_orders_polling` flag affecting `force_refresh` in `_handle_enrich_target`.
- Copycat meta `resolve_og_runner_related_candidate_keys` call inside `_queue_argus_ravn_response` adds DB work before enqueue — investigate whether it belongs on hot path or cold path.

## Implementation Phasing (recommended order)

| Phase | Proposal items | Done when |
| --- | --- | --- |
| 0 | Item 1 | Lag and stage metrics visible in spike or soak replay |
| 1 | Items 2, 5, 6 | Multiple enrich workers draining hot lane; gainers lag p95 improved in spike |
| 2 | Items 3, 9 | `alert_queued` emit possible without cold path completion; tests prove gate contract |
| 3 | Item 4 | Discovery enqueue volume bounded; drop metrics stable |
| 4 | Item 7 | Forensic writes off hot await chain; no lost `alert_queued` durability |
| 5 | Item 8 | Optional Redis mirror measured read latency win |
| 6 | Item 10 | Preset liquidity change with probe evidence |
| 7 | Item 11 | Retention or batching evidence for DB growth |
| 8 | Item 12 | Only if alert worker lag proven binding post phase 2 |

## Acceptance Criteria

- Requirement traceability checklist in task completion chat mapping each proposal item to implementation, verification, and gaps per `AGENTS.md` Task completion verification gate
- Hot lane p95 `received_at minus observed_at` under five seconds for `bsc_fourmeme_gainers_m5` in bounded spike or replay fixture — or documented deferral with measured blocker
- `evaluate_primary_alert_materiality_gate` behavior unchanged unless explicitly approved; passing gate still enqueues via existing Argus contract
- SQLite remains durable authority; Redis outage degrades gracefully on optional acceleration paths
- No regression to `10d` lineage gate semantics for `launchpad_member` presets in tests
- `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` pass
- Focused `poetry run pytest` suites for scopedex worker, queue, config validators, and any new sink
- Forensic narrative in chat; machine-readable spike JSON only under `playground/out/scopedex_enrich_scaling/` if needed for automation

## Verification Plan

1. Re-run queue lag forensic against SQLite using spike script under `playground/tests/` (create or verify existing script) comparing `observed_at` and `received_at` on `market_snapshots` filtered by preset_id.
2. Bounded load spike: simulate or replay discovery enqueue rates with worker pool enabled; capture before/after lag distribution.
3. Incident replay: confirm panda-class target would enqueue `alert_queued` within hot lane SLO in fixture replay.
4. ProviderBudget: confirm no sustained `reject` or `cooldown` on scopedex HTTP routes at configured worker concurrency.
5. Regression tests for cache-hit path, graduated discovery gate, and invalid candidate skip (`08a` `evaluate_scopedex_enrich_candidate`).
6. Redaction check on spike outputs.

## Deliverables

- Production code changes per phased proposals accepted after investigation
- `ScopeDexConfig` and `config/config.yaml` updates with documented defaults conservative enough for single-node deploy
- `config/scopedex/presets.yaml` liquidity change if investigation confirms
- Tests in repository test tree (verify existing scopedex test location live)
- Spike script(s) in `playground/tests/`
- Optional JSON fixtures in `playground/out/scopedex_enrich_scaling/`
- Chat forensic bundle: findings matrix update, before/after lag table, policy decisions, operator messaging sample for one hot-lane alert

## Blocking Conditions

- Investigation proves hot path cannot satisfy `10e` gate without holders or HTTP — document and propose minimal hot fetch contract before implementing split
- Concurrent enrich workers cause unacceptable SQLite lock retry exhaustion without forensic sink — implement sink first
- Redis mirror would become sole gate authority — stop and redesign
- Browser transport startup blocker prevents any soak — record one-line note; do not conflate with queue architecture

## Traceability Map

| Investigation finding | Proposal owner | Stop condition |
| --- | --- | --- |
| ARCH-01 single enrich loop | Items 2, 3 | Multiple workers + hot lane SLO met or deferral documented |
| ARCH-03 gainers starvation | Items 4, 5 | Gainers lag within SLO vs on-curve |
| ARCH-04 monolithic enrich | Items 3, 9 | Alert enqueue decoupled from cold work |
| ARCH-06 forensic on hot path | Item 7 | Sink metrics show drained backlog |
| ARCH-08 20× throughput | Items 2, 4, 6 | Measured enrich rate approaches target order of magnitude in spike |
| Panda incident | Items 1–3 | Replay shows sub-minute alert path |
| Operator liquidity ask | Item 10 | Preset WS filter updated with config traceability |
| `09a` fanout pressure | Items 7, 12 | No increase in spurious `alert_queued` volume |

## Sibling and Downstream Coordination

- Coordinate with open `09a` if Redis list pressure increases from new mirrors or queues — measure pop timeout rate.
- Do not weaken `10e` budgets without operator sign-off.
- `CopycatMetaWorker` and `GainerExitWorker` remain background sequential loops; ensure they use snapshot reads compatible with Redis mirror if introduced.
- Update `Resources-tracked/production_soak_audit.md` only if operator requests audit doc sync; primary evidence belongs in task completion chat.

## Mandatory Claim Verification Gate

Before writing production code, the implementing agent must re-verify every factual claim in this prompt against the live repository and available local evidence. Do not trust this document or the prior investigation summary blindly.

Required verification steps:

1. Open and read the current implementations of `ScopeDexWorker.start`, `_enrich_loop`, `_enqueue_observation`, `_handle_enrich_target`, `_record_enrichment`, `ScopeDexCandidateQueue`, and `ScopeDexClient.fetch_market_snapshot` — confirm the single-consumer architecture, priority assignment, and await chain described in ARCH-01 through ARCH-06 still match.
2. Confirm `evaluate_primary_alert_materiality_gate` import path and call site in `scopedex/worker.py` and definition in `social/argus_ravn_response.py`.
3. Confirm `observed_at` and `received_at` semantics on `MarketSnapshot` persistence match the incident analysis (target observation time vs HTTP receive time).
4. Re-run or recreate SQLite forensic queries on an available local database snapshot; confirm median lag for `bsc_fourmeme_gainers_m5` is on the order of minutes, not seconds, under recent soak data. If no DB is available, state the blocker and run a bounded synthetic spike instead — do not invent lag numbers.
5. Confirm ProviderBudget scopedex HTTP `max_requests` values in `config/config.yaml` and that `shared_coordination_enabled` matches deployment expectations.
6. Confirm `MeasurementTelemetrySink` lifecycle is owned by `PersistenceStore.start` and is the correct pattern reference for async writes.
7. Confirm `BagsCanonicalBridge` and `GeckoTerminalRuntime` concurrency constraints before applying any global asyncio worker pattern to those modules.
8. Flag any discrepancy between this prompt and live code — module renamed, signature changed, config key moved, preset disabled, or incident timestamps not reproducible — in the task plan **before** implementation proceeds.

If verification contradicts a proposal, prioritize live codebase truth, document the delta in the requirement traceability checklist, and adjust the design rather than forcing the prompt’s assumptions.
