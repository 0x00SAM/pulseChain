# TASK: Pons Hot-Path Provenance Short-Circuit, Evidence-Aware Traversal, and Stage Latency

## Executor contract

Implement this remediation directly in the current `main` checkout of
`DegenScope-V2-Production`, preserving unrelated working-tree changes. This is a
production safety and latency task for the Robinhood-chain Pons admission path.
The objective is to expose already-proven admission outcomes as soon as the
existing evidence supports them, while retaining complete provenance, graph, and
audit behavior without allowing incomplete evidence to appear safe.

This prompt is binding only after its claims have been checked against the live
checkout. Complete the Mandatory Claim Verification Gate before writing production
code. If a claim, signature, schema, configuration key, or ownership relationship
does not match, record the discrepancy and use the nearest existing pattern rather
than inventing a parallel architecture.

Do not solve this task by weakening provenance, changing the meaning of unknown
lineage, adding a second provider, increasing timeout or retry budgets, adding
unbounded work, or making a known unsafe launch eligible while enrichment is still
running.

## 1) Authority and scope

Read and reconcile:

- `AGENTS.md` and `.cursor/rules/project-rules-and-memories.md`;
- prompts 15, 21, 22, 23, 24, 25, 27, 28, 29, and 30 in
  `Resources/prompts/pons_degenscope_port`;
- the live Pons provenance, filter, creator graph, trader, dump-watch, listener,
  repository, configuration, and lifecycle modules identified during verification;
- `config/pons/pons.yaml`, `bots/pons-sniper.yaml`, and the real configuration merge
  loader, checked for contradictory timeout, unknown-lineage, route-rejection,
  concurrency, and observability settings;
- current Pons logs, SQLite rows, and sanitized replay artifacts that cover the
  incidents in this prompt.

The implementation may change only the existing Pons admission, provenance scan,
graph-persistence, trader-observability, and directly related test seams. Preserve
the existing SQLite schema, `pons_creator_funding_edges.metadata_json` contract,
transaction boundaries, lifecycle-owned HTTP client, request semaphore, resolution
semaphore, cache, in-flight coalescing, configured connection limits, pagination
limit, retry count, and timeout budget unless the claim-verification audit proves a
current defect in one of those contracts.

Do not add a scheduler, a second provider, a trusted router or CEX list, a new
ancestor request, a schema migration, a refetch, a new runtime owner, or a detached
background task. Any change to external/internal scan concurrency must be selected
from measured evidence and must demonstrate that safety, request count, provider
load, coalescing, cancellation, and pagination semantics do not regress.

## 2) Problem statement and safety objective

The current Pons path can spend the entire provenance budget completing work that is
not needed to determine the immediate admission outcome. In particular, the current
Blockscout scan prepares parent-transaction initiator lookups and awaits them before
the already-fetched transaction rows are parsed for route, contract-mediated,
delegation, sweep, implementation, prior-Pons, and other rejection evidence. The
launch filter can then await graph writes, snapshot refreshes, and risk reloads before
returning a decision. This makes known unsafe launches compete with enrichment and
database work inside the unlock window.

The required design must separate decision-critical evidence from enrichment without
separating safety from provenance:

- A complete, evidence-backed unsafe outcome must be exposed immediately once the
  existing fetched data proves it. This is not limited to DEX routers.
- A complete, evidence-backed safe terminal outcome may stop redundant traversal and
  optional enrichment. Mature CEX/bridge/relay evidence and complete
  `complete_no_material_funding` are examples only when their existing contracts are
  fully satisfied.
- A partial, truncated, provider-error, timeout, indexing-uncertain, failed-hop, or
  incomplete-endpoint result remains typed unknown/incomplete. It must never be
  converted into complete no-material evidence merely because a page is empty or a
  later enrichment task did not finish.
- Existing unknown-lineage knobs retain their current semantics exactly:
  `allow_unknown_partial_lineage`, `block_unknown_no_material_lineage`, and
  `block_unknown_unresolved`. Do not silently flip, remove, rename, or reinterpret
  them. Known unsafe evidence rejects independently of those knobs.
- The caller must never emit an allowed alert or buy solely because a hot decision
  task completed before full enrichment. The typed status and the active policy remain
  the admission authority.

## 3) Investigation findings matrix

Reconfirm every row against current source, logs, database records, and history before
editing. Update the implementation handoff if a verdict changes.

