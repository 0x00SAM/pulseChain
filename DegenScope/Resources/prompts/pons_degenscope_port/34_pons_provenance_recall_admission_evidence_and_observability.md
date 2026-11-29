# P0 — Pons Provenance Recall, Admission Safety, and Evidence Observability

## Executor contract

Implement this remediation directly in the current `main` checkout of
`DegenScope-V2-Production`, preserving unrelated working-tree changes. This is a
production safety task for the Robinhood-chain Pons lane. Make the provenance path
reliably discover and evaluate creator funding and associated funder lineage before
either a buy or a `PONS_LAUNCH` alert is allowed, and make every provenance scan in
the Pons runtime auditable enough to diagnose future indexing or recall failures.

Do not treat this prompt, its incident interpretation, or automated review findings as
a substitute for source verification. Complete the claim-verification gate before
editing production code. If a referenced symbol, caller, configuration value, or
architectural relationship differs from the live checkout, record the discrepancy and
resolve it against the live contract before proceeding.

## 1. Authority, scope, and constraints

Read and reconcile these sources against the checked-out code:

- `AGENTS.md` and `.cursor/rules/project-rules-and-memories.md`;
- prompts 21, 24, 25, 27, 29, 30, 31, 32, and 33 in
  `Resources/prompts/pons_degenscope_port`;
- `src/degenscope_v2/pons/deployer_provenance.py`;
- `src/degenscope_v2/pons/launch_filter.py`;
- `src/degenscope_v2/pons/creator_graph.py`;
- `src/degenscope_v2/core/config.py`, `config/pons/pons.yaml`, and
  `bots/pons-sniper.yaml`;
- the runtime, trader, fill-result, post-fill, dump-watch, repository, and schema
  modules identified by the source audit;
- current `logs/pons.log`, `logs/pons-sniper.log`, `data/degenscope.db`, focused Pons
  tests, replay fixtures, and the relevant git history.

Do not add a new Blockscout provider, second HTTP client, ad hoc SQLite source of
truth, trusted-address allow-list, or schema migration. Reuse the lifecycle-owned
HTTP client, request semaphore, cache/coalescing, bounded router tracing, pagination,
typed provenance results, graph store, and launch-filter decision flow. Preserve
Robinhood's confirmed-log/sequencer model; do not introduce mempool or gas-priority
logic.

Any raw-response capture must be explicitly bounded, redacted where necessary, and
controlled by a Pons investigation/debug setting or an equivalent existing debug
boundary. Never log credentials, authorization headers, private configuration, or
unbounded payloads at normal operational levels.

## 2. Incident context and verified evidence

The investigated token was
`0x23A6d5f36E12433F334373eECda749Bd6C584151`, deployed by
`0x401818cf6ca8e207c38ef8a970088989207882fa`.

Current Robinhood Blockscout evidence shows:

- The deployer is an EOA with first relevant activity at
  `2026-08-03T08:37:38Z` and sender nonce `0` on its launch transaction.
- Internal transaction
  `0x5a8af63b1b215a9bd5979bdba96f5be3ed2ca343fd60a9fa610cea69481e7394`
  transfers `11166686604471872102` wei from contract
  `0x5b8d85ebabf17cf6b67bfa2fe6795623951cd70e` to the deployer at block
  `26624195`.
- The deployer launches the token at `2026-08-03T08:38:01Z`, block `26624429`,
  transaction `0x7a417c63a2bb07708657ba9e2b221681c3cd9b6eaa3bce88f7a0c8de62d8044b`.
- The current creator endpoints return nine external and five internal transactions,
  with no next-page cursor. The relevant internal row has positive value and
  `from.is_contract=true`.
- The current endpoints for `0x5b8d...` are paginated, and the address is a contract
  identified by the explorer as a swap-router contract.
- At admission, the runtime logged one external page, one internal page,
  `router_trace_count=0`, `complete_no_material_funding`, and a `complete_safe` hot
  outcome at `2026-08-03T08:38:03Z`.
- The launch then enqueued and delivered `PONS_LAUNCH`, fired a buy, filled at rank 1,
  and later exited through `dump_watch` at approximately `-57.985%`.

