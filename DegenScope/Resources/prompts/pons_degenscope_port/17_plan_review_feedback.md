# Prompt 17 Plan Review Feedback — Steering Corrections for Implementing Agent

> **Audience:** The coding agent that produced the Prompt 17 implementation plan.
> **Authority:** Live code + [`17_pons_manual_trading_dedicated_wallet.md`](17_pons_manual_trading_dedicated_wallet.md).
> **Instruction:** Do **not** restart discovery. Keep Components A–L. Apply every correction below before writing production code. Re-verify each correction against live modules; if live code disagrees, live code wins and you must discrepancy-log the drift.

---

## Verdict

The plan is **directionally correct** and covers the main prompt-17 surface (config, spike, SwapRouter trader, command bus, keyboard, runtime, tests, isolation table). It is **not yet safe to implement as written**. Several seams would cause double-writes, wrong alert semantics, cooldown cross-talk, or broken multi-owner position inserts. Fix those before coding.

---

## Approve As-Is

1. Claim verification gate results — accurate.
2. Own `slippage_bps` on `PonsManualTradingConfig` (default 500) + discrepancy-log note.
3. Precoded ETH `0.0027 / 0.0054 / 0.0108` and sells `50 / 75 / 100`.
4. Darwin → `PONS_MANUAL_KEY_5797181458`; skeleton `enabled=false`, `dry_run=true`.
5. New `manual_protocol.py` (do not pollute vault `protocol.py`).
6. Dedicated `PonsManualTrader` with its own nonce; never vault address / `PositionExitLock` / `pons_exit_tracking`.
7. Dual idempotency mirroring Force Sell (`manual_trade_callbacks` + `pons_operator_commands`).
8. Callback prefixes `pm_buy:` / `pm_sell:` (≤64 bytes verified).
9. Separator via `callback_data="noop"` (live Solana pattern; `dispatch_callback` already handles `data == "noop"`).
10. No new schema table; shared SQLite; spike before `dry_run=false`.
11. Bot overlay stays safe until spike + key seed.

---

## Mandatory Corrections (blocking)

### 1) Single owner of persistence — do not double-write

**Problem in plan:** Component D `buy()` / `sell()` dry-run and live paths persist `trades_taken` / `positions`, and Component E consumer `_process_manual_*` also inserts/updates the same rows.

**Required:** Pick **one** persistence owner.

- **Preferred (match Solana `execute_manual_*`):** Trader/executor owns insert/update of `trades_taken` + `positions` and returns a result object; consumer only claims/finishes the command and enqueues the confirmation alert from that result.
- **Alternative:** Trader returns fill facts only; consumer alone persists. Do not mix.

Document the chosen ownership in code comments at both call sites. Tests must assert a successful buy creates **exactly one** open `positions` row and **exactly one** buy `trades_taken` row.

### 2) Extend `insert_position` owner-scoping for `pons_manual`

**Problem:** Live `PersistenceStore.insert_position` owner-scopes the proactive open-position check **only** when `strategy == "manual"`. Any other strategy (including `pons_manual`) uses mint+strategy only — that would incorrectly reject a second operator’s open manual position on the same token, and is inconsistent with the uniqueness index `(mint, strategy, COALESCE(owner_user_id,'')) WHERE status='open'`.

**Required:** Before inserting Pons manual positions, extend the store check so strategies that carry `owner_user_id` (at minimum `manual` and `pons_manual`) use the owner-scoped query. Verify against live `store.py` and add a focused test for two owners on the same mint with `strategy=pons_manual`.

Also define second-buy behavior for the **same** owner on an already-open `pons_manual` position: **reject** (Solana raises `ValueError` on duplicate open) — do not silently “upsert” or average entry without an explicit product decision. Toast must be honest (“already have open position”).

### 3) Do not overload `exit_reason` for buys

**Problem:** Plan reuses `PONS_EXECUTION` with `exit_reason="manual_buy"` / `"manual_sell"`. Live `format_pons_exit_alert_message` / `_pons_exit_header_kind` are exit-shaped; stuffing buy confirmations into `exit_reason` will produce confusing operator copy.

**Required:**

- Keep trigger `PONS_EXECUTION` (no new frozenset family) **only if** the payload/header path can render a clear **manual buy** vs **manual sell** confirmation without looking like a vault exit.
- Prefer extending the payload with an explicit action/kind field the builder already (or newly) maps — e.g. header text “PONS MANUAL BUY” / “PONS MANUAL SELL” — and use `exit_reason` only for sell-side close reasons if the existing model forces it.
- Re-read `pons_alert_models.py`, `pons_alert_build.py`, and `format_pons_exit_alert_message` before choosing fields. If the exit view model cannot honestly represent a buy, add the smallest formatter/view extension rather than mislabeling buys as exits.
- Post-buy confirmation must re-attach the **manual sell keyboard** for that token (prompt Change 5). Plan currently under-specifies this.

### 4) Cooldown must not share vault Force Sell tracker

**Problem:** Plan says reuse `_check_sell_cooldown` “with separate tracker key or same.” Sharing the vault sell cooldown would let a Force Sell tap block manual buy/sell (or vice versa).

**Required:** Dedicated in-memory cooldown tracker(s) for manual buy/sell, keyed by `(token, user_id)` or `(token, user_id, side)`, driven by `pons.manual_trading.cooldown_seconds`. Do **not** call into the vault sell cooldown map.

### 5) ACL must include `pons.operator.allowed_chat_ids` overlay

**Problem:** Plan mentions `is_telegram_user_allowed` but omits the existing `_is_operator_acl_allowed` overlay used by Force Sell/Hold.

