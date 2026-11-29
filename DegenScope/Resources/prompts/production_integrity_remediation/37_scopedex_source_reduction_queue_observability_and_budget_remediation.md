# Prompt 37 — ScopeDex Source Reduction, Queue Composition, and Provider Pressure Remediation

## Summary

Implement this remediation on the current `main` branch of `DegenScope-V2-Production`.
The objective is to reduce ScopeDex producer pressure to the explicitly agreed active
Solana discovery scope, make queue behavior and backlog composition truthful and bounded,
and preserve the existing provider, SQLite, disabled-chain, execution, and alerting safety
contracts. This is a local code/config/test task only: do not deploy, sign, broadcast,
mutate external state, or fabricate a trade, sale, or position-closure fact.

The settled active discovery scope for this task is exactly:

- `solana_pumpfun_gainers_m5`
- `solana_gainers_m5`

For this remediation, “Pumpfun” means the existing Pump.fun M5 gainer preset above.
`solana_pumpfun_on_curve` is a separate pair/on-curve discovery route and must be disabled
with the other non-agreed routes. `solana_trending_h6` is disabled with no replacement;
do not invent a new trending preset. All `_h6` discovery presets remain disabled. Existing
H6 market fields and non-negative H6 evaluation gates used by M5 analysis remain intact.

## Closed investigation findings

The following findings are evidence from the local runtime, current configuration, source,
metrics, logs, and SQLite state. Treat them as the starting implementation contract; do not
re-run the incident investigation unless the mandatory claim-verification gate finds that
the current checkout has materially diverged.

| Finding | Evidence and consequence | Required remediation | **Pattern reference** |
| --- | --- | --- | --- |
| SD-01 — Broad active source set | `config/scopedex/presets.yaml` had 12 active presets, including Bags, LaunchLab, Printr, aggregate launchpad, Pump.fun on-curve, and H6 trending lanes. Launchpad and Pump.fun M5 pages produced roughly 10k candidates each in the observed windows; LaunchLab on-curve produced roughly 9.8k. | Enable only `solana_pumpfun_gainers_m5` and `solana_gainers_m5`; disable every other ScopeDex discovery preset while preserving disabled-chain safeguards and the multi-chain configuration model. | `ScopeDexScheduler` active-preset registry and `config/scopedex/presets.yaml` enabled-state handling. |
| SD-02 — H6 ambiguity | The current generic trending preset is `solana_trending_h6`; the agreed resolution is to disable it now and create no replacement. `solana_gainers_h6` is already disabled, and other H6 lanes in the matrix are disabled. | Verify all `_h6` discovery presets are disabled. Preserve H6 fields, scoring, and gates that remain inputs to M5 evaluation. | `config/scopedex/presets.yaml` preset state plus existing H6 validation in the ScopeDex analysis path. |
| SD-03 — Duplicate churn reported as queue-full loss | Runtime counters recorded 22,116 hot and 4,419 cold duplicate enqueue results. Discovery-drop counters with reason `queue_full` matched those duplicate counts exactly, while physical queue-full counters and `scopedex_queue_full` logs were absent. | Separate duplicate, coalesced, priority-upgrade, and physical-full outcomes. Do not label duplicate suppression as capacity overflow or token loss. | `ScopeDexCandidateQueue.put`, `ScopeDexWorker._enqueue_observation`, and `runtime_metrics` counter conventions. |
| SD-04 — Priority upgrades can inflate wrappers | Hot and cold priority upgrades were 1,580 and 882; only 143 and 85 superseded wrappers were later dequeued. Ordinary upgrades can enqueue another wrapper before full-queue replacement is possible. | Coalesce an upgrade in place or use an equivalent slot-preserving replacement so one logical target has one queued generation. Preserve newest priority, generation, dedupe metadata, task accounting, and stale-generation suppression. | `_QueuedTarget`, `_DedupeMeta`, `ScopeDexCandidateQueue._replace_queued_generation`, and `get` superseded-generation handling in `scopedex/queue.py`. |
| SD-05 — Producer/consumer imbalance | Queue depth rose from about 4,440 to 5,594 during the local observation window; hot, cold, and forensic depths all increased. Enrichment lag reached about 13.5 seconds for generic gainers, 41.7 seconds for launchpad gainers, and 221 seconds for cold trending; WS slot wait averaged about 25 seconds. | Reduce sources first, retain bounded backpressure and deterministic admission, expose composition and age, and prove the remaining active work drains. Keep the evidence-backed WS concurrency of four. | `ScopeDexScheduler` worker plan/queue sizing, `ScopeDexWorker._enrich_loop`, queue admission, and existing stage-latency metrics. |
| SD-06 — Forensic persistence lag is not the event queue backlog | The runtime event queue was empty and durable alert/trading consumers were complete, but the ScopeDex forensic queue approached 995 and persisted ScopeDex observations lagged the live window. | Add label-specific forensic depth/age diagnostics and preserve the single persistence owner and short SQLite transactions. Reduce low-value duplicate pressure only through existing coalescing/durable semantics; never delete authoritative rows to make a backlog appear healthy. | `ScopeDexForensicSink`, `PersistenceStore.transactional`, and the existing forensic label counters/latencies. |
| SD-07 — Provider and alert budgets are distinct | `shared_budget_lock_busy` came from Redis claim-once contention; pair budget state was rolling 16/daily 2,244 with the circuit closed. Separately, Argus reported its `cap_per_window=100` alert-delivery suppression. Neither is proof of daily provider-cap exhaustion. | Keep provider-budget, Redis lock, and Argus alert-cap outcomes distinct in metrics, logs, status, and tests. Do not loosen the Argus policy as a ScopeDex fix. | `ProviderBudgetRegistry._admit_with_redis` and `argus_delivery.py` budget/suppression flow. |
| SD-08 — High-volume expected log noise | `pumpfun_rpc_skipped` generated approximately 321k parsed log lines and the local log reached about 130 MB shortly after startup. Pump API 404s and Gecko 429 retries were also present. Direct Pump.fun flow ingestion is disabled and must not be re-enabled as a logging fix. | Bound or aggregate the repetitive expected skip logging using an existing structured-logging rate/boundary pattern, retain skip counters and low-cardinality reasons, and keep genuine provider warnings/errors visible. | Pump.fun RPC ingest guard and `shared.logging_config` structured logging/redaction conventions. |
| SD-09 — Durable consumers were healthy | Redis event queue depth was zero; alert worker rows were completed; trading coordinator rows were completed; the one enrichment processing row had a valid future lease. | Preserve the healthy durable event, alert, and trading paths. Do not add a second queue authority or change SQLite ownership to solve ScopeDex in-memory pressure. | `PersistenceStore`, `event_processing_ledger`, and existing worker lease/replay handling. |
| SD-10 — Status lacked backlog composition | `/system/status` exposed partition depths and runtime metrics but not bounded counts by preset/lineage, route family, candidate kind, or priority. | Add bounded, redacted composition and age diagnostics sufficient to identify which source lineage is filling each partition without exposing raw token addresses or unbounded labels. | Authenticated `web/routes/observability.py` status assembly and `shared/runtime_metrics` gauges/counters/observations. |

