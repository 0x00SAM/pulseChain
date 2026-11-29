# TASK: Pons Decision-Critical Provenance, Hot-Safe Admission, and Resolver Isolation

## Executor contract

Implement this remediation directly in the current `main` checkout of
`DegenScope-V2-Production`, preserving unrelated working-tree changes. This is a
production safety and latency task for the Robinhood-chain Pons admission path.
The objective is to make a verified safe provenance decision available to the
trading hot path in approximately five seconds, while retaining the absolute
seven-second provenance boundary, fail-closed handling, complete enrichment, graph
hydration, and unified buy/alert authorization.

Do not treat this prompt, the incident interpretation, or the proposed design as a
substitute for source verification. Complete the Mandatory Claim Verification Gate
before editing production code. If a referenced symbol, caller, configuration value,
provider contract, or ownership relationship differs from the live checkout, record
the discrepancy and resolve it against the live code before proceeding.

Do not solve this task by increasing the seven-second timeout, changing provider
retry behavior, treating provider errors as empty history, disabling pagination,
allowing unresolved evidence, adding a trusted-address exemption, adding a second
Blockscout client, or bypassing the unlock-boundary safety check.

## 1. Authority, scope, and constraints

Read and reconcile these sources against the checked-out code:

- `AGENTS.md` and `.cursor/rules/project-rules-and-memories.md`;
- prompts 24, 25, 27, 29, 30, 31, 32, 33, and 34 in
  `Resources/prompts/pons_degenscope_port`;
- `src/degenscope_v2/pons/deployer_provenance.py`;
- `src/degenscope_v2/pons/launch_filter.py`;
- `src/degenscope_v2/pons/creator_graph.py`;
- `src/degenscope_v2/pons/runtime.py`;
- `src/degenscope_v2/trading/pons_vault_trader.py`;
- `src/degenscope_v2/monitoring/pons_listener.py`;
- `src/degenscope_v2/core/config.py`;
- `config/pons/pons.yaml`, `bots/pons-sniper.yaml`, and the real config merge
  loader;
- the current Pons repository, persistence, lifecycle, alert, and schema boundaries;
- current `logs/pons.log`, `logs/trading.log`, `logs/alerting.log`,
  `logs/degenscope.log`, `data/degenscope.db`, focused Pons tests, replay fixtures,
  existing probes, and relevant git history.

Preserve these existing boundaries:

- one lifecycle-owned `httpx.AsyncClient` in the provenance client;
- the existing request semaphore, resolution semaphore, cache, inflight
  coalescing, handle waiter accounting, cancellation, and release behavior;
- existing Blockscout v2 endpoints, serial pagination per address, page size,
  provider timeout, retry, and connection settings;
- typed `DeployerProvenance`, `ProvenanceHotOutcome`,
  `ProvenanceResolutionHandle`, `DeployerLineage`, and `LaunchFilterDecision`;
- existing graph persistence and the lifecycle-owned background task tracker;
- existing contract, router, EIP-7702, implementation, sweep, blacklist,
  prior-Pons, feeder, age, nonce, activity, and maturity predicates;
- the final unlock-boundary check in `PonsVaultTrader`;
- the rule that `LaunchFilterDecision` is authoritative for both `buy_allowed` and
  `alert_allowed`.

Do not add a new provider, second evidence store, schema migration, static trusted
address list, alternate alert policy, mempool logic, gas-priority logic, or
Robinhood transport change. Do not persist secrets or unbounded provider payloads.
All debug captures must remain bounded, redacted where applicable, and controlled by
the existing Pons debug configuration. Debug-level logging must remain enabled for
the full provenance diagnostic surface.

## 2. Verified production evidence

The figures in this section are a timestamped baseline captured from the checked-out
logs and database during the investigation. They are not evergreen current-state
claims. Before implementation and before post-change sign-off, rerun the same
queries against the available runtime window and record any changed restart,
rotation, or retention conditions.