The current provider response is not proof of what Blockscout returned at the
historical admission timestamp. No raw admission-time response was captured. The
implementation must address both evidence recall and observability; it must not claim
that the historical row was definitely absent, malformed, or delayed without captured
evidence.

## 3. Findings matrix

| ID | Finding | Evidence | Required consequence |
| --- | --- | --- | --- |
| `PONS-EVID-01` | Creator admission reported complete no-material funding although current Blockscout exposes a positive-value internal transfer from a contract funder. | Admission log plus current creator endpoint responses. | Treat this as a provenance recall/evidence-classification defect and reconstruct page/parser decisions. |
| `PONS-EVID-02` | Creator lifetime counts at launch were low; one inbound and one launch-related outbound transfer would not independently exceed the existing 5/3/5 feeder limits. | Creator chronology and current feeder thresholds. | Do not rely on creator counts alone; evaluate funding class, age, and associated lineage. |
| `PONS-EVID-03` | The relevant contract funder was not evaluated during admission. | `router_trace_count=0`, no material lineage result, and no funder-lineage decision for `0x5b8d...`. | Preserve the creator candidate and resolve its funder through the existing bounded lineage flow. |
| `PONS-EVID-04` | A contract-originated inbound transfer is rejectable evidence and must not become complete no-material funding. | `_parse_v2_inbound_row()`, `_is_v2_contract_account()`, contract handling, and router constants. | Ensure the contract/router rejection boundary is reached whenever the row is returned. |
| `PONS-EVID-05` | The five-minute age floor cannot run when no usable first-seen evidence is produced. | Current age-floor and no-material paths. | Missing, stale, or uncertain first-seen evidence must remain unknown/incomplete and fail closed. |
| `PONS-EVID-06` | Only aggregate scan status was logged; no page, cursor, item, or parser diagnostics were retained. | `pons_provenance_root_scans_completed` and resolution logs. | Add bounded page, parse, merge, and terminal-decision observability. |
| `PONS-EVID-07` | Canonical and production overlay configuration currently set no-material and unresolved lineage handling to fail open, contrary to prompt 25's safety intent. | Current YAML and commit `4415af0`. | Reconcile effective configuration with the verified safety contract. |
| `PONS-EVID-08` | HTTP success does not prove endpoint-complete or admission-safe evidence for a fresh wallet; Blockscout indexing lag for newly active wallets is an established operational condition. | Existing Blockscout pagination/no-material handling and prior prompt 25 investigation. | First make the response and parser outcome observable; then classify a sub-five-minute no-data result as indexing-uncertain and fail closed. |
| `PONS-EVID-09` | Logs cannot distinguish absent, skipped, malformed, and unrequested funding rows. | No raw response or per-row parser decision was retained. | Emit diagnostics and test each distinction. |
| `PONS-EVID-10` | An incorrectly safe result can reach both alert enqueue and trading. | Incident log sequence and current filter/trader flow. | The final decision must be authoritative for both `buy_allowed` and `alert_allowed`. |

## 4. Mandatory claim-verification gate

Before editing, the coding agent must:

1. Read the complete live implementations and callers for the provenance client,
   launch filter, graph store, config loader, runtime wiring, trader, fill-result,
   post-fill, dump-watch, repository, and schema boundaries.
2. Confirm the live signatures and callers for `_scan_v2_history()`,
   `_resolve_uncached()`, `_candidate_to_provenance()`, `resolve_lineage()`,
   `_apply_provenance_gates()`, `_reject_feeder_syndicate_if_needed()`,
   `_resolve_provenance()`, `_unknown_lineage_allowed()`, and every constructor that
   receives `PonsLaunchQualityConfig` or `PonsDeployerProvenanceClient`.
3. Reproduce the config merge and record effective canonical and bot-overlay values,
   including whether omitted nested keys inherit or replace.
4. Reconstruct the incident from logs, SQLite, current Blockscout endpoints, and the
   exact transaction identities above. Label historical response contents unavailable
   unless a captured artifact proves them.
