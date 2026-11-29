# Pons Provenance Recall, Maturity, and Lineage Throughput Remediation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduce false-negative Pons admissions caused by incomplete, misclassified, or time-starved provenance lookups while preserving the feeder-syndicate, serial-launcher, prior-Pons, graph-risk, age, and dump-watch protections that reject genuinely dangerous launches.

**Architecture:** Keep `PersistenceStore` as the durable graph authority and the existing shared Blockscout HTTP client as the provider boundary. Separate cheap launch admission from bounded provenance work, make provenance results explicitly distinguish complete evidence from unavailable or partial evidence, classify the address being considered as a mature infrastructure terminal, and evaluate every resolved non-infrastructure lineage node with the same feeder thresholds. Carry the resulting typed lineage through the existing fill and dump-watch contracts.

**Tech Stack:** Python 3.12, Pydantic v2 configuration, `httpx` Blockscout v2 access, `asyncio` bounded concurrency, `structlog`, SQLite through `PersistenceStore`, Redis only through the existing cache/coordination wrappers, and focused pytest contracts.

## Global Constraints

- Work in `DegenScope-V2-Production` and preserve unrelated working-tree changes.
- Do not add CEX, bridge, router, deployer, or other explicit trusted-address lists. Existing `KNOWN_DEX_ROUTERS` behavior for transaction-initiator tracing and graph seeding is a separate established contract and must not be expanded into a maturity allow-list.
- The infrastructure heuristic must remain evidence-based: complete non-truncated provenance, first-seen age of at least 30 days, sender nonce of at least 1,000, and either at least 100 inbound transfers or at least 100 distinct funders. Missing age, nonce, completeness, or activity evidence is not infrastructure.
- Retain the current 300-second burst window. Lifetime totals remain available for diagnostics and policy evaluation; burst metrics are additional evidence, not replacements.
- Do not use mempool visibility, gas priority, pending transactions, or L1 front-running assumptions. Robinhood Chain is sequencer-ordered and the relevant runtime evidence is confirmed block/RPC/WSS activity.
- Do not add unbounded Blockscout, RPC, database, or Redis requests. Preserve the existing shared client, request semaphore, connection limits, retries, caching, and lifecycle ownership unless a measured change is necessary and bounded.
- Do not convert unresolved, timed-out, truncated, stale, malformed, or provider-failed provenance into clean eligibility. Distinguish unresolved from complete no-material-lineage evidence and apply the existing configured unknown-lineage policy deliberately.
- Do not treat approval, buy, or sell behavior as prior Pons creation. `prior_pons_creator` remains tied to an actual outbound Pons factory call.
- Do not change Solana, ScopeDex, Telegram, unrelated trading strategy, or operator configuration behavior.
- Do not add a database schema migration or a second graph source of truth. Reuse `pons_creator_funding_edges.metadata_json` and the existing graph store APIs.

## Current Evidence and Findings Matrix

The following findings are the starting evidence for implementation. The coding agent must re-open the live sources and verify each claim before editing because line numbers and surrounding code may move.