The current runtime began at `2026-08-03T16:56:17Z` and received `SIGINT` at
`2026-08-03T18:43:04Z`, completing shutdown at `2026-08-03T18:43:06Z`. The logs
therefore prove approximately one hour and forty-seven minutes of runtime, not an
uninterrupted multi-hour run after that point. The listener coverage window ended
with `listener_stop_requested`; no launch evidence exists after the shutdown.

The same runtime produced:

| Pipeline observation | Count | Evidence and interpretation |
| --- | ---: | --- |
| `pons_creator_launches` persisted | 303 | Listener and repository were active. |
| `cheap_gates` stages completed | 54 | These launches passed the local/metadata gates and entered provenance. |
| `provenance_and_approval` stages completed | 28 | Every completed provenance admission ended rejected. |
| `pons_launch_filter_incomplete_at_unlock` | 30 | The filter was not ready at the L1 unlock boundary. |
| `ProvenanceHotOutcomeKind.COMPLETE_SAFE` hot outcomes | 0 | No provenance candidate became safe for admission. |
| Pons entry transactions | 0 | `pons_creator_launches.our_entry_tx` remained empty for the runtime window. |
| Pons trade outcomes | 0 | `pons_trade_outcomes` had no rows in the runtime window. |
| alerts | 0 | `alerts_sent` had no rows and no `PONS_LAUNCH` enqueue was observed. |

The 28 completed provenance rejections were:

| Final reason | Count |
| --- | ---: |
| `blockscout_error_timeout` | 11 |
| `blockscout_error_timeout_or_exception` | 6 |
| `blockscout_error_indexing_uncertain` | 6 |
| `contract_mediated_funding_detected` | 2 |
| `prior_pons_creator_detected` | 2 |
| `blockscout_error_provider_error` | 1 |

Other final trader rejections in the same window included 105
`missing_description`, 87 `serial_creator`, 41 `below_buy_min_tier`, 11
`recent_prior_launch`, and 1 `missing_logo`. These are distinct from the
provenance starvation and must not be misreported as Blockscout failures.

The 54 provenance candidates had a mean cheap-gate duration of `387.9 ms`; all
logged `onchain_recency_fallback=true`. Their recorded initial buys ranged from
`0.013832 ETH` to `0.5 ETH`: 21 were between `0.01` and `0.03 ETH`, 32 were
between `0.03` and `0.5 ETH`, and one was at least `0.5 ETH`.

Representative traces from the same runtime were:

- `0x1226b07b`: cheap gates completed in `162.4 ms`, then the provenance stage
  ended at `7004.1 ms` with `blockscout_error_timeout`.
- `0xE9d73BCE`: cheap gates completed in `491.5 ms`; root evidence logged
  `pons_provenance_hot_outcome` with reason `complete`, but lineage ended with
  `root_error=none` and the stage ended at `7019.5 ms` as
  `blockscout_error_timeout_or_exception`.
- `0x708EDe8E`: the scan ended in `indexing_uncertain` after no funding was found;
  it correctly did not become safe.
- `0x01A7f712`: confirmed contract-mediated funding caused a terminal unsafe
  rejection in `4100.6 ms`.
- `0xd9361369`: confirmed prior-Pons evidence caused a terminal unsafe rejection
  in `2122.6 ms`.
- `0x9B69c82F`: cheap gates completed in `499.6 ms`, but the filter was still
  incomplete at unlock before shutdown.

The shared resolver telemetry recorded 125 completed resolution jobs. Of those,
88 exceeded seven seconds. Status and mean duration were:

| Resolver status | Count | Mean duration | Over seven seconds |
| --- | ---: | ---: | ---: |
| `complete` | 57 | `11064.2 ms` | 29 |
| `provider_error` | 50 | `57613.7 ms` | 47 |
| `truncated` | 7 | `99552.7 ms` | 7 |
| `indexing_uncertain` | 6 | `909.6 ms` | 0 |
| `incomplete_evidence` | 5 | `16654.5 ms` | 5 |

