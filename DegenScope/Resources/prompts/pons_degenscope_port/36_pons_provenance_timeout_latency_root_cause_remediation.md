# TASK: Pons Provenance Timeout Root-Cause Remediation and Sub-Seven-Second Hot Admission

## Executor contract

Implement this remediation in the current `main` checkout of
`DegenScope-V2-Production`. The task addresses a live Pons admission failure in
which Blockscout-backed provenance work frequently reaches the seven-second
unlock boundary before producing an authorization result. The objective is to
make decision-critical safe provenance available before unlock for eligible
direct-funder and mature-lineage candidates while preserving fail-closed safety,
the existing unified buy/alert decision, complete background enrichment, and all
existing ownership and cancellation contracts.

This is a production safety and latency task. Do not solve it by allowing
unknown evidence, treating provider errors as empty history, bypassing router or
contract checks, assuming Blockscout ordering, disabling pagination, removing
the unlock-boundary check, adding a second provider/client, or adding a second
trade or alert authorization path.

Before editing, complete the verification gate in §11. If any referenced symbol,
caller, configuration value, provider contract, or architectural relationship
differs from the live checkout, record the discrepancy and resolve it against
the live code before implementation.

## 1. Objective and verified incident context

The previous runtime review covered a timestamped UTC window on 2026-08-04,
approximately 06:07–10:10. The figures below are investigation evidence, not
evergreen production assumptions; rerun the same queries after any restart or
log rotation.

Observed pipeline behavior:

| Observation | Count or result |
| --- | ---: |
| Launches reaching trader presign flow | 293 |
| Final launch-filter decisions | 283 |
| Incomplete at unlock | 10 |
| Candidates completing `cheap_gates` and entering provenance | 48 |
| Cheap-pass candidates with completed provenance decisions | 40 |
| Cheap-pass candidates incomplete at unlock | 8 |
| Safe `COMPLETE_SAFE` outcomes | 0 |
| Cheap-pass candidates with Blockscout timeout/error rejection | 16 |
| Final decisions with both buy and alert permissions true | 0 |

The 16 Blockscout failures were timeout-shaped rather than confirmed unsafe
results: eight were classified as `blockscout_error_timeout` and eight as
`blockscout_error_timeout_or_exception` in the reviewed window. They therefore
cannot be treated as proof that all 16 tokens were unsafe. Some corresponding
resolver jobs continued in background and later reached complete or truncated
statuses, proving that the seven-second admission boundary can reject work that
eventually resolves.

For the 40 completed cheap-pass provenance decisions, observed final reasons
also included contract-mediated funding, prior-Pons creators, indexing
uncertainty, and other fail-closed provider outcomes. These safety rejections
must remain terminal when their evidence is decision-critical.

Observed hot-stage timings for the same window were approximately:

- cheap-gate p50: 567 ms;
- provenance-stage p50: 5.27 s;
- provenance-stage p90: 7.02 s;
- provenance-stage maximum: 7.05 s.

The dominant latency evidence was not local parsing. Blockscout page requests
often took multiple seconds, and router-parent traces produced pages with
dozens of parent transaction requests. Historical diagnostic totals recorded
1,213 router-parent requests, 120 failed parent lookups, and approximately 1,333
seconds of cumulative router-parent tracing. Individual background resolutions
were observed taking tens or hundreds of seconds while scanning many serial
pages.

## 2. Findings matrix

