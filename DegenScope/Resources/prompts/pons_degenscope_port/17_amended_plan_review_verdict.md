# Prompt 17 Amended Plan — Review Verdict

> **Status:** **Approved to implement** with the residual steers below.
> **Authority:** Live code + `17_pons_manual_trading_dedicated_wallet.md` + prior `17_plan_review_feedback.md`.
> **Instruction to implementing agent:** Do not reopen the 12 blocking corrections already closed in the amended plan. Apply only the residual items here, then code in the amended order (spike → config → trader → bus → UI → tests).

---

## Verdict

The amended plan correctly closes all 12 blocking feedback items (C1–C12): single persistence owner (trader), `pons_manual` owner-scoping, `PONS_TRADE` action extension instead of misusing exit copy, separate cooldowns, shared ACL helper, fail-closed slot0 quotes, multi-tx nonce safety, concurrency locks, route naming, missing-trader consumer guard, labels, and `noop`.

You may proceed to implementation **after** acknowledging the residual steers below (short reply is enough).

---

## Residual Steers (do these while implementing — not plan rewrites)

### R1 — Preset allowlist: use epsilon match, not raw `==`

Live Solana handlers use `abs(amount - allowed) < 1e-9`, not exact float equality. Callback string → `float("0.0027")` is not always bit-identical to the YAML float. Mirror Solana’s epsilon check for both `buy_amounts_eth` and `sell_percentages`.

### R2 — `PONS_TRADE` body must branch for `MANUAL_*` (not header-only)

Live `format_pons_trade_alert_message` is vault BUY/HOLD shaped (`Dev buy`, `Our buy`, unlock L1, prior launches, first buyers). For `MANUAL_BUY` / `MANUAL_SELL`:

- Show identity + honest execution status + amounts that belong to the **manual EOA** book.
- Do **not** imply vault fill fields (restrictions unlock, vault tier stake) unless they are actually present and meaningful.
- For `MANUAL_SELL`, extend `PonsTradeAlertViewModel` (or a thin optional field set) with what you need for WETH out + PnL/ROI — the current trade view has `weth_in` / `token_got` but **no** sell-out / PnL fields. Do the smallest model extension; do not force sell confirmations through vault exit templates unless you verify they fit without lying.

### R3 — Post-buy confirmation keyboard

When enqueueing the `PONS_TRADE` / `MANUAL_BUY` confirmation, ensure AlertWorker path builds the keyboard with manual sell presets attached (same as other Pons alerts when `manual_trading.enabled`). Confirm this by tracing `build_pons_message_and_keyboard` — do not assume payload “carries” amounts unless the build site actually reads `config.pons.manual_trading` (preferred: read config at build site, as in amended Component F).

### R4 — `record_manual_callback` action strings

Use distinct actions for audit clarity, e.g. `pons_manual_buy` / `pons_manual_sell` (Force Sell uses `pons_sell`). Do not reuse `pons_sell` for manual EOA sells.

### R5 — Runtime construct when disabled

Constructing `PonsManualTrader` even when `enabled=false` is fine for stale-command safety. `start()` must not require a live key when disabled or dry-run; live key validation stays in the config validator and at execute time.

### R6 — Exact approve + quote failure toasts

Keep exact approve unless spike proves otherwise. On quote unavailable, toast/log must be operator-honest (`quote_unavailable` / similar) — never silent skip.

### R7 — Discrepancy log before live overlay

Before flipping bot overlay to `enabled=true` / `dry_run=false`, the spike artifact and discrepancy-log entries (slippage ownership, owner-scoping fix, quote method, overlay rollback) must exist. Code may land with safe defaults first.

---

## Explicitly Closed (do not re-argue)

| Item | Amended decision |
| --- | --- |
| Persistence owner | Trader persists; consumer finishes + alerts |
| `insert_position` | `strategy in {"manual", "pons_manual"}` (+ lifecycle helper) |
| Alert family | Extend `PonsTradeAction` + `PONS_TRADE` headers |
| Cooldown | Separate manual trackers keyed by `token:user_id` |
| ACL | `_is_operator_acl_allowed` |
| Quote | slot0 + slippage; fail closed |
| Locks / nonce | Manual-only |
| Routes | `mode_id=pons_manual`, `route_platform=pons`, `route_family=pons_manual_swap_router` |
| Pins / limits / clear_hold / USD pricing | Still out of scope |

---

## Go / No-Go

**GO** — implement amended plan + residual steers R1–R7.

**Stop and ask the owner only if** the spike shows SwapRouter on RH is not standard `exactInputSingle`, or WETH wrap cannot target the WETH constant address.