Across 674 fetched history pages, the debug diagnostics recorded 25,396 items,
1,213 known-router rows, 1,213 parent lookup requests, 1,093 resolved parent
initiators, and 120 failed parent lookups. The failed parent lookup errors were 60
`ReadTimeout` and 60 `HTTPStatusError`. Cumulative page duration was approximately
4,977 seconds and cumulative router-parent trace duration approximately 1,333
seconds.

The latest debug records prove router attribution is functioning for some full
resolver scans: one address completed with one router row and one resolved parent,
while a later address completed with two router rows and two resolved parents, both
marked `router_trade_proceeds`. The available records do not by themselves prove
that those scans were background-owned rather than admission-owned. They also do not
prove that the hot admission path can finish safe direct-funder lineage within its
deadline.

## 3. Findings matrix

| ID | Finding | Live-code/log proof | Required consequence |
| --- | --- | --- | --- |
| `PONS-HOT-01` | The launch filter waits for the full root result when the root has material funding. | `_apply_provenance_gates()` calls `_resolve_provenance()` and then `_resolve_lineage()`; `_resolve_provenance()` returns the full result for non-`COMPLETE_SAFE` hot outcomes. | Publish and consume decision-critical safe lineage before full enrichment completes. |
| `PONS-HOT-02` | The root-provenance lineage path is synchronously awaited by the filter. | `_resolve_lineage(..., root_provenance=provenance)` directly awaits `resolve_lineage()`; the returned lineage is processed only after that await. | A mature direct funder must be able to produce a safe admission result without waiting for unrelated enrichment. |
| `PONS-HOT-03` | The existing hot outcome model already has a hot/full split, but the common material-funder path does not emit a usable safe outcome early enough. | `ProvenanceResolutionHandle` exposes `hot_outcome()`, `full_result()`, and `release()`; `_resolve_uncached()` publishes the hot future during the scan; runtime already owns a background tracker. | Extend the existing typed handle flow instead of adding a parallel result hierarchy. |
| `PONS-HOT-04` | One resolution permit is held around the complete uncached scan, creating a capacity-sharing risk. | `_resolve_uncached()` enters `_resolution_semaphore` before `_resolve_uncached_impl()` and releases it only after the full result is built. The baseline completion records reported `queue_wait_ms=0.0`, so semaphore starvation is not proven by this sample. | Measure hot/background overlap and protect hot admission from full-scan capacity if the live call graph confirms contention; preserve lifecycle ownership and coalescing. |
| `PONS-HOT-05` | Router parent attribution is performed inside page scanning and can consume several seconds. | `_scan_v2_history()` calls `_resolve_router_initiators()` before emitting page diagnostics; live pages recorded parent traces up to approximately seven seconds. | Keep router safety semantics, but bound and prioritize decision-critical parent attribution. |
| `PONS-HOT-06` | Provider failure, truncation, and indexing uncertainty are distinct from confirmed unsafe evidence. | `_blockscout_error_gate_result()` maps typed statuses to `blockscout_error_*`; live logs contain all these classes. | Preserve fail-closed `BLOCKSCOUT_ERROR` behavior and never turn a failed scan into complete safe. |
| `PONS-HOT-07` | Confirmed unsafe hot outcomes are already reaching the trader rejection path. | Live `contract_mediated_funding_detected` and `prior_pons_creator_detected` outcomes produced terminal buy rejections. | Do not weaken or reorder unsafe short circuits while adding safe short circuits. |
| `PONS-HOT-08` | The seven-second provenance setting is live, while configuration documentation describes approval and provenance budgets as potentially additive. | `PonsLaunchQualityConfig` documents a possible one-second approval plus seven-second provenance path; launch-filter task orchestration uses concurrent tasks and the actual remaining deadline must be verified. | Establish one measured maximum admission budget and preserve a hot-read target of approximately five seconds. |
| `PONS-HOT-09` | No complete-safe outcome was emitted during the observed runtime. | `pons_provenance_hot_outcome` contained incomplete and hot-unsafe outcomes but no `complete_safe`; no entry or alert rows were written. | Acceptance must prove a safe fixture reaches both buy and alert authorization before the unlock boundary. |
| `PONS-HOT-10` | The alert worker is not suppressing eligible launches after the filter. | Alert backlog and family counters remained zero because no unified safe decision produced a Pons enqueue. | Keep alert and buy authority unified; fix admission production rather than adding an alert-side bypass. |