| ID | Evidence | Current production reality | Required implication |
|---|---|---|---|
| PONS-RECALL-01 | Incident chain: `0x57b0… → 0xc266… → 0xca790… → 0x9a083… → PonsLaunchFactory`. | `0xc266…` received approximately 40 inbound transfers from 40 distinct funders and made approximately 50 outbound transfers within seconds. Its low nonce and recent age were incompatible with mature infrastructure, yet the incident-era fan-in classification treated the activity as a CEX/bridge terminal. The live maturity predicate now contains age and nonce floors, but the resolver must prove that it applies them to the correct address. | A fresh high-fanout distributor must remain a lineage node and must be evaluated by feeder thresholds. The replay must reject on `0xc266…` before relying on `0x57b0…` prior-creator evidence. |
| PONS-RECALL-02 | Historical stored infrastructure candidates have substantially older first-seen times and much higher nonces, including nonces in the hundreds of thousands. | The current maturity policy already has the intended 30-day age, 1,000 nonce, and 100/100 activity floors, but the resolver applies the predicate to the wrong object at the root-to-funder transition. | Classify the resolved candidate address, not the child whose funder is being discovered. A mature direct funder such as the old `0xcDd37…` candidate must terminate without a wild-goose upstream traversal. |
| PONS-RECALL-03 | `0x9dfd…` had root lookup success, direct funder `0xcDd37…`, and a roughly seven-second classification interval. | `root_error=none` did not mean complete lineage. The ancestor lookup timed out before the ancestor was appended, leaving zero ancestors and a misleading root-only error field. | Persist and log hop-level resolution state, failed address, hop, endpoint/page context, and terminal reason. Never label an ancestor timeout as clean no-material lineage. |
| PONS-RECALL-04 | `0xDd8F…` had direct funder `0x18dd…`, a relay active since 2025-12-16, and zero ancestors in the incomplete snapshot. | A relay/bridge-like funder was not recognized before traversal. | Mature classification must be attempted against the direct funder using bounded evidence and must stop traversal when the configured maturity predicate is satisfied. |
| PONS-RECALL-05 | Seven historical `no_funding_found` cases were later shown by Blockscout inspection to have inbound activity; the earlier 21 `root_error=none` cases had 13 external and 8 internal inbound observations. | `no_funding_found` currently means the parser found no positive inbound candidate in the attempted external/internal scans; it is not proof that the chain address was unfunded. The external and internal paths also do not fully merge their tally evidence in the internal-candidate return path. | Define complete no-material evidence separately from indexing gaps, parser misses, endpoint failures, and incomplete scans. Merge external/internal tallies correctly and retain endpoint completeness state. |
| PONS-RECALL-06 | The rejected-token market-cap snapshot at `playground/out/pons_rejected_marketcap_forensics/` identified 24 current `no_material_lineage_blocked` candidates, including materially successful tokens such as CRBN, SHIH, PumpChain, MUSK, AURA, CRACK, and BTRD. | The snapshot is a recall signal, not proof that every candidate was safe. It shows that the no-material bucket contains profitable-looking launches whose rejection reason cannot currently distinguish an honest creator from a lookup failure or a mature relay. | Add reason-level replay evidence and correct classification before changing the safety policy. Measure the post-fix reduction in false no-material blocks without weakening complete-evidence rejection. |
| PONS-RECALL-07 | `_evaluate_launch_impl()` starts expensive provenance work concurrently with approval scanning before all cheaper Redis fingerprint and downstream local gates have completed. | Candidates that will later fail cheap gates can consume Blockscout requests and the seven-second provenance budget. `_scan_v2_history()` pages serially and may issue nested transaction requests for router initiators. | Gate expensive provenance behind the proven cheap filters where ordering permits, and introduce bounded scheduling/measurement rather than simply increasing the timeout or request count. |
| PONS-RECALL-08 | `_resolve_uncached()` scans external and then internal pages serially, and `resolve_lineage()` resolves hops serially under one absolute deadline. | Queue wait, page latency, fallback scanning, and ancestor traversal can consume the same seven seconds. The current resolver does not expose those stages, so the observed timeout cause is not actionable. | Preserve bounded per-address pagination, but add explicit stage/queue telemetry and only parallelize independent work after a replay proves the provider and rate-limit behavior. |
| PONS-RECALL-09 | Complete-lineage feeder handling currently evaluates root and resolved ancestors, but burst counters are compared against lifetime maximum fields and the direct-funder fallback is tied to `lineage is None`. | Dedicated burst threshold fields are not present in the live quality configuration, and empty/infrastructure-only lineage can bypass the intended direct-funder fallback. | Add centrally configured burst thresholds, retain the existing lifetime thresholds, track actual lineage coverage, and evaluate the fallback only when lineage did not contribute a usable ancestor node. |
| PONS-RECALL-10 | `lineage_addresses` is present in `LaunchFilterDecision`, `FillResult`, and the current `PonsPostFillOrchestrator` call to `PonsDumpWatch.arm()`. | The earlier implementation defect appears wired in source, but coverage must prove simulated, live, enriched, deferred, and no-decision paths preserve the tuple and that `creator_dump_watch` graph calls—not only creator-exit backfill—produce propagated blacklist rows. | Keep the existing typed path, test it end to end, and repair only any contract discrepancy found by the live audit. |