| Finding | Actual evidence and current code reality | Required consequence | Pattern reference |
| --- | --- | --- | --- |
| `PONS-HOT-01` | For token `0x2414Df7B169d1Df7A3a0F77dD9667Da4dcabe7ee`, launch receipt and presign completed quickly, but provenance began after approximately 1.888 seconds of pre-provenance work. The available replay attributed the dominant cost to cold-start external transaction decoding and an on-chain recency fallback, not to the measured local SQLite or Redis operations. The production log currently reports the aggregate pre-provenance duration rather than each stage. | Preserve cheap-gate ordering, but instrument each pre-provenance stage and remove or bound only work proven to be redundant or avoidable. Do not claim SQLite or Redis as the cause without current measurements. | `PonsLaunchFilterEngine._evaluate_launch_impl()` cheap gates, `PonsLaunchFingerprint` concurrent checks, existing structured Pons runtime logs, and the repository Redis-mirror/SQLite fallback. |
| `PONS-HOT-02` | For the same launch, the resolver timed out at the configured seven-second budget with no completed lineage, while post-hoc evidence identified pre-launch router-mediated internal funding. The route evidence was not available to the caller before the timeout. | Parse and publish safety-relevant evidence from already-fetched rows before waiting for parent initiator tracing or durable graph writes. | `_scan_v2_history()` row parsing, `_resolve_router_initiators()`, `DeployerProvenance`, and `_apply_provenance_gates()`. |
| `PONS-HOT-03` | For token `0x03e6330c2e033ea81bcfc4f9a36a27336162bbba`, post-hoc replay measured external scan, internal scan, and parent-transaction work separately; the combined work exceeded the admission budget. The internal row identified SwapRouter02 and its parent transaction identified the true initiator. | Measure and choose the most efficient external/internal execution strategy that preserves the Prompt 30 contract. Do not parallelize blindly; prove request counts, provider behavior, cancellation, and no safety regression. | Existing shared HTTP client/semaphores, `_resolve_uncached_impl()`, serial pagination, `_scan_v2_history()`, and the established bounded concurrency configuration. |
| `PONS-HOT-04` | The resolver currently performs parent initiator tracing before completing route and contract classification for the fetched page. | Parent tracing must enrich a known route and must not hide a rejection already proven by the row. Preserve true initiator and route metadata when tracing completes. | `_resolve_router_initiators()` bounded gather and `_TransferTally` aggregation. |
| `PONS-HOT-05` | `_apply_provenance_gates()` currently records lineage, records terminal resolution, refreshes snapshots, and reloads graph risk before some route rejection decisions return. `PonsCreatorGraphStore.mark_blacklisted()` performs several SQLite reads/writes and descendant/snapshot work. | Return the known unsafe admission result at the earliest safe point. Preserve required graph and metadata writes through a lifecycle-owned, tracked path whose failure remains observable and cannot turn rejection into approval. | `PonsCreatorGraphStore.record_lineage()`, `record_terminal_resolution()`, `mark_blacklisted()`, `pons/tasks.py:track_background_task()`, and `PonsVaultTrader._track_background_task()`. |
| `PONS-HOT-06` | Existing rejection predicates cover more than routers: contract-mediated funding, EIP-7702/delegation, implementation-backed wallets, sweep/aggregator/multicall evidence, prior-Pons factory calls, blacklisted graph evidence, and feeder/unsafe activity metrics are already represented across the provenance and filter code. | The hot outcome must be domain-neutral and cover every existing unsafe predicate. It must not be named or implemented as a router-only shortcut, and it must preserve each established rejection reason and blacklist scope. | `DeployerProvenance` fields, `_reject_feeder_syndicate_if_needed()`, EIP-7702 checks, prior-Pons detection, and graph risk checks in `launch_filter.py`. |
| `PONS-HOT-07` | Complete safe termination is already constrained by the mature-infrastructure predicate and the Prompt 30 complete-no-material contract. A merely empty page, incomplete endpoint, fresh distributor, router, contract, or truncated result is not mature or safe. | Stop redundant ancestor traversal only after the shared complete evidence and maturity predicates are true. Preserve serial per-lineage traversal and never suppress an unsafe or unresolved state as a safe terminal result. | `is_mature_cex_bridge_candidate()`, `resolve_lineage()`, `_scan_v2_history()`, and Prompt 30 sections 2.2–2.3. |
| `PONS-HOT-08` | The current lineage and graph code can evaluate nodes and perform feeder checks after the resolver has returned, while the incident path can end at a timeout before the true funder or prior-Pons ancestor is inspected. | Retain all six existing metrics for the creator and every resolved non-mature ancestor. Do not re-resolve a direct funder already represented in the lineage, and do not make incomplete evidence qualify as mature. | `resolve_lineage()`, `_reject_feeder_syndicate_if_needed()`, existing 5/3/5 feeder defaults, burst tally fields, and Prompt 29 maturity/feeder rules. |
| `PONS-HOT-09` | The graph store is durable authority, but persistence is currently interleaved with the decision path. A graph write or snapshot refresh must not erase or delay a known unsafe decision, and a failed write must remain visible. | Decouple only the non-decision-critical persistence work using an existing lifecycle owner and tracked-task drain. Keep transaction boundaries and SQLite authority unchanged; never use fire-and-forget tasks. | `pons/tasks.py`, `PonsVaultTrader._track_background_task()`, `PonsCreatorGraphStore` transactional methods, and existing shutdown ownership. |
| `PONS-HOT-10` | `_run_parallel_enrichment()` performs a launch-transaction RPC read whose result is currently discarded in the observed path. | Audit every enrichment request and remove only a request proven unused by all callers, or route it to its existing real consumer. Do not remove data needed for audit, fill, dump-watch, or graph behavior. | `PonsVaultTrader._run_parallel_enrichment()`, post-fill orchestration, and lifecycle/task tracking. |
| `PONS-HOT-11` | The trader already starts filtering promptly, presigns before unlock, arms dump-watch on the fill fast path, and defers some post-fill bookkeeping through tracked background tasks. | Reuse these ordering and ownership patterns for provenance persistence and stage instrumentation rather than introducing a second scheduler or changing the presign/unlock contract. | `PonsVaultTrader._handle_launch_after_admission()`, `_fire_presigned()`, `_track_background_task()`, and `PonsDumpWatch.arm()`. |
| `PONS-HOT-12` | Current INFO-level visibility does not expose the full latency chain from listener receipt through cheap gates, provenance request/page/retry/parse/trace, graph persistence, unlock, send, acknowledgement, and inclusion. | Add low-cardinality structured stage events and durations with launch correlation. Preserve secret redaction and avoid raw provider payloads or address-valued aggregate metric dimensions. | Existing `structlog` setup, Pons event names, `runtime_metrics`, and the trader’s buy/unlock logs. |

