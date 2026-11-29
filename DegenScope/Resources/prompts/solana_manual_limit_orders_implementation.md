# TASK TITLE: Modular Solana Limit Orders (Manual Operator)

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `solana_manual_limit_orders_implementation`
- **Task Type:** `implementation` (finance-critical; evidence-first; reuse live manual-trading seams; no new swap stack)
- **Priority:** P0 (real operator capital; incorrect arm/fill/cancel/double-exec can cause financial loss)
- **Plan authority:** `.cursor/plans/solana_limit_orders_2b09bcd0.plan.md`
- **Follow-up plan (landed):** `.cursor/plans/limit_buy_ttl_f8752651.plan.md` — Limit BUY TTL, arm already-at-trigger reject, limit poll 2.0s, `/limits` inventory (see §1b Settled follow-up; **do not re-open**)
- **Style / gates authority:** `AGENTS.md` / `CLAUDE.md`; `Resources/prompts/prompt_structure.md`
- **Depends on (already landed — preserve):** Manual market buy/sell via `telegram/trade_executor.py` → `TradingRouter`; `ManualPositionMilestoneWorker` alert-only TP/SL; `manual_trade_callbacks` idempotency; `manual_position_telegram_refs` pin routing; Jupiter **swap** client only (`get_quote` + `fetch_swap_transaction_template`); in-process `coordinator.acquire_trade_lock(mint, MANUAL_STRATEGY, user_id)` on manual fills
- **Sibling / downstream:** Optional later trailing/stop-loss limit sells; Scalping/Fortress auto limits — **out of this prompt**
- **Finding coverage:** `LO-ARCH-*`, `LO-PRICE-*`, `LO-UX-*`, `LO-SAFE-*`, `PT-*` (Investigation Findings Matrix and PancakeTrade matrix below). Note: finding-coverage label `LO-STATE-*` is unused; durable-state findings live under `LO-ARCH` / `LO-SAFE`.
- **Owner Intent / Done-when:** Manual operators can arm Solana limit buys (−15/−30/−50 dip, two-step size) and limit sells (+30/+50/+75 ROI, 100% position) from Telegram; the bot monitors with durable SQLite orders; on trigger it market-fills via existing `execute_manual_buy` / `execute_manual_sell`; every successful market and limit buy confirmation exposes Limit SELL buttons; no Jupiter Limit Order / third-party limit protocol fees; no double fills across restart, dual workers, or concurrent market+limit clicks.
- **Allowed production change:**
  - `src/degenscope_v2/persistence/schema.sql` (+ migration only if ALTER of existing tables is required) — **NEW** `manual_limit_orders` (and optional draft-fallback table)
  - `src/degenscope_v2/persistence/store.py` — limit-order CRUD, claim, recovery, draft fallback, OCO cancel
  - `src/degenscope_v2/core/config.py` + `config/config.yaml` — **NEW** nested `telegram.manual_trading.limit_orders` on `ManualTradingConfig`
  - `src/degenscope_v2/telegram/` — **NEW** `limit_order_worker.py` and helpers; extend `callback_handlers.py`; reuse `trade_executor.py` (do not fork swap logic)
  - `src/degenscope_v2/alerting/message_formatter.py` — Limit BUY/SELL rows on **both** `create_trade_action_keyboard` and `create_scope_alert_keyboard` paths; armed/fill/fail formatters
  - `src/degenscope_v2/trading/position_valuation.py` and/or thin sibling buy-spot helper — **reuse** Bags/Jupiter/pump-native quote seams; do not fork sell valuation
  - Shared ROI/cost-basis extraction from `manual_position_milestone_worker.py` (`remaining_cost_basis_sol` and related) for milestone + limit workers
  - `src/degenscope_v2/web/main.py` — construct/start/cleanup beside milestone worker; inject same trader/mcap deps
  - `src/degenscope_v2/persistence/redis_cache.py` **consumers only** (existing `setex_json` / `get_json`; no new Redis client). Draft payloads must satisfy `setex_json`’s `dict[str, str]` contract (stringify nested values)
  - Focused tests under local `tests/`; optional machine-readable artifacts under `playground/out/manual_limit_orders_*` only if a claim remains `unknown-needs-spike`
  - Discrepancy-log entry under `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- **Out of scope:** Scalping/Fortress auto limits; Jupiter Limit Order / Trigger / DCA APIs; DexScreener or ScopeDex as mark-price authority; trailing or stop-loss limit sells in v1; partial limit sells; pancaketrade ConversationHandler gas/slippage wizards; flipping coordinator `dry_run`; importing `External_Projects_to_Reference/pancaketrade-master` as a runtime dependency; rewriting legacy market BUY/SELL callback strings unless claim verification shows a safety need; inventing a second capital/tradeability policy stack for manual fills; **illiquid / LP-pull / migration guards on limit path** (parity with market manual — locked out by TTL follow-up); **sell-side TTL** (sells remain GTC)

## 1b) Settled follow-up — Limit BUY TTL + `/limits` (2026-07-21)

**Consume these rows; do not re-measure provider docs, re-litigate poll defaults, or invent a second cancel protocol.**

| Verdict | Locked contract | Live authority |
| --- | --- | --- |
| PROCEED | Resting Limit BUY `expires_at = now + buy_order_ttl_seconds` (default **300**, `ge=30`); expire `pending` buys only → `cancelled` + `error_reason='ttl_expired'` + Telegram notify | `ManualLimitOrdersConfig.buy_order_ttl_seconds`; `expire_pending_manual_limit_buys`; `LimitOrderWorker._poll_once` sweep before eval |
| PROCEED | Limit SELL `expires_at=NULL` — intentional **GTC** until OCO / 100% close / Cancel | sell insert omits `expires_at`; inventory shows `GTC` |
| PROCEED | Limit worker `poll_interval_seconds: 2.0` (model + YAML); milestones stay **5.0** | `config.yaml` `limit_orders` vs `position_milestones` |
| PROCEED | Arm reject when `spot.price_sol` set and `limit_buy_triggered` — before impact gate | `_handle_limit_buy_amount` `already_at_trigger` |
| PROCEED | Existing DB: `_migrate_manual_limit_order_expires_at` + grace backfill `now+300s` for open buys with NULL `expires_at` | `persistence/sqlite.py` |
| PROCEED | `/limits` list/filter/cancel/cancelall; Cancel buttons reuse `lc:` / `lc_all:` (max 8); cancel-all only mint-scoped or single-mint lists | `parse_limits_command_args`; `create_limit_orders_inventory_keyboard` |
| OUT | Rug/liquidity/migration gates; sell TTL; metrics dashboards | discrepancy log + TTL plan out-of-scope |

Evidence: discrepancy entry `2026-07-20 — Manual Solana limit orders` (2026-07-21 follow-up); tests `tests/test_manual_limit_orders.py` (expire, inventory keyboard, parser, armed TTL).

**Downstream agents:** implement any further limit UX from live modules + this §1b matrix. Do **not** restore limit poll default 5.0 or treat missing soak census of TTL notifies as a capability HOLD (`blocks_implementation: false`).

## 2) Objective and Business Context

### Why this exists

Operators already receive Solana alerts with **immediate** market BUY/SELL keyboards and informative TP/SL milestone alerts that **never execute**. They need resting limit orders that still settle as ordinary on-chain market swaps through DegenScope’s existing Bags / Pump / Jupiter-swap router — not a fee-bearing third-party limit book (explicitly not Jupiter Limit Order).

### Product shape (locked)

| Surface | Behavior |
| --- | --- |
| Limit BUY | Two-step: tap dip −15 / −30 / −50 (from click-time **SOL**/token spot) → choose SOL from `telegram.manual_trading.buy_amounts_sol` → arm durable **NEW** order |
| Limit SELL | One-tap +30 / +50 / +75 ROI vs **remaining cost basis**; always sell **100%** of remaining manual position |
| Buy fill keyboard | **Every** successful market buy (`run_operator_manual_buy` / `/buy`) **and** limit-buy fill must attach Limit SELL (+30/+50/+75) via the shared keyboard builder(s) |
| Multi-TP | **OCO:** first successful 100% limit-sell fill cancels other pending/executing limit sells for the same `(owner_user_id, position_id)` |
| Cancel | Per-order Cancel on armed ack; Cancel-all-limits on position keyboard when open orders exist |
| Wallets | Manual `telegram.manual_trading.user_keys` only (lookup by `telegram_user_id` / `owner_user_id`); Scalping/Fortress untouched |
| Dry-run | Inherit `telegram.manual_trading.dry_run` through existing `manual_trading_is_simulated()` |

### Architectural fit

Limit orders sit beside the manual Telegram stack, not inside Scalping/Fortress strategies:

1. Telegram callback → arm/cancel (same ingress as market buy/sell handlers).
2. Durable order row in SQLite (**NEW** `manual_limit_orders`).
3. Background poller sibling of `ManualPositionMilestoneWorker` → on cross, call `execute_manual_buy` / `execute_manual_sell` (which already take `acquire_trade_lock`) → same `TradingRouter` path as market trades.
4. Redis only for ephemeral two-step drafts and short callback ids — never fill authority.

### Manual-path safety reality (do not mis-steer)

Live `execute_manual_buy` documents that **capital/tradeability policy is not evaluated** for operator-requested amounts. Manual fills today rely on: ACL, cooldown, callback idempotency, user keypair, `acquire_trade_lock`, `_check_sol_reserve`, adaptive slippage, and router settle honesty — **not** coordinator `evaluate_tradeability` / capital downsizing. Do not claim those auto gates already protect limit fills. If a pre-fill impact ceiling is required for finance, add an **explicit** bounded check on quote `price_impact_pct` (or equivalent claim-verified field) rather than assuming reuse of auto tradeability.

## 3) Investigation Findings Matrix

Treat rows as **evidenced hypotheses**. Re-open cited modules before coding. If live code disagrees, stop, record discrepancy, and replan that slice. Do **not** re-derive pancaketrade or manual-trading architecture from scratch; consume this matrix.

### Architecture / existing seams (`LO-ARCH`)

| ID | Finding | Evidence | Path / symbol | Production implication |
| --- | --- | --- | --- | --- |
| `LO-ARCH-01` | Manual market buy/sell execute via `trade_executor` → `TradingRouter` (Bags / Pump / Jupiter swap) | `execute_manual_buy`, `execute_manual_sell` | `telegram/trade_executor.py`; `trading/router.py` | Limit fills must call these; no second swap client |
| `LO-ARCH-01b` | Manual fills acquire `coordinator.acquire_trade_lock(mint, MANUAL_STRATEGY, user_id)` | Buy L257+, sell L977+ | `trade_executor.py` | Limit worker fills go through the same lock; do not bypass `execute_manual_*` |
| `LO-ARCH-02` | Jupiter client is swap-only (`get_quote`, `fetch_swap_transaction_template`) | No limit-order endpoints in repo | `trading/jupiter_client.py` | App-side poll + market fill only |
| `LO-ARCH-03` | Milestone worker alerts TP/SL; never sells | Module docstring + poll loop | `telegram/manual_position_milestone_worker.py` | Keep alerts; add executing sibling worker |
| `LO-ARCH-04` | Milestone ROI uses `resolve_position_value_sol` (Bags / Pump native / Jupiter **sell** quotes), not DexScreener | `_evaluate_position` | `trading/position_valuation.py`; milestone worker | Limit **sell** triggers reuse this seam |
| `LO-ARCH-05` | DexScreener in `token_display` is symbol/name only | Module docstring / fetchers | `telegram/token_display.py` | Not a trigger source |
| `LO-ARCH-06` | `MarketcapService` Jupiter datapi USD via `get_marketcap(mint)`; `background_refresh` **excludes** `strategy=manual` | `exclude_strategy="manual"`; `get_marketcap` / `get_sol_price_usd` | `trading/background_refresh.py`; `analysis/marketcap_service.py` | Do not assume refresh covers manual limit monitoring |
| `LO-ARCH-07` | Buy success: `run_operator_manual_buy` → `_build_manual_keyboard` → `build_manual_position_keyboard` → `create_trade_action_keyboard` (or `create_scope_alert_keyboard` when `analysis_ref` set); `/buy` shares `run_operator_manual_buy` | Keyboard helpers | `callback_handlers.py`; `command_handlers.py`; `message_formatter.py` | Extend **both** keyboard entry points so Limit SELL appears on all buy fills |
| `LO-ARCH-08` | Buy success pins via `_pin_manual_buy_message` → `upsert_manual_position_telegram_ref`; milestones resolve chat from that ref; 100% sell unpins via `_unpin_manual_buy_message` | Pin/unpin helpers | `callback_handlers.py`; `schema.sql` `manual_position_telegram_refs` | Limit buy fills must pin + upsert the same way; full close must cancel remaining limit sells |
| `LO-ARCH-09` | Manual positions are `strategy='manual'` + `owner_user_id`; unique open `(mint, strategy, COALESCE(owner_user_id,''))` | Position create + schema | `trade_executor.py`; `schema.sql` `positions` | Orders scoped per owner (+ `position_id` for sells) |
| `LO-ARCH-10` | Milestone worker is **constructed** when `manual_trading.enabled` ∧ `position_milestones.enabled`; **started** only inside `if config.trading.enabled` | `web/main.py` construct ~L1228; start ~L1269 | `web/main.py` | Limit worker: same construct-vs-start split; inject `bags_trader`, `native_curve_trader`, `jupiter_client`, `marketcap_service`, `store`, `config` (and coordinator/manual_strategy as required by `execute_manual_*`) |
| `LO-ARCH-11` | Callback idempotency via SQLite `manual_trade_callbacks` | `record_manual_callback`, `is_callback_processed` | `persistence/store.py`; `schema.sql` | Extend for arm/cancel; SQLite authority |
| `LO-ARCH-12` | `build_telegram_callback_data` enforces 64-byte limit but market BUY/SELL buttons currently use raw f-strings | `create_trade_action_keyboard` | `alerting/message_formatter.py` | **All new limit callbacks** must use the helper + short draft/order ids |
| `LO-ARCH-13` | `entry_amount_sol` is not reduced on partial sells; `remaining_cost_basis_sol` scales by remaining tokens | Helper docstring | `manual_position_milestone_worker.py` | Limit sell ROI + sell PnL must use this helper |
| `LO-ARCH-14` | Manual sell realized PnL bug: `_compute_realized_pnl` uses raw `entry_amount_sol * (sell_pct/100)`; `format_manual_sell_success_message` only renders passed values | `_compute_realized_pnl` | `callback_handlers.py` | Fix `_compute_realized_pnl` to use `remaining_cost_basis_sol` |
| `LO-ARCH-15` | No limit-order / draft order tables exist today | Schema survey | `schema.sql` | **NEW** `manual_limit_orders` (+ optional draft fallback table) |
| `LO-ARCH-16` | Redis `setex_json`/`get_json` fail → False/None; `claim_once` fail-opens True; `setex_json` typed as `dict[str, str]` | `RedisCache` | `persistence/redis_cache.py` | Drafts only; never sole fill claim; stringify draft fields |
| `LO-ARCH-17` | Schema apply: `CREATE TABLE IF NOT EXISTS` in `schema.sql` each open; `migrations/` for ALTER-style | `apply_schema` / `apply_migrations` | `persistence/sqlite.py` | Prefer new table in `schema.sql` |
| `LO-ARCH-18` | Discovery alerts attach `create_trade_action_keyboard` (market BUY/SELL + strategy HOLD/SELL) | `alert_router.py` | `alerting/alert_router.py` | Adding Limit BUY to shared builder surfaces on discovery alerts by design (Solana-only branch) |
| `LO-ARCH-19` | Webhook ACL is `store.is_telegram_user_allowed(user_id)` over `telegram_command_acl` (seeded from config allowed users at startup) | Telegram route | `web/routes/telegram.py`; `web/main.py` | Cite ACL store gate, not config field alone |
| `LO-ARCH-20` | Manual path intentionally skips capital/tradeability evaluation | Docstring on `execute_manual_buy` | `trade_executor.py` | Do not assume auto tradeability protects limit fills |
| `LO-ARCH-21` | Milestone default `take_profit_pcts` includes **100.0**; limit sells max at **+75** | `ManualPositionMilestonesConfig` | `core/config.py`; `config.yaml` | Suppress matching milestone TPs for armed/filled limit sells; 100% milestone may still alert unless also suppressed/product-decided |

### Price / units (`LO-PRICE`)

| ID | Finding | Evidence | Implication |
| --- | --- | --- | --- |
| `LO-PRICE-01` | Manual TP/SL math is **SOL ROI** from sell quotes vs remaining cost basis | Milestone `_evaluate_position` | Limit sells must not fire on USD mcap alone |
| `LO-PRICE-02` | No dedicated buy implied-price helper today | Bags `get_quote` (WSOL→mint); Jupiter `get_quote` buy; pump-native buy quote paths in `pumpfun/curve_native.py` / trader | Primary: venue **buy** quote implied SOL/token (platform-aware, including pump on-curve). Fallback: `get_marketcap(mint)["usd_price"] / get_sol_price_usd()` — **not** a `MarketcapService.usd_price` attribute |
| `LO-PRICE-03` | Milestone poll default 5s; token mcap cache default 5s; SOL USD cache default 60s. **Settled 2026-07-21:** LimitOrderWorker poll is **2.0s** (independent of milestones) | Config + MarketcapService; §1b | Milestone `poll_interval_seconds: 5.0` unchanged; limit `poll_interval_seconds: 2.0` — do not conflate |

### Safety / UX gaps to close (`LO-SAFE` / `LO-UX`)

| ID | Finding | Implication |
| --- | --- | --- |
| `LO-SAFE-01` | No durable execution claim for limits | SQLite `pending→executing` + `execution_key` unique on `trades_taken` (set before insert; see `TradeTaken` derivation) |
| `LO-SAFE-02` | Dual milestone + limit pollers could race | Fill exclusivity = order-row claim + `acquire_trade_lock` inside `execute_manual_*`; suppress matching TP milestone alerts when limit sell armed/filled |
| `LO-SAFE-03` | Multiple +30/+50/+75 with 100% size | OCO cancel siblings after first successful fill |
| `LO-SAFE-04` | Arm sell without open manual position | Reject before insert (mirror `_handle_manual_sell` position gate) |
| `LO-SAFE-05` | Stuck `executing` after crash | Recovery: if matching `trades_taken.execution_key` confirmed → `filled`; else revert to `pending` once then `failed` (plan default) |
| `LO-SAFE-06` | Position fully closed while limit sells remain | Cancel remaining limit sells for that `position_id` after any 100% close (market or limit) |
| `LO-SAFE-07` | Concurrent market click + limit fill | Must go through `execute_manual_*` so `acquire_trade_lock` serializes |
| `LO-UX-01` | Two-step buy needs short callback payload | Redis draft + `draft_id`; SQLite draft fallback if Redis write fails |
| `LO-UX-02` | Operator needs trying / success / fail / cancel clarity | PancakeTrade-style phase messages adapted to MarkdownV2 manual voice; route fills via `manual_position_telegram_refs` / arm chat context |
| `LO-UX-03` | After successful market or limit buy | Cancel pending limit **buys** for same owner+mint |
| `LO-UX-04` | Milestone may still alert +100% while limits stop at +75 | Document coexistence; suppress overlapping TP keys when matching limit sell exists |

## 4) PancakeTrade Reference Pattern Matrix (consume; do not re-research)

**Source (local only):** `External_Projects_to_Reference/pancaketrade-master/pancaketrade/`  
**Status:** `reference pattern` — **no runtime import**. Prior investigation already extracted these; implementer adapts into DegenScope seams listed in the right column.

### Must adopt (adapted)

| ID | PancakeTrade behavior | Where | DegenScope adaptation |
| --- | --- | --- | --- |
| `PT-01` | Durable `Order` row: type, limit_price, above, amount, slippage, created | `persistence/models.py` | **NEW** SQLite `manual_limit_orders` via `PersistenceStore` with explicit `status` (improvement over in-memory-only active/finished) |
| `PT-02` | Lifecycle create → monitor → trigger → execute → terminal | `addorder` + `OrderWatcher.close/buy/sell` | `pending→executing→filled|failed|cancelled`; **do not** auto-delete on failure (keep `failed` + notify; operator can re-arm) |
| `PT-03` | One price fetch per token per tick; fan-out to all orders | `TokenWatcher.monitor_price` | Batch by mint in **NEW** `LimitOrderWorker`: one quote evaluation set per mint per poll |
| `PT-04`/`PT-05` | Buy below limit; sell TP above / SL below | `price_update_buy/sell` | v1: buy dip below reference; sell ROI ≥ TP only (no trailing/SL limits in v1) |
| `PT-07`/`PT-08`/`PT-28` | Price-impact gate at execute + preview; `max_price_impact` | `network/bsc.py`; config | **Do not claim auto tradeability applies.** Re-quote at fill time via existing trader/router quote path. Optional **NEW** explicit abort if quote `price_impact_pct` exceeds a typed ceiling (only if claim verification shows a field and owner wants it); otherwise document intentional manual bypass and rely on slippage + settle honesty |
| `PT-09`/`PT-10` | “Trying…” then success with order recap + explorer link | `OrderWatcher.close/buy/sell` | Pre-fill executing Telegram notice; fill messages matching `format_manual_buy_success_message` / sell success voice + Solscan |
| `PT-12` | Weighted average effective buy price after fill | `OrderWatcher.buy` | Rely on existing position accounting in `trade_executor` / positions; use `remaining_cost_basis_sol` for ROI |
| `PT-20` | Confirm before durable write (summary gate) | `addorder` SUMMARY | Two-step buy: dip then amount confirm is the v1 confirm gate; armed ack with Cancel |
| `PT-23` | Two-step remove confirm | `removeorder` | Cancel button + clear cancel confirmation semantics; cancel-all requires explicit control |
| `PT-26` | Monitor interval; coalesce; `max_instances=1` | `TokenWatcher.start_monitoring` | Single asyncio worker task; no overlapping poll loops; **limit poll default 2.0s** (milestones remain 5.0; §1b) |
| `PT-27` | Immediate re-evaluate after order add | job `next_run_time=now` | After arm, schedule/evaluate mint promptly (do not wait full interval) |
| `PT-32` | `active=False` before swap starts (in-tick idempotency) | `OrderWatcher.close` | SQLite claim `pending→executing` **before** calling `execute_manual_*` |
| `PT-33` | Human-readable order strings for status/notify | `__str__` / `long_str` | Armed/fill/fail formatters with mint identity, trigger, size, status |
| `PT-34` | Clamp sell amount to wallet balance | `sell_tokens` | Pre-exec clamp via existing sell path / ATA balance behavior in router/executor |
| `PT-35` | Leave reserve for fees on buy | `buy_tokens` gas reserve | Existing `coordinator._check_sol_reserve` inside `execute_manual_buy` |
| `PT-37` | Admin-only chat gate | `check_chat_id` | Existing webhook ACL via `store.is_telegram_user_allowed` |
| `PT-38` | Restart hydration of open orders | `get_token_watchers` | On worker start load `pending`/`executing` from SQLite + recovery |
| `PT-40` | Edit-or-send for multi-step UX | `chat_message` | Prefer edit/reply patterns already used in callback handlers where applicable |

### Must NOT copy

| ID | Behavior | Why |
| --- | --- | --- |
| `PT-13` | ERC20 approve / allowance | Solana ATA / program transfers; handled inside existing swap builders |
| `PT-19`/`PT-36` | Gwei gas strings / nonce cache | Solana priority fees + Sender tips already owned by trading stack |
| `PT-31` | `threading.Thread` sync Web3 swaps | DegenScope async lifecycle; `asyncio` tasks only |
| `PT-11` aggressive | Delete order on any failed tx | Too aggressive for Solana landing variance; use `failed` status + notify |
| Peewee ad-hoc connect | Per-op DB connect/close | One `PersistenceStore` owner + `transactional()` |
| PancakeSwap router ABIs | BSC-specific | `TradingRouter` only |

### PancakeTrade gaps DegenScope must improve

- DB execution lock (not in-memory only) — SQLite claim + `execution_key` + `acquire_trade_lock`.
- No silent multi-sell same tick draining balance — OCO for 100% TP sells.
- Re-quote at execute time after trigger (price may move).
- Redis drafts for Telegram 64-byte callback budget.
- Cancel orphan sells after position close; cancel pending buys after successful buy.

## 5) Spike Reference Matrix

| Change area | New spike required? | Consume / verify | Gate |
| --- | --- | --- | --- |
| Manual buy/sell + router path | **No** | Live `trade_executor`, `TradingRouter`, `acquire_trade_lock` | Proceed |
| Sell ROI / milestones | **No** | `resolve_position_value_sol`, `remaining_cost_basis_sol` | Proceed |
| Jupiter limit protocol | **No** (must not use) | `jupiter_client.py` swap-only | Proceed |
| PancakeTrade patterns | **No re-research** | Matrix §4 + local tree | Adapt only |
| Buy implied SOL/token primary | **Claim-verify** Bags `get_quote`, Jupiter `get_quote`, and pump-native buy quote paths same day; **new spike only if** no safe implied-price path exists without inventing a provider | `bags_dbc_trader.py`, `jupiter_client.py`, `pumpfun/curve_native.py` / `pumpfun/trader.py` | If unknown after read → `unknown-needs-spike` under `playground/out/manual_limit_orders_buy_spot/` then implement |
| Redis draft TTL / fail-open | **Claim-verify** `RedisCache.setex_json`/`get_json` + `dict[str, str]` constraint | `redis_cache.py` | SQLite draft fallback mandatory |
| Pre-fill impact ceiling | **Claim-verify** — manual path **bypasses** coordinator tradeability today | `execute_manual_buy` docstring; quote `price_impact_pct` fields on Bags/Jupiter quotes | Either add explicit typed ceiling or document intentional bypass in discrepancy log — do not invent “reuse tradeability” |

## 6) Codebase Anchors (claim-verify before edit)

### Required first-pass

- `AGENTS.md` / `CLAUDE.md` — style, SQLite/Redis authority, spikes-first, gates
- `.cursor/plans/solana_limit_orders_2b09bcd0.plan.md` — locked product decisions
- `External_Projects_to_Reference/pancaketrade-master/pancaketrade/watchers/order.py` — trigger/execute/notify (reference only)
- `External_Projects_to_Reference/pancaketrade-master/pancaketrade/watchers/token.py` — poll fan-out / coalesce (reference only)

### Manual trading / Telegram

- `src/degenscope_v2/telegram/trade_executor.py` — `execute_manual_buy`, `execute_manual_sell`, `acquire_trade_lock`, `_check_sol_reserve`, dry-run branch, user keypair lookup
- `src/degenscope_v2/telegram/callback_handlers.py` — `run_operator_manual_buy`, `_build_manual_keyboard`, `_compute_realized_pnl`, `_pin_manual_buy_message`, `_unpin_manual_buy_message`, sell rejection without open position, cooldown, callback idempotency
- `src/degenscope_v2/telegram/command_handlers.py` — `/buy` shares `run_operator_manual_buy`
- `src/degenscope_v2/telegram/manual_position_milestone_worker.py` — poll lifecycle, ROI, `remaining_cost_basis_sol`, `_resolve_destination`, milestone dedupe
- `src/degenscope_v2/telegram/execution_mode.py` — `manual_trading_is_simulated`
- `src/degenscope_v2/web/routes/telegram.py` — webhook ACL via `is_telegram_user_allowed` / dispatch
- `src/degenscope_v2/web/main.py` — milestone worker construct vs start; trader/mcap injection

### Alerting / keyboards

- `src/degenscope_v2/alerting/message_formatter.py` — `create_trade_action_keyboard`, `create_scope_alert_keyboard`, `build_manual_position_keyboard`, `build_telegram_callback_data`, `format_manual_buy_success_message`, `format_manual_sell_success_message`
- `src/degenscope_v2/alerting/alert_router.py` — attaches trade keyboard to alerts

### Trading / valuation

- `src/degenscope_v2/trading/router.py` — venue dispatch
- `src/degenscope_v2/trading/position_valuation.py` — `resolve_position_value_sol`
- `src/degenscope_v2/trading/bags_dbc_trader.py` — `get_quote`, `get_sell_quote`
- `src/degenscope_v2/trading/jupiter_client.py` — swap quote/swap only
- `src/degenscope_v2/pumpfun/trader.py` + `src/degenscope_v2/pumpfun/curve_native.py` — pump buy/sell quote paths for on-curve buy-spot claim-verify
- `src/degenscope_v2/analysis/marketcap_service.py` — `get_marketcap`, `get_sol_price_usd`
- `src/degenscope_v2/trading/background_refresh.py` — confirms manual exclusion

### Persistence / config

- `src/degenscope_v2/persistence/schema.sql` — `positions`, `trades_taken` (`execution_key`), `manual_trade_callbacks`, `manual_position_milestones`, `manual_position_telegram_refs`
- `src/degenscope_v2/persistence/store.py` — callback/milestone/telegram_ref methods; `transactional()`; `is_telegram_user_allowed`
- `src/degenscope_v2/persistence/redis_cache.py` — `setex_json`, `get_json`, `claim_once`
- `src/degenscope_v2/core/config.py` — `ManualTradingConfig`, `ManualPositionMilestonesConfig` (nest `limit_orders` here — **NEW**)
- `config/config.yaml` — `telegram.manual_trading.*`
- `docs/knowledge-base/10-trading-and-wallet.md` — overview only; live modules win on conflict

## 7) Scope Contract

### In scope

- Config + schema + store for durable manual limit orders and ephemeral drafts (**NEW**)
- Shared ROI/cost-basis helper extraction; platform-aware buy spot primary/fallback helper
- **NEW** `LimitOrderWorker` poll, claim, execute, recover, OCO, lifecycle wiring with correct deps
- Telegram two-step limit buy, one-tap limit sell, cancel/cancel-all
- Unified keyboards: Limit BUY on Solana trade keyboards; Limit SELL on **all** buy fills and open-position keyboards (including scope-alert keyboard path)
- Lifecycle cleanup: cancel pending buys after successful buy; cancel remaining sells after 100% close
- Milestone TP suppression when matching limit sell exists
- Fix `_compute_realized_pnl` to use remaining cost basis
- Explicit decision (implement or discrepancy-document) on optional pre-fill impact ceiling given manual tradeability bypass
- Focused tests + mypy/black/ruff + discrepancy log

### Out of scope

- Auto strategy limits; trailing/SL limit sells; Jupiter LO APIs; DexScreener/ScopeDex mark price; rewriting all legacy market callback strings; new Redis client; coordinator capital policy redesign; applying auto tradeability downsizing to operator limit sizes by default

## 8) Behavior Contract

Implement in dependency order. Each change must keep **Pattern reference** as the implementation authority. Do not paste or invent parallel stacks. Label **NEW** artifacts clearly in the diff.

### Change 1: Mandatory claim verification (no code yet)

- **Current:** Plan and this prompt claim specific module/function contracts.
- **Required:** Same-day full reads of every §6 anchor implicated by Changes 2–9. Confirm Jupiter remains swap-only. Confirm milestone valuation path. Confirm buy success keyboard/pin path including `create_scope_alert_keyboard` branch. Confirm Redis fail semantics and `dict[str, str]`. Confirm manual tradeability bypass. Confirm pump buy-quote path for implied SOL/token. Only then implement.
- **Pattern reference:** Prompt-structure Mandatory Claim Verification; prior remediation prompts’ Change 1 gates.
- **Spike / evidence:** Entire §3–§5 matrices; plan file.

### Change 2: Config + schema + store claim/recovery (**NEW**)

- **Current:** No `manual_limit_orders` / `limit_orders` config.
- **Required:** Typed `telegram.manual_trading.limit_orders` nested on `ManualTradingConfig` (`enabled`, `poll_interval_seconds` default **2.0** [settled §1b; was 5 in v1 prompt], `buy_dip_pcts`, `sell_tp_pcts`, `max_open_orders_per_user`, `draft_ttl_seconds`, `executing_stale_seconds`, `max_price_impact_pct`, `buy_order_ttl_seconds` default 300; optional `probe_amount_sol`). Table fields: order identity, owner, mint, side, trigger_pct, reference_price_sol, reference_source, amount_sol / sell_pct, position_id (sells), status machine, fill_trade_id, signature, execution_key, error_reason, **`expires_at`** (BUY TTL; NULL=GTC sells), timestamps. Unique active constraint per owner/mint/side/trigger while pending|executing. Store methods: insert, cancel, list pending, list open for owner (mint/side filters), claim pending→executing, mark filled/failed, OCO cancel siblings, cancel-by-owner-mint (buys), cancel-by-position (sells), **`expire_pending_manual_limit_buys`**, startup recovery for stale executing, optional SQLite draft fallback rows. Migrate path: `_migrate_manual_limit_order_expires_at` + grace backfill.
- **Pattern reference:** `manual_position_milestones` / `manual_trade_callbacks` table style; `trades_taken.execution_key` uniqueness; `PersistenceStore.transactional()`.
- **Spike / evidence:** `LO-ARCH-15`…`17`, `LO-SAFE-01`/`05`/`06`, `PT-01`/`PT-32`/`PT-38`.

### Change 3: Redis drafts for two-step buy (ephemeral only)

- **Current:** No draft state for multi-step Telegram limit arm.
- **Required:** On dip tap: snapshot buy spot `P0`, store draft (owner, mint, dip, P0, chat metadata) under TTL via `RedisCache.setex_json` keyed by short `draft_id` with **string values only**. Amount tap loads draft, persists durable order, deletes draft. If Redis write fails: SQLite draft fallback with same TTL semantics. Never treat Redis as fill authority. Optional Redis `claim_once` only as acceleration around fill — SQLite claim remains authoritative.
- **Pattern reference:** `RedisCache.setex_json`/`get_json`; Telegram 64-byte helper; pancaketrade progressive disclosure (`PT-14`/`PT-20`) without BSC conversation stack.
- **Spike / evidence:** `LO-ARCH-16`, `LO-UX-01`, `PT-20`.

### Change 4: Shared ROI helper + buy spot helper + pure trigger math

- **Current:** ROI/cost basis live in milestone worker; no buy implied SOL/token helper for limits.
- **Required:** Extract shared remaining-cost-basis + ROI helpers used by milestone and limit workers (no duplicated formulas). Buy spot: platform-aware primary implied SOL/token from venue buy quote (Bags / Jupiter / pump-native as claim-verified); fallback `get_marketcap(mint)["usd_price"] / get_sol_price_usd()`; record `reference_source`. Pure functions: buy fires when live P ≤ P0×(1+dip/100); sell fires when roi_pct ≥ TP. Skip cycle when quote unavailable (structured log). Unit-test pure math.
- **Pattern reference:** `resolve_position_value_sol`; `remaining_cost_basis_sol`; Bags/Jupiter/pump buy-quote methods; `PT-03`/`PT-04`/`PT-05`.
- **Spike / evidence:** `LO-ARCH-04`/`13`, `LO-PRICE-*`; buy-spot claim-verify row in §5.

### Change 5: Unified keyboards + message formatters

- **Current:** Market BUY/SELL only; buy success keyboard lacks Limit SELL; scope-alert keyboard is a separate builder.
- **Required:** Extend Solana keyboard builders so Limit BUY (−15/−30/−50) and Limit SELL (+30/+50/+75) appear wherever operators get trade actions: `create_trade_action_keyboard`, `create_scope_alert_keyboard`, and thus `build_manual_position_keyboard`. Limit SELL must appear on every buy-success path (market callback, `/buy`, limit-buy fill) and on open-position/milestone keyboards. Cancel-all when open orders exist. All new callback_data via `build_telegram_callback_data` with short ids. Armed / executing / fill / fail / cancel messages in existing MarkdownV2 manual voice. Limit buy fill must pin + upsert `manual_position_telegram_refs`. Keep non-Solana keyboard branch free of Solana limit rows.
- **Pattern reference:** `create_trade_action_keyboard`, `create_scope_alert_keyboard`, `build_manual_position_keyboard`, `format_manual_buy_success_message`, `_pin_manual_buy_message`; `PT-09`/`PT-10`/`PT-33`.
- **Spike / evidence:** `LO-ARCH-07`/`08`/`12`/`18`, `LO-UX-02`.

### Change 6: Callback handlers — arm / cancel / cleanup hooks

- **Current:** Only market buy/sell + strategy hold/sell.
- **Required:** Dispatch limit dip → amount → arm buy; arm sell (reject if no open manual position for owner); cancel one; cancel-all. Enforce webhook ACL (already), cooldown, callback idempotency, preset validation, `max_open_orders_per_user`. After successful market or limit buy: cancel pending limit buys for same owner+mint. After any 100% position close: cancel remaining limit sells for that position. Immediate evaluate/schedule after arm (`PT-27`). Route notifications using arm chat context and/or `manual_position_telegram_refs`.
- **Pattern reference:** `run_operator_manual_buy` / `_handle_manual_sell` rejection gates; `manual_trade_callbacks`; `PT-23`/`PT-27`/`PT-37`.
- **Spike / evidence:** `LO-SAFE-04`/`06`/`07`, `LO-UX-03`, `LO-ARCH-11`/`19`.

### Change 7: LimitOrderWorker — poll, claim, execute, OCO, recovery (**NEW**)

- **Current:** No executing limit poller.
- **Required:** Lifecycle-owned asyncio worker (sibling of milestone worker). **Construct** when `manual_trading.enabled` ∧ `limit_orders.enabled`; **start** only under `config.trading.enabled` (same split as milestones). Inject bags/native/jupiter/mcap + store/config + whatever `execute_manual_*` requires (coordinator, manual_strategy). Poll pending orders; batch by mint; evaluate triggers; SQLite claim before execute; call `execute_manual_buy`/`execute_manual_sell` only (so locks/reserves apply); re-quote at execute; apply optional explicit impact ceiling only if Change 1 decided to add it; send trying then result messages; on successful 100% limit sell, OCO-cancel sibling sells; honor dry-run via `manual_trading_is_simulated`; startup + periodic recovery for stale `executing`; single-flight per order; no overlapping loop (`PT-26`). Register cleanup in lifecycle.
- **Pattern reference:** `ManualPositionMilestoneWorker` construct/start/stop/poll and dependency list in `web/main.py`; `execute_manual_*`; `PT-02`/`PT-03`/`PT-26`/`PT-32`/`PT-34`/`PT-38`; plan OCO rule.
- **Spike / evidence:** `LO-ARCH-01`/`01b`/`02`/`10`/`20`, `LO-SAFE-01`…`07`.

### Change 8: Milestone coexistence + sell PnL fix

- **Current:** Milestones alert all TP thresholds including 100%; sell PnL ignores remaining cost basis in `_compute_realized_pnl`.
- **Required:** Suppress TP milestone alerts when a matching limit sell is `pending|executing|filled` for same owner/position/threshold (including clarifying coexistence with milestone +100%). Fix `_compute_realized_pnl` to use `remaining_cost_basis_sol` (shared helper).
- **Pattern reference:** `record_manual_position_milestone` / `has_manual_position_milestone`; shared cost-basis helper from Change 4.
- **Spike / evidence:** `LO-SAFE-02`, `LO-ARCH-14`/`21`, `LO-UX-04`.

### Change 9: Tests, gates, discrepancy log

- **Current:** No limit-order coverage.
- **Required:** Focused tests for trigger math, claim idempotency, OCO, draft Redis/SQLite fallback, callback 64-byte construction, dry-run path, cleanup-on-close, keyboard presence on buy success (including scope-alert path). Run `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`. Discrepancy-log entry: behavior, config keys, manual tradeability bypass decision, rollback (disable `limit_orders.enabled`; durable rows remain cancellable).
- **Pattern reference:** Existing telegram/trading test style under local `tests/`; discrepancy entries for trading prompts 27/28/31.
- **Spike / evidence:** Acceptance criteria below.

## 9) Verification Plan

1. Claim-verify §6 anchors; flag any mismatch before edits.
2. Implement Changes 2–8 in order; keep diffs bounded to allowed paths.
3. Unit-test pure trigger + claim + OCO + draft fallback + cleanup without live funds.
4. Optional dry-run soak with `manual_trading.dry_run: true`: arm → simulated fill messaging + keyboard contracts (note dry-run token math is approximate in `execute_manual_buy`).
5. Live capital soak only if owner explicitly authorizes; otherwise stop at dry-run evidence.
6. Mandatory gates: mypy, black --check, ruff on `src/`.

## 10) Acceptance Evidence Contract

- Market buy, `/buy`, and limit-buy fill all show Limit SELL (+30/+50/+75) from shared builders (trade + scope-alert paths as applicable).
- Two-step limit buy persists durable SQLite order; Redis draft is ephemeral with SQLite fallback.
- Sell triggers use same SOL ROI seam as milestones; buy triggers use platform-aware buy-quote implied SOL price with `get_marketcap`/`get_sol_price_usd` fallback.
- First 100% limit-sell fill cancels sibling pending/executing sells for that position (OCO).
- Pending limit buys cancel after successful buy; remaining limit sells cancel after 100% position close.
- Fills only via `execute_manual_*` → `TradingRouter` swaps (locks/reserves apply); no Jupiter Limit Order API usage.
- Restart-safe claim + `execution_key`; failed fills leave `failed` (not silent delete).
- Milestone TP alerts suppressed when matching limit sell armed/filled.
- `_compute_realized_pnl` after partials uses remaining cost basis.
- Manual tradeability bypass is either accepted+documented or supplemented by an explicit impact ceiling — not falsely claimed as already gated.
- Scalping/Fortress paths unchanged.
- Requirement traceability table in completion chat; gates green or each skip recorded with cause.

## 11) Deliverables

- Production code per Allowed production change
- Focused tests
- Discrepancy-log entry
- Completion chat: Investigation Findings consumption note, PancakeTrade PT ids adapted vs rejected, claim-verification notes (including buy-spot method names found live), requirement traceability, gate command outputs

## 12) Requirement Traceability (completion chat)

Map each locked product row in §2 and each Change 2–9 to: Implemented (paths) | Verified (tests/gates) | Gaps/follow-up.

## 13) Mandatory Claim Verification Gate

**Before writing a single line of production code**, the coding agent must:

1. Re-read `.cursor/plans/solana_limit_orders_2b09bcd0.plan.md` and this prompt’s §3–§5 matrices end-to-end.
2. Open and confirm against **live** code every module, function, table, and config key named in §6 — including signatures and call relationships for `execute_manual_buy` / `execute_manual_sell`, `acquire_trade_lock`, `resolve_position_value_sol`, `remaining_cost_basis_sol`, `_compute_realized_pnl`, `_build_manual_keyboard`, `build_manual_position_keyboard`, `create_scope_alert_keyboard`, `run_operator_manual_buy` pin/ref path, `ManualPositionMilestoneWorker` construct-vs-start in `web/main.py`, `RedisCache.setex_json` typing, `is_telegram_user_allowed`, Bags/Jupiter/pump buy-quote methods, and `JupiterClient` swap-only surface.
3. Confirm `External_Projects_to_Reference/pancaketrade-master` remains **reference-only** and that adopted PT rows are adapted into DegenScope seams (not copied as BSC/web3/threading).
4. Explicitly verify the manual tradeability bypass claim (`execute_manual_buy` docstring) and record whether an impact ceiling will be added or discrepancy-documented.
5. Flag any discrepancy, rename, missing symbol, or uncertain buy-spot quote path **before** implementation; record it in the discrepancy log or stop for owner direction if it changes the safety contract.
6. Treat financial double-exec, wrong wallet, wrong unit (USD vs SOL ROI), orphan limit sells after close, and silent order deletion as **blocking defects** — not polish.

This verification layer exists specifically to catch misdiagnoses in the planning investigation. Live code and claim-verified behavior win over this prompt if they conflict; do not silently “fix forward” on an unverified assumption.
