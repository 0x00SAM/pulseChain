# TASK TITLE: ScopeDex Throughput, Cold-Path Isolation, and Discovery Single-Flight Remediation

## 1. Task Metadata

- **Prompt ID:** `production_integrity_remediation_38`
- **Task type:** implementation / remediation
- **Target checkout:** repository `DegenScope-V2-Production`, branch `main`; work directly in the existing checkout.
- **Depends on:** Prompt 37 and the current `main` implementation, including the exact two-preset matrix and BAGS disablement.
- **Primary success condition:** enabled ScopeDex work remains observable, bounded, and drainable under the active feed; duplicate offers do not create unbounded physical work; cold enrichment no longer blocks forensic persistence; provider and WebSocket safety contracts remain unchanged.

## 2. Objective and Business Context

Implement the remaining ScopeDex throughput and queue-pressure fixes identified by the local runtime investigation. The active system has no evidence of provider exhaustion or remote DexScreener throttling; the material bottlenecks are local: the single enrich WebSocket share, full-profile cold I/O reached from the hot path, alert-first cold work hidden inside the single-worker forensic sink, and overlapping discovery refreshes from the two intentionally enabled presets. Preserve discovery semantics, durable persistence, provider authorities, disabled-lane isolation, and trading boundaries while making the work physically bounded and operationally diagnosable.

Read `AGENTS.md`, `.cursor/rules/project-rules-and-memories.md`, `pyproject.toml`, `Resources-tracked/prompts/prompt_structure.md`, and `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md` before editing.

## 3. Investigation Findings Matrix

| ID | Closed finding and evidence | Required response |
| --- | --- | --- |
| THR-01 | After source reduction, a local sample still showed hot depth 436 and forensic depth 1,630; forensic grew by 87 in 30 seconds while hot age remained above 800 seconds. | Separate network cold work from forensic persistence and prove both queues drain. **Pattern reference:** `scopedex/worker.py` queue lifecycle, `forensic_sink.py` drain/status contract. |
| THR-02 | Configured WebSocket total is 4 with discovery/enrich shares 3/1. Enrich slot wait averaged about 18.4 seconds (maximum about 38.8 seconds); discovery wait was effectively zero. | Make the split workload-aware without increasing total concurrency; validate any new split locally. **Pattern reference:** `config/config.yaml` `ws_pools` and `scopedex/ws_concurrency.py`. |
| THR-03 | `solana_gainers_m5` resolves to `full`; its full-profile stage averaged about 21.1 seconds while direct HTTP pair fetch averaged about 312 ms. `fetch_market_snapshot()` reaches holders and pairs-search cold I/O. | Keep alert-first hot work HTTP-only and move cold enrichment to actual cold workers. **Pattern reference:** `ScopeDexClient.fetch_market_snapshot_http_only()`, `enrich_snapshot_cold_io()`, and existing worker plans. |
| THR-04 | `_schedule_cold_enrich_followup()` submits a closure containing network/WS cold work to the single-worker forensic sink; the configured cold queue remained empty. | Forensic sink submissions must be persistence-only; cold work must be represented by a bounded, lifecycle-owned cold queue/work item. **Pattern reference:** `ScopeDexWorker._schedule_cold_enrich_followup()`, `ScopeDexForensicSink`, `PersistenceStore`. |
| THR-05 | The two active presets use the same DexScreener m5 WebSocket base. A sample had 4,798 duplicate enqueue outcomes versus 1,693 accepted outcomes, but queue diagnostics showed bounded physical depth and dedupe by `ScopeDexEnrichTarget.dedupe_key`. | Coalesce overlapping in-flight discovery refreshes while preserving per-preset filtering, gates, observations, and provenance; do not replace the established queue identity contract. **Pattern reference:** `discover_preset()`, preset filtering/extraction helpers, `models.py`, `queue.py`. |
| THR-06 | Provider telemetry showed 1,695 admissions and 46 Redis lock-busy outcomes, with no rolling/daily exhaustion, cooldown, 429, 403, or rate-limit evidence. | Do not raise budgets or add thresholds. Keep lock contention, cooldown, rolling exhaustion, daily exhaustion, rate limiting, and admission distinct. **Pattern reference:** existing provider budget policy and Redis `claim_once` wrapper. |
| THR-07 | Prompt 37 queue outcomes, slot-preserving replacements, bounded diagnostics, and status wiring are implemented and focused tests passed; no physical-full outcome was observed. | Preserve and extend these contracts; only `physical_full` is a queue-full admission drop. **Pattern reference:** current `ScopeDexCandidateQueue` outcome model and worker admission metrics. |