The local market-cap evidence uses current DexScreener data and a 24-hour change-derived starting estimate; it is not an all-time-high proof. GeckoTerminal broad historical requests were rate-limited. Do not turn that heuristic snapshot into production eligibility logic. Use it to select replay candidates and to validate rejection-reason taxonomy.

## Mandatory Claim Verification Gate

Before writing production code, the implementer must complete and record a source-and-runtime verification pass:

- Re-read the complete relevant sections of `deployer_provenance.py`, `launch_filter.py`, `creator_graph.py`, `core/config.py`, `runtime.py`, `pons_vault_trader.py`, `pons_post_fill.py`, and the dump-watch module. Confirm the authoritative definitions and signatures of `DeployerProvenance`, `DeployerLineage`, `_TransferTally`, `LaunchFilterDecision`, `FillResult`, `resolve_lineage()`, `_resolve_uncached()`, `_scan_v2_history()`, `_reject_feeder_syndicate_if_needed()`, `PonsDumpWatch.arm()`, `_WatchState`, and `PonsPostFillOrchestrator.on_fill()`.
- Re-read `config/pons/pons.yaml`, `bots/pons-sniper.yaml`, the effective `load_config()` merge path, and the Pydantic model. Confirm that the 30-day/1,000/100/100 maturity floors and 300-second burst window are the actual production values. Confirm that `config/config.yaml` and `config/pons/operator.yaml` are not address-evaluation policy sources and remain unchanged.
- Verify the live Pons factory address from the database and existing Blockscout evidence. Verify that prior-creator detection is based on an outbound factory call rather than token approval, buy, or sell activity.
- Inspect the existing graph metadata shape, legacy rows, `record_lineage()`, resolution-state persistence, and blacklist reason handling. Confirm that new evidence can fit in existing `metadata_json` without a schema change.
- Inspect `PersistenceStore`, `transactional()`, Redis wrappers, and the existing shared `httpx`/provenance client lifecycle. Any implementation must use those owners and access patterns; no ad hoc SQLite or Redis sessions are permitted.
- Inspect existing spikes and tests before creating new probes: `probe_blockscout_concurrency.py`, `probe_eip7702_latency_spike.py`, `pons_provenance_latency_spike.py`, `test_pons_deployer_provenance.py`, `test_pons_launch_filter.py`, creator-graph tests, vault-trader tests, and post-fill/dump-watch tests.
- Reproduce or replay the named `0xd427…`, `0x9dfd…`, and `0xDd8F…` cases with sanitized evidence where possible. Measure stage time, provider queue wait, page count, endpoint latency, cache state, nested router trace count, and the exact hop that consumed the deadline.
- Resolve the following before implementation: whether a bounded first-page/preflight can establish age, nonce, and activity for a direct funder from the existing Blockscout v2 response shape; whether external and internal scans can be safely parallelized without increasing 429s; and whether a one-shot deferred recheck is needed to distinguish indexing lag from a truly empty wallet. If any answer remains unknown, mark it `unknown-needs-spike` and do not encode an unsupported assumption as production truth.

The implementation may proceed only after the gate has identified the exact live contracts and selected a bounded design supported by source, tests, logs, or existing spike evidence.

## Scope Contract

### In scope