## Codebase anchors and implementation order

Before editing, read the full current implementations and their callers, not only the
named functions:

- `config/scopedex/presets.yaml` and the ScopeDex sections of `config/config.yaml`;
- `src/degenscope_v2/scopedex/scheduling.py`, `scheduler.py`, `queue.py`, `models.py`,
  `worker.py`, and `forensic_sink.py`;
- `src/degenscope_v2/shared/runtime_metrics.py`;
- `src/degenscope_v2/web/routes/observability.py`;
- `src/degenscope_v2/contracts/provider.py` and `src/degenscope_v2/alerting/argus_delivery.py`;
- the Pump.fun ingest guard and current structured logging setup;
- `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/project-rules-and-memories.md`, and
  `Resources-tracked/prompts/prompt_structure.md`.

Implement in this order: verify claims and caller relationships; add or update focused
contract tests; make the exact preset-state change; fix queue result and generation
semantics; add bounded diagnostics; then make only evidence-backed logging/admission
changes. Run focused tests after each slice and the mandatory gates at the end.

## Required behavior

### 1. Exact active preset and startup contract

Set and test the enabled matrix so only `solana_pumpfun_gainers_m5` and
`solana_gainers_m5` create ScopeDex discovery work. Disable Bags, Printr, LaunchLab,
aggregate launchpad, Pump.fun on-curve, `solana_trending_h6`, `solana_gainers_h6`, and
every other `_h6` discovery preset currently present. Do not remove their definitions or
break later re-enablement. Do not alter disabled-chain safeguards.

The scheduler must derive active chains, worker plans, polling, provider-route usage,
metrics, and startup work from enabled presets. If a partition has no enabled source, it
must not ingest, schedule, consume provider budget, or emit per-lane work/metrics merely
because a generic worker exists. Preserve harmless lifecycle ownership where the current
worker architecture requires it, but verify that an empty disabled partition performs no
provider calls and is represented truthfully in status.

**Pattern reference:** `ScopeDexScheduler` active-chain derivation, `resolve_enrich_profile`,
`worker_spawn_plan`, and the existing disabled-chain startup tests/logging.

