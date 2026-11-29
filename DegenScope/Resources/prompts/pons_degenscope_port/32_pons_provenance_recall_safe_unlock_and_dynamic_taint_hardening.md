# TASK TITLE: Pons Provenance Recall, Safe Unlock Admission, Dynamic Funding Taint & Hot-Path Hardening

> **Executor weakness header — read first.** You are a context-free implementation agent with no reliable knowledge beyond this prompt and the live `DegenScope-V2-Production` checkout. This prompt is binding only after its claims have been re-verified against current source, configuration, database, logs, tests, and git history. Do not weaken provenance or filter safety to improve apparent ranking, do not add a trusted-address list, and do not treat a prompt or prior implementation report as proof that production behavior is correct. If an anchor, signature, schema, provider contract, or finding differs from the live checkout, stop that slice, record the discrepancy in `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and use the nearest proven seam.

Follow `AGENTS.md`: Python 3.12, strict mypy, Black/Ruff formatting, absolute `degenscope_v2.*` imports, structured `structlog`, Pydantic v2 configuration, `PersistenceStore` as SQLite authority, lifecycle-owned clients/workers, bounded provider I/O, and focused tests before source gates. Do not create implementation snippets, placeholder behavior, a second source of truth, or an unowned background worker.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_32`
- **Task Type:** `implementation` (evidence-first, production safety)
- **Priority:** P0
- **Authoritative inputs:** this prompt; `AGENTS.md`; prompts `22`, `25`, `27`, `28`, `29`, `30`, and `31`; the approved plan at `docs/superpowers/plans/2026-08-01-pons-provenance-recall-and-lineage-throughput-remediation.md`; live source/configuration/database/logs/tests/spikes.
- **Depends on:** `pons_degenscope_port_29`, `pons_degenscope_port_30`, and `pons_degenscope_port_31`
- **Finding coverage:** `PONS-RECALL-01` through `PONS-RECALL-14`
- **Done when:** maturity, complete-lineage feeder checks, typed failure states, safe unlock admission, router/contract/EIP/prior-Pons evidence, dynamic cross-chain evidence where verified, graph persistence, fill-to-dump-watch propagation, focused tests, replay evidence, and all required source gates are complete.

## 2) Objective and Context

This task coordinates the remaining production fixes after investigating the rug of
`0xecC406d00e1E9C032e93346BBE4523079d73FB9f`, the rejected-token recall cohort,
the named Blockscout timeouts, and the later Pons unlock-boundary incident.

Some of the earlier hardening is already present on the current branch; this task
must verify and preserve those contracts while fixing the remaining gaps, rather
than re-implementing parallel versions. The incident funding chain was:

`0x57b0… → 0xc266… → 0xca790… → 0x9a083… → PonsLaunchFactory`.

`0xc266…` received approximately 40 inbound transfers from 40 distinct funders
and made approximately 50 outbound transfers within seconds. It was only minutes
old and had a low sender nonce. It must remain a lineage node and be rejected by
complete-lineage feeder checks before admission relies on any `0x57b0…` prior-Pons
result.

The linked launch was submitted by `0xF6AB…`, not `0x57b0…`. `0x57b0…` approved
the token, bought, and sold through SwapRouter02, but the scanned history contained
no outbound call from it to the Pons factory. Approval, buy, and sell activity must
remain distinct from factory-call-only prior-creator detection.

The recall investigation found that all seven historical `no_funding_found` cases
later showed inbound activity on Blockscout. The earlier 21 `root_error=none` cases
also showed inbound activity, split between external and internal observations.
The label therefore describes an attempted parser result, not proof that an address
was unfunded. Complete no-material evidence must be separated from provider,
parser, indexing, timeout, and failed-hop states.

The timeout investigation found `0xd427…` consuming the seven-second budget,
`0x9dfd…` resolving the root but timing out on direct funder `0xcDd37…`, and
`0xDd8F…` reaching relay-like `0x18dd…` without stopping at a verified maturity
boundary. The resolver already has typed status fields, hot/full outcome handles,
resolution/request semaphores, cache, and in-flight coalescing; adapt those seams.

