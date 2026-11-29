# Redis/SQLite Hot Path and Coordinator Fanout Pressure

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_09a`
- **Priority:** P2
- **Finding coverage:** SOAK-F11, SOAK-F12
- **Depends on:** `08b` recommended for enqueue rate alignment; extends `04a` (`PD-HOTPATH`)
- **Primary output:** measured hot-path improvements preserving SQLite authority; reduced Redis timeout and alert-worker pressure under equal ingest
- **Allowed production change:** persistence redis wrapper, store retry/timeouts, coordinator dedup/fanout, ProviderBudget, bounded spikes and tests — no storage migration

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Redis pop timeouts | 1,171 `redis_pop_from_list_error` with timeout reading localhost:6379 in persistence component log | repo-verified |
| Coordinator safety poll fallback | Trading coordinator continues via `_safety_poll_loop` when Redis pop fails | repo-verified |
| Ledger unlinked warnings | 45K+ `event_processing_ledger_mint_unlinked` in persistence log during soak | repo-verified |
| Duplicate suppression high | `coordinator_event_duplicate_skipped` with `suppressed_count` in thousands on hot paths | repo-verified |
| Alert queue pressure | 20K+ `alert_queued` events driving worker cursor lag | repo-verified |
| Gecko 429 auxiliary load | 705 `geckoterminal_request_retry` http_429 in geckoterminal component log | repo-verified |
| SQLite authority preserved | Corrected soak posture KEEP SQLITE per prompt-pack `30` | repo-verified |
| Optimal timeout values | Whether 5s socket timeout adequate under fanout | inferred-needs-spike |

## Objective and Business Context

Remediation `04a` established that SQLite remains durable authority and Redis is optional acceleration. Jul 2 soak showed real pressure: Redis list pop timeouts, massive coordinator event duplication handling, and cross-consumer ledger noise as ScopeDex and Pump Argus loops enqueued alerts faster than downstream consumers drained.

This prompt proposes measured optimizations only where soak evidence justifies them. It must not migrate storage, create Redis authority, or copy TwitterFetcher timeouts without DegenScope-specific measurement.

## Codebase Anchors

- `Resources/prompts/production_integrity_remediation/04a_redis_sqlite_hot_path_optimization_from_soak.md`
- `src/degenscope_v2/persistence/redis_cache.py` — pop/push, timeouts, reconnect behavior
- `src/degenscope_v2/persistence/store.py` — `_execute_with_retry`, Redis queue integration, event append
- `src/degenscope_v2/trading/coordinator.py` — `_run_loop`, `_safety_poll_loop`, dedup skip logging
- `src/degenscope_v2/contracts/provider.py` — ProviderBudget if used for rate limits
- `playground/out/sqlite_soak/summary.md` — prior KEEP SQLITE evidence
- `logs/components/persistence.log`, `logs/components/trading.log`

## Scope Contract

### In Scope

- Measure Redis pop timeout rate vs coordinator event rate during bounded replay or soak
- Investigate bounded tuning: socket timeout, connection pool, batch pop, or coordinator poll interval — only with evidence
- Reduce unnecessary `alert_queued` fanout at source in coordination with `08b` caps
- Document ledger `mint_unlinked` impact: benign vs actionable for Tier-2 events
- Gecko 429: apply ProviderBudget/backoff only as auxiliary enrichment per closed `F-04`

### Out of Scope

- Postgres migration or Redis as sole event authority
- Disabling ScopeDex or Pump discovery
- Alert formatter fixes (`08b`)
- Remote production deploy

### Non-Goals

- Do not increase SQLite busy_timeout locally without DegenScope soak evidence per `AGENTS.md`
- Do not disable coordinator safety poll
- Do not treat Gecko as primary market source

## Behavior Contract

1. **Redis pop reliability under load**
   **Current Behavior:** `redis_pop_from_list_error` on coordinator hot path; fallback to DB safety poll.
   **Required Behavior:** Measure timeout frequency vs queue depth; propose bounded config or wrapper change that reduces timeouts without hiding Redis outage semantics documented in `AGENTS.md`.
   **Input/Output Contract:** Input is list pop operation on coordinator queue; output is success, degraded DB poll, or explicit unavailable with structured reason.
   **Integration points:** `RedisCache`, coordinator `_run_loop`, lifecycle-owned client.
   **Pattern reference:** `04a` behavior contract; Redis optional acceleration rules in `AGENTS.md`; persistence store as queue fallback owner.

2. **Enqueue-side fanout reduction**
   **Current Behavior:** ScopeDex/Pump paths append high-volume `alert_queued` to Redis/SQLite driving alert worker lag.
   **Required Behavior:** Coordinate with `08b` materiality caps; investigate coordinator dedup keys and whether duplicate `alert_queued` append can be suppressed earlier without losing durable audit trail requirements.
   **Input/Output Contract:** Input is candidate decision; output is single enqueue per materiality window or explicit duplicate suppress log.
   **Integration points:** scopedex worker, pumpfun worker, store `append_event`, coordinator dedup skip logs.
   **Pattern reference:** `coordinator_event_duplicate_skipped` and `coordinator_event_dedup_skip` in trading log; `08b` bounded caps.

3. **Ledger mint_unlinked classification**
   **Current Behavior:** High volume warnings when consumers claim `alert_queued` for mints without `tokens` rows.
   **Required Behavior:** Classify which source families should never create coordinator ledger links; reduce noise for expected Tier-2 behavior after `08a`/`08b` contract — or downgrade log level with counted metric.
   **Input/Output Contract:** Input is claim_event for unlinked mint; output is expected skip metric vs unexpected warning.
   **Integration points:** `persistence/store.py` `claim_event`, event_processing_ledger.
   **Pattern reference:** `event_processing_ledger_mint_unlinked` soak volume; prompt `01` source-family taxonomy.

4. **Gecko auxiliary backoff**
   **Current Behavior:** 705 HTTP 429 retries in geckoterminal component log.
   **Required Behavior:** Verify ProviderBudget or existing backoff obeys auxiliary role; tune only if soak shows Gecko retries amplify hot-path contention.
   **Input/Output Contract:** Input is gecko token info request; output is retry with backoff or degraded skip without blocking fast lane.
   **Integration points:** geckoterminal worker, ProviderBudget config.
   **Pattern reference:** closed `F-04` Gecko auxiliary; `04a` non-goals on Gecko primary claims.

5. **Measured before/after artifact**
   **Current Behavior:** Prior sqlite soak summary exists; Jul 2 soak added multi-loop pressure not fully captured.
   **Required Behavior:** Save before/after metrics for Redis timeouts, alert cursor lag, pop latency under representative load.
   **Input/Output Contract:** Input is soak replay script or timed run; output is comparison table in playground artifact.
   **Integration points:** `07d` health metrics, `07c` lag metrics.
   **Pattern reference:** `playground/out/sqlite_soak/`; `04a` deliverables.

## Acceptance Criteria

- Evidence artifact shows measurable improvement in at least one hot-path metric OR documented deferral with insufficient gain rationale
- SQLite remains authoritative; no second source of truth in Redis
- Coordinator still processes events when Redis unavailable (degraded mode)
- No regression to Bags fast-lane latency
- Source gates pass if code changed

## Verification Plan

- Bounded load spike or replay subset from soak (sanitized)
- poetry run pytest for redis cache, store retry, coordinator event loop
- poetry run mypy src/, poetry run black src/ --check, poetry run ruff check src/

Artifacts under `playground/out/redis_sqlite_hotpath_soak_jul02/`:

- before_after_metrics.md
- redis_timeout_analysis.md
- fanout_reduction_evidence.md
- ledger_unlinked_classification.md
- redaction_check.md

## Deliverables

- Measured optimization changes or evidence-backed deferral
- Tests/spike scripts as needed
- Sibling scan: redis_cache, store, coordinator, geckoterminal worker, ProviderBudget

## Blocking Conditions

- Optimization requires Redis as mandatory authority
- Cannot reproduce load without soak fixtures — record blocker
- Change would alter SQLite pragmas forbidden without soak proof

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-F11 | Redis timeout rate measured and improved or deferral documented |
| SOAK-F12 | Ledger noise classified; fanout pressure reduced with evidence |

## Scope Signal Remediation Handoff (2026-07-03)

### Inherited from `08d` (copycat meta-cluster worker)

- `CopycatMetaClusterWorker` polls every `scopedex.copycat_meta.exit_poll_interval_seconds` (default **30s**), calling `list_tracking_outcomes` and `get_latest_market_snapshot_for_candidate` per tracked row. Under large tracking sets this adds SQLite read load on the shared `PersistenceStore` connection — measure during bounded soak before tuning poll interval or batching snapshot reads.
- `horizon_results_json` on `copycat_meta_alert_signal_outcomes` is **not** populated at poll time yet (`scheduled_horizons_json` only). Deferred snapshot writes may increase write frequency — coordinate with centralized lock retry if implemented (`08d` deferred table).

## Mandatory Claim Verification Gate

Re-read `redis_cache.py` timeout configuration source and coordinator Redis pop call path. Confirm `04a` and sqlite soak summary constraints still apply. Measure baseline from current `logs/components/persistence.log` excerpts before applying tuning. If `08b` enqueue caps are not merged, document interaction risk. Do not copy timeout values from external reference repositories.
