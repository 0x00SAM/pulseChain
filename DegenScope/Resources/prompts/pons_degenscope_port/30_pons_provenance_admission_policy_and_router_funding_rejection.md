# P0 — Pons Provenance Admission Safety, DEX-Mediated Funding Rejection, and Prior-Pons Lineage Hardening

## Executor contract

Implement this remediation directly in the current `main` checkout of
`DegenScope-V2-Production`, preserving unrelated working-tree changes. This is a
production safety task for the Robinhood-chain Pons lane. The objective is to ensure
that provenance which is incomplete, contract-mediated, DEX-routed, EIP-7702-backed,
or connected to a prior Pons creator cannot reach either trading or launch alerts,
while preserving admission for evidence-backed plain-EOA funding and mature
infrastructure funding that satisfies the existing maturity contract.

Do not treat this prompt, its incident interpretation, or any automated review
finding as a substitute for source verification. The mandatory claim-verification
gate below must finish before production edits begin.

## 1. Scope, authority, and constraints

The implementation must be grounded in these repository sources, read against the
live checkout rather than copied from stale line numbers:

- `AGENTS.md`
- `.cursor/rules/project-rules-and-memories.md`
- `docs/superpowers/plans/2026-08-01-pons-provenance-recall-and-lineage-throughput-remediation.md`
- the numbered prompts in `Resources/prompts/pons_degenscope_port`, especially prompts
  15, 21, 22, 23, 24, 25, 27, 28, and 29
- `src/degenscope_v2/pons/deployer_provenance.py`
- `src/degenscope_v2/pons/launch_filter.py`
- `src/degenscope_v2/pons/creator_graph.py`
- the Pons configuration, runtime lifecycle, trader, fill-result, dump-watch, and
  persistence modules that the source audit identifies as owning the relevant
  contracts
- current logs and SQLite evidence under `logs/` and `data/degenscope.db`

Do not perform a schema migration, add a trusted-address allow-list, add a new
provider path, change `config/config.yaml`, change `config/pons/operator.yaml`, or
alter unrelated chains and strategies. A narrowly scoped Pons configuration field is
allowed only if the live configuration model proves that an explicit policy switch is
required; align its canonical YAML and bot overlay and test the merged loader.

Use the existing lifecycle-owned HTTP client, request semaphore, cache, coalescing,
bounded router tracing, serial pagination, and serial external/internal scans. The
replay evidence already shows that parallel external and internal scans can cause
429s; they remain serial unless new evidence, recorded before implementation, proves
otherwise.

## 2. Binding safety policy

The following policy is the required admission contract. It applies to the creator,
the direct funder, and every resolved non-mature ancestor. It governs both
`buy_allowed` and `alert_allowed`; a launch that fails this policy must produce
neither a trade nor a Telegram launch alert.

### 2.1 Funding classes

- A direct, evidence-backed plain-EOA funding transfer may continue through the
  ordinary provenance and feeder gates. Plain EOA status is not by itself sufficient
  for admission.
- A mature CEX, bridge, or relay may terminate traversal only when the complete
  maturity predicate in section 2.2 is satisfied and the evidence identifies that
  infrastructure class without relying on a static trusted-address list.
- Funding through a DEX router, router multicall, aggregator, swap contract, contract
  wallet, delegated implementation, sweep mechanism, or other contract-mediated route
  is a rejection signal. It is not a mature-infrastructure exemption and must never
  terminate traversal as a safe CEX, bridge, or relay.
- A router trace may retain the true initiator and the complete route for audit and
  graph evidence, but tracing through the router is anti-evasion evidence, not an
  allow-list mechanism. Do not convert the router into a trusted funder merely because
  its parent transaction has an EOA `from` address.
- EIP-7702 delegation, a smart-contract creator or funder, an implementation-backed
  wallet, a prior Pons creator, a prior Pons dumper, a blacklisted ancestor, or any
  unresolved/partial/provider-error/timeout/indexing-uncertain provenance is rejected
  for both buy and alert.

### 2.2 Mature-infrastructure termination

A resolved funder may terminate traversal as mature infrastructure only when all of
these conditions hold:

- the external and internal scans are complete;
- the evidence is non-truncated and endpoint-complete;
- no provider, parser, pagination, cache, or indexing uncertainty remains;
- the address is at least 30 days old;
- its nonce is at least 1,000; and
- lifetime inbound transfers are at least 100, or lifetime distinct funders are at
  least 100.