5. Inspect git diffs and blame for maturity, age-floor, unknown-lineage, EIP-7702,
   router, serial-creator, and timeout changes. Classify each issue as code defect,
   configuration regression, evidence-recall defect, or combination.
6. Inspect analogous working patterns for structured provider telemetry, bounded
   payload diagnostics, typed evidence status, metadata persistence, lifecycle-owned
   tasks, and fail-closed trade gates.
7. Record discrepancies before implementation. Do not proceed on stale line numbers,
   unsupported provider assumptions, or invented architecture.

## 5. Required implementation order

Implement this work in two explicit stages. Stage A is the cross-cutting evidence
instrumentation and deterministic replay. It applies to every provenance scan, not only
the incident addresses. Do not implement speculative classification or lineage fixes
before Stage A produces verifiable scan evidence in tests. After Stage A is reviewed,
use the captured diagnostics and deterministic fixtures to confirm the precise recall,
parser, pagination, or classification defect, then implement Stage B. If the evidence
contradicts a finding in this prompt, update the implementation decision and record the
discrepancy before continuing.

### Stage A: Evidence instrumentation for all provenance scans

### Change 1: Make every Blockscout evidence acquisition auditable

Add bounded structured diagnostics around the existing provenance scan boundaries so
they apply to every address and every invocation: launch-admission creator scans,
direct-funder and ancestor scans, root and multi-hop lineage resolution, graph
bootstrap/hydration, creator-exit backfill, dump-watch-related provenance work,
explicit `resolve()` calls, coalesced `resolve_with_handle()` calls, and any other
caller that reaches the shared Blockscout history scanner. Do not add an
incident-address conditional.

For every fetched external or internal-history page, capture at debug level the
address, endpoint, page sequence, request cursor/parameters, result status, item count,
next-page presence, earliest/latest observed timestamp and block, response content
hash, and bounded parser counters. Apply the same coverage to bounded parent-transaction
router lookups and other existing provenance provider calls where their result affects
classification. Diagnostics must identify the owning scan/call phase so concurrent
addresses and repeated/coalesced requests can be reconstructed without ambiguity.

Counters must distinguish positive-value inbound rows, positive-value outbound rows,
zero-value rows, self-transfers, missing `from`/`to`, malformed timestamps or values,
contract-originated rows, known-router rows, prior-factory-call observations, and
per-reason skipped rows. Include the selected funding candidate, transaction hash,
value, timestamp, sender classification, and whether it was passed to lineage.

At terminal resolution, log merged external/internal completeness, pagination and
parser completeness, provider status, candidate count, contract/router evidence,
burst metrics, sender nonce, and exact terminal reason for every scan. If existing
configuration and logging conventions permit investigation capture, add a size-limited
raw payload or canonicalized item sample at debug level with a payload hash. The
capture must be available for any address under the investigation/debug setting, not
just `0x4018...`, `0x5b8d...`, or this token. Do not alter request budgets, task
ownership, or admission semantics to implement telemetry.

Stage A is complete only when deterministic tests prove that the diagnostics cover
successful, empty, paginated, malformed, skipped-row, provider-error, timeout, and
coalesced/repeated scans across creator and non-creator addresses, and distinguish
which scan phase produced each record.

**Pattern reference:** Reuse existing structured provenance events, the shared HTTP
client and semaphore, `_get_v2_address_endpoint()`, and repository redaction/logging
conventions. Reuse existing metadata serialization rather than a second evidence
store.

### Stage B: Evidence-driven classification and admission fixes

### Change 2: Correct typed completeness and no-material classification after Stage A

Separate HTTP success, valid response schema, page exhaustion, endpoint completeness,
parser completeness, material-funding presence, indexing uncertainty, and admission
safety in the typed result.

Use the Stage A diagnostics and deterministic replay to establish whether each affected
case is an absent provider row, a known fresh-wallet indexing window, a malformed or
skipped row, pagination loss, endpoint disagreement, or an internal classification
bug. Do not invent a provider behavior or change scan budgets before this evidence
review.

