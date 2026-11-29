# TASK: Pons Blockscout Dual-Provider Provenance and Latency Remediation

## Executor contract

Implement this task in the current `main` checkout of `DegenScope-V2-Production`.
The objective is to make decision-critical Pons provenance complete within the
existing admission deadline when the evidence is genuinely available, while
preserving fail-closed authorization, complete background enrichment, one-owner
resource boundaries, and the existing unified buy/alert decision.

This prompt incorporates the completed Blockscout, HAR, source, configuration,
runtime, and incident investigation described in §2. Treat that investigation as
prior evidence. Do not repeat the completed exploratory work merely to recreate
the same conclusions. Re-read the exact live symbols, callers, configuration merge,
tests, and git state before editing, and run only new tests or bounded benchmarks
needed to implement and verify this task.

Do not reset, overwrite, stage, commit, publish, deploy, or restart the checkout
unless the current task owner separately authorizes that action. Preserve unrelated
working-tree changes. Do not print, log, copy, or test any live Blockscout secret
from `.env`; the previously exposed key material must be rotated by the operator
before any live credential test. Use redacted fake credentials in deterministic
tests.

## 1. Objective and architectural context

Pons launch candidates that pass the cheap gates enter provenance with a shared
admission deadline. The existing implementation uses the Robinhood Blockscout
explorer API as its structured JSON source. The reviewed production window showed
that root history scans, router-parent attribution, retries, and lineage work can
consume the whole deadline even when the eventual background result is not unsafe.
The final trader boundary correctly rejects incomplete evidence, so the required
fix is to reduce avoidable hot-path work and add a bounded authenticated transport
without weakening the final safety predicates.

The approved transport model is one explorer lane and one selected Blockscout PRO
lane per logical provenance request, dispatched in parallel under the same phase and
monotonic deadline. The two PRO accounts must not be raced against each other for
one logical request. A pool may select another account only when the selected
account fails before useful work can continue and the same deadline still permits
bounded failover. The first response that is HTTP-successful, valid, structurally
complete for its endpoint, parser-accepted, and identity-compatible may win that
logical operation. Explorer access must remain functional when all PRO accounts are
unavailable, exhausted, unauthorized, or rate-limited.

The PRO mainnet route is the chain-4663 route documented by Blockscout:
`https://api.blockscout.com/4663/api/v2`. The existing explorer route remains the
Robinhood per-instance `/api/v2` route already owned by the provenance client. PRO
authentication uses an `Authorization: Bearer` header. Keys must never be placed in
URLs or logged.

**Pattern reference:** Use the existing `PonsDeployerProvenanceClient` lifecycle,
`PonsRuntime` construction and cleanup, `PonsRpcClient` ownership, and the existing
`GroqKeyPool` typed secret, numeric environment discovery, round-robin, per-key
health, cooldown, and no-secret-logging patterns. Adapt those patterns to
Blockscout’s documented credit and rate-limit semantics; do not copy Groq-specific
quotas or token-bucket behavior without evidence.

## 2. Completed investigation and findings matrix

The following findings were established before this prompt was written. They are
implementation context, not a request to repeat the same probes.