- Correcting maturity classification and terminal lineage traversal.
- Making provenance resolution states and errors explicit enough to distinguish complete no-material evidence from partial, timeout, parser, and provider failures.
- Bounded scheduling, stage instrumentation, cache/coalescing preservation, and safe ordering of expensive provenance work after applicable cheap gates.
- Correctly merging external and internal transfer tallies and preserving truncation/completeness metadata.
- Evaluating lifetime and burst feeder metrics for the creator and every resolved non-mature ancestor, with a precise direct-funder fallback contract.
- Aligning graph persistence and blacklist inputs with the evaluated node set.
- Verifying and repairing admission-to-fill-to-dump-watch lineage propagation only where the live contract audit identifies a gap.
- Focused regression tests, incident replay fixtures, structured logs, and bounded recall/timeout metrics.

### Out of scope

- Any explicit CEX, bridge, router, relay, or trusted-address inventory.
- Any mempool, gas-priority, pending-transaction, or sequencing strategy change.
- Changing the Pons trade strategy, vault contract, Telegram behavior, Solana/ScopeDex behavior, or unrelated operator settings.
- Increasing the seven-second timeout, Blockscout concurrency, connection pool, page limit, or retry count without measured evidence and configuration ownership.
- Adding an unbounded background crawler, broad historical market-cap provider, or per-token RPC/Blockscout fan-out.
- Reclassifying approval/buy/sell activity as a prior Pons launch.
- Adding a new database table or schema migration for lineage evidence.

## Implementation Order

1. Complete the Mandatory Claim Verification Gate and bounded replay evidence.
2. Fix the typed provenance state model, maturity target, external/internal tally merge, and terminal traversal behavior.
3. Add the bounded provenance scheduler/order and stage observability, then validate provider pressure and timeout behavior.
4. Correct unknown/no-funding classification and the configured decision mapping without weakening complete no-material rejection.
5. Add complete-lineage feeder evaluation, dedicated burst configuration, coverage-aware fallback, and evaluated-node blacklist construction.
6. Align graph metadata, graph filtering, and runtime construction with the corrected typed contracts.
7. Prove fill-to-dump-watch propagation and repair only verified integration defects.
8. Run focused incident replays and quality gates, then document residual uncertainty and rollout/soak metrics.

## Task 1 — Correct maturity targeting and provenance completeness

**Files to inspect and likely modify:** `src/degenscope_v2/pons/deployer_provenance.py`, related Pons models, `src/degenscope_v2/pons/creator_graph.py`, and their focused tests.

- [ ] Model the resolution outcome so callers can distinguish complete scan, no material funding, provider failure, timeout, truncated history, unresolved hop, and mature-infrastructure terminal. Preserve existing public fields and compatibility where possible; verify ownership before adding fields.
- [ ] Change the root-to-funder decision so the maturity predicate is evaluated against the resolved candidate funder address, never against the child creator’s provenance. A mature direct funder must terminate the walk before its upstream ancestors are fetched. A fresh high-fanout distributor must not terminate solely because it has many funders.
- [ ] Require the complete, non-truncated provenance, 30-day age, 1,000 sender nonce, and 100 inbound-or-100-distinct-funder predicate for infrastructure classification. Missing or unresolved evidence remains non-infrastructure/unresolved, not trusted.
- [ ] Preserve nonce and burst evidence from the existing Blockscout v2 transaction pages, pagination, caching, concurrency, timeout, and request ownership. Do not add a second provider path unless the verification gate proves the existing page response cannot supply the required evidence.
- [ ] Merge external and internal scan tallies when the candidate is found through internal transactions. Preserve endpoint completion, truncation, earliest activity, nonce, inbound, distinct-funder, outbound, and burst evidence.
- [ ] Ensure the resolver records the terminal address and reason so graph hydration and launch filtering can explain why traversal stopped.

**Pattern reference:** existing `_scan_v2_history()` pagination/tallying, `is_mature_cex_bridge_candidate()`, `PonsLaunchQualityConfig`, `PonsDeployerProvenanceClient.from_launch_quality()`, and the current `resolve_lineage()` terminal handling.