The PATRICIA investigation established a separate safety failure: presigning was
timely, but provenance timed out before unlock and the unresolved result survived
until after market opening. The required invariant is presign-first and
filter-first: provenance/filter work runs during the unlock wait, `buy_allowed=True`
is required at unlock, and unresolved provenance suppresses both buy and alert.
Never bypass provenance to improve rank.

## 3) Investigation Findings Matrix

Reconfirm every row against current code before editing. These are evidence and
constraints, not permission to preserve stale behavior.

| ID | Verified finding | Production consequence |
|---|---|---|
| `PONS-RECALL-01` | `0xc266…` had about 40 distinct inbound funders and about 50 outbound transfers within seconds, but was minutes old with a low nonce. | Fresh distributors must not satisfy infrastructure termination; evaluate them as feeder lineage. |
| `PONS-RECALL-02` | Stored high-fanout infrastructure candidates are older and have much higher nonces, including values in the hundreds of thousands. | Maturity requires age, nonce, completeness, and shared activity; no static list. |
| `PONS-RECALL-03` | The incident-era resolver applied the maturity decision to the wrong address. The current resolver now classifies the resolved ancestor itself and records it as the terminal candidate. | Treat this as a regression guard. Verify that direct-funder maturity is evaluated on the resolved candidate, then address only the remaining cost of fetching a full history before a mature terminal can be recognized. |
| `PONS-RECALL-04` | `0x9dfd…` produced root success but an ancestor timeout, while logs exposed only `root_error=none`. | Persist failed address, hop, status, and terminal reason; never call this clean no-material lineage. |
| `PONS-RECALL-05` | `0xDd8F…` reached relay-like `0x18dd…` without stopping at a verified maturity boundary. | Use bounded direct-funder maturity evidence before an unnecessary upstream scan. |
| `PONS-RECALL-06` | `no_funding_found` and the 21 `root_error=none` cases were contradicted by later Blockscout inbound evidence. | Complete no-material requires complete external/internal scans and valid parser/endpoint state. |
| `PONS-RECALL-07` | An earlier implementation could lose or mislabel external/internal tally evidence. The current `_resolve_uncached_impl()` merges the two tallies and carries endpoint status; this must be regression-tested against malformed, truncated, provider-error, and no-material cases. | Preserve counts, nonce, burst, route, endpoint, and truncation state without false completeness. |
| `PONS-RECALL-08` | Provenance now starts after cheap decoded/local/Redis gates, but named-task and exception paths must be audited. | A provenance exception must never fall through to a normal `base_allowed` decision. |
| `PONS-RECALL-09` | The resolver owns request/resolution semaphores, hot/full handles, cache, coalescing, and bounded metrics. | Reuse these patterns; do not add a parallel unowned scheduler. |
| `PONS-RECALL-10` | The incident-era `_reject_feeder_syndicate_if_needed()` applied lifetime thresholds to the creator and only partial inbound/distinct-funder checks to the direct funder; it did not evaluate resolved ancestors or the direct-funder outbound threshold. The current branch has a shared six-metric helper and dedicated burst fields. | Treat the current helper as a regression anchor, then fix only remaining lineage coverage, fallback, and blacklist-scope gaps. Evaluate all six metrics on root and every non-mature ancestor. |
| `PONS-RECALL-11` | An earlier branch lost `lineage_addresses` between the filter decision and `FillResult`, and `on_fill()` armed dump-watch without lineage. The current branch carries the field through `FillResult` and passes it to `arm()`; existing evidence still needs to prove that dump-watch, rather than creator-exit backfill alone, writes the propagated blacklist rows. | Regression-test every fill path and direct `creator_dump_watch` graph evidence; repair only any path that drops lineage. |
| `PONS-RECALL-12` | Router, contract-mediated, EIP-7702, sweep, implementation, prior-Pons, graph-risk, and feeder evidence are separate unsafe classes. | Hot outcomes must preserve all established rejection reasons and not wait for irrelevant enrichment. |
| `PONS-RECALL-13` | PATRICIA timed out at the provenance boundary and was bought after unlock. | At unlock, unresolved/timeout/provider-error/partial/truncated state blocks both buy and alert. |
| `PONS-RECALL-14` | The verified cross-chain path was `0xe0d3… → 0x5bf3… → 0x5fae… → 0x7308…`; isolated cold provider calls took roughly 1.7–6.6 seconds. | Discover chains/routes dynamically, use bounded attempts, and fail closed when cold evidence is incomplete. |