| ID | Finding already established | Evidence anchor | Required implementation consequence |
| --- | --- | --- | --- |
| `BS-PRO-01` | Robinhood Chain mainnet is supported by Blockscout PRO. | Official Blockscout Robinhood announcement documents chain ID 4663 and the central API route. | Treat PRO support for mainnet as an available transport; do not retain the earlier unsupported-chain assumption. Test the route with rotated credentials only after implementation. |
| `BS-PRO-02` | The current provenance runtime is constructed with the per-instance `api_url`; `_ensure_client()` supplies Accept and User-Agent headers but no PRO authorization. | `src/degenscope_v2/pons/runtime.py` provenance construction and `src/degenscope_v2/pons/deployer_provenance.py` client construction and `_ensure_client()`. | Add the PRO lane through the existing lifecycle-owned client and runtime construction path. Do not create a per-request client or hide the PRO key in an unrelated module. |
| `BS-PRO-03` | The captured explorer HAR does not contain central PRO API traffic, which is expected because the HAR records browser traffic to the explorer host rather than developer-portal-issued API use. | `Resources/audits/robinhoodchain.blockscout.com.har` and `Resources/audits/robinhoodchain.blockscout.com_2.har`; all relevant data requests target the explorer host. | Do not infer that PRO is unavailable because it is absent from the HAR. Do not repeat the HAR capture or search it for central PRO requests. |
| `BS-PRO-04` | The HAR showed explorer account requests and an empty explorer account API-key list, but no exported PRO credential. It also showed a temporary-token bypass option without a token issuance request. | The two reviewed HAR files. | Keep explorer account/session APIs separate from central PRO credentials. Do not automate CAPTCHA or invent a temporary-token prefetch flow. |
| `BS-PRO-05` | Official PRO documentation defines bearer/query authentication, 50-item pagination, response rate/credit headers, endpoint routes, and endpoint-specific credit costs. | `https://docs.blockscout.com/devs/apis` and `https://docs.blockscout.com/devs/pro-api-responses-and-routes`. | Implement typed response-header accounting and preserve the current serial page size and parser contract. Use bearer authentication, not query-key authentication. |
| `BS-TEMP-01` | Blockscout temporary tokens are obtained through the explorer’s CAPTCHA-gated `/api/v2/key` flow, are represented by a signed cookie or header, are IP-bound, and have a configured TTL. | `https://docs.blockscout.com/devs/apis/requests-and-limits` and the reviewed HAR evidence. | Do not build autonomous CAPTCHA solving, proxy rotation, or DexScreener-style token harvesting. An explicitly supplied token can remain an optional future credential only when its egress-IP contract is verified. |
| `BS-LAT-01` | Explorer UI requests for transactions, token transfers, internal transactions, and transaction detail were frequently multi-second in the HAR. | The two HAR timing summaries: address transactions and token transfers had multi-second p50/p90 samples; transaction details included multi-second samples and one roughly eight-second summary. | Treat the explorer lane as latency-variable and race it with one PRO lane under one deadline; do not use HAR timings as a production guarantee. |
| `BS-CREDIT-01` | PRO credit consumption differs by endpoint. | Official PRO route and response documentation. | Centralize endpoint-cost accounting. Address transactions cost 20, address internal transactions 40, coin-balance history 50, transaction detail 20, transaction logs 30, transaction internal transactions 40, raw trace 50, summary 50, and token transfers 30 credits; unlisted endpoints use the documented default of 20. |
| `BS-POOL-01` | The environment currently contains numbered Blockscout API variables and the operator intends to add more without source changes. | `.env` variable names `BLOCKSCOUT_API_1` and `BLOCKSCOUT_API_2`; values were deliberately not reproduced. | Discover all positive-integer `BLOCKSCOUT_API_<number>` variables dynamically, sort numerically, allow gaps, deduplicate by value, and load future `_3`, `_4`, or `_10` entries after restart without code changes. |
| `BS-CAP-01` | The code declares distinct resolution-slot, provider-request-slot, and connection constants. | `deployer_provenance.py` defines resolution capacity 8, provider-request capacity 4, and maximum connections 16. | Verify the effective merged configuration and actual semaphore ownership. Do not collapse the constants merely because their names look duplicated, and do not increase capacity until phase/fanout fixes are measured. |
| `PONS-LAT-01` | Background handoff exists, but request helpers can still acquire hot request capacity after handoff. | `_PhaseAdmission`, `_PhaseSlot`, `_PhaseLease.switch_to_background()`, `_get_v2_address_endpoint()`, `_get_v2_transaction()`, and relay request paths. | Propagate phase through root scans, router-parent requests, lineage hops, and relay calls; release hot capacity before background enrichment continues. |
| `PONS-LAT-02` | Router-parent attribution can fan out across every router row in a scanned page. | `_scan_v2_history()` and `_resolve_router_initiators()`. | Restrict hot lookup to the currently decision-critical selected candidate. Retain non-selected rows for bounded background enrichment. |
| `PONS-LAT-03` | The effective provenance timeout and launch admission deadline are both seven seconds. | `PonsDeployerProvenanceClient.from_launch_quality()`, `_ensure_client()`, and launch-filter deadline derivation. | Thread one monotonic absolute deadline through all decision-critical calls and derive every request timeout from remaining time. |
| `PONS-LAT-04` | Retry/backoff can outlive the shared hot deadline. | Existing retry paths in Blockscout request helpers. | Preserve retry-policy semantics while suppressing a retry that cannot fit the remaining deadline. Preserve typed provider failures. |
| `PONS-LAT-05` | Lineage prefetch and candidate publication can be delayed until root scanning finishes, and a later page can change the candidate. | `resolve_with_handle()`, `_resolve_uncached_impl()`, `_scan_v2_history()`, candidate sinks, and `PonsLaunchFilterEngine` lineage handling. | Publish typed provisional candidates only when the existing contract permits prefetch, cancel stale lineage when identity changes, and require final root/lineage agreement before safe admission. |
| `PONS-LAT-06` | More slots cannot repair hot/background starvation or router fanout. | Effective limits and the prior production timing evidence. | Keep the first corrected measurement at effective 8 resolution capacity and 16 connections; assess 12 only in deterministic load and bounded soak. |
| `PONS-LAT-07` | The final trader boundary is fail-closed and consumes the unified decision, but the reviewed window produced no safe decision. | `LaunchFilterDecision` consumption in `PonsVaultTrader` and the prior UTC production window. | Preserve the unlock boundary and prove a genuinely safe candidate reaches both buy and alert authorization through the existing decision object. |
| `REVIEW-01` | Several reviewed suggestions concern deadline propagation, slot release, candidate publication order, cancellation completion, introspection, and repeated bookkeeping. | Prior source audit of `creator_graph.py`, `deployer_provenance.py`, `launch_filter.py`, and `pons_creator_exit_watcher.py`. | Verify each exact current state before editing. Implement only outstanding defects; do not duplicate fixes that are already present. The required behaviors are listed in §5. |