**Tests:** mature old/high-nonce direct funder stops traversal; fresh `0xc266…`-like high-fanout distributor does not; missing maturity evidence does not qualify; external/internal tally merge is lossless; legacy malformed provenance remains safe and typed.

## Task 2 — Bound and schedule provenance work around the hot path

**Files to inspect and likely modify:** `src/degenscope_v2/pons/launch_filter.py`, `src/degenscope_v2/pons/deployer_provenance.py`, `src/degenscope_v2/pons/runtime.py`, `src/degenscope_v2/core/config.py`, `config/pons/pons.yaml`, `bots/pons-sniper.yaml`, and existing concurrency spikes/tests.

- [ ] Use the verification evidence to choose a bounded design for the direct-funder maturity preflight. It must avoid a full upstream traversal for a demonstrably mature relay while not turning every candidate into additional unbounded requests.
- [ ] Ensure expensive provenance work does not start for candidates that will fail already-established cheap decoded, ticker, social, Redis fingerprint, or equivalent local gates. Preserve safe concurrency with approval scanning only where the call order and contracts permit it.
- [ ] Add or adapt a bounded admission/scheduler seam so queue wait is visible and the resolution budget is not silently consumed by arbitrary task backlog. Preserve in-flight coalescing and the shared HTTP client; do not create a client per candidate or request.
- [ ] Keep per-address page traversal bounded and serial where required by pagination, and parallelize only independent external/internal or hop work supported by the replay. Bound nested router-initiator tracing, deduplicate it, and preserve existing DEX-router tracing semantics.
- [ ] Make queue, scan, and total timing configurable only through `PonsLaunchQualityConfig` and its canonical/production overlays when a new policy value is required. Do not arbitrarily raise the current seven-second default.
- [ ] Add structured stage metrics for queue wait, cache hit/miss, page count, external/internal duration, router trace count, total resolution duration, timeout state, and provider status. Use low-cardinality fields and avoid aggregate address labels.

**Pattern reference:** the existing request semaphore, shared `httpx.AsyncClient`, per-address cache/in-flight behavior, `load_config()` overlay merge, current Blockscout concurrency spikes, and Pons runtime lifecycle ownership.

**Tests:** cheap-gate rejection makes zero provenance calls; concurrent candidates respect the configured bound; queue wait and timeout are distinguishable; identical in-flight addresses coalesce; router trace requests remain bounded; shared client closes through runtime lifecycle.

## Task 3 — Repair unknown-lineage and missing-funding semantics

**Files to inspect and likely modify:** `src/degenscope_v2/pons/deployer_provenance.py`, `src/degenscope_v2/pons/launch_filter.py`, graph resolution metadata helpers, and focused tests.

- [ ] Separate complete no-material-lineage evidence from `no_funding_found`, endpoint/parser failure, indexing lag, timeout, and truncated history. `no_funding_found` may be emitted only when the required external and internal scans completed under the resolver contract and found no qualifying inbound evidence.
- [ ] Preserve the distinction between root success and ancestor failure. A root with `root_error=none` and a timed-out or failed ancestor must expose an unresolved ancestor state, failed address, hop, and terminal reason; it must not be classified as clean no-material lineage.
- [ ] Use the confirmed launch reference and available transaction evidence to avoid treating a gas-paying creator with a provider miss as proof of no funding. If the evidence is incomplete, follow the configured unresolved policy or a bounded, explicitly observed recheck contract; never silently fail open or convert it to complete no-material.
- [ ] Revisit `_classify_unknown_lineage_reason()` and its ordering so persisted partial/timeout states cannot mask a current provider error, while preserving existing age, graph-risk, EIP-7702, prior-creator, and unknown-lineage policy behavior.
- [ ] Remove any caller-side broad exception suppression around `_resolve_lineage()` once its typed failure contract is verified. Keep exception ownership in the resolver or at the documented boundary, preserve the feeder fallback contract, and retain structured failure evidence rather than silently continuing with an indistinguishable state.
- [ ] Persist the new resolution state and evidence in existing graph edge metadata, with safe parsing for legacy rows and no schema change.