## 4) Required architecture and behavior

### Change 1: Establish a typed hot admission evidence contract

Audit the existing provenance models and add the smallest compatible typed outcome
needed to distinguish an immediately actionable unsafe or safe terminal observation
from incomplete enrichment. Preserve all legacy fields and serialization readers.

The outcome must represent, using existing reason/status vocabulary where available:

- unsafe route or contract-mediated funding, including router, router multicall,
  aggregator, sweep, implementation, delegated-wallet, and other existing route
  evidence;
- EIP-7702 or equivalent delegation evidence;
- prior-Pons factory activity for an evaluated ancestor, excluding the current launch;
- graph-blacklisted creator, funder, implementation, initiator, sweep, or other
  already-defined risk evidence;
- feeder or burst evidence once the required complete metrics have been fetched;
- complete no-material evidence;
- complete mature CEX/bridge/relay termination; and
- unresolved, timeout, provider-error, truncation, failed-hop, incomplete endpoint,
  and indexing-uncertain states.

The type must preserve the actual offending address, evaluated node, route evidence,
true initiator when available, lineage address set, terminal reason, and metadata
needed by the graph and audit paths. A hot unsafe result must be consumable by the
launch filter without waiting for parent tracing, graph snapshot refresh, or optional
enrichment. A hot safe result is valid only when its complete evidence predicate is
already true.

**Pattern reference:** Reuse the existing `DeployerProvenance`, `DeployerLineage`,
resolution-status enum, `_reject_decision()` result construction, and
`metadata_json` parser/writer in `deployer_provenance.py`, `models.py`,
`launch_filter.py`, and `creator_graph.py`. Do not introduce a parallel policy model
that bypasses existing caller interpretation.

### Change 2: Reorder provenance parsing and parent tracing safely