The maturity decision must be evaluated on the resolved candidate funder, not on the
creator, the router, the inspected node, or a prior caller’s aggregate. Mature
infrastructure terminates traversal only after the complete evidence contract is
true. A fresh distributor, a low-activity relay, a DEX router, and an unresolved
candidate remain feeder or rejection cases; none is silently promoted to mature.

### 2.3 Complete no-material evidence

`complete_no_material_funding` is a positive evidence state, not a synonym for an
empty response. In practice it requires both external and internal scans to have
completed, all pages and endpoint metadata to be complete, no scan to be truncated,
no provider or parser error, no unresolved hop, no indexing-lag uncertainty, and no
material funding candidate found by the resolver’s accepted evidence paths. If any of
those conditions cannot be proven, the result is an unavailable or incomplete state
and fails admission.

The implementation must preserve the legacy metadata fields while adding or correcting
typed and auditable terminal state, terminal address/reason, failed hop/address,
external and internal completeness, and merged external/internal tallies in the
existing `metadata_json` contract. Do not make a partial result look complete merely
because a provider returned an empty page.

## 3. Mandatory claim-verification gate before editing

Complete these checks in order and record the evidence in the implementation handoff.
Do not write production code until the checks are complete.

### 3.1 Source and contract audit

Read the full current implementations and callers, not only historical line anchors,
for:

- the provenance status enum, tally types, scan functions, uncached resolution flow,
  lineage traversal, metadata serialization, maturity evaluator, router tracing,
  EIP-7702 detection, prior-Pons detection, and exception paths in
  `deployer_provenance.py`;
- provenance admission ordering, approval-syndicate checks, feeder evaluation,
  fallback coverage, direct-funder fallback, blacklist construction, task scheduling,
  result association, and buy/alert decisions in `launch_filter.py`;
- metadata parsing, maturity checks, bootstrap fallback, candidate filtering, and
  graph blacklist construction in `creator_graph.py`;
- the Pons configuration model and YAML overlays, runtime client ownership and
  shutdown, fill-result propagation, `PONS_LAUNCH` emission, creator-exit/dump-watch
  propagation, and any persistence repository methods involved in the decision;
- the focused tests and replay artifacts already present for prompts 21–29.

For every targeted function, verify whether it catches exceptions internally, returns a
typed status or boolean, owns a timeout, suppresses failures, or has a caller that
already interprets its result. Do not “fix” a finding that is contradicted by the
actual contract.

### 3.2 Evidence and incident audit

Reconfirm the following against current logs, SQLite rows, and Robinhood Blockscout:

- Creator `0x3eab68f5f4b77bfe47772b11753e685de2e62b84` for token
  `0x315265dfe95f2fb0e9778458f34ff76db4831486` was admitted with
  `complete_no_material_funding`, despite the funding transaction from
  `0x572219563a992b47e6d785d3a5dc62e3b1798dc2` using SwapRouter02 multicall and the
  creator and funding address being reported by Blockscout as EIP-7702-backed.
- The relevant funding transaction is
  `0x45c3e921b20c2c900f20de35d28a1c9fe52a0b35c153cf3a7c29d9d9d8fec3b7`; the router is
  `0xCaf681a66D020601342297493863E78C959E5cb2`; the creator launch transaction is
  `0x2fe8eea3cabc646fd365b9c629b4f787f51cca2d7bdb09228fd22978257af815`; and the
  suspicious sweep transaction is
  `0xe3aff47ce1be2f160cffd7a1ca49b72c71af7f71b41d65150d8b9e09823e54c2`.
- Creator `0x0549d791dd214beb831eb731a1cab65481e71f51` for token
  `0x6a568f4fa8c846a64dafadc2a353c6c7d3a0a62` was admitted after a timeout/partial
  lineage path, even though its funding path goes through
  `0xc3eae610e55c430d74ab84ea132ea11e82142348`, which had previously launched and
  dumped a Pons token.
- The prior launch transaction is
  `0xefd72d7b69158e8b52f0d130c6385ef7c6a21d0734b5b8509f07d4bec3ddb2b2`; the prior
  dump through SwapRouter02 multicall is
  `0x94934fab7afc3b7d3c2d0c09b82e6b0e0e7a00714d58335e23b3d120379d7937`; the
  funding transfer is
  `0x15603b1178b65ab3b5e1f3fdba42d8a9135bbab90580d670f48e65abdeac5b7869`; and the
  new launch transaction is
  `0x5efceeeb928507ec9207690bf1ecb1dc8f9945859f03a982fcef308f9d2b9f78`.