The operational contract already established for this lane is that Blockscout can lag
for newly active wallets. If the creator address is younger than five minutes at the
launch reference time and the bounded scans return no usable funding evidence, classify
the result as indexing-uncertain/no-material lineage rather than complete safe. This
condition must fail closed for both buy and alert. The five-minute rule is a safety
classification boundary; it is not permission to skip the scan or to claim that the
provider definitely returned an empty response.

Missing `items`, malformed items, invalid or missing cursors, parser exceptions,
endpoint disagreement, exhausted retries, or an unresolved fresh-wallet indexing
window must produce incomplete/unknown evidence and suppress both buy and alert.

Preserve legacy metadata, but make typed completeness and terminal status authoritative.
Retain external and internal completeness separately and merge them without losing
source-specific failures or parser counters.

**Pattern reference:** Reuse `ProvenanceResolutionStatus`, `DeployerProvenance`,
`_TransferTally`, `DeployerLineage`, `lineage_metadata()`,
`_activity_only_provenance()`, and `_candidate_to_provenance()`. Adapt the existing
hot-outcome flow instead of introducing a parallel result hierarchy.

### Change 3: Ensure creator funding reaches lineage evaluation

When the creator scan finds a positive-value inbound candidate, preserve funder,
transaction hash, timestamp, value, endpoint, contract classification, router
classification, and route evidence in the typed result. Pass it into the existing
bounded `resolve_lineage()` flow.

Evaluate the creator, direct funder, and every resolved non-mature ancestor using the
existing lifetime and burst feeder metrics. Do not stop at the creator because its own
counts are below 5/3/5. Contract-originated and router-mediated paths must reject
before mature-infrastructure termination. Fresh distributors and high-fanout
ancestors must remain traversable.

Preserve prior-Pons semantics: only an outbound call by the scanned address to the
verified live Pons factory establishes prior creation. Do not broaden it to approvals,
swaps, router calls, or token buys and sells.

**Pattern reference:** Reuse prompt 29's complete-lineage feeder evaluation,
`resolve_lineage()`, `_merge_transfer_tallies()`, the shared maturity predicate, and
prompt 24's router-parent/initiator tracing. Preserve the existing graph blacklist
boundary and do not add an address registry.

### Change 4: Enforce contract, router, and delegated-wallet rejection

Reject creator and ancestor funding paths when evidence identifies a contract-originated
transfer, DEX router or multicall, aggregator/swap route, implementation-backed or
EIP-7702 wallet, sweep/implementation contract, prior Pons creator/dumper, or
blacklisted upstream address.

Retain true initiators and route evidence for audit, but never turn an initiator into a
plain-EOA exemption when a contract or router lies between funder and creator. Do not
solve coverage by expanding a trusted-address list.

**Pattern reference:** Reuse `_is_v2_contract_account()`, `KNOWN_DEX_ROUTERS`,
`_resolve_router_initiators()`, `_hot_outcome_from_provenance()`,
`_hot_unsafe_decision()`, and prompt 27's unconditional EIP-7702 rejection path.

### Change 5: Restore fresh-wallet and unknown-lineage fail closed

Require the five-minute deployer age floor when first-seen evidence is available.
When first-seen evidence is missing, stale, or uncertain, classify the result as
unknown/incomplete and reject it rather than bypassing the age boundary.

Align the Pydantic model, canonical YAML, bot overlay, and merged-loader tests so
no-material lineage, provider errors, timeouts, parser uncertainty, pagination
uncertainty, and indexing uncertainty cannot reach either buy or launch-alert
admission. Do not change unrelated strategy or chain configuration.

**Pattern reference:** Reuse prompt 25's dedicated no-material-lineage branch,
`deployer_min_age_required_s`, `_apply_provenance_gates()`,
`_unknown_lineage_allowed()`, `_unknown_lineage_gate_result()`, and the trader's
existing filter-ready/buy gate. Preserve only distinctions verified by the live safety
contract; incomplete capital evidence is never safe.

### Change 6: Make buy and alert decisions share one safety result

Make the final `LaunchFilterDecision` authoritative for both `buy_allowed` and
`alert_allowed`. A rejected or uncertain provenance result must not be converted into
an alert by listener ordering, presigning, fallback, or bookkeeping.

