# Jupiter API Key Pool and Trade Isolation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan in a separate execution session.

**Spec:** Current user request and the 2026-08-27 manual-trade incident investigation

**Goal:** Load the three configured Jupiter API keys, reserve one independent
organization for execution traffic, distribute non-execution quote traffic across the
other independent organizations, and preserve a bounded keyless degraded mode without
allowing provider throttling or retries to duplicate a trade.

**Architecture:** Jupiter execution receives a lifecycle-owned client backed only by
`JUPITER_API_KEY_1`. Background valuation and refresh receive a separate
`JupiterQuotePool` backed by `JUPITER_API_KEY_2` and `JUPITER_API_KEY_3`, with
round-robin selection, per-key cooldown/circuit state, duplicate-value suppression,
and provider-header-aware backoff. Keyless requests remain an explicit last-resort
background mode limited to the documented keyless rate; they are never a fallback for
order building or signed `/execute`. The existing Helius rotation remains the model
for endpoint/key failure handling, while the existing Groq pool remains the model for
distinct-organization capacity accounting and lifecycle ownership.

**Tech Stack:** Python 3.12, Pydantic v2, `SecretStr`, `aiohttp`, asyncio,
structlog, SQLite/PersistenceStore, Poetry, pytest, mypy, Black, Ruff, Jupiter Swap
API v2.

## Evidence and decisions

- `.env` contains `JUPITER_API_KEY_1`, `JUPITER_API_KEY_2`, and
  `JUPITER_API_KEY_3`; the live Jupiter configuration model only reads the singular
  `JUPITER_API_KEY`, so the running process did not use the three new values until a
  configuration/model change and restart.
- The current process shares one `JupiterClient` across `TradingRouter`, background
  refresh, position valuation, milestone work, limit-order work, and Telegram quote
  callbacks. This is the direct application-level contention seam.
- The incident window recorded 53 Jupiter HTTP 429 quote responses and 193 successful
  order quotes in five minutes. That is approximately 49 requests/minute before
  counting other traffic, which exceeds keyless Jupiter capacity but does not by
  itself justify more than the two independent background keys now available.
- Jupiter currently documents plan limits per organization rather than per API key;
  separate keys in one organization do not multiply quota. The user’s assertion that
  these three keys belong to independent organizations is therefore the capacity
  assumption to preserve, but organization ownership cannot be verified from the
  redacted local investigation. Verify it in the Jupiter Portal during rollout.
- Jupiter documents a shared/main request bucket for most endpoints and a dedicated
  bucket for `/swap/v2/execute`. Manual order construction uses `/order`, so the
  execution reservation must protect the `/order` request as well as `/execute`.
- The Helius implementation in `src/degenscope_v2/monitoring/rpc_client.py` rotates
  after 429, removes invalid credentials, falls through bounded endpoint pools, and
  logs only redacted identity. The Groq implementation in
  `src/degenscope_v2/social/groq_key_pool.py` adds distinct-organization semantics,
  duplicate suppression, per-key circuit state, reservation, and status reporting.
- This key plan does not remove the separate approximately 12-second post-Jupiter
  confirmation/metadata delay. The trade and position rows already differ by about
  40 ms; the persistence improvement must separately persist the successful Jupiter
  result before slow metadata reconciliation so an immediate sell can see the open
  position.

## Global constraints

- Never log a Jupiter API key, authorization header, full credential-bearing URL, or
  raw provider payload containing credentials. Use environment-name, role, pool index,
  and a short redacted suffix only where operational correlation is required.
- Do not edit or copy the secret values in `.env` into tracked configuration. Add
  configuration schema and role wiring only; deployment/restart remains an explicit
  operational step.
- Do not round-robin execution requests into the background pool. A manual or
  automated trade must remain on the reserved trade lane.
- Do not retry `POST /swap/v2/execute` after a timeout, transport failure, ambiguous
  response, or any response received after a signed transaction may have been
  submitted. Preserve the existing no-duplicate-broadcast boundary.
- A pre-broadcast `/order` failure may use a bounded alternate only when that
  alternate belongs to the same role. With the proposed three-key allocation there
  is one trade key, so a trade `/order` 429 fails fast with a retryable operator
  result instead of borrowing a background credential.
- Keyless fallback is disabled for trade execution. If retained for background
  quotes, it must have a local limiter at or below the documented 0.5 requests/sec,
  no burst retry loop, and explicit degraded metrics.