- The current database records and log sequence show that both incidents reached
  `pons_alert_enqueued PONS_LAUNCH` and a filled buy despite the safety evidence.
- Earlier replay and incident evidence for `0xc266…`, `0x57b0…`, `0x9dfd…`,
  `0xDd8F…`, `0xd427…`, `0x7539e5c164d3af7e3761ad0e2500d81e25cc23d9`, and
  `0xa6d21c8c7dc2a97ef4d5f051218f56b0aa86a0ad` must be matched to the existing
  sanitized artifacts and current behavior. Do not invent facts for an address whose
  local evidence is absent; label any such discrepancy explicitly.

Confirm that the live Pons factory constant is
`0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB`, and record the read-only finding that
there is no current funding-edge row for `PONS_FACTORY`. Corroborate the address with
the live constant and existing outbound-call tests or sanitized Blockscout evidence.

### 3.3 History and architectural-intent audit

Inspect `git log`, relevant commit diffs, and blame for the provenance, graph, launch
filter, and dump-watch paths. At minimum, review the intent behind the changes
associated with deployer-provenance maturity, prior-Pons detection, EIP-7702
rejection, serial creator detection, Blockscout concurrency, timeout/error handling,
and the recent remediation plan.

Use this audit to distinguish a real safety or runtime defect from cosmetic churn,
intentional fail-open behavior for a different gate, or a guard that prevents data
cross-contamination. If the current code or history contradicts a requirement in this
prompt, stop that slice, document the discrepancy and its safety consequence, and
resolve it against the live contract before editing.

## 4. Findings matrix to carry into implementation

The following matrix is the starting evidence. Reconfirm it against current source
and history, then update the handoff with any changed verdict.

| Finding | Evidence and current reality | Required verdict or consequence |
|---|---|---|
| PONS-ADMISSION-01 | `0x315265…` was classified complete with zero material funding while its creator funding used SwapRouter02 multicall and Blockscout reported EIP-7702 delegation. | Accept as a verified admission bug. Empty/partial history must not become complete evidence; DEX-mediated funding and EIP-7702 must reject buy and alert. |
| PONS-ADMISSION-02 | The live resolver recognizes only an older router subset, while the incident used `0xCaf681…` SwapRouter02. | Accept the coverage defect, but do not solve it by adding a trusted router allow-list. Preserve route/initiator tracing and classify any DEX or contract-mediated funding as rejection. |
| PONS-ADMISSION-03 | EIP-7702 evidence can appear in address metadata and launch transaction context after the first provider read. | Accept the safety gap. Detection must be independent of delayed address hydration and must fail closed when delegation cannot be determined. |
| PONS-ADMISSION-04 | `0xc3eae…` directly launched and dumped a prior Pons token, then funded `0x0549…`, while the creator-exit backfill did not blacklist it before admission. | Accept the prior-Pons lineage gap. Existing factory-call and creator-graph patterns must be used for root and resolved ancestors before admission. |
| PONS-ADMISSION-05 | The `0x0549…` path timed out or had an incomplete internal scan, then was classified without an ancestor and still alerted and bought. | Accept as a fail-open safety defect. Unresolved, partial, provider-error, timeout, and indexing-uncertain provenance must suppress both outputs under this contract. |
| PONS-ADMISSION-06 | The live log includes a provenance timeout budget of `0.01` seconds during the incident, after an earlier on-chain recency timeout. | Accept as a runtime-contract defect if current callers still permit a caller deadline to collapse the safety decision. Preserve bounded latency, but never convert deadline exhaustion into safe admission. |
| PONS-ADMISSION-07 | `complete=false`, failed hop/address, and separate external/internal completeness are already persisted for some rows, but caller behavior can still treat the result as usable. | Accept the contract mismatch. Typed status and completeness must be the single admission authority, while legacy metadata remains readable. |
| PONS-ADMISSION-08 | Mature-infrastructure and feeder logic can evaluate an inspected address rather than the resolved candidate; routers can appear in traversal evidence. | Accept. Mature termination must use the resolved candidate and complete evidence; DEX/router/contract paths can never be mature exceptions. |
| PONS-ADMISSION-09 | Existing six-metric feeder evaluation uses lifetime inbound, distinct funders, and outbound thresholds of 5/3/5, with burst fields intended to preserve sensitivity. | Preserve the established 5/3/5 lifetime and 300-second window contract unless current evidence proves otherwise. Add separate burst fields initialized to 5/3/5, ignore non-positive configured limits, and ensure low-activity relays do not evade the separate funding-class rejection policy. |
| PONS-ADMISSION-10 | Fallback and direct-funder paths contain guards that can suppress a valid fallback after a resolved lineage result, and blacklist construction can include outbound recipients or all inspected nodes. | Accept the verified CodeRabbit functional findings only if still present: make fallback coverage-aware, remove the overbroad direct-funder guard, normalize funders lowercase, and blacklist only the offending evaluated node plus its funders. |
| PONS-ADMISSION-11 | Provenance is scheduled alongside approval work with an empty sleep placeholder when approval is absent; result association depends on positional gather results. | Accept if current code remains so. Gather only real tasks and associate results by task identity/name so absent approval work cannot shift provenance outcomes. |
| PONS-ADMISSION-12 | Recycled-logo lineage blacklisting is downstream of fingerprint gates, so a lineage branch can be unreachable when provenance has not yet populated related addresses. | Accept if current ordering confirms the dead branch. Either place provenance before the fingerprint gate with all existing latency/safety implications verified, or remove the dead lineage branch and document the surviving creator-only behavior. |
| PONS-REVIEW-01 | CodeRabbit’s `internal_tally` counter finding in the external-error path is a concrete counter-reporting defect if the current branch reads an empty external tally. | Accept if still current; preserve error and resolution fields and report completed internal counters. |
| PONS-REVIEW-02 | CodeRabbit’s direct-field, duration-name, merged-funder-local, and shared-mature-reason suggestions range from telemetry correctness to cosmetic cleanup. | Recheck each against current code. Apply only where it changes observable correctness, typing, or maintainability of this safety contract; reject cosmetic churn with a recorded reason. |
| PONS-REVIEW-03 | The caller-side status precheck in `creator_graph.py` may duplicate validation already performed by `_provenance_from_metadata`. | Reject as a standalone change unless current source proves inconsistent behavior or a typing/runtime defect. Keep one authoritative validation point without unnecessary churn. |