## 4. Mandatory claim-verification gate

Before writing production code, the coding agent must:

1. Read the complete live implementations and callers for
   `PonsDeployerProvenanceClient`, `resolve_with_handle()`, `_resolve_uncached()`,
   `_resolve_uncached_impl()`, `_scan_v2_history()`,
   `_resolve_router_initiators()`, `resolve_lineage()`,
   `_resolve_lineage_hop()`, `_resolve_provenance()`, `_resolve_lineage()`,
   `_apply_provenance_gates()`, `_blockscout_error_gate_result()`, and the final
   `PonsVaultTrader` unlock/fire path.
2. Confirm the live field contracts and all callers for
   `ProvenanceHotOutcome`, `DeployerProvenance`, `ProvenanceResolutionHandle`,
   `DeployerLineage`, `LaunchFilterDecision`, and graph metadata serialization.
3. Confirm that `resolve_with_handle()` and `resolve()` share inflight tasks,
   waiter counts, cache entries, release causes, and final-consumer cancellation.
   Do not alter these semantics while introducing early safe publication.
4. Trace the actual `PonsLaunchQualityConfig` merge from Pydantic defaults through
   `config/pons/pons.yaml` and `bots/pons-sniper.yaml`. Verify the effective values
   of `deployer_provenance_timeout_s`, `approval_scan_timeout_s`,
   `deployer_provenance_max_concurrency`, `deployer_provenance_max_connections`,
   `deployer_lineage_max_hops`, `block_unknown_no_material_lineage`,
   `block_unknown_unresolved`, `allow_unknown_partial_lineage`, and
   `provenance_debug_capture_enabled`. Confirm whether either unknown-lineage
   setting is consulted by the final admission path; the current
   `_blockscout_error_gate_result()` comments state that configuration knobs for
   allowing unknown lineage are intentionally bypassed there, but this must be
   reverified at every caller.
5. Reconstruct the observed runtime window from the logs and SQLite database. Keep
   the evidence counts above as the baseline, but record any changed log rotation,
   restart, or schema condition before using them.
6. Inspect git history and blame for the hot-outcome handle, background tracker,
   router attribution, seven-second budget, no-material classification, and
   unlock-boundary changes. Preserve deliberate safety and lifecycle decisions.
7. Inspect analogous working patterns in the repository for priority task ownership,
   bounded background work, coalesced handles, structured stage telemetry, and
   fail-closed execution gates before introducing any new coordination primitive.
8. Flag every discrepancy or uncertainty before implementation. Live code,
   effective configuration, tests, and captured runtime evidence override stale
   prompt line numbers or unsupported incident assumptions.

## 5. Required behavior contract

### 5.1 Decision-critical safe outcome

Use the existing `ProvenanceHotOutcome` and `ProvenanceResolutionHandle` contracts,
or a minimally extended version of them, to publish a `COMPLETE_SAFE` result as soon
as the existing safety predicates are fully proven for the decision-critical path.
The hot outcome must carry every field required by downstream age, feeder, maturity,
router, and safety gates, including:

- evaluated address and lineage addresses;
- first-seen evidence and age-resolution state;
- direct funder, value, timestamp, transaction hash, endpoint and route evidence;
- external/internal scan completeness and parser completeness;
- pagination/truncation state;
- sender nonce, inbound/outbound counts, distinct funders, burst metrics;
- contract, proxy, implementation, sweep, router, prior-Pons, and parent-attribution
  flags;
