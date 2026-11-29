# Pons V2 Execution Reliability and Manual-Trading Parity Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan in a separate execution session.

**Goal:** Make automated Pons V2 entry failures diagnosable and correctly handled at the pinned phase/tax boundary, and restore end-to-end Telegram/operator manual buy and sell functionality through the V2 executor. Pons V1 is retired and is not a supported deployment or execution target.

**Architecture:** V2 is the sole Pons runtime and execution lane. The automated listener and the operator command consumer will share the existing V2 entry executor, phase resolver, quote/state reads, nonce owner, exit lock, and V2 exit executor. Telegram remains a thin command producer. SQLite operator-command rows remain the durable handoff. Existing trading-wallet secrets, operator bindings, presets, cooldowns, and ACL values remain the source configuration; consumers and gates are migrated to V2 ownership without introducing a second wallet or changing owner-facing key material.

**Tech Stack:** Python 3.12, Pydantic v2, asyncio, SQLite/PersistenceStore, structlog, Poetry, pytest, mypy, Black, Ruff, Robinhood Chain RPC/WSS.

## Evidence and scope

- `data/degenscope.db` currently records, over the recent one-day window, 48 V2 entry attempts as `stage=planning`, `status=failed`, `failure_category=ValueError`. The same window also contains 123 `below_buy_min_tier`, 49 `missing_description`, 47 `quality_gate`, and one `PonsRpcExhaustedError` authorization/planning outcome. The 48 `ValueError` rows are not one proven root cause: `prepare_from_chain()` raises distinct safety outcomes, but `runtime.py` stores only the exception class.
- `src/degenscope_v2/trading/pons_v2_executor.py` has explicit guarded planning failures for phase, readiness, snipe-tax boundary, quote, gas, balance headroom, timestamp, and state changes. The first remediation must preserve these distinctions rather than weaken the gates.
- `src/degenscope_v2/pons/runtime.py` starts `PonsV2ManualTrader`, but `_run_pons_v2_runtime()` does not start an operator-command consumer. The existing consumer implementation is still coupled to the retired V1 trader type.
- `src/degenscope_v2/pons/operator_commands.py`, `src/degenscope_v2/telegram/callback_handlers.py`, and `src/degenscope_v2/alerting/pons_alert_build.py` currently expose and enqueue Pons manual actions through the retired `config.pons.manual_trading.enabled` gate. This is a wiring mismatch, not an instruction to re-enable V1.
- `src/degenscope_v2/trading/pons_v2_manual.py` is the correct V2 executor seam. It uses `config.pons.trading.trading_private_key`, the shared V2 nonce owner, the shared exit lock, and V2 entry/exit executors. Existing wallet/config values should be reused through this seam.
- The existing V2 trading key and operator key binding currently resolve to the same EOA in the live read-only balance check. The current balance is an operator funding concern, not a software blocker: native ETH was approximately `0.0013640521324506`, WETH was zero, and V2 curve buys spend native ETH. Phase-2 exit funding/allowance requirements must still be checked by the V2 exit path.
- No live trade, key, configuration, or deployment mutation is authorized by this plan. The running Pons/ngrok processes remain untouched until implementation and verification are separately authorized.

## Global constraints

- Do not use the retired `pons.manual_trading.enabled` gate as the V2 manual switch. V2 manual enablement must be controlled by `pons.v2.manual_enabled`.
- Do not route V2 manual commands through `PonsManualTrader`, `PonsVaultTrader`, a V1 pool, a V3 route, or a vault fallback. V1 is not a fallback or compatibility target.
- Preserve the existing `TRADING_PRIVATE_KEY` and operator key/config values. Do not create a second wallet policy implicitly; V2 automated and manual execution use the same configured V2 trading EOA and shared nonce ownership.
- Keep phase resolution, zero-tax boundary proof, fresh quote/state reads, gas/balance checks, receipt handling, and allowance/exit safety fail-closed.
- Never log private keys, raw Telegram tokens, full RPC credentials, or unredacted provider payloads.
- Tests must prove no broadcast in dry-run and no duplicate command execution after retries/restarts.