| ID | Finding | Live-code/evidence anchor | Required consequence |
| --- | --- | --- | --- |
| `PONS-LAT-01` | Resolution work can hand off to background, but subsequent HTTP operations remain admitted as hot work. | `_resolve_uncached()` switches the resolution lease through `_PhaseLease.switch_to_background()`, while `_get_v2_address_endpoint()`, `_get_v2_transaction()`, and relay HTTP work acquire `_request_semaphore.slot("hot")`. | Propagate phase ownership to every request admission so background work cannot consume reserved hot request capacity. |
| `PONS-LAT-02` | Router-parent attribution fans out across every router row on every scanned page. | `_scan_v2_history()` calls `_resolve_router_initiators()` before page completion; `_resolve_router_initiators()` creates one task per unique router transaction hash. | Resolve only decision-critical selected candidates on the hot path; preserve complete attribution as background enrichment. |
| `PONS-LAT-03` | The HTTP request timeout and the whole provenance deadline are both seven seconds in the effective runtime. | Runtime construction passes `deployer_provenance_timeout_s` to `PonsDeployerProvenanceClient.from_launch_quality()`; `_ensure_client()` creates the client with that timeout; launch filtering also derives the shared admission deadline from the same setting. | Make every hot request and retry deadline-aware so no operation can consume more than the remaining admission budget. |
| `PONS-LAT-04` | Retry handling can outlive the hot decision window. | `_get_v2_address_endpoint()` and `_get_v2_transaction()` retry broad exceptions, including timeout/status failures, while the caller owns a shorter shared deadline. | Preserve configured retry policy, but skip or terminate retries when the shared deadline cannot support them. Never convert the resulting error into safe evidence. |
| `PONS-LAT-05` | Safe lineage prefetch begins only after root candidate publication, while candidate publication currently follows both complete root scans. | `_resolve_provenance_with_lineage()` awaits `candidate_outcome()`; `_resolve_uncached_impl()` invokes `candidate_sink` after root endpoint scans produce a combined candidate. | Introduce a typed, provisional candidate handoff where safety permits; cancel stale lineage prefetch when the candidate changes; require final root/lineage agreement before `COMPLETE_SAFE`. |
| `PONS-LAT-06` | Increasing capacity cannot repair incorrect phase admission or unbounded router fanout. | Effective limits are configured through `deployer_provenance_max_concurrency` and `deployer_provenance_max_connections`; current defaults are eight and sixteen. | Evaluate capacity only after phase and fanout fixes. Any increase must be evidence-gated, configuration-owned, and checked against provider error rates. |
| `PONS-LAT-07` | The final trader boundary is correctly fail-closed but currently sees no safe unified decision. | `PonsVaultTrader` consumes `LaunchFilterDecision` at unlock and rejects when either permission is false. | Preserve the final check unchanged and prove that one genuinely safe candidate reaches both permissions without adding an alternate path. |

## 3. Scope and invariants

Preserve these existing boundaries unless the verification gate proves a current
contract differs:

- one lifecycle-owned `httpx.AsyncClient` in
  `PonsDeployerProvenanceClient`;
- existing request and resolution semaphores, cache, inflight coalescing,
  `ProvenanceResolutionHandle` waiter accounting, exact-once release, final
  consumer cancellation, and lifecycle cleanup;
- existing Blockscout v2 endpoints, serial pagination per address, page size,
  parser, transaction-hash deduplication, and bounded page count;
- typed `DeployerProvenance`, `ProvenanceHotOutcome`,
  `ProvenanceResolutionHandle`, `DeployerLineage`, and `LaunchFilterDecision`;
- existing contract, router, EIP-7702, proxy, implementation, sweep,
  prior-Pons, feeder, age, nonce, activity, burst, maturity, and cross-chain
  predicates;
- graph persistence and the lifecycle-owned background task tracker;
- presigning before unlock and the final unlock-boundary check in
  `PonsVaultTrader`;
- `LaunchFilterDecision` as the only authority for both buy and alert
  permissions.

Do not add a new provider, second HTTP client, second evidence store, schema
migration, static trusted-address exemption, alternate alert policy, mempool
logic, gas-priority logic, or unbounded provider-payload persistence.

## 4. Required behavior contract

### 4.1 Phase-aware request admission

Every Blockscout and existing relay request must be admitted under the phase of
the owning resolution. Hot work must retain the reserved hot capacity and must
have priority over queued background work. Background work must be capped at the
existing capacity minus one, unless verified effective configuration and tests
justify a different bounded reservation.

The phase must follow a resolution through root scans, router-parent lookups,
lineage hops, and any full-result enrichment. A hot-to-background handoff must
release hot request capacity before background requests are admitted. A
background task must not continue to acquire request slots as hot work after
handoff.

Cancellation must release both resolution and request admission exactly once.
Coalesced consumers must share the underlying work and must not cancel it until
the final consumer is released, except where the existing final-consumer
cancellation contract explicitly requires cancellation.

**Pattern reference:** Reuse `_PhaseAdmission`, `_PhaseSlot`, `_PhaseLease`,
`_resolution_semaphore`, `_request_semaphore`, and the existing inflight waiter
release flow in `PonsDeployerProvenanceClient`. Extend the existing phase
contract instead of creating another scheduler or semaphore hierarchy.