- terminal reason and maturity classification.

`COMPLETE_SAFE` is valid only when no decision-critical field is unknown. It must not
mean merely that the HTTP response succeeded or that one page parsed successfully.
An early safe handoff before optional enrichment is permitted only when the agent
identifies and verifies an existing decision-critical predicate showing that the
unexamined enrichment cannot change the admission result. If an unexamined page,
ancestor, parent trace, or route can still change safety, that work remains
decision-critical and must complete within the same deadline or produce
`BLOCKSCOUT_ERROR`.

### 5.2 Direct CEX, bridge, and relay lineage

For material funding, evaluate the creator, direct funder, and each resolved
non-mature ancestor using the existing predicates. A verified bridge or relay route
is evidence to be evaluated, not an admission bypass.

Treat a route as safe only after the payout/source wallet passes the existing mature
CEX/bridge predicate and all route, age, nonce, activity, completeness, and unsafe
evidence fields required by that predicate are present. Preserve the existing
cross-chain route and self-originated bridge rules; do not treat a creator-originated
route as automatically safe.

If the direct funder or any required ancestor is unresolved, the result remains
`BLOCKSCOUT_ERROR` and suppresses both permissions. Do not wait for optional full
enrichment after the decision-critical safety proof has completed.

### 5.3 Unsafe and error outcomes

Retain immediate unsafe publication for confirmed:

- non-router contract-originated funding;
- external router-mediated funding after parent initiator resolution;
- delegated/EIP-7702, implementation, or sweep evidence;
- prior-Pons creator activity;
- blacklisted graph evidence;
- feeder syndicate or other existing unsafe predicates.

Known-router inbound rows remain provisional until parent initiator resolution. A
creator-initiated router trade proceeds row must remain route evidence and must not
become an external funder, burst funder, `via_dex_router`, or `router_funding_detected`.
An unresolved router parent remains `BLOCKSCOUT_ERROR`, never safe.

Map timeout, `ReadTimeout`, `HTTPStatusError`, malformed data, parser incompleteness,
pagination truncation, endpoint disagreement, and indexing uncertainty to typed
Blockscout error states. Never reinterpret these as empty complete history.

### 5.4 No-material evidence

Only a genuinely complete no-material result may use the configured
`block_unknown_no_material_lineage=false` policy. The result must have:

- complete external and internal scans;
- exhausted pagination on both endpoints;
- parser-complete responses;
- resolved first-seen activity;
- no stale/fresh-wallet indexing uncertainty;
- no unresolved router parent;
- no unsafe evidence.

The setting must not allow timeout, provider error, parser failure, truncation, or
indexing uncertainty to reach admission.

### 5.5 Trading and alert authorization

Return the unified `LaunchFilterDecision` as the only authorization source. A
decision-critical safe result must set both `buy_allowed` and `alert_allowed` through
the existing decision construction. An error or unsafe result must set both false.

Presigning may continue, but the unlock boundary must require a completed safe
decision before firing the transaction or enqueueing `PONS_LAUNCH`. Full enrichment,
graph hydration, cross-chain persistence, and diagnostics may continue through the
lifecycle-owned background tracker after safe handoff.

## 6. Required implementation changes

### Change 1: Establish the hot/full resolver handoff

Modify the existing handle and launch-filter flow so the material-funder path does
not await the full root scan merely to learn whether a direct funder or mature
ancestor is safe. The hot outcome must be able to carry the candidate needed to start
decision-critical lineage evaluation, and lineage evaluation must be able to publish
its own confirmed safe or unsafe outcomes to the admission consumer.

When `COMPLETE_SAFE` is published, transfer ownership of the existing full-resolution
task/handle
to the existing background task tracker. The foreground consumer must release its
handle exactly once, and background ownership must keep the shared task alive until
full enrichment completes or its explicit background deadline/cancellation occurs.
When the final consumer disappears, preserve existing cancellation behavior.