## 4) Codebase Anchors — verify before edit

- `src/degenscope_v2/core/config.py`, `config/pons/pons.yaml`, and
  `bots/pons-sniper.yaml`: `PonsLaunchQualityConfig`, validators, effective loader,
  provenance/burst/maturity/unknown/unlock values, and overlay precedence.
- `config/config.yaml` and `config/pons/operator.yaml`: verify they are not
  address-evaluation policy sources; leave them unchanged.
- `src/degenscope_v2/pons/deployer_provenance.py`: `DeployerProvenance`,
  `DeployerLineage`, `_TransferTally`, `ProvenanceResolutionStatus`,
  `ProvenanceHotOutcome`, `_scan_v2_history()`, `_resolve_uncached()`, router
  tracing, `resolve_with_handle()`, `resolve_lineage()`, maturity predicates,
  pagination, cache, semaphores, cancellation, and metadata serialization.
- `src/degenscope_v2/pons/launch_filter.py`: `_evaluate_launch_impl()`,
  `_apply_provenance_gates()`, `_classify_unknown_lineage_reason()`,
  `_unknown_lineage_gate_result()`, feeder evaluation, hot outcome handling,
  named-task association, exception behavior, and final `LaunchFilterDecision` paths.
- `src/degenscope_v2/pons/creator_graph.py`: `record_lineage()`,
  `record_terminal_resolution()`, `_is_cex_or_bridge_node()`, `mark_blacklisted()`,
  metadata parsing, snapshots, and retention queries.
- `src/degenscope_v2/pons/runtime.py`: shared provenance client, graph/filter wiring,
  task tracker, startup cleanup, and shutdown.
- `src/degenscope_v2/trading/pons_vault_trader.py`: presign/unlock ordering,
  filter timeout/exception handling, alert emission, live/simulated/enriched fills,
  `FillResult`, raw-send timing, and task draining.
- `src/degenscope_v2/trading/pons_post_fill.py`, `pons_dump_watch.py`, and
  `pons_creator_exit_watcher.py`: fill callback, `arm()`, `_WatchState`, dump paths,
  `creator_dump_watch`, and creator-exit backfill distinction.
- `src/degenscope_v2/persistence/store.py`, `sqlite.py`, and `schema.sql`: session,
  transaction, and existing `pons_creator_funding_edges.metadata_json` contracts.
- Focused Pons tests and existing Blockscout, EIP-7702, and provenance-latency spikes.

## 5) Scope Contract

### In scope

- Direct-funder maturity targeting and one shared maturity predicate.
- Complete-lineage feeder checks, dedicated burst-field correctness, fallback coverage,
  and evaluated-node blacklist construction.
- Typed no-material/failure states, external/internal merging, and conservative legacy
  metadata handling.
- Hot-path parsing, safe short-circuiting, bounded resolver reuse, and task association.
- Presign-first, unlock-boundary safety: unresolved filter/provenance blocks buy and alert.
- Existing router/contract/EIP-7702/prior-Pons evidence and dynamic cross-chain taint
  only where a current provider contract is verified.
- Graph metadata, fill/dump propagation, observability, tests, replay evidence, and gates.

### Out of scope

- Explicit CEX, bridge, router, exchange, relay, factory, deployer, or chain lists.
- Mempool, gas-priority, pending-transaction, or front-running assumptions.
- Skipping provenance/filter, pre-unlock broadcast, or delayed post-unlock admission.
- Treating approval/buy/sell activity as prior Pons creation.
- A second unowned client/provider, per-token session, unbounded retry/refetch/crawler,
  schema migration, ad hoc SQLite connection, or Redis durable source of truth.
- Solana, ScopeDex, Telegram, unrelated strategy, vault contract, or operator changes.

## 6) Behavior Contract

### Change 1: Infrastructure maturity and direct-funder termination