## 4. Codebase Anchors

- Configuration: `config/scopedex/presets.yaml`; ScopeDex `ws_pools` and provider policies in `config/config.yaml`.
- Scheduling: `src/degenscope_v2/scopedex/scheduling.py` (the stale `scopedex/scheduler.py` reference is a documented discrepancy).
- Worker flow: `scopedex/worker.py` discovery loop, enqueue/admission, enrich loop, alert-first handling, cold follow-up, status, and worker plan.
- Client flow: `scopedex/client.py` discovery, HTTP-only snapshot, full snapshot, holder enrichment, and pairs-search volume enrichment.
- Contracts: `scopedex/models.py`, `queue.py`, `forensic_sink.py`, `ws_concurrency.py`.
- Observability and transport: `shared/runtime_metrics.py`, existing `/system/status` route, provider budget/Redis wrappers, and structured logging conventions.
- Evidence surfaces: local `logs/degenscope.log`, `/system/status`, SQLite through `PersistenceStore`, and the existing focused ScopeDex tests.

## 5. Scope Contract

Implement only the following related changes:

1. Introduce a bounded cold-follow-up work contract consumed by cold workers. The work item must carry the already-fetched snapshot and target context needed for cold enrichment and persistence. Alert-first hot work must not perform holders or pairs-search I/O, and the same snapshot must not be admitted to provider budget again merely because cold work follows it.
2. Make the forensic sink persistence-only. A sink task may serialize and persist computed results, but must not perform provider, WebSocket, or other network I/O. Preserve one `PersistenceStore` owner, short transactions, cancellation, shutdown, and balanced queue accounting.
3. Add bounded single-flight discovery for overlapping concurrent refreshes with identical runtime request identity. Preserve one logical observation per preset, each preset’s current payload filters, launchpad/suffix gates, candidate extraction, metrics, and disabled-route checks. Coalescing must be in-flight and bounded; do not invent an unbounded cache or guessed permanent TTL.
4. Make the discovery/enrich WebSocket allocation explicit and workload-aware while retaining total concurrency four and the existing pacing/rate-safety controls. A 2/2 split is the measured candidate, not an unconditional authority: commit a changed split only after the local acceptance comparison below proves discovery remains healthy; otherwise retain 3/1 and record the discrepancy.
5. Extend bounded status/metrics with cold queue depth and age, active cold workers, forensic drain/write throughput, WebSocket pool wait and in-flight state, single-flight leader/follower/coalesced counts, and logical duplicate versus physical wrapper/replacement counts. Use fixed low-cardinality dimensions only; never expose addresses, signatures, payloads, or unbounded labels.
6. Preserve Prompt 37 queue outcome semantics, including duplicate coalescing, in-place priority upgrade, stale-generation suppression, cancellation, shutdown, `task_done()`, and `join()` balance. Add tests proving duplicate offers cannot inflate physical depth and that only `physical_full` reports `queue_full`.

Do not alter the exact active presets (`solana_pumpfun_gainers_m5` and `solana_gainers_m5`), re-enable BAGS or Pump.fun direct flow, change Argus `cap_per_window: 100`, increase provider budgets, change durable persistence authority, delete durable backlog as a remediation, add trading behavior, or add production deployment/live-trading validation.

## 6. Behavior Contract

- Enabled presets and only enabled presets create discovery loops, worker plans, queue partitions, provider admissions, and metrics. Disabled chains/routes remain definition-preserving and inert.
- Alert-first discovery keeps its current fast alert/enqueue behavior. Cold enrichment is observable in a real bounded cold partition and is drained by cold workers; persistence observes completed results rather than owning network latency.
- Discovery single-flight reduces duplicate upstream refresh work only while equivalent requests overlap. Preset-specific observations remain separately attributable and all existing gates still apply.
- Queue diagnostics report depth, oldest age, active/stale generations, bounded composition, and drain state consistently for hot, cold, and forensic work. Queue-full logs contain no raw candidate reference.
- Provider decisions remain separately attributable to Redis lock contention, cooldown, rolling exhaustion, daily exhaustion, rate limiting, and admission. Argus suppression remains a separate telemetry path.
- Status and metrics remain compatible with existing fixtures through defaulted fields and do not leak candidate identities.

## 7. Spike and Change-Decision Contract