Refactor the existing scan flow only after confirming its current request and tally
contracts. For each fetched page, parse and classify all evidence that is available
in the row before awaiting parent transaction initiator tracing. This includes all
existing unsafe route, contract, implementation, sweep, delegation, prior-Pons,
blacklist-relevant, and funding/tally signals.

When a parent transaction is needed, retain bounded tracing as enrichment of the
already classified route. Preserve the true initiator, route metadata, failed address,
failed hop, provider error, and partial status if the trace fails. A parent-trace
failure must not erase an already-proven unsafe route, and a completed parent trace
must not turn a router or contract into a trusted infrastructure exception.

Do not add parent requests for rows that are not already eligible under the current
router-tracing contract. Preserve the current per-request semaphore, retry budget,
timeout, client ownership, cancellation behavior, and coalescing.

**Pattern reference:** Reuse `_scan_v2_history()`’s existing page/tally parser,
`_resolve_router_initiators()`’s bounded gather, `_activity_only_provenance()`’s
source metadata, and the established route-evidence fields. The new ordering must be
an adaptation of these flows, not a new provider abstraction.

### Change 3: Choose the external/internal scan strategy from proof

Audit the current external-first/internal-fallback design against the incident
replays, provider limits, pagination behavior, cache/coalescing, and the complete
no-material contract. Benchmark the viable bounded alternatives, including the
current serial strategy and any narrowly scoped overlap that does not increase the
request surface or create false completeness.

Select the fastest strategy that is proven not to regress:

- complete no-material classification;
- internal/external tally merging;
- endpoint completeness and truncation flags;
- provider-error and timeout propagation;
- route and prior-Pons detection;
- request count, retry count, connection limits, and provider rate behavior;
- cancellation at the caller deadline; and
- existing tests, replay outcomes, and cache/coalescing semantics.

If bounded overlap is selected, ensure the caller waits only for the evidence needed
for the current typed outcome, cancels work that is no longer needed, and does not
classify a missing result as an empty complete scan. If the current serial design is
the only proven safe strategy, retain it and optimize parsing, early classification,
and redundant downstream work instead. Record measured before/after evidence and any
discrepancy with Prompt 30 before changing a binding constraint.

**Pattern reference:** Reuse the shared `httpx.AsyncClient`, request semaphore,
resolution semaphore, cache, in-flight task map, serial pagination, and existing
`_TransferTally` merge path in `PonsDeployerProvenanceClient`. Use the bounded
concurrency patterns already present in that client; do not create a new scheduler.

### Change 4: Short-circuit the launch decision without losing safety evidence

Update `PonsLaunchFilterEngine` so that it consumes the typed hot outcome explicitly
and associates approval and provenance tasks by identity, not gather position. Preserve
cheap-gate ordering, recycled-logo ordering, presign timing, approval behavior, and
the existing unlock boundary unless the audit proves a real unreachable or unsafe
branch.

When the hot outcome proves an existing rejection predicate, return the established
buy-disabled and alert-disabled decision immediately. Do not wait for graph writes,
snapshot refreshes, full ancestor enrichment, or parent initiator tracing that cannot
change the already-proven rejection. Preserve the established rejection reason and
blacklist scope.

When the hot outcome proves complete safe terminal evidence, stop only the redundant
work that cannot add safety information. Continue required metadata and audit
persistence through the correct owner.

When the outcome is unknown or incomplete, retain its typed status and apply the
existing configuration-controlled unknown behavior. Never route timeout, provider
error, truncation, failed hop, or incomplete metadata through the complete-no-material
branch.

The creator and every resolved non-mature ancestor must still be evaluated with all
six existing metrics: lifetime inbound, lifetime distinct funders, lifetime outbound,
inbound burst, distinct-funder burst, and outbound burst. Preserve configured feeder
defaults and threshold-disabling semantics. Do not re-resolve a direct funder already
present in lineage. Restrict blacklist candidates to the creator, offending evaluated
node, and that node’s normalized funders unless an existing contract explicitly
requires another address.

**Pattern reference:** Reuse `_evaluate_launch_impl()`, `_apply_provenance_gates()`,
`_reject_feeder_syndicate_if_needed()`, `_resolve_lineage()`, the named-task pattern,
and the existing `_reject_decision()` dispatch. Reuse the trader’s presign → unlock →
filter decision ordering rather than creating a new admission scheduler.