The effective Pons policy must use the existing `PonsLaunchQualityConfig` fields
`deployer_cex_bridge_min_age_s=2592000`, `deployer_cex_bridge_min_nonce=1000`,
`deployer_cex_bridge_min_inbound_transfers=100`,
`deployer_cex_bridge_min_distinct_funders=100`, and
`deployer_transfer_burst_window_s=300`. Preserve lifetime feeder thresholds
of `5`, `3`, and `5`. Verify and preserve the dedicated burst fields
`max_deployer_inbound_burst_transfers`,
`max_deployer_distinct_funder_burst_transfers`, and
`max_deployer_outbound_burst_transfers`, with defaults and effective overlays aligned
to `5`, `3`, and `5`, and verify their current threshold-disable semantics. Do not
modify `config/config.yaml` or `config/pons/operator.yaml`.

Use one evidence-based predicate for resolver termination and graph boundary
protection. It requires complete, non-truncated provenance, resolved first-seen age
at least 30 days, sender nonce at least 1000, and inbound-or-distinct-funder
activity at least 100. Missing age, nonce, endpoint completion, or truncation is not
infrastructure. Preserve the existing exclusions for proxy, implementation, sweep,
DEX-router, and contract-mediated evidence; maturity must never override an explicit
unsafe route or delegation signal. Classify the candidate address itself, not its
child creator.

Use bounded direct-funder evidence before upstream traversal when the existing
Blockscout response/cache contract permits it, without adding a request to the hot
path when the needed evidence is already present. Preserve terminal address and
reason in lineage and graph metadata. A fresh high-fanout distributor remains
traversable.

**Pattern reference:** `is_mature_cex_bridge_candidate()`, `_is_likely_cex_bridge()`,
`_scan_v2_history()`, `PonsLaunchQualityConfig`, `load_config()`, and
`PonsCreatorGraphStore._is_cex_or_bridge_node()`.

### Change 2: Complete-lineage feeder and burst evaluation

Pass the launch reference timestamp into admission lineage resolution. Evaluate the
creator/root and every resolved non-mature ancestor using lifetime inbound,
distinct-funder, outbound, inbound-burst, distinct-funder-burst, and outbound-burst
metrics. Use dedicated burst fields for burst observations and lifetime fields for
lifetime observations.

Track whether lineage contributed a usable non-mature ancestor. Preserve the
direct-funder fallback when lineage is absent, empty, infrastructure-only, or failed
and the direct funder was not actually evaluated; do not use the mere presence of a
lineage object as proof of coverage. Do not resolve a direct funder again when its
provenance is already present.

When any evaluated non-mature node triggers, return `feeder_syndicate_detected`
with consistent trigger telemetry. Build the blacklist from the creator and the
evaluated non-mature node set used by the check, including each node and its
normalized funders, while excluding mature infrastructure and unrelated inspected
nodes. Continue deduplicating through the existing graph boundary protection; do
not include all outbound recipients.

**Pattern reference:** existing feeder threshold helper, `DeployerLineage` traversal,
direct-funder burst logic, `record_lineage()`, and graph-mediated blacklist filtering.

### Change 3: Complete no-material and failure-state semantics

`COMPLETE_NO_MATERIAL_FUNDING` is valid only when required external and internal
scans completed, raw payloads were valid lists, pagination/truncation is known, and
no qualifying funding was found. `no_funding_found` must not represent provider
failure, malformed payload, indexing lag, timeout, failed hop, or incomplete endpoint.

The current external/internal merge path is already present and must be preserved;
repair it only where tests or live evidence demonstrate a loss of fields. Root
success plus ancestor failure must expose failed address, hop, status, and
terminal reason. `root_error=none` must not conceal ancestor failure. Merge
external/internal tally evidence without losing counts, nonce, burst, route,
completion, or truncation data. Legacy/malformed metadata cannot satisfy complete
evidence or maturity. Caller-side broad exception handling must not turn failed
lineage into an indistinguishable clean path.

**Pattern reference:** `ProvenanceResolutionStatus`, `ProvenanceHotOutcome`,
`_activity_only_provenance()`, `_scan_v2_history()` validation,
`_classify_unknown_lineage_reason()`, and `record_terminal_resolution()`.