## 3. Safety, ownership, and compatibility invariants

Preserve all of the following unless the exact live contract proves a discrepancy;
record every discrepancy before changing behavior:

- one lifecycle-owned `httpx.AsyncClient` for the provenance subsystem, with a
  single awaited close path;
- existing resolution admission, request admission, inflight coalescing, waiter
  accounting, exact-once release, orphan cancellation, final-consumer cancellation,
  and background-task tracking;
- structured Blockscout JSON, existing v2 routes, serial pagination, page size 50,
  bounded page count, parser completeness, transaction-hash deduplication, and
  typed provider outcomes;
- the one shared monotonic deadline from launch filtering through root scans,
  selected router-parent lookup, lineage, relay, and creator-exit backfill;
- existing contract-mediated, proxy, implementation, sweep, delegated, feeder,
  prior-Pons, self-bridge, router, direct-funder, maturity, age, activity, nonce,
  burst, indexing, and cross-chain safety predicates;
- `LaunchFilterDecision` as the sole authority for both buy and alert permissions;
- presign retention, unlock cancellation, and the final trader unlock check;
- the existing lifecycle-owned `PonsRpcClient`; if it is used for fast
  transaction-initiator lookup, inject that owner rather than creating another RPC
  or HTTP session;
- no assumption of Robinhood public mempool visibility or gas-priority ordering;
  Pons uses confirmed sequencer-ordered chain data and existing log/RPC flows.

Timeout, provider error, HTTP failure, malformed response, truncated pagination,
unresolved parent, unresolved lineage, stale candidate, identity conflict, parser
incompleteness, and indexing uncertainty must remain false for both buy and alert.
No provisional candidate, partial scan, background result arriving after unlock, or
first response with conflicting identity may become `COMPLETE_SAFE`.

**Pattern reference:** Preserve the result and authority contracts of
`ProvenanceResolutionHandle`, `LaunchFilterDecision`, `PonsLaunchFilterEngine`,
`PonsVaultTrader`, and `PonsRuntime`; extend those owners rather than introducing
parallel authorization, persistence, or lifecycle paths.

## 4. Required dual-provider design

### 4.1 Dynamic PRO account pool

Create or extend a typed Blockscout account-pool boundary owned by the provenance
client lifecycle. It must discover every non-empty environment variable whose name
matches `BLOCKSCOUT_API_<positive integer>`, sort entries by the numeric suffix,
allow missing suffixes, deduplicate identical secret values, and preserve the
environment name only as non-secret diagnostic metadata. Future numbered variables
must be loaded after process restart without source changes.

Store credentials as `SecretStr` or the repository’s equivalent typed secret
boundary. Resolve the raw value only at the narrow point that constructs the bearer
header. Never include key values, key suffixes, authorization headers, or URLs
containing secrets in logs, exceptions, metrics, test output, HARs, or artifacts.

Maintain per-account health state, bounded retry/cooldown state, current credit
knowledge, in-flight credit reservations, and rate-limit reset knowledge. Round-robin
healthy accounts for separate logical requests. Select only one PRO account for a
given logical request. A different account may be selected for a bounded page-level
failover or a subsequent logical request when the first account is unavailable and
the shared deadline permits it.

An account-level authorization failure, zero-credit response, exhausted daily quota,
or account-specific repeated provider failure must disable only that account. The
explorer lane and other accounts must remain eligible. A 429 must apply a bounded
cooldown using response reset or retry-after information where available. Avoid
repeated probes against an account known to be exhausted.