**Pattern reference:** existing `DeployerLineage` completion/error fields, `_classify_unknown_lineage_reason()`, `PonsCreatorGraphStore.record_lineage()`, `record_terminal_resolution()`, and the current configured unknown-lineage gates.

**Tests:** complete scans with no funding retain the intended no-material policy; active creator with missing provider funding is unresolved rather than clean; root success plus ancestor timeout reports the failed hop; malformed/legacy metadata does not become infrastructure or clean eligibility.

## Task 4 — Evaluate complete resolved lineage with correct burst policy

**Files to inspect and likely modify:** `src/degenscope_v2/pons/launch_filter.py`, `src/degenscope_v2/core/config.py`, `config/pons/pons.yaml`, `bots/pons-sniper.yaml`, related Pons models, graph blacklist tests, and launch-filter tests.

- [ ] Evaluate the creator/root and every resolved ancestor that does not satisfy the maturity predicate. For each evaluated node, apply total inbound, distinct-funder, outbound, inbound-burst, distinct-funder-burst, and outbound-burst checks.
- [ ] Keep the existing lifetime thresholds at 5 inbound, 3 distinct funders, and 5 outbound transfers. Add dedicated burst threshold fields only after confirming no existing fields already provide that contract; centralize their defaults and effective production values in `PonsLaunchQualityConfig`, `config/pons/pons.yaml`, and the matching `bots/pons-sniper.yaml` overlay. Do not modify `config/config.yaml` or `config/pons/operator.yaml`.
- [ ] Retain the 300-second burst window and use the dedicated burst fields for burst counts. Do not compare burst counts to lifetime fields by accident.
- [ ] Extract or reuse one typed threshold-evaluation helper for creator and ancestor paths, preserving trigger aggregation and standardized rejection telemetry. Do not create parallel threshold logic.
- [ ] Track whether lineage contributed an actual ancestor node. If lineage is absent, preserve the existing direct-funder fallback. If lineage exists but has no usable ancestor because it is empty or infrastructure-only, evaluate the direct funder according to the verified coverage contract instead of treating presence as coverage.
- [ ] Continue through fresh high-fanout nodes, reject the incident on `0xc266…`, and only stop at nodes satisfying the maturity predicate. Preserve prior-Pons detection as factory-call-only and retain graph-risk, age, EIP-7702, unknown-lineage, and existing direct-funder behavior.
- [ ] Build blacklist candidates from the evaluated node set, creator/current node, and their relevant funders, excluding mature infrastructure and deduplicating before `_mark_blacklisted_addresses()`.

**Pattern reference:** existing direct-funder burst handling, `DeployerLineage` traversal, `nodes_to_check` logic, `PonsCreatorGraphStore.record_lineage()`, graph-mediated blacklist filtering, and the existing rejection trigger aggregation.

**Tests:** all six metrics are evaluated for root and ancestors; burst thresholds use dedicated config; a fresh distributor is rejected; a mature ancestor is skipped and not blacklisted; empty/infrastructure-only lineage invokes the intended fallback; graph blacklist inputs match the evaluated node set.

## Task 5 — Align graph persistence and runtime integration

**Files to inspect and likely modify:** `src/degenscope_v2/pons/creator_graph.py`, `src/degenscope_v2/pons/runtime.py`, `src/degenscope_v2/pons/deployer_provenance.py`, and graph tests.