**Required:** Manual enqueue must use the **same ACL helper** as `enqueue_pons_operator_sell` (telegram allowlist **plus** `allowed_chat_ids` when configured).

### 6) `amount_out_min` / slippage must be specified

**Problem:** Plan sets `slippage_bps` but never defines how `amountOutMinimum` is computed for SwapRouter.

**Required:** Before live swap encode, define quoting:

- Prefer existing Pons slot0 / price helpers in `pons/eth_calls.py` (or protocol pool prediction + slot0) to estimate expected out, then apply `slippage_bps`.
- Spike must record the chosen quote method and failure mode when slot0/`eth_call` quote is unavailable (fail closed — do not swap with `amountOutMinimum=0` unless discrepancy-log explicitly accepts emergency zero-min for manual, which is discouraged).

### 7) Multi-tx buy/sell sequencing and nonce

**Problem:** Buy is three on-chain steps (deposit → approve → swap). Plan lists them but does not lock sequencing invariants.

**Required:**

- Sequential nonces on the **manual** `LocalNonce` only.
- Simulate-before-broadcast **per signed tx** (or simulate the exact raw tx you will send).
- If deposit succeeds and approve/swap fails, leave honest failure state; do not mark position opened; do not retry in a way that double-wraps without balance checks.
- Prefer exact approve of needed amount (or document infinite approve + risk in discrepancy log if spike shows RH router quirks).
- After sell, leave proceeds as WETH (no unwrap required in v1) — say so explicitly.
- `entry_tokens` stored as **wei integer string** (EVM); sizing math must be integer wei, not float ETH for token amounts.

### 8) Concurrency lock must be implemented (not only table-claimed)

**Problem:** Isolation summary mentions a per-owner/token async lock, but Component D/E never specify it.

**Required:** Implement a small in-process lock keyed by `(strategy=pons_manual, token, owner_user_id)` around buy/sell execution in the pons process. It must **not** be `PositionExitLock` and must **not** block vault dump of the same token.

### 9) `route_platform` naming

**Problem:** Plan uses `route_platform="uniswap_v3"`. Vault uses `route_platform="pons"` with `mode_id="pons_vault"`.

**Required:** Prefer `mode_id="pons_manual"`, `route_platform="pons"`, `route_family="pons_manual_swap_router"` (or equivalent) so analytics stay under the Pons venue unless discrepancy-log justifies otherwise. Do not invent a new top-level platform label without checking existing consumers of `route_platform`.

### 10) Consumer wiring signature

**Required:** When extending `run_pons_operator_command_consumer`, preserve existing vault sell/hold behavior with tests/guards. Pass `manual_trader` optionally only if needed for startup when manual trading is disabled (construct stub/None and branch safely — consumer must not crash if manual trader is absent and a stale manual command appears; fail that command with clear reason).

### 11) Keyboard label parity

**Required:** Labels should mirror Solana clarity: show the ETH amount (e.g. `🟢 BUY 0.0027`) and `🔴 SELL 50%` style — not ambiguous `0.0027E`. Use the same emoji conventions as Solana manual rows where they do not collide with Force Sell’s 🔴.

### 12) `noop` separator

**Required:** Use `callback_data="noop"` exactly like Solana. Do not invent a new noop prefix. Confirm `dispatch_callback` branch remains intact.

---

## Spike Steering (Component A)

Keep the spike. Expand acceptance of the spike artifact to include:

1. Selectors + ABI encodings for deposit / approve / exactInputSingle (buy and sell directions).
2. `eth_call` success **or** documented revert reason against a real RH pool.
3. Chosen quote → `amountOutMinimum` method.
4. Gas estimate ballpark for the three-tx buy path.
5. Confirmation that WETH `deposit()` is sent **to WETH address**, not vault.

Do not enable overlay `dry_run=false` until this artifact exists.

---

## Tests — Add These Cases

Keep planned tests 1–9 and add:

10. Persistence single-write (no duplicate position/trade rows on one buy).
11. `insert_position` owner-scoping for `pons_manual` (two different `owner_user_id`s on same token both allowed; same owner duplicate rejected).
12. Manual cooldown does not block vault Force Sell enqueue (and reverse).
13. ACL denial via `allowed_chat_ids` overlay when configured.
14. Failed swap after successful wrap does not create an open position.
15. Confirmation keyboard after buy includes sell presets only for manual book (Force Sell still vault).

---

## Implementation Order (unchanged, reinforced)

1. Re-apply claim gate + these corrections.
2. Spike artifact.
3. Config / env / YAML.
4. `manual_protocol.py` + `PonsManualTrader` (persistence ownership decided).
5. Store owner-scope fix for `pons_manual`.
6. Command bus + ACL + separate cooldown + concurrency lock.
7. Keyboard + callbacks + confirmation formatter (honest buy/sell headers + sell keyboard on buy success).
8. Runtime wiring.
9. Tests + gates + runbook + discrepancy log.
10. Prompt `09` verification checklist.

---

## Explicit Non-Goals (do not expand)

- Buy-message pinning
- Limit orders / milestones
- Arming dump-watch or ladder on manual fills
- Implementing `clear_hold`
- Runtime USD→ETH pricing
- Sharing vault nonce, vault key, or `PositionExitLock`

---

## Response Required From Implementing Agent

Before coding, reply with a short amendment covering:

1. Persistence owner choice (trader vs consumer) — one sentence.
2. How buy confirmations will be formatted without misusing exit copy.
3. Confirmation that `insert_position` will be owner-scoped for `pons_manual`.
4. Confirmation of separate manual cooldown + concurrency lock.
5. Quote/`amountOutMinimum` method chosen for the spike.

Then proceed with the amended plan.