## 5. Required production behavior

### 5.1 Typed provenance and auditable metadata

Retain the existing public and legacy fields used by callers and persistence. Add or
correct typed states for complete scans, complete no-material evidence, provider
failure, timeout, truncation, unresolved hop, and mature-infrastructure termination.
Use one shared symbol for the mature terminal reason and the corresponding enum
comparison.

Persist, in the existing `metadata_json` shape, enough evidence to audit every
decision: terminal address and reason, failed hop and address, external/internal
completeness, truncation and endpoint completeness, merged external/internal tallies,
all evaluated nodes, lineage addresses, and the resolver status. Preserve legacy rows
and make legacy metadata parsing conservative: old or incomplete metadata may inform
graph display, but it cannot satisfy the new complete-evidence admission predicate.

**Pattern reference**: the existing `DeployerProvenance` model, provenance-resolution
status enum, `metadata_json` persistence, and graph metadata parser in
`deployer_provenance.py` and `creator_graph.py`.

### 5.2 Contract-mediated and DEX funding rejection

Extend the current evidence extraction so that the resolver can identify the actual
funding path, including SwapRouter02, multicall, aggregator, sweep, implementation,
and contract-mediated internal transfers. Preserve the true transaction initiator,
router address, method, internal call path, and trace counts for audit. Do not make
the router list a source of truth for trust, and do not treat the final EOA initiator
as a plain direct EOA when a router or contract lies between the funder and the
candidate.

The rejection must apply to the creator’s funding path and to every resolved ancestor
funding path. It must not reject an unrelated DEX trade merely because a token later
traded through a router; the relevant question is how the creator or lineage address
was funded. If the provider cannot establish that distinction, the result is uncertain
and fails admission.

**Pattern reference**: prompt 24’s router-parent/initiator tracing and approval-
syndicate evidence, strengthened by the incident’s SwapRouter02 multicall evidence;
the current serial `_scan_v2_history()` and bounded router tracing flow.

### 5.3 Independent EIP-7702 and smart-contract detection