The cold-path isolation and single-flight changes are supported by direct live-code and runtime evidence. A new spike is required only if the WebSocket split or another provider/concurrency assumption remains unresolved after reading the live implementation. If needed, use local-only replay/warm-up evidence under `playground/tests/` and sanitized machine-readable output under `playground/out/scopedex_throughput/`; do not use production credentials, Contabo, or a live trading path. The total WebSocket cap must remain four regardless of the decision.

## 8. Implementation Rules

- Reuse existing queue, scheduling, lifecycle, metrics, structured logging, `PersistenceStore`, and typed Redis-wrapper patterns. Do not open ad hoc SQLite or Redis clients, create parallel configuration loaders, or duplicate provider admission logic.
- Keep network work outside SQLite transactions and keep persistence ownership in `PersistenceStore`; Redis remains optional coordination/cache, not durable truth.
- Use typed public contracts, defaulted compatibility fields, fixed enums/reason codes, centralized configuration, and bounded collection sizes. Preserve `asyncio.CancelledError` and existing failure semantics.
- Update the discrepancy log with the final pool decision, rollback values, preserved provider authorities, and the stale scheduler reference. Record any claim that could not be verified as `unknown-needs-spike` rather than encoding it as source truth.

## 9. Verification Plan

Add or update focused tests for cold queue creation/consumption, cold/forensic separation, cancellation and drain, single-flight leader/follower behavior, preset-specific gates, queue duplicate/upgrade/full outcomes, diagnostics age/composition/redaction, worker admission classification, provider local/Redis decisions, and WebSocket total-concurrency enforcement. Preserve existing forensic replay/drain, Argus-cap, Pump.fun skip logging, durable-consumer, and SQLite integrity tests.

Run focused ScopeDex scheduling, queue, worker, client/WebSocket, forensic-sink, provider, and discovery tests first. Then run `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, and `git diff --check`.

Perform a local warm-up/soak with temporary or loopback persistence: measure queue depth/age and throughput before and after producer shutdown; confirm hot, cold, and forensic queues drain within configured bounds; confirm no disabled-lane work or budget use; confirm no false `queue_full`; confirm total WebSocket concurrency never exceeds four; confirm no new 429/403/rate-limit classification; and confirm SQLite integrity and durable consumers remain healthy. Separate unrelated pre-existing failures from regressions introduced here.

## 10. Acceptance Evidence Contract

Completion requires source evidence, focused test output, static-gate output, status/metric samples, and a concise local soak result. The evidence must show non-positive queue slope after warm-up, bounded oldest age, cold queue use, forensic persistence keeping pace, exact bounded composition/redaction, preserved provider authorities and Argus separation, duplicate logical offers without unbounded physical wrappers, and healthy durable consumers. No deployment, production claim, or live-trading claim is in scope.

## 11. Deliverables

- Production source/config changes and focused local tests implementing the contracts above.
- Updated discrepancy-log entry with changed values and rollback path, if any.
- Completion report containing the findings-to-change-to-evidence traceability, commands and results, local soak measurements, regressions ruled out, and remaining risks.

## 12. Requirement Traceability

| Requirement | Implementation/evidence required |
| --- | --- |
| Remove local cold-path bottleneck | Cold work is queued and worker-owned; forensic tasks contain no network I/O; cold depth/age and drain evidence. |
| Reduce overlapping discovery work | In-flight single-flight counters and tests prove coalescing without merging preset semantics. |
| Preserve queue correctness | All typed outcomes, physical-depth invariants, generation/cancellation behavior, and admission metrics are tested. |
| Preserve safety boundaries | Exact presets, BAGS/Pump.fun/Argus state, provider limits, WS total four, SQLite/Redis ownership, and no trading changes are verified. |
| Make bottlenecks diagnosable | Status and bounded metrics expose queue, forensic, worker, WS, single-flight, and provider outcomes without sensitive labels. |

## 13. Mandatory Claim Verification Gate

Before writing or changing code, reopen every path, symbol, configuration key, metric, status field, and runtime claim named in this prompt against the current `main` checkout. Verify the actual call order, ownership, enabled-preset registry, queue consumers, persistence/session boundaries, and current tests. If any finding or assumption differs from live reality, stop implementation, record the mismatch as “Prompt claim / Observed reality / Required adjustment,” update the discrepancy log when appropriate, and revise the implementation contract. Do not invent replacement APIs, thresholds, provider limits, labels, or parallel code paths, and do not write the first line of code until every remaining claim is verified or explicitly marked `unknown-needs-spike`.