### 4.2 Deadline-aware provider calls

Carry the single monotonic admission deadline into every decision-critical
Blockscout request and router-parent request. The effective request timeout must
never exceed the remaining deadline. A retry may occur only when the remaining
deadline still permits it; otherwise the request must terminate with its typed
provider failure. Do not convert timeout, HTTP status, malformed response,
pagination, or parser failures into complete evidence.

The full background result may continue under its existing lifecycle and
enrichment ownership after the hot consumer has received a terminal hot outcome,
but the hot consumer must never wait on work whose deadline has expired.

**Pattern reference:** Reuse `_remaining_timeout_s()` and the shared deadline
propagation already used by `launch_filter.py` for approval, recency, lineage,
and cross-chain tasks. Preserve the existing typed status mapping in
`_blockscout_error_gate_result()`.

### 4.3 Decision-critical router-parent attribution

Keep router semantics unchanged: creator-originated router proceeds may remain
safe only when the existing parser and initiator checks prove that fact; external
router funding, unresolved selected router parents, and contract-mediated paths
remain unsafe or incomplete according to the existing predicates.

Change the hot scan so it does not resolve every historical router row before
page completion. It must identify the currently decision-relevant candidate
transactions and resolve the parent transaction evidence required for those
candidates. If later serial pages produce an earlier or otherwise decision-
relevant candidate, the candidate must be replaced and its required parent
evidence resolved. Non-selected historical router rows must be retained for
complete background enrichment rather than blocking hot admission.

The implementation must not assume Blockscout ordering. It must preserve the
existing serial cursor progression and candidate-change behavior. If the
selected candidate's parent attribution remains unresolved, the hot result must
remain incomplete/error and suppress both permissions.

**Pattern reference:** Reuse `_scan_v2_history()` parser/tally state,
`_resolve_router_initiators()` transaction-hash deduplication,
`KNOWN_DEX_ROUTERS`, route evidence, and the existing background full-result
drain. Narrow hot work to decision-critical hashes while retaining the existing
complete scan for background persistence.

### 4.4 Candidate publication and stale lineage prefetch

Extend the existing typed candidate publication path so launch filtering can
start lineage work as soon as the current candidate is usable for prefetch and
the existing scan has proven the handoff cannot authorize from incomplete
evidence. A provisional candidate is not a safe authorization.

When a later page changes the candidate, cancel the stale lineage prefetch using
the existing cancellation and handle-release contract, then start lineage work
for the replacement candidate. Do not allow a stale lineage result to combine
with a different root candidate.

`COMPLETE_SAFE` requires all of the following for the same candidate:

- complete decision-critical root evidence;
- complete parser and pagination evidence;
- resolved selected router parents where applicable;
- no contract, proxy, sweep, delegated, prior-Pons, feeder, or other unsafe
  witness;
- mature or otherwise permitted lineage under the existing predicates;
- agreement between final root evidence and final lineage evidence;
- no timeout, provider error, indexing uncertainty, unresolved hop, or stale
  candidate state.

If these conditions cannot be proven before the shared deadline, return the
existing fail-closed error/incomplete result and keep both permissions false.

**Pattern reference:** Reuse `ProvenanceResolutionHandle.candidate_outcome()`,
`hot_outcome()`, `full_result()`, and `release()`; the mature-infrastructure
terminal handling in `resolve_lineage()`; and the existing background tracker in
`PonsLaunchFilterEngine` and `PonsRuntime`.

### 4.5 Unified launch-filter and unlock behavior

Keep `LaunchFilterDecision` as the single result consumed by both alert and buy
flows. Unsafe, incomplete, provider-error, timeout, stale-lineage, and invalid
results must set both `buy_allowed` and `alert_allowed` to false.

Preserve presign retention, unlock cancellation, and the final trader boundary.
The trader must not authorize from a provisional candidate or from a background
enrichment result that arrives after the unlock decision.

**Pattern reference:** Reuse `_apply_provenance_gates()`,
`_resolve_provenance_with_lineage()`, `LaunchFilterDecision`, and
`PonsVaultTrader._handle_launch_after_admission()`.

## 5. Capacity calibration