- [ ] Reuse the existing `PersistenceStore` and graph-store transaction/access patterns for lineage evidence and blacklist rows. Do not open ad hoc SQLite connections, add a new schema, or hold a write transaction across provider I/O.
- [ ] Store enough typed maturity and resolution-state evidence in `pons_creator_funding_edges.metadata_json` for later `_is_cex_or_bridge_node()` decisions, graph hydration, incident audit, and dump-watch propagation.
- [ ] Keep the graph maturity predicate aligned with the provenance resolver: complete/non-truncated evidence, 30-day age, 1,000 nonce, and 100 inbound-or-100 distinct-funder activity. Legacy or malformed metadata must fall through as non-infrastructure.
- [ ] Preserve existing graph retention cutoff, indexed query behavior, known DEX-router tracing/seed behavior, graph-risk checks, and blacklist reason semantics. Apply query changes only when a verified performance or correctness issue exists.
- [ ] Ensure runtime construction passes one consistent quality policy and one lifecycle-owned provenance client/scheduler through graph hydration, launch filtering, and shutdown.

**Pattern reference:** `PonsCreatorGraphStore.record_lineage()`, `record_terminal_resolution()`, `_is_cex_or_bridge_node()`, `PersistenceStore.transactional()`, and Pons runtime startup/close ownership.

**Tests:** graph rows round-trip new metadata; legacy/malformed rows are safe; maturity decisions agree between resolver and graph; concurrent graph writes use existing transaction boundaries; runtime closes the shared provenance resources.

## Task 6 — Prove admission-to-dump-watch lineage propagation

**Files to inspect and likely modify:** `src/degenscope_v2/pons/launch_filter.py`, `src/degenscope_v2/trading/pons_vault_trader.py`, `src/degenscope_v2/trading/pons_post_fill.py`, the dump-watch module, and existing lifecycle tests.

- [ ] Verify the typed contract `LaunchFilterDecision → PonsVaultTrader → FillResult → PonsPostFillOrchestrator → PonsDumpWatch.arm() → _WatchState` in simulated, live, enriched, and deferred bookkeeping paths.
- [ ] Preserve a non-empty `lineage_addresses` tuple unchanged and use an empty tuple for the no-decision case. Do not refetch lineage after fill.
- [ ] When dump-watch fires, blacklist the creator and propagated lineage through existing graph boundary protection using `creator_dump_watch`. Acceptance must use direct graph-call/row evidence and must not rely solely on `creator_exit_backfill`.
- [ ] Anchor the audit at the current `pons_post_fill.py` `on_fill()` call site and update only if the live signature or ownership differs from the prior hardening contract.

**Pattern reference:** existing `FillResult.lineage_addresses`, `_WatchState.lineage_addresses`, `PonsDumpWatch.arm()`, `_fire_dump()`, and the post-fill lifecycle callback.

**Tests:** simulated/live/enriched/deferred fills preserve lineage; no decision yields an empty tuple; dump-watch receives the tuple without provider calls; zero-balance and successful-trade dump paths produce `creator_dump_watch` graph evidence.

## Task 7 — Build focused regression and incident replay coverage

**Files to inspect and likely modify:** existing Pons tests plus local ignored tests under `tests/` and sanitized replay fixtures under `playground/out/pons_provenance_recall_remediation/` only if a file-backed fixture is required.

- [ ] Add configuration-loader tests proving effective values and overlay precedence for 30-day maturity age, nonce 1,000, inbound/distinct 100, burst window 300, lifetime feeder thresholds, and any new dedicated burst fields.
- [ ] Add provenance tests for nonce/age/burst extraction, complete versus partial scans, maturity classification, direct-funder terminal behavior, external/internal merging, missing evidence, and bounded request counts.
- [ ] Add launch-filter tests for complete-lineage incident rejection, ancestor evaluation, fallback coverage, factory-call-only prior creator, approval/buy/sell non-equivalence, and standardized rejection telemetry.
- [ ] Add replay tests for `0xc266…`, `0x57b0…`, `0x9dfd…`, `0xDd8F…`, and `0xd427…` using sanitized evidence or controlled fakes. The expected result must state whether the case is rejected for a verified bad-lineage signal, allowed after mature termination, or remains explicitly unresolved under policy; do not hardcode a positive trading outcome without evidence.
- [ ] Add graph and dump-watch tests for metadata compatibility, direct blacklist reason, deduplication, and boundary protection.
- [ ] Run focused pytest slices before source gates. Separate newly introduced failures from unrelated pre-existing failures and record exact commands/output.