### Change 5: Keep graph persistence durable, observable, and off the decision edge

Audit which graph mutations are required before another launch can observe the risk
and which are only enrichment or audit persistence. Return a known unsafe decision
before nonessential graph work, then schedule the remaining work only through an
existing lifecycle owner with task retention, exception logging, cancellation, and
shutdown draining.

Do not weaken graph authority, bypass SQLite, open ad hoc connections, await network
work while holding a write transaction, or make a failed graph write appear
successful. If an unsafe result requires a durable blacklist, preserve the write
request and expose its failure separately; the decision must remain rejected even if
the write is delayed or fails. Keep existing CEX/bridge boundary protection and graph
transaction boundaries unchanged.

Persist terminal reason/address, failed hop/address, resolver status, scan
completeness, truncation, tallies, route evidence, evaluated nodes, and lineage
addresses in the existing metadata contract. Verify every simulated, live, enriched,
and deferred fill path still propagates lineage into dump-watch and zero-balance
blacklisting.

**Pattern reference:** Reuse `pons.tasks.track_background_task()` and
`drain_background_tasks()`, `PonsVaultTrader._track_background_task()`,
`PonsCreatorGraphStore.record_lineage()`, `record_terminal_resolution()`, and
`mark_blacklisted()`. Use the already declared lifecycle owner; do not introduce an
unowned task set or background scheduler.

### Change 6: Remove only proven redundant provider work

Audit every external call in the Pons launch path from listener receipt to post-fill
bookkeeping. For each call, identify its consumer, deadline, cache/coalescing behavior,
and whether it can be moved after the decision or removed. The observed discarded
launch-transaction read in `_run_parallel_enrichment()` is a candidate for removal
only if the live audit confirms no consumer depends on its result.

Do not remove calls used by approval, presigning, dump-watch, fill verification,
graph propagation, alert rendering, or audit persistence. Do not add a refetch to
compensate for a reordered call.

**Pattern reference:** Reuse the existing listener-to-trader handoff,
`PonsVaultTrader._handle_launch_after_admission()`, `_run_parallel_enrichment()`,
post-fill orchestrator, and dump-watch fast path. Apply the same evidence-first
consumer audit used by functioning Pons paths.

### Change 7: Add stage-level production observability

Add structured, low-cardinality latency events at every meaningful boundary, using
existing logging and telemetry helpers after verifying their current contracts. At a
minimum, make it possible to distinguish:

- listener receipt, dedupe, launch persistence, and trader handoff;
- each cheap gate and the aggregate pre-provenance interval;
- provenance queue wait, cache hit/miss, coalescing, resolution start/end, endpoint
  request latency, retry, page count, parse/merge latency, parent-trace latency, and
  final typed outcome;
- hot unsafe/safe outcome time versus full enrichment completion time;
- graph persistence and blacklist completion/failure;
- unlock detection, filter completion, raw-send start, provider acknowledgement, and
  transaction inclusion.

Use stable event names and fields such as stage, outcome, reason class, endpoint class,
page count, retry count, cache state, queue wait, duration, and cancellation state.
Do not log secrets, raw provider payloads, authorization data, unbounded transaction
objects, or address-valued aggregate metric dimensions. Preserve correlation between
the launch, creator, resolver task, graph task, and trader task using existing safe
context fields.

**Pattern reference:** Reuse module-level `structlog`, existing Pons event names,
`runtime_metrics` or `MeasurementTelemetrySink` where already wired, and the trader’s
existing unlock/buy/fill events. Extend the established event vocabulary instead of
creating a second logging wrapper.

### Change 8: Preserve and verify the accepted review corrections

The earlier CodeRabbit audit accepted three functional corrections and rejected the
proposal to reject negative feeder thresholds. Verify their current presence before
editing. If any accepted correction is absent, implement it in the existing seam and
add its focused regression test; if it is already present, do not duplicate or
restructure it.

- Activity-only provenance must report whether the selected activity source came from
  the internal or external endpoint, including the external fallback path.
- Raw Blockscout `items` must be validated as an actual list before any default is
  applied. Falsey non-list values remain malformed/incomplete rather than becoming an
  empty successful scan.
- After the first unknown-lineage gate explicitly allows a launch with provenance
  present, clear only the consumed unknown reason so the later status gate cannot
  classify the same allowed reason a second time. Preserve non-None gate results and
  unresolved typed statuses.