The current effective limits must be verified from the real configuration merge.
Do not blindly increase them to hide starvation.

After implementing phase propagation, deadline handling, and router fanout
reduction, run deterministic resolver load tests and a bounded live/restart soak
comparing the current capacity with a candidate increase. The agent must evaluate
at least the existing eight-request/eight-resolution configuration and a
configuration with twelve request/resolution slots. Connection capacity must be
evaluated consistently with the selected concurrency; do not increase it without
evidence that the provider and client can use it without increasing timeout or
HTTP-status failures.

If twelve slots materially reduce hot queue/request delay and keep provider error
rate, cancellation behavior, connection usage, and background completion within
safe bounds, make the increase through the existing typed configuration and YAML
overlay path, with bounded validation and a rollback value. If it does not, keep
the existing limits and report the measured result. No capacity increase may
replace the phase-admission or router-fanout fixes.

**Pattern reference:** Reuse `PonsLaunchQualityConfig`, its Pydantic validation,
the effective YAML overlay loader, and the existing `from_launch_quality()`
construction path. Reuse existing runtime metrics and soak methodology rather
than adding a second configuration source.

## 6. Required implementation locations

The agent must verify exact live signatures before editing and then implement the
smallest coherent changes in these areas:

1. `src/degenscope_v2/pons/deployer_provenance.py`
   - phase propagation from resolution handoff to request admission;
   - shared deadline-aware Blockscout and parent requests;
   - selected-candidate router-parent work;
   - candidate replacement and stale prefetch cancellation;
   - preservation of cache, coalescing, handle ownership, status mapping, and
     bounded background enrichment.
2. `src/degenscope_v2/pons/launch_filter.py`
   - candidate/lineage coordination;
   - final root/lineage agreement;
   - unified fail-closed decision mapping;
   - no authorization from provisional or stale results.
3. `src/degenscope_v2/core/config.py`, `config/pons/pons.yaml`, and
   `bots/pons-sniper.yaml`, only if the capacity calibration proves a change is
   justified.
4. Existing runtime/trader integration only where required to preserve task
   tracking, unlock cancellation, and structured decision handoff. Do not create
   a second authorization path.

## 7. Required focused tests

Add or update deterministic tests for:

- background requests using background admission after hot handoff;
- queued hot requests taking priority over queued background requests;
- exact-once release across normal completion, timeout, cancellation, coalescing,
  and final-consumer cancellation;
- request timeout bounded by the shared remaining deadline;
- retry suppression when the remaining deadline cannot support another attempt;
- router pages containing many historical rows but only one decision-critical
  candidate parent lookup on the hot path;
- candidate replacement when a later serial page changes the candidate;
- stale lineage cancellation and rejection of stale root/lineage combinations;
- direct-funder safe admission, mature CEX/bridge/relay lineage, self-bridge,
  router proceeds, external router funding, unresolved router parents,
  contract-mediated funding, proxies, sweeps, delegated accounts, prior Pons,
  and every typed provider/parser/pagination/timeout status;
- no premature `COMPLETE_SAFE` when root pagination, parser completeness, or
  selected router attribution remains unresolved;
- complete no-material safe handling and incomplete no-material rejection;
- one shared deadline across approval, provenance, lineage, router-parent, and
  cross-chain work;
- unified false buy/alert permissions for every unsafe or incomplete outcome;
- presign retention and final unlock cancellation;
- capacity behavior at the effective current limit and the tested twelve-slot
  candidate, if that candidate is retained.

Tests must use deterministic fake HTTP responses and controlled clocks/tasks.
They must not depend on live Blockscout availability.

**Pattern reference:** Follow the existing focused Pons test suites,
`ProvenanceResolutionHandle` lifecycle tests, fake provider clients, and
`PonsVaultTrader` unlock-boundary tests. Extend those fixtures rather than
creating a parallel test harness.

## 8. Verification and acceptance evidence

Run, in order, the focused Pons tests, the full test suite, mypy, Black, Ruff,
and `git diff --check` using the repository's Poetry commands. Include any
additional deterministic capacity or deadline test command used.

The implementation is accepted only when evidence demonstrates:

- no background request is admitted as hot after handoff;
- selected router-parent work is bounded and non-selected enrichment continues
  under background tracking;