**Pattern reference:** existing Pons provenance, launch-filter, creator-graph, vault-trader, post-fill, and dump-watch test fixtures, plus the existing Blockscout and provenance spikes.

## Task 8 — Observability, rollout, and acceptance evidence

- [ ] Emit stable structured events for provenance admission, queue wait, stage completion, cache state, provider response, resolution state, mature-infrastructure termination, ancestor timeout, missing-funding recheck, feeder-node evaluation, and dump-watch blacklist origin.
- [ ] Keep logs bounded and low-cardinality. Address-level details may remain in forensic/debug context where the existing policy permits, but aggregate metrics must not use raw addresses as dimensions.
- [ ] Provide replay/soak measurements for timeout rate, p50/p95 provenance duration, queue wait, Blockscout requests per admitted launch, 429/error rate, mature-terminal count, direct-funder stop count, no-funding recheck outcomes, complete no-material blocks, partial/unresolved blocks, ancestor-level feeder rejections, and dump-watch-originated blacklist rows.
- [ ] Define rollout gates: no increase in provider error/429 rate beyond the measured bound; no `root_error=none` for an explicitly recorded ancestor timeout; reduced timeout and no-material false-negative cohorts; preserved rejection of the incident lineage; and passing source/test gates.
- [ ] Do not claim recall improvement solely from market-cap snapshots. Validate safety and recall using provenance replay, graph evidence, launch outcomes, and the explicit reason taxonomy.

**Pattern reference:** existing structured Pons provenance/graph logs, local soak artifacts, `PersistenceStore` auditability, and the repository’s focused-test-first verification workflow.

## Acceptance Evidence Contract

The implementation is complete only when all of the following are available:

- A claim-verification record identifying authoritative modules, signatures, configuration precedence, Pons factory address, graph metadata shape, and the selected bounded scheduling design.
- Focused tests proving mature direct-funder termination, fresh-distributor continuation, six-metric complete-lineage evaluation, burst threshold configuration, coverage-aware fallback, correct unknown/no-funding classification, external/internal tally merge, incident replay behavior, and fill-to-dump-watch propagation.
- Direct graph evidence that dump-watch creates `creator_dump_watch` blacklist rows for creator and propagated lineage, independent of creator-exit backfill.
- Replay or sanitized spike evidence showing the named timeout and mature-relay cases, with provider request counts and stage timing.
- Effective configuration evidence showing the 30-day minimum infrastructure age, nonce 1,000, inbound/distinct-funder floors of 100, burst window 300 seconds, lifetime feeder limits 5/3/5, and any dedicated burst limits in both canonical and production overlays.
- Successful focused pytest execution followed by `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, and `git diff --check`. Any pre-existing failure must be isolated and documented rather than omitted.
- A final diff review confirming no unrelated subsystem changes, no duplicate configuration source, no unused imports/dead code, no ad hoc database or Redis session, no unbounded provider request path, and no regression in prior-Pons, graph-risk, age, EIP-7702, or dump-watch safety behavior.

## Final Verification Caveat

Before writing a single line of production code, the coding agent must double-check every claim and assumption in this plan against the live repository. Re-read all referenced modules, tests, YAML files, configuration loaders, database/Redis access owners, and existing spikes. Confirm that every module name, function signature, dataclass field, configuration key, persistence contract, callback relationship, and lifecycle boundary is accurate. If any line anchor, signature, architectural relationship, provider behavior, or threshold assumption differs from the live code, stop and flag the discrepancy or uncertainty before implementation; live code and effective configuration override stale findings or this plan.