Presigning may remain part of latency optimization, but firing must retain the
unlock-boundary safety gate and require a completed safe decision. No `PONS_LAUNCH`
alert may be enqueued for rejected or uncertain provenance.

**Pattern reference:** Reuse `LaunchFilterDecision`, `build_fingerprint_record()`, the
existing `PonsVaultTrader` filter-ready path, and prompt 31's presign-first but
`buy_allowed=True` unlock contract. Preserve existing alert lifecycle ownership.

### Change 7: Persist bounded provenance evidence

Persist typed terminal status and a bounded evidence summary through existing
`pons_creator_funding_edges.metadata_json` and related provenance paths. Retain enough
information to distinguish absent, parsed, skipped, malformed, contract-mediated,
router-mediated, incomplete, and rejected candidates, including endpoint completeness
and parser counters. Do not store unbounded provider payloads in SQLite.

Ensure graph, creator-exit, and dump-watch consumers retain existing lineage and
blacklist context without a new source of truth or schema migration.

**Pattern reference:** Reuse `lineage_metadata()`, `record_lineage()`, existing
`metadata_json` parsing in `creator_graph.py`, and repository methods for funding edges,
risk snapshots, launches, and trade outcomes.

## 6. Tests and verification

Add or update focused tests and deterministic redacted fixtures for:

- the creator response containing the contract-originated internal funding row;
- the incident chronology and rejection before buy or `PONS_LAUNCH`;
- direct-funder resolution and ancestor feeder evaluation;
- contract-mediated rejection while creator counts remain below feeder thresholds;
- router and parent-initiator evidence preservation;
- fresh-wallet age-floor rejection;
- empty fresh-wallet responses and no-material fail-closed behavior;
- malformed payloads, missing `items`, invalid cursors, truncation, parser skips,
  endpoint errors, and timeouts;
- complete external/internal evidence with no material funding remaining eligible only
  when every safety predicate is satisfied;
- per-page diagnostics, bounded raw capture, payload hashing, and no secret or
  unbounded payload leakage;
- lifecycle-owned clients, budgets, cache/coalescing, cancellation, and graph writes;
- no alert enqueue and no trade firing for every rejected or uncertain state;
- prior-Pons factory-call-only semantics and config merge parity.

Do not make tests depend on live Blockscout timing. Run focused Pons tests first, then
the mandatory Poetry gates: `poetry run mypy src/`, `poetry run black src/ --check`,
`poetry run ruff check src/`, and relevant `poetry run pytest` commands. Record every
pre-existing or unavailable failure with its cause.

## 7. Required delivery

Deliver:

1. The bounded production implementation and aligned configuration changes.
2. Focused tests and redacted deterministic provider fixtures where needed.
3. A requirement-by-requirement matrix mapping findings to files, symbols, and passing
   verification evidence.
4. An incident replay summary showing creator funding, contract/funder classification,
   lineage evaluation, terminal decision, and proof that neither buy nor `PONS_LAUNCH`
   is possible for the reproduced unsafe case.
5. A diagnostics summary showing what is available when a provider response is empty,
   incomplete, malformed, paginated, or delayed.
6. Explicit notes for unverified claims, discrepancies, skipped gates, and
   pre-existing failures.

Do not claim completion merely because tests pass. Confirm runtime wiring, effective
configuration, persistence ownership, alert suppression, and the full
provenance-to-trader path against the live checkout. The handoff must explicitly show
that Stage A diagnostics and tests passed before Stage B classification or admission
changes were accepted.

## 8. Final claim-verification caveat

Before writing a single line of production code, double-check every claim and
assumption in this prompt against the current repository. Reopen the pertinent source,
configuration, tests, logs, database schema, and accepted artifacts. Confirm every
module name, function signature, field, log event, configuration key, caller, and
architectural relationship referenced here. Flag discrepancies or uncertainties
explicitly, classify them as verified or `unknown-needs-spike`, and resolve their
impact on the implementation plan before editing. Never silently implement a stale
line reference, unverified provider behavior, or prompt claim that conflicts with the
live code.