**Pattern reference:** Reuse `GroqKeyPool`, `GroqOrgKey`,
`GroqKeyPool.resolve_keys_from_env()`, `_dedupe_by_value()`, `_rr_index`,
`_pool_lock`, per-key locking, and `record_429()`/`record_error()` as structural
patterns. Keep Blockscout-specific state and endpoint costs separate from Groq’s
organization token limits.

### 4.2 PRO transport and lifecycle integration

Integrate the central route for chain 4663 with the existing provenance client’s
single lifecycle-owned HTTP session. The PRO request must use the bearer header and
the same transport timeout, phase admission, monotonic deadline, cancellation, and
typed error mapping as the explorer request. The existing explorer URL and headers
remain available as their own lane.

The runtime must construct and own the pool through the existing
`PonsDeployerProvenanceClient`/`PonsRuntime` lifecycle. If no PRO credentials are
configured, the explorer-only behavior must continue without a startup failure.
If every configured account is unavailable, the explorer lane must continue without
an artificial delay caused by the failed pool.

Keep the existing Blockscout JSON parser and endpoint normalization. Do not replace
the transport with HTML scraping, browser automation, a second `httpx` client, an
unowned websocket, or an internal frontend endpoint. The reviewed HAR does not
establish a production websocket or a faster undocumented route.

**Pattern reference:** Reuse `_ensure_client()`, `PonsDeployerProvenanceClient`
construction, lifecycle cleanup in `PonsRuntime`, and the bearer-header construction
pattern in `GroqKeyPool.probe_one()`. The pool must be an injected dependency of the
existing owner, not a new per-resolution service.

### 4.3 First-valid arbitration

For each logical endpoint request, start exactly one explorer operation and one PRO
operation using the same phase and absolute deadline. Accept the first response only
when it is within the deadline, HTTP-successful, valid JSON, structurally complete
for that endpoint, accepted by the existing parser, and compatible with the current
candidate identity.

An empty, malformed, truncated, incomplete, or parser-rejected response must not
defeat a still-running competitor that could provide valid evidence. A valid
negative result may be accepted only when the endpoint contract establishes that
the response is complete and no competitor can produce a conflicting identity.
If both lanes complete with different transaction hashes, funder identities, or
candidate identities, return a typed provider conflict and keep safe authorization
false. Do not silently choose the faster conflicting result.

Cancel the losing lane as soon as the winner is accepted, and ensure every loser
path preserves exact-once release and waiter accounting. Cancellation must be
observably complete before the logical operation is considered released.

Pagination remains serial per address. The winning page supplies the next-page
cursor. If that transport fails at a later page, retry the same cursor through the
explorer lane or one other eligible PRO account only when the shared deadline and
credit policy permit it. Never restart from page one, skip a cursor, or merge pages
from different candidate identities without the existing parser’s agreement rules.

**Pattern reference:** Reuse the existing handle futures and release behavior in
`resolve_with_handle()`, `ProvenanceResolutionHandle.hot_outcome()`,
`candidate_outcome()`, `full_result()`, and `release()`, together with the existing
task-cancellation and `asyncio` completion patterns in `PonsRuntime`. Do not create a
second coalescing or cancellation protocol.

### 4.4 Credit and rate-limit accounting

Own one typed endpoint-cost registry in the Blockscout pool. The initial entries
must be address transactions 20, address internal transactions 40, address
coin-balance history 50, transaction detail 20, transaction logs 30, transaction
internal transactions 40, transaction raw trace 50, transaction summary 50, and
token transfers 30 credits. Any unlisted endpoint must use the documented default of
20 rather than bypassing accounting.

Reserve the endpoint cost before a PRO request is dispatched. Reconcile the
reservation after the response using `x-credits-remaining`,
`x-ratelimit-limit`, `x-ratelimit-remaining`, and `x-ratelimit-reset` when present.
Define explicit behavior for missing, malformed, or contradictory headers without
inventing positive credit availability. A failed request must not refund consumed
credits when the provider has accepted the request; a locally cancelled request
must follow the documented reservation contract and must not corrupt account state.

Handle 401/403, 402 or daily-credit exhaustion, 429, 5xx, timeout, malformed JSON,
and missing-header responses as typed account/provider states. Account exhaustion
must not disable explorer access or other accounts. Endpoint costs must be covered
by deterministic tests so future routes cannot silently consume an untracked amount.

**Pattern reference:** Reuse the per-key state and bounded circuit behavior in
`GroqOrgKey`/`GroqKeyPool`, but use the Blockscout response-header and endpoint-cost
contracts from the official PRO documentation. Keep the pool state in memory as
optional acceleration; it must not become a second durable authority.