- no hot request or retry exceeds the shared remaining deadline;
- coalescing, cancellation, ownership, and exact-once releases remain correct;
- the focused safe direct-funder/mature-lineage fixture produces one unified
  decision with both buy and alert permissions true before unlock;
- unsafe, provider-error, incomplete, stale, and unresolved cases remain false
  for both permissions;
- deterministic hot-path p90 is below seven seconds for the representative
  eligible fixture set;
- bounded live/restart verification reports the sample window, hot p50/p90,
  timeout/error counts, incomplete-at-unlock count, router-parent request and
  failure rates, background cancellation/duration, and safe buy/alert
  correlation;
- at least one genuinely safe live candidate produces both alert and buy
  authorization. If none appears, state explicitly that live acceptance remains
  unproven rather than claiming success.

## 9. Required deliverables

Provide:

1. the implementation diff and a concise file-by-file change summary;
2. the completed claim-verification gate with actual module/function/config
   anchors and every discrepancy recorded;
3. the findings-to-change trace showing how each `PONS-LAT-*` finding is fixed;
4. focused test, full-suite, typing, formatting, lint, and diff-check results;
5. capacity calibration results, including the decision to retain or change
   eight/twelve slots and the corresponding connection setting;
6. bounded live/restart evidence and explicit safe-candidate acceptance status;
7. any remaining limitation that prevents the p90 or live-safe acceptance target.

## 10. Explicit non-goals

Do not increase the seven-second safety boundary merely to improve completion
rates. Do not remove retries or pagination without a verified contract change.
Do not make provider failures safe. Do not assume Blockscout first-page or
first-row authority. Do not add an alert-only fallback, buy-only fallback,
trusted-address bypass, second client, new provider, schema migration, or
untracked background worker. Do not weaken router-parent, contract, delegated,
proxy, sweep, prior-Pons, lineage, or maturity checks.

## 11. Mandatory claim-verification gate

Before writing a single line of production code, the coding agent must:

1. Read the complete current implementations and callers for
   `PonsDeployerProvenanceClient`, `_PhaseAdmission`, `_PhaseSlot`,
   `_PhaseLease`, `resolve_with_handle()`, `_resolve_uncached()`,
   `_resolve_uncached_impl()`, `_scan_v2_history()`,
   `_resolve_router_initiators()`, `_get_v2_address_endpoint()`,
   `_get_v2_transaction()`, `resolve_lineage()`,
   `_resolve_provenance_with_lineage()`, `_apply_provenance_gates()`,
   `_blockscout_error_gate_result()`, and the final Pons trader unlock path.
2. Confirm every current field and caller contract for
   `ProvenanceHotOutcome`, `DeployerProvenance`,
   `ProvenanceResolutionHandle`, `DeployerLineage`, and
   `LaunchFilterDecision`, including graph metadata serialization.
3. Trace the effective configuration merge and verify the live values for
   provenance timeout, HTTP timeout construction, retry count, request and
   resolution concurrency, connection limits, lineage hops, and all unknown-
   evidence flags.
4. Confirm whether the current runtime truly propagates phase state to request
   admission; do not rely on this prompt's diagnosis without checking every
   request call site.
5. Reconstruct the current runtime window from `logs/pons-sniper.log`,
   `logs/pons.log`, `logs/trading.log`, `logs/alerting.log`, and
   `data/degenscope.db`, accounting for log duplication, rotation, timezone, and
   background completions.
6. Inspect relevant git history/blame and analogous functioning patterns for
   phase-priority scheduling, coalesced handles, bounded background task
   tracking, deadline propagation, router attribution, and unlock-boundary
   authorization.
7. Verify the Blockscout v2 pagination and response contract used by the live
   adapter. Do not infer ordering guarantees from current samples.
8. Record each claim as confirmed, disproved, or uncertain. If a diagnosis or
   requested change is inaccurate, flag it and revise the implementation design
   before editing.

## 12. Final mandatory caveat

Double-check every claim and assumption in this prompt before implementation.
Review the pertinent current code, tests, configuration loader, YAML overlays,
runtime wiring, persistence boundaries, and logs. Confirm that every module name,
function signature, field contract, configuration key, provider behavior, and
architectural relationship referenced here is accurate in the checkout. Flag all
discrepancies or uncertainties explicitly before writing code, and do not proceed
with an unverified diagnosis or an invented pattern.