Do not publish safe merely because a hot task completed without an unsafe flag. The
hot result must satisfy the complete decision-critical predicate in section 5.

**Pattern reference:** `ProvenanceResolutionHandle.hot_outcome()`,
`full_result()`, and `release()`; `_resolve_provenance()` safe enrichment handoff;
`PonsLaunchFilterEngine.set_background_task_tracker()`; runtime lifecycle task
registration; and existing `PonsVaultTrader` filter-ready ownership.

### Change 2: Add decision-priority scheduling without a second client

Prevent long background scans from consuming all effective resolution capacity while
a launch admission is waiting. Use the existing lifecycle-owned client, request
semaphore, resolution semaphore, cache, and coalescing keys. Introduce only the
smallest verified coordination mechanism needed to distinguish hot admission work
from background enrichment.

Hot work must receive reserved or priority capacity for creator scans, required direct
funder scans, required ancestor scans, and required router parent attribution.
Background graph hydration, full pagination, creator-history backfill, and other
enrichment must yield to hot work and remain bounded. Do not increase concurrency,
connection limits, retries, page size, or provider timeout as a substitute for
scheduling.

Preserve serial pagination per address and deduplicate parent transaction hashes.
Make cancellation and handle release observable by phase and cause. Ensure a
background task cannot cancel or overwrite a still-consumed hot decision.

**Pattern reference:** `_resolution_semaphore`, `_request_semaphore`, inflight
coalescing in `resolve_with_handle()`, `_release_resolution_waiter()`, and the
lifecycle-owned background task tracker. Reuse existing task cancellation and
resource cleanup patterns elsewhere in the runtime.

### Change 3: Bound decision-critical scan work and parent attribution

Separate the work required for a safe/unsafe admission result from optional complete
history enrichment. The hot path must finish its decision-critical read in
approximately five seconds and remain under the verified seven-second outer
deadline, including any approval or cross-chain work that actually shares the
admission wall-clock budget.

Use the existing first-seen, candidate, parser, pagination, and parent-trace
contracts. Stop hot work only when the safety predicate is proven, when a confirmed
unsafe result is proven, or when the remaining deadline requires a typed
`BLOCKSCOUT_ERROR`. Do not stop early and call the result complete if an unexamined
page or required parent trace could change safety.

Use the single monotonic deadline created by `_apply_provenance_gates()` for all
decision-critical provenance, lineage, router-parent, approval, and cross-chain work
that actually participates in the admission decision. Do not reset a fresh
seven-second budget for each lineage hop or provider call. Verify the real wall-clock
relationship between the concurrently started approval and provenance tasks; resolve
the existing configuration-documentation discrepancy without silently expanding the
maximum admission window.

Background enrichment must retain the existing coalesced task, cursor, and diagnostic
state wherever the live scanner supports that handoff. If the current scanner cannot
resume from a hot-path cursor, do not invent cursor transfer or silently start a
duplicate unbounded scan; record the discrepancy and use the existing full task with
an explicit bounded lifetime and clean cancellation. Do not permit the multi-minute
scans observed in the baseline to accumulate indefinitely.

For router rows, retain the current semantics: trace only relevant positive inbound
router evidence, resolve the parent initiator through the existing client, classify
self-originated proceeds separately, and fail closed when attribution cannot finish.

**Pattern reference:** `_scan_v2_history()` page/cursor loop,
`_resolve_router_initiators()`, `ProvenanceScanDiagnostics`,
`_remaining_timeout_s()`, and `resolve_lineage()` bounded hop traversal. Reuse the
existing serial pagination and cancellation behavior rather than inventing a second
scanner.

### Change 4: Make the safe lineage decision consumable before enrichment