## Track A: Automated V2 planning-failure taxonomy and boundary handling

### A1. Add red tests for the current observability defect

**Files:** `tests/pons/test_v2_runtime_planning.py` (or the repository’s existing Pons V2 test module), `src/degenscope_v2/pons/runtime.py`.

1. Build a fake `prepare_from_chain()` that raises each known guarded `ValueError` message and assert the recorded attempt contains a stable reason category, not only `"ValueError"`.
2. Assert logs/attempt rows do not include the exception message when it could contain provider payload data; use a bounded, reviewed category map.
3. Assert `PonsRpcExhaustedError` remains a separate RPC failure category and is never classified as a normal boundary skip.

### A2. Implement stable failure classification and evidence

**Files:** `src/degenscope_v2/trading/pons_v2_executor.py`, `src/degenscope_v2/pons/runtime.py`, and the V2 attempt repository/model if a schema field is needed.

1. Introduce a typed/internal classification for the existing guarded planning outcomes, including at least `phase_not_open`, `readiness_changed`, `snipe_tax_boundary_pending`, `nonzero_snipe_tax`, `ready_to_graduate`, `quote_unavailable`, `gas_invalid`, `gas_cap_exceeded`, `gas_headroom_insufficient`, `timestamp_invalid`, `state_changed`, and `rpc_exhausted`.
2. Preserve the current safety checks and use the category in `failure_category`, structured logs, and metrics/queries. Keep raw exception text out of durable records unless a bounded redacted diagnostic field is explicitly required.
3. Add a one-time read-only diagnostic query/replay that reports the new categories for the existing 48 failures before changing retry behavior.

### A3. Handle only proven transient boundary races with a bounded retry

**Files:** `src/degenscope_v2/pons/runtime.py`, `src/degenscope_v2/trading/pons_v2_executor.py`, and focused tests.

1. Confirm from the classified live/replay evidence whether the dominant failure is the pinned three-second anti-snipe boundary. Do not assume every `ValueError` is transient.
2. For the boundary-pending category only, schedule one bounded post-boundary re-plan using the same launch idempotency key. Re-read phase, readiness, reserves, tax, latest header, gas, balance, and nonce immediately before signing; do not sleep while holding a transaction/exit lock.
3. If the boundary is still not proven, the phase graduates, tax is nonzero, the quote is unprotected, state changes, headroom is insufficient, or RPC is exhausted, record the specific fail-closed outcome and do not retry blindly.
4. Ensure cancellation, shutdown, duplicate listener notifications, and retry/restart replay cannot submit the same launch twice.

### A4. Verify automated V2 execution

1. Run focused unit tests for every category and the single retry budget.
2. Run a dry-run replay against sanitized launch observations and assert planning/submission records are coherent.
3. Run `poetry run pytest` for the affected Pons tests, then the mandatory gates: `poetry run mypy src/`, `poetry run black src/ --check`, and `poetry run ruff check src/`.
4. After an authorized restart, observe a bounded log/SQLite window and report counts by category, submitted/filled/skipped, and RPC lane health. A reduction in the generic `ValueError` bucket is required; a fill-rate improvement is not claimed without receipt evidence.

## Track B: V2 manual-trading parity and operator wiring

### B1. Add red tests for the end-to-end command path

**Files:** `tests/pons/test_v2_manual_operator_flow.py` plus focused alert/callback tests.

1. Assert V2 manual buy/sell buttons are present when `pons.v2.manual_enabled=true` and absent when it is false, independent of `pons.manual_trading.enabled`.
2. Assert Telegram callback validation still enforces the existing operator ACL, preset amounts/percentages, callback idempotency, and cooldowns, but enqueues a V2 command contract rather than selecting the retired V1 trader.
3. Assert the V2 consumer claims the durable command row exactly once and calls `PonsV2ManualTrader` with a typed request containing token, curve, phase/venue, readiness, launch timestamp, launch block, and wei amount.
4. Assert malformed/stale/missing V2 launch context fails closed with an operator-visible reason and no broadcast.
5. Assert manual buy uses the V2 native curve entry executor and shared nonce owner; manual sell uses the V2 phase-aware exit/allowance/quote path and shared exit lock; neither can invoke `PonsManualTrader` or a V1 fallback.
6. Assert live mode is still gated by `pons.v2.manual_enabled` and dry-run mode cannot broadcast.

