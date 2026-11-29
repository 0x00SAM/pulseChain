# Blockscout Dual-Provider Provenance Design

## Goal

Reduce Pons provenance latency and provider-induced false negatives by using the
existing Robinhood Blockscout explorer endpoint and the central Blockscout PRO API
in parallel, while preserving complete-evidence and fail-closed admission rules.

## Approved operating model

Each logical provenance request starts exactly one explorer request and exactly one
PRO request. The PRO request uses one account selected from a dynamically discovered,
round-robin pool of `BLOCKSCOUT_API_<number>` environment variables. The two PRO
accounts are not raced against each other for the same logical request. If the chosen
account cannot serve the request, the pool may fail over to another healthy account
when the shared deadline still permits it.

Adding `BLOCKSCOUT_API_3`, `BLOCKSCOUT_API_4`, or `BLOCKSCOUT_API_10` requires only an
environment update and process restart. Numeric ordering is deterministic, gaps are
allowed, duplicate key values are removed, and secret values never enter logs.

## Provider routes

The explorer transport retains the existing lifecycle-owned client and uses:

`https://robinhoodchain.blockscout.com/api/v2`

The PRO transport uses:

`https://api.blockscout.com/4663/api/v2`

PRO authentication uses an `Authorization: Bearer` request header. API keys are not
placed in query parameters. The explorer lane remains usable when all PRO accounts
are unavailable or out of credits. CAPTCHA automation and proxy/token rotation are
out of scope; a manually supplied explorer temporary token may remain an optional
future transport credential only when its egress IP is unchanged.

## Request arbitration

The provider pool exposes one typed logical request operation. It dispatches the
explorer lane and one selected PRO lane under the same phase and monotonic deadline.
The first response is accepted only if it is within the deadline, HTTP-successful,
valid JSON, structurally complete for the endpoint, and accepted by the existing
parser.

A positive usable funding candidate may publish provisionally as soon as it is
validated. An empty, malformed, truncated, or incomplete response does not defeat a
still-running valid competitor. If both completed responses disagree on the selected
transaction or funding identity, the result is marked as a provider conflict and
cannot become `COMPLETE_SAFE`.

Pagination remains serial per scan. The winning page supplies the next-page cursor.
If its transport fails on a later page, the same cursor is retried through the
explorer lane or another PRO account. A loser is cancelled as soon as possible, and
all cancellation paths preserve exact-once slot, lease, and waiter release.

## Account-pool accounting

Each account tracks health, temporary rate-limit cooldown, remaining credits, and
in-flight credit reservations. A request reserves its endpoint cost before dispatch
and reconciles the reservation from response headers afterward.

The initial cost registry is:

| Endpoint family | Credits |
| --- | ---: |
| Address transactions | 20 |
| Address internal transactions | 40 |
| Address coin-balance history | 50 |
| Transaction detail | 20 |
| Transaction logs | 30 |
| Transaction internal transactions | 40 |
| Transaction raw trace | 50 |
| Transaction summary | 50 |
| Token transfers | 30 |

Unlisted endpoints use the documented default of 20 credits. The registry is owned
by the provider pool so new endpoint usage cannot silently bypass accounting.

The pool consumes `x-credits-remaining`, `x-ratelimit-limit`,
`x-ratelimit-remaining`, and `x-ratelimit-reset`. A zero-credit response, daily
quota response, or equivalent provider response marks only that account exhausted;
the explorer lane and remaining accounts continue. HTTP 429 applies a bounded
account cooldown using provider reset information. Authentication failures and
repeated provider failures disable only the affected account until the bounded
recovery policy permits another check.

## Provenance integration

Root external and internal history scans use the dual-provider request operation
while retaining serial pagination, parser completeness, and complete-root evidence
requirements.

Decision-critical router-parent lookup is restricted to the selected candidate. The
existing lifecycle-owned Robinhood RPC lookup may run as the fast structured fallback
for the transaction initiator, with explorer and PRO transaction-detail requests
remaining available for Blockscout evidence. Parent identity must agree on the
transaction hash and initiator before router attribution is accepted.

Lineage hops reuse the same provider pool, deadline, coalescing, stale-candidate
cancellation, and typed provider outcomes. Background enrichment releases hot
capacity before continuing. Relay remains a separate typed provider and continues to
share the caller's deadline.

The launch filter continues to require candidate identity agreement, complete root
pagination and parser evidence, selected router attribution, and complete permitted
lineage before `COMPLETE_SAFE`. All timeout, provider-error, conflict, stale,
unresolved, truncated, and incomplete states remain false for both buy and alert.

## Capacity policy

The first implementation keeps effective resolution capacity at 8 and total HTTP
connections at 16. Provider-account pacing is bounded independently from resolution
admission and is informed by the account's observed rate-limit headers. A 12-slot
configuration is considered only in deterministic load and bounded soak tests after
the dual-provider implementation is stable; it is not enabled by default.

## Verification plan

Deterministic tests will cover dynamic key discovery, numeric ordering and gaps,
round-robin selection, duplicate removal, endpoint-specific credit reservations,
account exhaustion, account failover, rate-limit cooldown, malformed responses,
first-valid arbitration, loser cancellation, provider disagreement, pagination
failover, coalescing, orphan cancellation, exact-once release, router-parent
selection, lineage cancellation, and fail-closed buy/alert decisions.

The bounded live benchmark will compare explorer-only, PRO-only, and explorer+PRO
race modes for root transactions, internal transactions, balance history, and
transaction details. It will report hot p50/p90, winner counts, timeout/provider
errors, per-account credit consumption, account failovers, router-parent latency,
background cancellation, root completeness, lineage completion, and unified safe
decisions.

## Constraints

- Preserve the single lifecycle-owned HTTP client.
- Preserve structured Blockscout JSON, page size 50, serial pagination, and parser
  completeness rules.
- Preserve the existing retry semantics, shared deadlines, coalescing, waiter
  accounting, cancellation, and exact-once release contracts.
- Do not weaken `LaunchFilterDecision`, trader unlock boundaries, presign retention,
  or fail-closed safety predicates.
- Do not log secrets or place PRO keys in URLs.
- Do not commit, deploy, restart, or change production configuration as part of the
  design-only phase.