When a direct funder or ancestor becomes a verified mature terminal, construct a
complete `COMPLETE_SAFE` hot outcome with the same fields used by the full
`DeployerProvenance` and `DeployerLineage` result. Publish it through the existing
hot outcome sink/handle path before waiting for unrelated full-history work.

Ensure the root-provenance path in `_apply_provenance_gates()` consumes that hot safe
outcome rather than waiting for `full_result()` or the complete graph write. Preserve
all existing unsafe early-return behavior and blacklist persistence.

Do not await `_start_cross_chain_route()` or `_resolve_cross_chain_route()` merely
because a provenance transaction hash exists if the route cannot change an already
proven direct-funder safety decision. If route evidence is decision-critical for the
specific funding path, evaluate it under the same deadline and keep unresolved route
evidence fail closed. Preserve cancellation on unsafe/error returns and retain the
existing mature-boundary requirement for verified self-bridge routes.

For complete no-material roots, retain the existing complete-scan requirements. For
material roots, require the direct-funder/ancestor evidence needed by the existing
maturity predicate before allowing the early safe handoff.

**Pattern reference:** `resolve_lineage()` mature-infrastructure terminal handling,
`_resolve_lineage_hop()` hot/full handle consumption,
`_hot_outcome_from_provenance()`, `ProvenanceHotOutcome.as_provenance()`,
`_start_cross_chain_route()`, `_resolve_cross_chain_route()`,
`_self_bridge_has_mature_boundary()`, and the existing graph-write deferral path in
`_apply_provenance_gates()`.

### Change 5: Preserve and improve failure classification

Keep `BLOCKSCOUT_ERROR` as the admission classification for all unresolved evidence.
Preserve distinct diagnostic reason codes for timeout, provider error, parser
incompleteness, pagination truncation, indexing uncertainty, unresolved router
parent, and graph persistence failure. Do not use generic unknown configuration
switches to override the error gate.

Do not convert `HTTPStatusError`, `ReadTimeout`, a missing parent transaction, a
malformed page, or a truncated scan into a complete no-material result. If a separate
confirmed unsafe witness exists, it may publish `HOT_UNSAFE` immediately according
to the existing safety precedence; otherwise the result is an error.

**Pattern reference:** `_blockscout_error_gate_result()`,
`ProvenanceResolutionStatus`, `_classify_unknown_lineage_reason()`,
`_hot_outcome_from_provenance()`, and existing fail-closed trader decisions.

### Change 6: Keep observability sufficient to prove the fix

Extend the existing debug telemetry, without adding a second evidence store, to
record for every hot and background resolution:

- correlation/phase ownership and whether the work is hot or background;
- queue wait, request wait, page duration, parent-trace duration, cumulative scan
  duration, and time remaining at each decision;
- hot outcome publication time and reason;
- full-result handoff time, background ownership, release cause, and cancellation;
- router rows detected, parent requests/resolutions/failures/unresolved rows;
- final `COMPLETE_SAFE`, `HOT_UNSAFE`, or `BLOCKSCOUT_ERROR` decision and whether it
  reached the unlock boundary;
- bounded endpoint, cursor, page, item, parser, block/timestamp, and response-hash
  diagnostics already established by Prompt 34.

Keep addresses and hashes bounded/redacted according to existing logging policy, and
never log secrets or unbounded descriptions/payloads. Ensure debug-level events are
actually emitted in the runtime configuration and remain parseable by the existing
log analysis workflow.

**Pattern reference:** existing `structlog` Pons stage events,
`ProvenanceScanDiagnostics`, `pons_provenance_hot_outcome`,
`pons_provenance_resolution_completed`, `pons_unlock_ready`,
`pons_launch_filter_incomplete_at_unlock`, and the current metadata serialization
and redaction boundaries.

## 7. Tests, replay, and live verification

Add or update focused tests using the existing Pons test and replay conventions.
Deterministic fixtures may verify parser, typed-status, handle, ordering, safety,
coalescing, and cancellation contracts. Do not use synthetic mocks to claim that
Blockscout latency or provider behavior matches production when live logs or an
existing bounded probe can establish that fact.