- Preserve the existing no-key compatibility path for environments that intentionally
  configure no Jupiter keys, but make its degraded status visible at startup.

## Track A: Configuration and role assignment

### A1. Add a typed multi-key configuration contract

**Files:** `src/degenscope_v2/core/config.py`, `config/config.yaml`, the relevant
configuration tests, and an example/configuration reference if one exists.

1. Extend `JupiterConfig` with a typed list of API keys using `SecretStr`, while
   retaining the singular `api_key` as a compatibility fallback for older deployments.
2. Resolve the numbered environment variables in deterministic order:
   `JUPITER_API_KEY_1`, `_2`, `_3`, and future numbered entries. Accept the singular
   variable only as a legacy fallback, and deduplicate by secret value so one
   credential cannot multiply capacity accidentally.
3. Add explicit role configuration with defaults matching the current allocation:
   trade key index 0, background key indices 1 and 2, and keyless background fallback
   enabled only as a degraded mode. Validate that role indices refer to configured
   keys after empty values are removed.
4. Keep keyless rate and cooldown values in validated configuration rather than
   scattering provider limits through callers. Do not make a new key mandatory for
   startup when the existing no-key compatibility mode is intentionally used.
5. Add a redacted startup/config-lint result showing configured count, role counts,
   duplicate suppression, fallback enabled/disabled, and missing-role warnings. Never
   report key material.

### A2. Verify the current three-key capacity assumption

**Files:** configuration tests and a read-only local diagnostic under
`playground/tests/` with sanitized output under `playground/out/` only if a live
portal/API probe is needed.

1. Confirm in the Jupiter Portal that the three keys belong to independent
   organizations and record only plan/rate-limit metadata, not credentials.
2. If Portal confirmation is unavailable, label the organization relationship
   `unknown-needs-spike` and do not claim that three keys multiply quota based only on
   their different values.
3. Do not send probe traffic merely to test credentials during implementation. A
   separately authorized bounded probe may record HTTP status, latency, and redacted
   rate headers per role.

## Track B: Lifecycle-owned clients and bounded pool behavior

### B1. Implement a quote-only background pool using proven rotation patterns

**Files:** new `src/degenscope_v2/trading/jupiter_key_pool.py`,
`src/degenscope_v2/trading/jupiter_client.py`, and focused pool/client tests.

1. Build one lifecycle-owned `JupiterClient` per configured background key, or an
   equivalent pool wrapper around one shared session with explicit ownership. Expose
   the existing `get_quote` contract so valuation and refresh callers need no venue
   changes.
2. Use round-robin selection among eligible background keys. On HTTP 429, mark only
   the selected key unavailable until `x-ratelimit-reset`/retry metadata or bounded
   exponential backoff expires, then try at most one eligible alternate for that
   pre-broadcast quote request.
3. Treat 401/403 or a provider response identifying an invalid/revoked credential as
   a disabled-key event, remove it from active selection, and continue with the
   remaining pool. Do not retry the same invalid key.
4. Deduplicate equal key values and report the duplicate environment name without
   revealing the value. Maintain per-role counters for selected key, 429, invalid,
   timeout, success, pool exhausted, and keyless fallback.
5. Read and log only safe Jupiter rate headers (`x-ratelimit-remaining`,
   `x-ratelimit-current`, and `x-ratelimit-reset`) with role/key index context. Do not
   infer organization ownership from headers.
6. Add an explicit keyless fallback client for background quotes only. Gate it with a
   local 0.5-RPS limiter and fail fast when the degraded allowance is occupied; do
   not turn it into an unbounded retry queue.

### B2. Keep the trade client isolated

**Files:** `src/degenscope_v2/trading/coordinator.py`,
`src/degenscope_v2/trading/router.py`, `src/degenscope_v2/web/main.py`, and relevant
client lifecycle tests.

1. Construct the router’s Jupiter client with only the configured trade key. The
   client must service both `/order` build and signed `/execute` for manual and
   automated execution.
2. Register the trade client and background pool/client sessions with the existing
   lifecycle owner and close every session on startup failure and normal shutdown.
3. Pass the background pool to `BackgroundRefreshManager`, position valuation, and
   milestone/monitoring paths that only need non-execution quotes.
4. Pass the reserved trade client to Telegram callbacks, limit-order preparation, and
   any quote that is immediately followed by an execution decision. Keep coordinator
   paths that submit trades on the trade lane; classify every existing `get_quote`
   call by its caller and assert the assignment in wiring tests.