### Change 4: Hot-path evidence and unlock-boundary safety

Preserve presign-first execution: start filtering/provenance during unlock wait,
presign promptly, and fire only after the vault unlock gate and a completed safe
filter decision. Do not bypass provenance to improve ranking.

Parse already-fetched rows for every established unsafe predicate before awaiting
optional parent initiator tracing or nonessential graph refresh. Parent tracing is
bounded enrichment; it cannot erase a row-proven unsafe route or convert a router or
contract path into trusted infrastructure.

Reuse the existing hot/full handles, resolution/request semaphores, cache, in-flight
coalescing, shared HTTP client, cancellation, and metrics. Do not add a parallel
scheduler. Any external/internal overlap must be justified by measured provider and
request evidence and must not create false complete results.

If the provenance task raises, returns an invalid result, times out, or remains
incomplete, `_evaluate_launch_impl()` must not fall through to a normal
`base_allowed` decision. At the unlock boundary, unresolved provenance/filter state
must set both `buy_allowed` and `alert_allowed` false. Do not solve this only by
changing a YAML flag: retain distinct complete-no-material, partial, timeout,
provider-error, and failed-hop states and map them through the typed decision
contract. The trader must not wait past market opening and then buy on an unknown
result. Preserve presign and the vault unlock gate; do not broadcast before unlock.

Associate approval and provenance results by explicit task identity. A missing
approval task must not shift result positions or create an admission default.

**Pattern reference:** `_evaluate_launch_impl()`, `_apply_provenance_gates()`,
`resolve_with_handle()`, named-task gather, `PonsVaultTrader` presign/unlock flow,
and the `buy_allowed`/`alert_allowed` decision contract.

### Change 5: Existing unsafe funding and prior-Pons evidence

Preserve router/SwapRouter02 initiator tracing, multicall/aggregator/sweep and
contract-mediated funding, EIP-7702/delegation/implementation evidence, graph-risk
blacklisting, feeder activity, and prior-Pons detection for the creator and resolved
ancestors. Funding rejection concerns how a lineage address was funded, not an
unrelated later token trade.

`KNOWN_DEX_ROUTERS` remains existing tracing and graph-seed behavior, never a trusted
infrastructure list. Prior-Pons remains an outbound call by the scanned address to
the verified Pons factory. Approval, buy, sell, and ordinary router trading are not
substitutes.

**Pattern reference:** prompt 24 router-parent tracing, prompts 23 and 27 EIP-7702
protections, prompt 28 factory-call detection, and current feeder evidence dispatch.

### Change 6: Dynamic cross-chain funding taint

The claim-verification gate must identify the actual current provider/data contract
for the verified cross-chain path. Do not assume a fixed chain set. Discover origin
and destination chain IDs, Relay/order/deposit identifiers, origin/destination
transaction hashes, sender/recipient addresses, amount continuity, and time
proximity from observed provider or transaction evidence.

If a current production provider seam supports this bounded correlation, adapt it to
the lifecycle-owned provenance client or its verified provider owner. Cache and
coalesce repeated observations, use explicit hot-path sub-budgets, persist evidence
in existing `pons_creator_funding_edges.metadata_json`, and propagate prior-Pons
creator/dumper taint through verified destination transfers.

The current Pons source tree does not establish a verified Relay/cross-chain adapter
from the names alone. If no valid current provider contract and lifecycle owner can
be verified, do not invent an integration or claim this slice complete: record
`unknown-needs-spike`, use only a bounded sanitized local probe, and keep cold
cross-chain uncertainty typed unknown. If the provider contract is verified, a
timed-out cross-chain check suppresses buy and alert; a warm cached result is usable
only when freshness and provenance are explicitly validated.

**Pattern reference:** lifecycle-owned provenance client, cache/coalescing,
resolution semaphore, graph metadata, and existing `creator_dump_watch` propagation.

### Change 7: Graph persistence and fill-to-dump-watch propagation