### 4.5 Temporary-token and frontend boundary

Do not implement CAPTCHA solving, automatic `/api/v2/key` harvesting, proxy cycling,
browser fingerprint rotation, or session-cookie extraction. The reviewed source
and HAR establish only the existence of a CAPTCHA-gated temporary-token option, not
a safe autonomous acquisition method. A manually configured token may be considered
only if its exact egress-IP, TTL, header/cookie, and lifecycle ownership are verified
from live code and official documentation; it is not required for this task.

The explorer lane may keep its existing User-Agent and session behavior. Do not
claim that changing User-Agent, proxy, or browser headers solves the measured
latency without controlled evidence, and do not add such rotation as a substitute
for the PRO lane and phase fixes.

**Pattern reference:** Reuse the current per-instance explorer request boundary and
secret-handling rules in configuration. Keep optional transport credentials behind
the same lifecycle owner rather than introducing browser automation.

## 5. Required provenance and deadline corrections

Implement the following behaviors where they remain absent after verification. If a
fix is already present, record it as satisfied and do not duplicate it.

### 5.1 Phase propagation and bounded retries

Thread the owning phase and one absolute monotonic deadline through root scans,
dual-provider requests, selected router-parent requests, lineage hops, relay calls,
and background enrichment. Derive request timeout and retry/backoff allowance from
the current remaining duration without extending an expired deadline. Preserve
typed provider failures and existing retry-policy semantics; suppress a retry that
cannot fit the remaining budget.

Ensure a hot-to-background handoff releases hot capacity before any background
request is admitted. Ensure cancellation, timeout, normal completion, coalescing,
orphan cancellation, and final-consumer release each release every acquired slot
exactly once.

**Pattern reference:** Reuse `_PhaseAdmission`, `_PhaseSlot`, `_PhaseLease`,
`_remaining_timeout_s()`, and the current handle/waiter release flow. Do not add a
second timeout clock, lease type, or semaphore hierarchy.

### 5.2 Selected router-parent lookup and RPC fallback

Restrict hot router-parent lookups to the currently decision-critical candidate.
Non-selected router rows may be retained for bounded background enrichment, but
they must not consume reserved hot request capacity or delay the safe candidate.

Where the existing contract permits it, use the already lifecycle-owned
`PonsRpcClient` transaction lookup as the fast structured initiator fallback. Parent
identity must agree on transaction hash and initiator before attribution is accepted.
Blockscout explorer/PRO transaction-detail evidence remains typed and subject to the
same deadline; RPC success must not bypass required Blockscout/parser/identity
checks.

**Pattern reference:** Reuse `_scan_v2_history()`,
`_resolve_router_initiators()`, `KNOWN_DEX_ROUTERS`, existing route-evidence
predicates, and `PonsRpcClient` lifecycle injection. Do not create one RPC client per
parent row or treat all router rows as decision-critical.

### 5.3 Candidate publication and stale lineage cancellation

Allow typed provisional candidate publication only where the existing result
contract establishes that lineage prefetch is useful and safe to start. A
provisional candidate is never a safe authorization. If a later serial page
identifies an earlier or otherwise different candidate, cancel the stale lineage
task through the existing handle-release contract before starting lineage for the
replacement. A stale lineage result must never combine with another root identity.

Do not publish a candidate in a way that prevents older funding evidence from being
scanned. Either publish only at the terminal page or maintain replacement semantics
until the scan has complete root pagination and parser evidence. Preserve existing
routing and candidate construction filters.

`COMPLETE_SAFE` requires the same candidate identity across provisional and final
root evidence, complete root pagination, complete parser evidence, selected router
attribution where applicable, complete permitted lineage, and no unsafe witness,
timeout, provider error, conflict, stale state, unresolved hop, truncation, or
indexing uncertainty.

**Pattern reference:** Reuse `ProvenanceResolutionHandle.candidate_outcome()`,
`hot_outcome()`, `full_result()`, `release()`, the existing candidate sinks in
`_scan_v2_history()`, `resolve_with_handle()`, `resolve_lineage()`, and the
background tracker in `PonsLaunchFilterEngine`/`PonsRuntime`.

### 5.4 Exact completion and cancellation fixes from the source review

Verify and correct each of the following only if the live code still lacks the
required behavior:

- In creator-graph recent-launch hydration, pass the shared absolute deadline to
  the downstream operation. Immediately before lineage resolution, compute the
  remaining duration and do not apply a positive minimum floor after expiry.