Required coverage includes:

- material direct-funder lineage reaching `COMPLETE_SAFE` before full enrichment;
- mature CEX/bridge/relay terminal evaluation with complete hot fields;
- verified self-originated bridge routes requiring the existing mature boundary;
- creator-initiated router proceeds excluded from funding candidates;
- external router funding remaining `HOT_UNSAFE`;
- unresolved router parent remaining `BLOCKSCOUT_ERROR`;
- direct contract-originated funding remaining unsafe;
- timeout, `ReadTimeout`, `HTTPStatusError`, malformed row, malformed cursor,
  endpoint disagreement, truncation, and indexing uncertainty remaining errors;
- complete no-material evidence requiring exhausted pagination and first-seen data;
- incomplete safe handoff continuing through the lifecycle-owned background tracker;
- final-consumer cancellation and coalesced consumer survival;
- presigning retained while unlock firing and alert enqueue require the unified safe
  decision;
- no alert or trade for any unsafe/error result;
- metadata bounds, response hashing, redaction, debug-level emission, and config
  merge parity.

Run the focused Pons provenance, launch-filter, lineage, runtime, and trader tests
first. Then run `poetry run mypy src/`, `poetry run black src/ --check`,
`poetry run ruff check src/`, and `git diff --check`. Run the relevant full Pons
test set and record pre-existing or unavailable failures separately.

Do not add deterministic provider-latency tests or synthetic provider mocks as proof
of production Blockscout timing. Use redacted replay fixtures for parser and safety
contracts, existing transport seams for error handling, and a bounded live probe or
post-restart telemetry window for actual provider latency and failure rates.

Before claiming production improvement, run a bounded sanitized live probe or use a
fresh post-restart telemetry window with actual configured Blockscout data. Report:

- sample size and runtime window;
- p50/p90 hot decision duration;
- count and percentage of `COMPLETE_SAFE`, `HOT_UNSAFE`, and `BLOCKSCOUT_ERROR`;
- count of `pons_launch_filter_incomplete_at_unlock`;
- parent lookup request/resolution/failure rates;
- background scan duration and cancellation distribution;
- safe decision to `PONS_LAUNCH` enqueue and trade-fire correlation.

The live result must demonstrate at least one genuinely safe candidate reaching both
buy and alert authorization, while the negative fixtures and observed unsafe cases
remain rejected. Do not claim that all good tokens are admitted from a single sample;
report the observed cohort and limitations.

## 8. Required deliverables

The coding agent must deliver:

1. The minimal production source/config changes required by the verified contract.
2. Focused tests and sanitized replay fixtures where the existing test architecture
   requires them.
3. Updated bounded diagnostics and a post-change live telemetry summary.
4. A discrepancy record for every prompt claim that differed from live code,
   configuration, logs, schemas, or provider behavior.
5. A requirement traceability matrix mapping each change above to modified files,
   focused tests, and verification evidence.
6. A clear list of pre-existing, unavailable, or intentionally unverified results.

Do not report a successful remediation merely because mypy, formatting, or unit tests
pass. The acceptance result must show that a decision-critical safe provenance result
can reach the existing unified trading and alert path before the unlock boundary,
while incomplete evidence remains fail closed.

## 9. Final mandatory caveat

Before writing a single line of code, double-check every claim and assumption in this
prompt against the live checkout. Review the pertinent source files, tests, logs,
database tables, configuration layers, git history, and existing probes. Confirm that
every module name, function signature, dataclass field, configuration key, endpoint,
semaphore, cache/coalescing relationship, lifecycle owner, handle call site, and
cancellation path referenced here is accurate. Explicitly flag any discrepancy,
uncertainty, stale evidence, unsupported provider assumption, or architectural
relationship that does not match the live code, and resolve or narrow it before
proceeding with implementation. Do not silently invent a fix for an unverified
claim.