### 2. Queue coalescing, priority, and generation integrity

Preserve the existing dedupe identity: chain, candidate key, candidate kind, and route
family, with the existing source-observation exception for DexScreener WebSocket routes.
Token, pair, and search work must remain distinct where their route family or candidate
kind differs.

When a duplicate arrives, report duplicate suppression without increasing queue depth. When
an observation upgrades priority, retain the newest priority and generation without adding
an additional logical slot. Full queues must replace or coalesce a stale queued generation
without losing the higher-priority observation. `get` and `task_done` accounting must remain
balanced for retained, replaced, and superseded entries, including shutdown and cancellation
paths.

Expose separate bounded outcomes for accepted, duplicate, priority upgrade, stale-generation
replacement, and physical-full rejection. A physical-full rejection must not be emitted for a
duplicate or successful in-place upgrade. Preserve retry/backoff behavior at the worker and
provider boundaries.

**Pattern reference:** `_QueuedTarget`/`_DedupeMeta`, `ScopeDexCandidateQueue.put`,
`_replace_queued_generation`, `get`, and the existing queue tests for dedupe and supersession.

### 3. Backlog composition and age diagnostics

Extend existing runtime metrics and authenticated system status with bounded aggregate
diagnostics for current ScopeDex backlog composition. At minimum, expose queue depth and
oldest-age summaries by partition and bounded buckets for preset/lineage, route family,
candidate kind, and priority. Include active versus stale generation counts and distinguish
forensic-sink depth and age by its existing labels.

Use finite, low-cardinality dimensions and bounded reason fields. Redact or hash candidate
references using the repository’s existing redaction convention; never publish raw token
addresses, full provider payloads, or an unbounded label set. The diagnostics must answer
which lineage/event type is filling the queue without requiring a raw queue dump.

**Pattern reference:** `runtime_metrics` counter/gauge/observation APIs,
`ScopeDexForensicSink` label-specific metrics, `ScopeDexWorker._observe_stage_latency`, and
`web/routes/observability.py` status serialization.

### 4. Admission and source-pressure handling

Make the agreed preset reduction the primary pressure control. Move an existing deterministic
reject or dedupe decision ahead of an expensive provider call only where the required fields
are already available at that stage. Preserve Pump.fun origin/suffix handling, generic route
behavior, platform/chain safeguards, provider retry-after behavior, circuit breakers, and
unknown-safe outcomes.

Do not invent arbitrary token-quality, popularity, market-cap, freshness, or materiality
thresholds. Do not introduce a guessed queue TTL. If stale-work handling is already a
proven contract in the current queue/provider flow, preserve and test it; otherwise leave
that behavior unchanged and rely on source reduction plus truthful backpressure.

**Pattern reference:** existing ScopeDex admission/trim decisions, route-family resolution,
candidate identity normalization, and provider retry/circuit-breaker contracts.

### 5. Provider budgets, concurrency, and budget diagnostics

Do not broaden the Prompt 36 provider budgets. Preserve the active-route floors and current
rolling/daily authority values unless live claim verification proves a current contract
requires a narrowly scoped correction. The current reference values are 720 token, 720 pair,
and 360 search requests per minute with daily caps of 720,000, 720,000, and 360,000; their
rollback values are 240,000, 240,000, and 120,000 daily. Any changed value must be recorded
with an exact rollback in the discrepancy log.

After the exact preset reduction, verify that disabled routes consume no provider budget,
search usage is zero while trending is disabled, and pair usage reflects only enabled pair
routes or other explicitly active consumers. Preserve Redis claim-once, lock-busy queueing,
retry-after, backoff, cooldown, and circuit-breaker semantics. Distinguish
`shared_budget_lock_busy` from actual rolling/daily exhaustion in status and metrics.

Keep the evidence-backed WebSocket concurrency limit of four and its existing pool-share
behavior unless current code verification finds that the contract changed. Do not raise it
to compensate for queue pressure.

**Pattern reference:** `ProviderBudgetRegistry._admit_with_redis`, provider route policy
configuration, `ScopeDexScheduler` budget scaling, and the existing WebSocket concurrency
configuration/tests.

### 6. Forensic sink and durable persistence

Instrument the existing forensic sink with bounded queue depth, oldest age, label composition,
accepted/coalesced/rejected outcomes, and drain status. Keep one lifecycle-owned
`PersistenceStore` connection as SQLite authority, short transactions, centralized lock
retry, and no network/provider work while a SQLite write lock is held.

Do not delete durable rows, clear SQLite to hide lag, open ad hoc runtime connections, or
drop authoritative evidence solely because the sink is behind. If duplicate or low-value
observations can be coalesced, use an existing deterministic identity and persistence
contract and prove replay/restart behavior with tests. After source reduction, the local
acceptance run must show that the forensic queue drains rather than grows without bound.