- In phase-slot acquisition helpers, do not invoke the matching `__aexit__` path
  when cancellation or timeout occurs before `__aenter__` has successfully acquired
  the slot. Release only after successful acquisition, consistent with
  `_PhaseSlot.__aexit__` and `_PhaseLease` semantics.
- In `resolve_with_handle()` cancellation handling, complete the associated
  candidate future with cancellation before re-raising, while preserving hot-future
  cancellation and existing cleanup/logging.
- In the resolution task creation path, remove runtime signature introspection,
  uncached-kwargs reconstruction, casts, and redundant deadline branches when the
  current direct `_resolve_uncached` contract already supplies the needed arguments.
  Preserve the existing task name and typed call contract.
- In the launch-filter candidate timeout path, cancel lineage prefetch before
  returning on shared-deadline expiry. Verify that no lineage request continues
  after admission returns.
- In creator-exit backfill, carry the absolute deadline into the caller and
  `_record_creator_exit`; immediately before lineage resolution compute remaining
  duration, skip when non-positive, and pass the recomputed duration.
- In the provenance gate, make the return annotation and caller control flow match
  the actual all-branches-return contract only if the live implementation proves
  that no `None` path remains. Remove unreachable fallbacks only when this is a
  verified type/control-flow defect.
- Extract duplicated contract-mediated bookkeeping into one helper only when both
  loops have the same state semantics. Preserve each loop’s eligibility condition,
  the first hot-offending address, and unique contract evidence through the existing
  deduplication behavior.

**Pattern reference:** Anchor each correction to the exact current caller/callee
contract, `_PhaseSlot.__aenter__`/`__aexit__`, `_PhaseLease`, existing task naming and
future completion behavior, `_remaining_timeout_s()`, the launch-filter shared
deadline, creator-exit backfill ownership, and the existing contract-evidence
deduplication path. Do not perform cosmetic refactors or accept a review comment
without source proof.

### 5.5 Unified launch-filter and unlock behavior

Keep `LaunchFilterDecision` as the only result consumed by both alert and buy
flows. All timeout, provider-error, conflict, stale, unresolved, truncated,
incomplete, parser, pagination, indexing, contract-mediated, proxy, sweep,
delegated, prior-Pons, and other unsafe outcomes must set both permissions false.

Preserve presign retention and unlock cancellation. The final trader boundary must
not be moved, bypassed, or made permissive. A background result that completes after
unlock can update the existing enrichment/diagnostic path only; it cannot authorize
a trade or alert retroactively.

**Pattern reference:** Reuse `_apply_provenance_gates()`,
`_resolve_provenance_with_lineage()`, `LaunchFilterDecision`, and the existing
`PonsVaultTrader` unlock handling.

## 6. Capacity and configuration policy

First measure the corrected implementation at the effective current capacity:
resolution slots 8, provider-request slots as actually configured and owned, and
maximum connections 16. The separate request-slot value must be explained in the
implementation report; do not rename or merge it solely for appearance.

Only after phase propagation, deadline bounding, dual-provider arbitration, and
selected router lookup are working may the agent run deterministic load and bounded
soak comparisons with 12 resolution/request slots and matching connection capacity.
Change YAML or typed defaults only if p90 hot latency, provider errors, cancellation,
connection use, account/explorer failover, and background completion all improve
safely. Otherwise retain 8/16 and report the measured reason.

**Pattern reference:** Reuse `PonsLaunchQualityConfig`, its Pydantic validators,
the effective YAML overlay loader, `from_launch_quality()`, and existing runtime
configuration ownership. Do not introduce an environment-only capacity override or
change a default without an evidence-backed rollback value.

## 7. Required focused tests

Add or update deterministic tests using fake provider responses and a controlled
monotonic clock. Tests must verify behavior, not merely inspect implementation
details. Use the existing local test organization and fake-provider patterns after
confirming their exact paths.

### 7.1 Account pool and transport

Cover dynamic discovery of `_1`, `_2`, `_3`, `_4`, and `_10`, numeric ordering,
missing suffixes, duplicate values, empty values, no configured PRO keys, secret
redaction, round-robin healthy selection, account cooldown, account exhaustion,
account failover, and one-PRO-account-per-logical-request.

Cover explorer-plus-PRO parallel dispatch, first valid response, invalid/empty
response not defeating a valid competitor, loser cancellation, deadline expiry,
provider identity conflict, bearer-header construction, no query-key leakage, and
explorer-only operation when PRO is unavailable.

**Pattern reference:** Follow `GroqKeyPool` tests and the current provenance fake
client/controlled-clock conventions; keep credentials synthetic and never assert on
raw secret output.