5. Keep `app.state.jupiter_client` as the trade-facing compatibility handle for
   Telegram routes, and expose any background pool under a distinct state name so a
   future caller cannot accidentally select the wrong lane.

### B3. Preserve the clean retry experience

**Files:** `src/degenscope_v2/trading/jupiter_client.py`,
`src/degenscope_v2/trading/router.py`, `src/degenscope_v2/telegram/callback_handlers.py`,
`src/degenscope_v2/alerting/message_formatter.py`, and the existing manual-trade UX
tests.

1. Record HTTP 429 as a stable internal order/quote rate-limit reason instead of
   leaving `last_order_error_code` empty and later mapping it to
   `jupiter_quote_failed`.
2. Keep provider-specific diagnostics in structured logs and internal result fields,
   but show the operator a short action-oriented message such as temporary Jupiter
   unavailability, with the token/order context needed to retry.
3. Add a callback keyboard for a bounded retry of the failed pre-broadcast action.
   The retry must create a new quote/order request, respect callback idempotency and
   cooldowns, and never retry an ambiguous signed `/execute`.
4. Preserve a distinct “trade key unavailable” state so the operator knows that a
   background key is deliberately not being borrowed.

## Track C: Verification and rollout gates

### C1. Focused contract tests

**Files:** new `tests/trading/test_jupiter_key_pool.py`, extended
`tests/test_limit_buy_ux_and_jupiter_v2.py`, manual callback tests, and application
wiring tests.

1. Assert numbered environment resolution, deterministic ordering, SecretStr storage,
   duplicate suppression, singular-key compatibility, and role-index validation.
2. Assert round-robin background selection, per-key 429 cooldown, one bounded
   alternate, invalid-key removal, cooldown recovery, pool exhaustion, rate-header
   parsing, and keyless 0.5-RPS fallback.
3. Assert no background request uses key 1 and no trade request uses keys 2/3 or the
   keyless fallback.
4. Assert `/execute` performs no automatic retry after success, timeout, transport
   failure, or ambiguous response.
5. Assert an `/order` 429 produces the clean retryable operator message and keyboard,
   not `jupiter_quote_failed`, while non-rate-limit provider errors retain their
   appropriate user-safe categories.
6. Assert lifecycle startup/cleanup closes every created Jupiter session and cleans up
   partially initialized pools.

### C2. Source and runtime gates

1. Run the focused Jupiter/pool/manual-trade tests with `poetry run pytest`.
2. Run the mandatory source gates: `poetry run mypy src/`,
   `poetry run black src/ --check`, and `poetry run ruff check src/`.
3. Restart the application only through the authorized normal deployment path so the
   current process loads the numbered keys. Verify a redacted startup event showing
   one trade key and two background keys.
4. Observe a bounded runtime window and report per-role request counts, 429s,
   fallback usage, rate-header remaining/reset values, and trade build latency. Do
   not claim success from startup configuration alone.
5. If background 429s remain after the three-key allocation and independent-org
   ownership is confirmed, first inspect plan tier/burst behavior and request cadence.
   Provision another independent organization only when those measurements show the
   two-key background pool is insufficient. Current incident volume does not require
   another key as a first step.

## Separate persistence prerequisite

Key segregation addresses the Jupiter contention component only. The immediate-sell
race remains a separate required change: after Jupiter `/execute` returns `Success`,
persist `trades_taken` and the open `positions` row atomically from the trusted
Jupiter result, then perform slow transaction-metadata and balance reconciliation as
an update. Add a short in-flight-buy lookup/wait in the sell callback only as a
secondary guard. Do not treat the current 40-ms trade-row-to-position-row gap as the
cause of the incident delay.

## Release gate

- The three numbered keys are loaded as typed secrets after restart, with key 1
  reserved for execution and keys 2/3 used by background quotes.
- No execution request can fall through to background keys or keyless mode.
- Background 429s rotate within the background role with bounded cooldown and no
  retry storm; invalid credentials are removed from selection.
- Signed `/execute` remains non-retryable after an ambiguous outcome.
- Operators receive a concise retry action for pre-broadcast rate-limit failures.
- Focused tests, mypy, Black, and Ruff pass, or every pre-existing failure is
  recorded with its cause.
- Runtime evidence shows per-role behavior and does not expose secrets.
- No live trade, credential mutation, deployment, or additional key provisioning is
  performed as part of implementation without separate authorization.