Reject EIP-7702 delegation, implementation-backed wallets, and smart-contract funding
for creators, direct funders, and resolved ancestors even when address hydration is
delayed or the normal history endpoint is empty. Use the launch transaction/receipt,
existing address metadata, and existing authorization/delegation evidence paths in a
bounded way. Do not rely on a single delayed metadata read or on a static list of
known syndicate addresses.

An inability to determine whether the relevant address is delegated or contract-backed
must remain an explicit unknown state and suppress admission. Keep the existing
unconditional EIP-7702 rejection semantics where they already apply.

**Pattern reference**: prompt 23’s EIP-7702 factory-syndicate hardening and prompt 27’s
unconditional EIP-7702 rejection, adapted to the current resolver and launch-filter
contracts.

### 5.4 Prior-Pons creator and dumper detection

Use the existing factory-call and creator-graph patterns to detect a prior Pons launch
and dump for the root creator, direct funder, and each resolved ancestor. A prior
factory call must remain distinct from an ordinary DEX trade, while a prior launch
followed by a dump through SwapRouter02 is sufficient historical evidence for
blacklisting the relevant node under the existing graph policy.

Ensure this detection is available before the current launch can be admitted. It must
not depend solely on an asynchronous creator-exit backfill completing before the next
launch. Persist or propagate the evidence through the existing provenance and graph
metadata contracts rather than introducing a second source of truth.

**Pattern reference**: prompt 28’s serial factory-call prior-creator detection,
`PonsCreatorExitWatcher`, and the existing `creator_graph.py` prior-Pons graph rows.

### 5.5 Fail-closed lineage admission with bounded throughput

Separate safe complete no-material lineage from unresolved, partial, provider-error,
timeout, truncation, and indexing-uncertain lineage. Under this safety contract, any
of the latter states suppresses both buy and alert. Reconcile this explicitly with
prompt 25’s historical `block_unknown_unresolved=false` behavior for transient
infrastructure failures; do not silently retain a fail-open path that contradicts the
current incident policy. If a separate retriable/operator-degraded state is required,
define it in the typed contract and prove that it cannot be mistaken for admission-safe
evidence.

Retain serial traversal within each lineage and serial external/internal scans within
each address. Add bounded scheduling only across independent root resolutions, using
the existing shared client, request semaphore, cache, coalescing, and lifecycle
shutdown. Record queue wait, active resolution, stage timing, request counts, status,
and failure reason with bounded-cardinality telemetry. Caller deadlines must cancel or
return a typed unsafe result, never an apparent clean lineage.

**Pattern reference**: prompt 25’s typed unknown/no-material distinction and age-floor
remediation, prompt 29’s bounded resolution and lineage metadata, and the current
runtime-owned HTTP-client lifecycle.

### 5.6 Maturity, feeder evaluation, and fallback

Centralize one threshold evaluator and use it for the root and every resolved
non-mature ancestor. Preserve lifetime thresholds of 5 inbound, 3 distinct funders,
and 5 outbound transfers, the 300-second burst window, and separate burst fields with
defaults of 5/3/5. A configured threshold at zero or below is disabled and must not
trigger a rejection; a positive threshold retains the current all-required-metrics
behavior.

Use the resolver’s complete evidence for graph maturity checks. A fresh distributor,
low-activity relay, or one-inbound/one-outbound/one-funder wallet must not become a
mature terminal through threshold fallback. A direct plain-EOA or mature
CEX/bridge/relay candidate may continue only after the relevant positive gates pass.
Fallback must be coverage-aware: do not treat missing coverage as a clean count, and
do not replace a typed failure with an empty tally.

Build deduplicated blacklist candidates only from evaluated nodes. The blacklist for an
offending node may include that node and its funders; it must not include
`all_outbound_recipients`, unrelated inspected nodes, or the entire evaluated-node
collection when only one node failed.

**Pattern reference**: prompt 22’s feeder evidence and serial rug-deployer aggregation,
prompt 27’s graph boundary between mature infrastructure and feeder nodes, and prompt
29’s six metrics, burst fields, lineage metadata, and blacklist behavior.

### 5.7 Launch-filter ordering and task association

Keep provenance admission after decoded, ticker/social, fingerprint, and other cheap
gates unless the source audit proves that a required provenance-derived blacklist must
be populated earlier. Repair the recycled-logo lineage ordering only according to the
verified contract in finding PONS-ADMISSION-12.