- Feeder threshold fields continue to preserve the established runtime semantics in
  which non-positive values disable the corresponding threshold. Do not introduce a
  `ge=0` validation that would reject a currently supported disabling value unless the
  live contract and owner-approved discrepancy resolution explicitly change it.

**Pattern reference:** Reuse `_activity_only_provenance()`, `_scan_v2_history()` raw
payload validation, `_unknown_lineage_gate_result()`, the existing unknown-status
flow, and the current `PonsLaunchQualityConfig` threshold evaluation. These are
targeted compatibility corrections, not an invitation to refactor configuration or
status handling.

## 5) Required verification and focused tests

Before editing, inspect the current tests and replay fixtures. After implementation,
add or update focused tests for all of the following:

- route, contract-mediated, aggregator/multicall, sweep, implementation,
  EIP-7702/delegation, prior-Pons, graph-blacklisted, and feeder/burst unsafe evidence;
- hot rejection before parent tracing completes and before nonessential graph writes;
- parent trace success, failure, timeout, cancellation, true-initiator preservation,
  and route metadata preservation;
- complete mature CEX/bridge/relay termination and complete no-material termination;
- empty, partial, truncated, malformed, provider-error, timeout, and indexing-uncertain
  evidence remaining non-safe and obeying the three existing unknown knobs;
- external/internal scan strategy request counts, bounded concurrency, no false
  completeness, cancellation, cache/coalescing, and internal/external tally merging;
- creator and every resolved non-mature ancestor using all six feeder metrics, direct
  funder de-duplication, fallback coverage, and blacklist scope;
- graph persistence ordering, failure visibility, lifecycle task retention/draining,
  and lineage propagation through simulated, live, enriched, deferred, and
  zero-balance dump-watch paths;
- removal or deferral of any redundant provider call only where its consumer audit
  proves it safe;
- stage events containing bounded latency fields and no sensitive or unbounded data;
- sanitized replay of the `0x2414…e7ee` and `0x03e633…bbba` incidents, with the
  production verdict matching the verified on-chain evidence.

Preserve and run the relevant existing Pons suites, including configuration,
provenance, launch filter, creator graph, lineage hardening, coderabbit fixes,
vault-trader, post-fill orchestration, and dump-watch tests. Then run the repository
quality gates through Poetry: focused pytest, `poetry run mypy src/`,
`poetry run black src/ --check`, `poetry run ruff check src/`, and `git diff --check`.
Record pre/post latency, request count, retry/error count, provider throttling,
hot-decision latency, full-enrichment latency, and any test or gate failure.

## 6) Deliverables and acceptance evidence

The completion handoff must include:

1. The completed Mandatory Claim Verification Gate, including source, history, config,
   log, SQLite, and replay evidence and every discrepancy found.
2. A finding-by-finding map for `PONS-HOT-01` through `PONS-HOT-12` and the four
   carry-forward review corrections, identifying the verified source, implementation
   change, focused test, and accepted/rejected verdict.
3. The chosen external/internal scan strategy, its measured alternatives, request and
   provider-load evidence, and proof that Prompt 30 safety and unknown-state semantics
   remain intact.
4. The hot evidence contract and caller ordering, including proof that all existing
   unsafe evidence classes can reject without waiting for irrelevant enrichment, while
   complete safe evidence stops redundant work only when its predicate is proven.
5. Graph persistence ownership and failure behavior, including task draining and
   metadata/lineage propagation evidence.
6. The stage-latency event inventory, sample redacted records, and before/after
   latency breakdown from sanitized replay or production-like tests.
7. The exact files changed, focused test results, source-quality gate results, and any
   intentionally unchanged behavior.

## 7) Mandatory claim-verification caveat

Before writing a single line of code, double-check every claim and assumption in this
prompt against the pertinent current codebase. Confirm that every module name,
function signature, configuration key, schema relationship, lifecycle owner, log
event, and architectural relationship referenced here is accurate. Re-read the full
hot-path modules and the applicable prior prompts, inspect the relevant git history,
and validate incident claims against current logs, SQLite, and sanitized provider
evidence. Flag every discrepancy or uncertainty before proceeding with that
implementation slice; live code and verified contracts take precedence over stale
line numbers or this prompt’s investigation summary.