Use `PersistenceStore` and existing graph transaction boundaries. Do not open ad hoc
SQLite connections, await provider work in a write transaction, or make a failed
graph write appear successful. Deferred graph work must use the existing lifecycle
task tracker, remain exception-visible, and be drained according to runtime ownership.

Persist terminal address/reason, failed hop/address, completeness, truncation,
merged tallies, route evidence, evaluated nodes, and lineage addresses in existing
metadata without a schema migration.

Verify the typed path `LaunchFilterDecision → PonsVaultTrader → FillResult →
PonsPostFillOrchestrator → PonsDumpWatch.arm() → _WatchState`. Simulated, live,
enriched, and deferred fills preserve lineage; no decision yields an empty tuple.
Dump-watch must blacklist creator and propagated lineage with reason
`creator_dump_watch`, proven by direct graph-call/row evidence rather than only
`creator_exit_backfill`.

**Pattern reference:** `PersistenceStore.transactional()`, graph record/blacklist
methods, existing task tracking/draining, `FillResult`, `PonsDumpWatch.arm()`,
`_WatchState.lineage_addresses`, and `_fire_dump()`.

## 7) Mandatory Implementation Order

1. Complete the Mandatory Claim Verification Gate before production edits.
2. Reconcile prompts 29–31 with live code and record discrepancies; do not duplicate
   already landed hot-outcome, resolved-ancestor maturity, external/internal merge,
   graph, or dump-watch structures.
3. Correct only remaining typed provenance-state, root/ancestor error-attribution,
   direct-funder termination, or merge defects proven by the audit.
4. Correct complete-lineage feeder evaluation, burst wiring, fallback coverage, and
   evaluated-node blacklist scope.
5. Repair hot-path task association and unresolved exception/timeout handling so the
   filter cannot return a normal allowed decision without safe provenance.
6. Enforce the presign/unlock safety contract in filter/trader integration.
7. Audit and implement only verified router/contract/EIP/prior-Pons and dynamic
   cross-chain taint changes using current provider/lifecycle patterns.
8. Verify graph metadata and fill-to-dump-watch propagation, then add focused tests.
9. Run focused replays/tests, source gates, diff review, and residual-risk reporting.

## 8) Mandatory Claim Verification Gate — before any code

The coding agent must:

1. Read all Codebase Anchors and confirm current module names, dataclass ownership,
   signatures, status fields, callback relationships, task ownership, and database
   access boundaries.
2. Verify effective merged configuration. Confirm the exact maturity fields and
   values (`deployer_cex_bridge_min_age_s=2592000`,
   `deployer_cex_bridge_min_nonce=1000`,
   `deployer_cex_bridge_min_inbound_transfers=100`,
   `deployer_cex_bridge_min_distinct_funders=100`,
   `deployer_transfer_burst_window_s=300`), lifetime feeder values `5/3/5`, the exact
   dedicated burst field names and effective values, unknown policy, provenance timeout,
   concurrency,
   connection, approval, and unlock settings.
3. Confirm `config/config.yaml` and `config/pons/operator.yaml` are not policy sources.
4. Verify the Pons factory address from the live database and Blockscout. Confirm
   factory-call-only prior-Pons detection and prove `0x57b0…` approval/buy/sell does
   not satisfy it.
5. Inspect graph metadata rows, legacy/malformed parsing, `PersistenceStore`, Redis
   wrappers, transaction/session ownership, and lifecycle task draining.
6. Re-open available sanitized evidence for `0xc266…`, `0x9dfd…`, `0xDd8F…`,
   `0xd427…`, PATRICIA, and the dynamic Relay path. If a required fixture is not
   present, do not fabricate one or require secrets; record the evidence gap and
   use a bounded local probe only when the provider contract is independently
   verified. Capture queue wait, stage timing,
   endpoint/page count, retries, cache/coalescing, router tracing, and exact result.
7. Prove whether a provenance task exception can still reach `_evaluate_launch_impl()`’s
   normal allowed return and whether the trader can receive an allowed decision after
   the unlock gate has opened.
8. Inspect git history for maturity, hot outcomes, lineage, router tracing,
   unknown-policy, graph, and dump-watch changes.