When approval and provenance checks are scheduled together, create and gather only
non-`None` tasks. Associate results by task identity or explicit name, not by a
positional assumption that an approval placeholder is always present. A missing
approval task must not shift provenance results into the approval slot or cause an
admission default.

**Pattern reference**: the current `_apply_provenance_gates` sequencing,
`_reject_approval_syndicate_if_needed`, and the existing bounded asynchronous launch
filter flow; use prompt 24’s approval-syndicate contract as the safety reference.

### 5.8 Runtime, fill, alert, and dump-watch propagation

Pass one lifecycle-owned provenance client through runtime hydration, filtering, and
shutdown. Do not create per-token clients or leave a client open on a partial startup
or cancellation path.

Verify that the final provenance decision, normalized lineage addresses, creator, and
direct-funder evidence propagate through the existing fill result into creator-exit and
dump-watch processing. Verify that `PONS_LAUNCH` is emitted only after the final
admission decision and only when both trade and alert policy allow it. A rejected or
uncertain provenance result must not buy and must not alert, even if an earlier fast
path or another task completed successfully.

Repair only a proven propagation gap; do not redesign the watcher or trader.

**Pattern reference**: `PonsManualTrader`/launch-filter admission-to-fill behavior,
`PonsCreatorExitWatcher`, existing `creator_dump_watch` graph-row propagation, and
prompt 15’s zero-message contract for filtered launches.

## 6. CodeRabbit review handling

Re-open every cited function at the current line and classify it before changing it.
The following items are functional candidates and should be fixed when still present:

- report `internal_tally.pages_scanned` and `internal_tally.router_trace_count` in
  the external-error branch after the internal scan, without changing the error or
  resolution fields;
- restrict `_feeder_blacklist_addresses` and its callers to the offending node and
  its funders, preserving normalization and deduplication;
- ignore non-positive threshold limits before comparison while keeping positive-limit
  rejection behavior and non-blocking zero defaults for burst fields;
- remove the over-broad `resolved_ancestor_addresses` guard from the direct-funder
  fallback if current control flow proves it suppresses a valid fallback, and ensure
  normalized funders are lowercase;
- resolve or remove the dead recycled-logo lineage branch according to the ordering
  contract above;
- remove the empty `asyncio.sleep(0)` gather placeholder and associate gathered results
  safely when approval work is absent.

The following are not automatic changes. Apply them only if current inspection proves
observable telemetry, typing, or runtime value, and otherwise record them as rejected
cosmetic findings:

- replacing direct tally `getattr` fallbacks in a typed exception path;
- renaming a completion duration field to reflect whether it measures resolution or
  queue-plus-resolution time;
- computing merged funder addresses once before constructing a tally;
- replacing a literal mature-terminal reason with a shared enum/module constant;
- removing a duplicate caller-side status precheck when the callee is already the
  single source of truth.

Do not implement any finding merely because CodeRabbit mentioned it. The source,
contract, and history audit are the verdict authority.

**Pattern reference**: the repository’s review discipline in `AGENTS.md` and the
existing typed provenance, graph, and launch-filter contracts; preserve guards that
prevent cross-tenant/data contamination or DB amplification.

## 7. Configuration and integration requirements

Keep the existing Pons settings model and canonical overlay aligned. Verify the
effective values through the real loader, including provenance enablement, timeout,
bounded concurrency, age floor, maturity thresholds, burst thresholds, unknown-state
handling, EIP-7702 rejection, and any narrowly added contract-mediated-funding policy.

Do not change the operator configuration or create a static trusted-address list for
CEXs, bridges, relays, routers, factories, or syndicates. Dynamic maturity must remain
evidence-based. Do not weaken the existing configured unknown-lineage, graph-risk,
EIP-7702, factory-call-only, or prior-Pons behavior without a documented discrepancy
and focused regression proof.

**Pattern reference**: `core/config.py` Pons settings validation, `config/pons/pons.yaml`
and bot-overlay merging, and the existing default-off/explicit-safety configuration
conventions in `AGENTS.md`.

## 8. Tests and sanitized replay evidence

Add focused tests in the repository’s existing local test location and sanitized,
machine-readable replay fixtures under the established local replay-output location.
Do not add secrets, raw provider payloads, or production-only data. Cover at minimum:

- mature CEX/bridge/relay termination with complete external/internal evidence,
  age 30 days, nonce 1,000, and the 100 inbound or 100 distinct-funder threshold;