### B2. Define a V2 manual command adapter

**Files:** `src/degenscope_v2/pons/operator_commands.py`, a new focused V2 command adapter/service if needed, `src/degenscope_v2/pons/v2_repository.py`, and the relevant Pons schema/migration only if durable launch context is missing.

1. Keep Telegram as a producer of a durable operator command. Extend the command payload or resolve the launch from the V2 repository so the consumer can obtain the curve, launch block/timestamp, factory phase, and readiness without trusting user-supplied routing data.
2. Add a typed V2 manual buy path that constructs `V2ManualBuyRequest` and calls `PonsV2ManualTrader.buy()`.
3. Add a typed V2 manual sell path that resolves the current V2 position/phase and calls the V2 quote, allowance, and exit services through `PonsV2ManualTrader.submit_exit()`.
4. Preserve the current ACL, callback idempotency, cooldown, durable command status, and Telegram result alert behavior. Use stable failure reasons and do not turn a failed command into a successful acknowledgement.
5. Start the V2 operator consumer in `_run_pons_v2_runtime()` with the existing V2 owners. Replace the V1-typed manual-trader boundary with a V2 command handler; the retired V1 consumer path is not retained as a runtime option.
6. Log a redacted startup event proving the V2 manual command consumer is active, including gate/mode and execution address fingerprint or shortened address only; never log the key.

### B3. Migrate the existing Telegram/operator surface to V2

**Files:** `src/degenscope_v2/alerting/worker.py`, `src/degenscope_v2/alerting/pons_alert_build.py`, `src/degenscope_v2/telegram/callback_handlers.py`, `src/degenscope_v2/pons/operator_commands.py`, and configuration tests.

1. Keep the existing owner-facing wallet key, operator bindings, presets, sell percentages, cooldowns, and ACL values unchanged while moving their consumers to the V2 manual gate and V2 command handler.
2. Drive Pons V2 buttons and presets from the migrated configuration view, keyed by `pons.v2.manual_enabled` and V2 dry-run state. The retired V1 gate must not control button visibility or command acceptance.
3. Ensure the V2 manual buy amount can be configured at or below `0.001 ETH` as requested, subject to existing positive-value and gas/headroom safety rules. Do not make the current wallet balance a configuration gate.
4. Do not treat zero WETH as a curve-entry failure; verify the V2 phase-2 exit path’s actual token/allowance requirements independently.

### B4. Verify manual trading before live use

1. Run focused unit tests for keyboard gating, callback enqueue, command claim/replay, V2 request construction, dry-run buy/sell, ACL rejection, and proof that no retired V1 execution path is invoked.
2. Run a local dry-run operator command through webhook → SQLite → V2 consumer → V2 executor and verify the command finishes with a durable result and no transaction hash broadcast.
3. Run the mandatory Poetry source gates and affected test suite.
4. Restart only the normal deployment path after authorization, verify the startup event and command-consumer health, then perform a single owner-authorized low-value live manual buy only after the software and balance preflight pass. Confirm the receipt and position row before considering manual trading ready.

## Combined release gate

- Automated planning failures are grouped by reviewed reason, with no unexplained generic `ValueError` bucket.
- The V2 runtime has one explicit operator consumer and it is observed healthy.
- A Telegram V2 manual command completes end-to-end in dry-run with no retired V1 trader/fallback invocation.
- V2 live execution identity is the intended configured EOA; no second wallet was silently introduced.
- Native ETH funding is checked immediately before a live test; funding may be topped up by the owner and is not treated as a code defect. WETH/allowance requirements are verified only for the phase that needs them.
- Focused tests, full relevant tests, mypy, Black, and Ruff pass, or every pre-existing failure is recorded with its cause.
- No automated or manual live broadcast occurs as part of implementation verification without a separate explicit authorization.