9. For cross-chain taint, verify the live provider/API contract and whether a
   production adapter exists. Do not promote a memory, spike, or prompt claim into
   a new production dependency without current proof; if no such seam exists,
   preserve a typed unknown and report the blocked slice.

If any claim fails verification, stop that slice, record the discrepancy, and revise
the approach before editing. Do not hide uncertainty behind an empty result, trusted
list, larger timeout, or successful admission.

## 9) Structured Logging and Performance Contract

Use existing module-level `structlog` and safe correlation fields. Preserve or add
events distinguishing cheap-gate duration; resolver queue wait; cache hit/miss and
coalescing; hot/full outcome; endpoint/page/retry counts; router-trace duration;
root success versus failed ancestor; mature terminal versus fresh distributor
versus complete no-material versus unresolved/provider error; filter completion;
unlock detection; raw-send start; provider acknowledgement; inclusion/fill block;
graph persistence/blacklist completion or failure; and `creator_dump_watch` origin.

Do not log secrets, raw provider payloads, authorization data, or unbounded address
lists. Keep aggregate dimensions low-cardinality.

Preserve configured Blockscout timeout, max concurrency, connections, pagination,
retry, cache TTL, request/resolution semaphores, and per-lineage traversal limits
unless measured evidence proves a bounded change necessary. Do not simply increase
the seven-second provenance budget. Replay evidence must include p50/p95 stage time,
queue wait, request count, provider error/429 rate, timeout rate, hot-decision time,
full-enrichment time, and proof unresolved decisions did not buy or alert.

## 10) Focused Tests and Acceptance Evidence

Add or update focused local tests and sanitized machine-readable replay fixtures for:

- effective configuration and overlay precedence;
- maturity age/nonce/activity, fresh distributor rejection, mature direct-funder
  termination, missing evidence, legacy metadata, and graph predicate parity;
- nonce/burst extraction, external/internal merge, malformed payloads, truncation,
  complete no-material, provider error, timeout, failed-hop attribution, and
  missing-funding semantics;
- root and every non-mature ancestor across all six feeder metrics, the existing
  dedicated burst fields, fallback coverage, trigger aggregation, and full evaluated
  non-mature blacklist scope;
- router/contract-mediated/sweep/aggregator/EIP-7702 evidence, prior factory-call
  detection, and approval/buy/sell non-equivalence;
- provenance exception/timeout paths producing unresolved decisions rather than
  normal `base_allowed` results;
- presign-first/unlock-boundary behavior proving unresolved filter/provenance blocks
  both buy and alert and never broadcasts before unlock;
- named approval/provenance task association with and without approval work;
- dynamic cross-chain correlation only if a current provider contract is verified,
  with sanitized evidence, dynamic chain discovery, warm-cache reuse, bounded
  timeout, and fail-closed cold unknown; otherwise record the blocked evidence gate;
- graph persistence ownership/failure visibility and all simulated/live/enriched/
  deferred fill lineage paths;
- direct `creator_dump_watch` graph calls for zero-balance and successful-trade dump
  paths;
- replay outcomes for the incident chain and every named recall/timeout candidate.

Run focused pytest first, then run `poetry run mypy src/`,
`poetry run black src/ --check`, `poetry run ruff check src/`, and
`git diff --check`. The completion handoff must include a requirement traceability
matrix mapping every finding and behavior change to files, tests, and evidence;
effective configuration; factory verification; discrepancies and review verdicts;
focused-test output; source-gate output; and pre-existing failures separated from
new failures. Do not claim completion from prompt or test creation alone.

## 11) Final Mandatory Caveat

Before writing a single line of code, double-check every claim and assumption in this
prompt against the pertinent current codebase. Re-read all referenced modules,
configuration files, tests, logs, database/Redis access owners, existing spikes,
prior prompts, and relevant git history. Confirm every module name, function
signature, dataclass field, configuration key, provider contract, schema shape,
callback path, lifecycle owner, and architectural relationship. Flag any discrepancy,
stale line reference, missing evidence, or uncertainty before proceeding with that
implementation slice. Live code and effective configuration override stale prompt
findings, prior reports, and this prompt; do not silently invent a replacement
architecture.