- fresh distributor rejection and the distinction between a feeder and a mature
  terminal;
- direct plain-EOA funding that remains eligible for subsequent gates;
- DEX router, SwapRouter02 multicall, aggregator, sweep, implementation, and generic
  contract-mediated funding rejection;
- EIP-7702 creator/funder detection when address hydration is delayed;
- prior factory-call creator/dumper detection for `0xc3eae…`-style lineage;
- every typed provenance state, including complete no-material versus empty/partial,
  provider failure, timeout, truncation, unresolved hop, and mature terminal;
- external/internal tally merging, endpoint completeness, legacy metadata parsing,
  terminal address/reason, failed hop/address, and unchanged `lineage_addresses`;
- all six feeder metrics, lifetime and burst fields, 300-second timing, zero/negative
  threshold disabling, coverage-aware fallback, and blacklist scope;
- direct-funder fallback normalization and the absence of outbound-recipient leakage;
- task gathering with and without approval work, bounded queue telemetry, serial
  pagination, serial external/internal scans, request counts, and shared-client close;
- buy and alert suppression for every rejected or uncertain provenance state;
- propagation of creator and lineage into `creator_dump_watch` graph rows;
- the factory constant and outbound-call-only prior detection contract;
- the five sanitized replay fixture families for `0xc266…`, `0x57b0…`, `0x9dfd…`,
  `0xDd8F…`, and `0xd427…`, plus the newly investigated `0x315265…`, `0x6a568…`,
  and `0x7539…` paths where local evidence is available.

Each fixture must include redacted request counts, queue/stage timing, resolution
state, relevant classification evidence, expected buy verdict, and expected alert
verdict. The known baseline contains 97 passing tests and three unrelated launch-filter
failures involving existing `buy_min_tier`/tier expectations; isolate those failures
and do not alter this remediation to make them pass.

**Pattern reference**: the existing Pons prompt replay fixtures, focused provenance and
launch-filter tests, `creator_dump_watch` evidence, and the local-only spike/test
separation in `AGENTS.md`.

## 9. Verification and handoff

Run focused tests first. Then run the complete Python source gates through Poetry:

- `poetry run mypy src/`
- `poetry run black src/ --check`
- `poetry run ruff check src/`
- `git diff --check`

Record the exact focused test selection and result. Record any pre-existing failure by
test, cause, and why it is unrelated. Confirm that no unrelated working-tree changes
were modified.

The handoff must include a concise requirement traceability table mapping every section
of this prompt to changed files, tests, and evidence. It must also state explicitly:

- which funding paths are admitted and which are rejected;
- how complete no-material evidence is distinguished from an empty or incomplete scan;
- how mature infrastructure terminates traversal;
- how DEX/router/contract-mediated funding is rejected;
- how EIP-7702 and prior-Pons evidence is obtained;
- how unresolved states suppress both buy and alert;
- how serial per-lineage traversal and bounded independent concurrency are preserved;
- how `creator_dump_watch` receives creator and lineage evidence;
- which CodeRabbit findings were accepted or rejected and the proof for each.

**Pattern reference**: the repository completion gate in `AGENTS.md`, prompt 29’s
requirement traceability, and the existing Pons operational handoff format.

## 10. Explicit out-of-scope boundaries

Do not solve these incidents by adding addresses to a trusted or blacklisted static
list, by weakening provider timeouts, by treating a router as a mature terminal, by
adding a parallel provider, by changing trading execution, by changing the factory
contract, by migrating the database, or by modifying unrelated launch-tier behavior.
Do not suppress logs or discard failure metadata to make replay output look clean.

If a required provider fact, transaction field, threshold interpretation, or caller
contract remains unknown after the source, history, logs, database, and existing replay
audit, mark it `unknown-needs-spike`, create only a bounded read-only sanitized probe
under the repository’s established local spike location, and do not promote an
unproven assumption into production behavior.

## Final mandatory caveat

Before writing a single line of production code, double-check every claim and
assumption in this prompt against the live repository. Review the pertinent modules,
configuration, tests, logs, database evidence, prompts, and git history; confirm that
every referenced module name, function signature, status field, configuration key,
provider contract, and architectural relationship is accurate on the current branch.
Flag any discrepancy, stale line reference, missing evidence, or uncertainty before
proceeding, and revise the implementation scope to the verified contract. Do not hide
uncertainty behind a default, an empty result, a trusted-address list, or a successful
admission.