### 7.2 Credit, rate, and provider failures

Cover every endpoint cost in the registry, the unlisted default, reservation and
reconciliation, missing/malformed headers, zero credits, daily exhaustion, 401/403,
402, 429 reset/cooldown, 5xx, timeout, malformed JSON, and cancellation. Assert that
only the affected PRO account is disabled and that explorer and other accounts stay
usable.

**Pattern reference:** Follow the per-account health/circuit tests in the social key
pool and the typed provider-failure assertions already used by provenance tests.

### 7.3 Deadline, admission, pagination, and cancellation

Cover phase propagation through root, parent, lineage, relay, and background work;
hot-priority admission; request timeout bounded by remaining deadline; retry
suppression when the retry cannot fit; successful hot-to-background release; exact
once release on completion, timeout, cancellation, coalescing, orphan cancellation,
and final-consumer release; no hot-slot use after handoff; serial pagination and
page-level transport failover using the same cursor; and no late lineage request
after launch-filter timeout returns.

**Pattern reference:** Follow tests around `_PhaseAdmission`, `_PhaseSlot`,
`_PhaseLease`, `ProvenanceResolutionHandle`, launch-filter shared deadlines, and
existing background task tracking.

### 7.4 Provenance safety and candidate identity

Cover later-page candidate replacement and stale lineage cancellation; root/lineage
identity mismatch rejection; selected router-parent attribution; direct funder;
mature terminal; self-bridge; router proceeds; external router funding; unresolved
parent; contract-mediated; proxy; sweep; delegated; prior-Pons; parser; pagination;
indexing; timeout; provider-error; incomplete; and conflict outcomes.

Cover the existing parser, route, contract, feeder, maturity, and cross-chain
predicates without relaxing any safety result.

**Pattern reference:** Follow the existing Pons provenance and launch-filter focused
suites, fake Blockscout client, `KNOWN_DEX_ROUTERS` route evidence, and lineage
terminal/mature infrastructure tests.

### 7.5 Unified decisions, presign, unlock, and capacity

Assert that every unsafe or incomplete provenance outcome makes both buy and alert
false; a genuinely complete safe result makes both true through the existing
`LaunchFilterDecision`; presign is retained until its normal boundary; unlock
cancellation prevents late authorization; and background completion cannot alter an
already returned unsafe decision.

Run deterministic 8-slot/16-connection behavior. If a 12-slot variant is retained,
test it with matching connection capacity and assert that its measured p90, errors,
cancellation, connection use, and background completion meet the capacity policy.

**Pattern reference:** Follow current `LaunchFilterDecision`, `PonsVaultTrader`,
presign, unlock, and Pons runtime tests; do not invent a second alert or buy path.

## 8. Verification and acceptance evidence

Run the focused Pons suites first, then the repository gates through Poetry:

- focused provenance, launch-filter, creator-graph, and creator-exit tests;
- full `poetry run pytest`;
- `poetry run mypy src/`;
- `poetry run black src/ --check`;
- `poetry run ruff check src/`;
- `git diff --check`.

Record every failed or skipped gate with its exact cause. Do not call the task clean
by omitting a gate or by replacing a failing test with a weaker assertion.

After local tests and source gates pass, perform a bounded live/restart verification
only with operator-rotated credentials and without printing secrets. Use fixed UTC
windows and low-volume requests. Compare explorer-only, PRO-only, and dual-provider
modes for the endpoint families actually used by provenance. Report hot p50/p90,
winner transport, timeout/error counts, per-account credit/rate observations,
account failovers, router-parent requests and failures, root completeness, lineage
completion, background duration/cancellation, incomplete-at-unlock count, and unified
safe buy/alert decisions.

A live `COMPLETE_SAFE` candidate reaching both buy and alert authorization is required
for live acceptance. If no such candidate appears in the bounded window, report the
criterion as unproven; do not manufacture or infer acceptance from a faster unsafe,
incomplete, or background-only result.

**Pattern reference:** Reuse the Prompt 36 verification structure, existing Pons
structured events/metrics, fixed-window soak conventions, and the final trader
decision path. Do not create a parallel observability or authorization mechanism.

## 9. Required deliverables

The implementation handoff must include:

1. The exact files changed and the responsibility of each change.
2. A claim-verification record showing which names, signatures, configuration values,
   lifecycle owners, and existing fixes were confirmed, already satisfied, disproved,
   or discrepant before editing.
3. A findings-to-symbol map covering the matrix in §2 and the review corrections in
   §5, including any item intentionally rejected because it was already correct or
   merely cosmetic.