**Pattern reference:** `ScopeDexForensicSink` ownership and persistence flow,
`PersistenceStore.transactional`, SQLite schema/migration ownership, and existing replay/
lease tests.

### 7. Bounded expected logging

Bound the repetitive `pumpfun_rpc_skipped` event storm with the existing structured logging
rate-limiting or aggregation pattern, retaining its skip counter, low-cardinality reason,
and operator-visible summary. Keep direct Pump.fun flow ingestion disabled. Preserve genuine
provider failures, 404/429 classification, retry visibility, redaction, and cancellation.
Do not apply a broad logger-level suppression that hides unrelated ScopeDex or trading errors.

**Pattern reference:** the current Pump.fun RPC ingest guard and `shared.logging_config`/
structured logging processors used for bounded operational events.

### 8. Alert delivery boundary

Keep Argus alert-delivery budgeting separate from ScopeDex provider budgeting. Preserve the
current alert cap and suppression semantics, including the existing `cap_per_window=100`
behavior and its configured window, while making status/log fields clear enough to separate
alert suppression from provider lock contention or provider-cap exhaustion. Do not change
Telegram delivery, trade execution, or external-sale reconciliation as part of this queue
remediation.

**Pattern reference:** `argus_delivery.py` cap/admission result handling and existing alert
worker delivery/suppression metrics.

## Scope and non-goals

In scope are the exact preset matrix, scheduler startup derivation, queue coalescing and
generation accounting, bounded queue/forensic diagnostics, truthful drop classification,
evidence-backed admission ordering, provider-budget observability, expected-log bounding,
focused tests, and the dated discrepancy record.

Out of scope are new discovery sources or replacements for disabled H6 presets, arbitrary
quality filters, raising WebSocket concurrency, broad configuration rewrites, changing the
SQLite authority model, deleting backlog rows, changing manual/automatic trading policy,
external DEX sales, signing, transaction broadcast, deployment, or production/staging
state mutation.

Keep `AGENTS.md`, `CLAUDE.md`, and `.cursor/rules/project-rules-and-memories.md` unchanged
unless a specific sentence contradicts the exact Solana-only active ScopeDex/manual scope.
If alignment is required, make the smallest wording correction. Add a dated entry to
`Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` recording the exact
two-preset active matrix, disabled families and all-H6 decision, queue metric correction,
budget values retained or changed, rollback values, and stale-test reconciliation.

## Required tests and verification

Add or update focused tests for:

- exact enabled/disabled preset startup, active-chain derivation, empty-partition behavior,
  and zero provider budget/metrics for disabled lanes;
- duplicate suppression, priority upgrades, full queues, slot preservation, generation
  replacement, cancellation, shutdown, and balanced `task_done` behavior;
- bounded composition/age diagnostics, finite cardinality, redaction, and truthful
  duplicate-versus-physical-full outcomes;
- deterministic admission ordering without new speculative thresholds;
- both provider budget authorities, Redis lock-busy versus exhaustion, retry/backoff, and
  unchanged WebSocket concurrency;
- forensic queue drain, label composition, persistence replay/restart, and no duplicate
  durable facts;
- bounded `pumpfun_rpc_skipped` logging while direct flow ingestion remains disabled;
- separate Argus alert-cap suppression and ScopeDex provider-budget reporting.

Run the focused suites with `poetry run pytest <focused suites> -q`, then run all mandatory
gates: `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`,
and `git diff --check`. Report unrelated broader-suite failures separately with their
evidence; do not omit a failing gate.

The local acceptance evidence must include a bounded warm-up/soak observation showing a
non-positive queue slope after source reduction, draining hot and forensic work, exact
composition by lineage/event type, no disabled-lane work or budget use, no false physical
queue-full reporting, preserved provider retry/circuit behavior, and distinct alert
suppression versus provider-budget outcomes. Confirm SQLite integrity and the healthy
durable event/alert/trading consumers without modifying durable backlog state.

## Mandatory claim-verification gate

Before writing a single line of implementation code, double-check every claim in this
prompt against the current checkout. Read the pertinent modules, configuration, tests,
logs, metrics, and schema; confirm that every referenced module name, function signature,
configuration key, metric, and caller/callee relationship is accurate on current `main`.
Confirm the exact preset IDs and current budget authorities rather than copying stale
assumptions. If any finding, pattern reference, or requested behavior is missing, renamed,
already fixed, or architecturally inconsistent, stop and record the discrepancy and
uncertainty for review before proceeding. Do not silently invent a replacement API,
threshold, provider behavior, or persistence path.