4. Focused test results, full test result, mypy, Black, Ruff, and diff-check output.
5. Account-pool discovery, credit accounting, failover, and secret-redaction evidence
   without exposing credential values.
6. Capacity comparison and the reason for retaining or changing 8/16.
7. Bounded live/restart measurements and the explicit status of the live dual-buy/
   alert `COMPLETE_SAFE` criterion.
8. Residual risks or unproven claims with a concrete owner and next bounded action;
   do not hide an unresolved provider or safety gap.

## 10. Explicit non-goals

Do not:

- automate CAPTCHA solving, temporary-token extraction, proxy rotation, User-Agent
  rotation, browser fingerprinting, or undocumented frontend scraping;
- race two PRO accounts for the same logical request;
- place API keys in query strings, logs, persisted evidence, metrics, exceptions,
  HARs, or test artifacts;
- create a second lifecycle-owned HTTP client, RPC client, durable evidence store,
  coalescing system, alert path, buy path, or trader authorization boundary;
- replace structured JSON with HTML, change pagination size, skip pages, or merge
  incompatible candidate identities;
- treat empty, timeout, provider-error, unresolved, stale, truncated, or incomplete
  evidence as safe;
- change the trader unlock boundary, presign semantics, `LaunchFilterDecision`
  authority, provider schema, or safety predicates;
- increase concurrency as a substitute for phase correctness, deadline propagation,
  selected router lookup, or candidate cancellation;
- repeat the prior HAR capture, unsupported-chain investigation, temporary-token
  exploration, or reconstruction of the already measured production window unless a
  specific source discrepancy makes one narrow verification necessary.

## 11. Mandatory claim-verification gate before code

Before writing a single line of production code, the agent must:

1. Re-read this prompt, Prompt 36 at
   `Resources/prompts/pons_degenscope_port/36_pons_provenance_timeout_latency_root_cause_remediation.md`,
   `AGENTS.md`, `.cursor/rules/project-rules-and-memories.md`, and the effective
   configuration files.
2. Inspect the complete live definitions and callers for
   `PonsDeployerProvenanceClient`, `_ensure_client()`, `_PhaseAdmission`,
   `_PhaseSlot`, `_PhaseLease`, `resolve_with_handle()`, `_resolve_uncached()`,
   `_scan_v2_history()`, `_resolve_router_initiators()`, `resolve_lineage()`, the
   candidate futures/sinks, `PonsLaunchFilterEngine`, `PonsRuntime`, `PonsRpcClient`,
   `PonsVaultTrader`, creator-graph recent-launch hydration, and creator-exit
   backfill. Confirm exact signatures and current ownership rather than relying on
   line numbers or this prompt’s prose.
3. Inspect `GroqKeyPool` and its tests as the typed dynamic-pool pattern. Confirm
   which parts are safe to adapt and which Groq-specific quota semantics must not be
   copied.
4. Confirm the effective merged values for provenance timeout, resolution slots,
   provider-request slots, connections, lineage hops, approval timeout, recency
   timeout, and unknown/unresolved policy. Record the separate 8-resolution and
   4-request-slot semantics rather than assuming they are duplicates.
5. Confirm the environment variable names without printing or reading secret values
   into output. Treat the previously exposed Blockscout values as compromised and
   require rotated values for live verification.
6. Reconcile the official Blockscout routes, authentication, pagination, response
   headers, credit table, chain-4663 support, and temporary-token contract against
   the already supplied official references. Do not perform another broad web/HAR
   discovery pass.
7. Inspect git history for the provenance deadline, phase, candidate, and runtime
   changes so deliberate safety/cancellation choices are preserved. Check the working
   tree and avoid overwriting unrelated changes.
8. Classify every matrix item as confirmed outstanding, already satisfied, disproved,
   or uncertain. Any discrepancy in a module name, function signature, endpoint,
   configuration value, or architectural relationship must be recorded and resolved
   before implementation. If a required behavior cannot be safely reconciled, stop
   that sub-change and report the exact owner/blocker rather than guessing.

This gate is a source-contract check, not permission to repeat the completed
investigation. The second agent must use the findings above and spend new probing
effort only on implementation-specific tests, capacity measurements, or a narrowly
identified discrepancy.

## 12. Final mandatory caveat

Double-check every claim and assumption in this prompt before implementation.
Review the pertinent parts of the codebase and confirm that every module name,
function signature, configuration key, endpoint, lifecycle owner, and architectural
relationship referenced here is accurate in the current checkout. Flag every
discrepancy or uncertainty before writing production code, and do not silently
convert an unverified premise into an implementation decision.
