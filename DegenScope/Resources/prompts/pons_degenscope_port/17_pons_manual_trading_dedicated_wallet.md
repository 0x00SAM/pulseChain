# TASK TITLE: Pons Manual Trading — Dedicated EOA Wallet, SwapRouter Buys/Sells, Solana-Parity Telegram Presets

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of this feature beyond this file and the live codebase. **This prompt is
> binding.** Do **not** open `External_Projects_to_Reference/` for invention — every Pattern
> reference, module path, and schema fact below is claimed from a prior investigation of live
> DegenScope modules; you must still **re-verify** each claim before editing (see Mandatory
> Claim Verification Gate). **Fail closed:** if any Codebase Anchor, schema uniqueness rule,
> callback prefix, or process-isolation contract does not match live code, stop that slice,
> append a dated entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and
> choose the nearest proven seam instead of inventing one. No MVP, "placeholder until capable",
> "stub for future", or "defer to later prompt" language for in-scope behavior — wire
> **complete** production-ready manual trading that becomes live once env keys are seeded.
> Follow `AGENTS.md` / `CLAUDE.md` for Python style (Python 3.12, 88-col Black, strict mypy,
> absolute `degenscope_v2.*` imports, `structlog`, `SecretStr` secrets, Pydantic v2, SQLite
> authority via `PersistenceStore`, repo-relative portable paths).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap**. Do **not**
> route manual inventory through `PonsSniperVault`. Do **not** arm dump-watch or the organic
> exit engine on manual fills. Do **not** execute live Robinhood swaps inside the shared API
> webhook process. Do **not** share the vault operator key (`TRADING_PRIVATE_KEY`) as the
> manual wallet. Do **not** allow vault Force Sell and manual Sell to mutate each other's
> balances, position rows, or exit locks. Do **not** share the vault trader’s nonce manager
> with the manual EOA. Financial loss risk is real — prefer simulate-before-broadcast, preset
> allowlists, idempotency, and book separation over clever shortcuts.

> **Safety class.** This task touches live capital paths. Treat every buy/sell seam as
> trading-critical. Prefer reusing proven Solana manual and Pons operator-bus patterns over
> new abstractions. Buy sizes are **precoded ETH** (mirror Solana `buy_amounts_sol`); do **not**
> add runtime USD→ETH conversion or price oracles on the buy hot path.

---

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_17`
- **Task Type:** `implementation` (evidence-first; spikes only where claimed unknowns remain)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md` / `CLAUDE.md`
  - Prior investigation plan `.cursor/plans/pons_manual_trading_cce81767.plan.md` (orientation only — live code wins)
  - Prompts `01` (config/env), `12` (Pons keyboards/alerts), `13` (operator command bus), `05` (ladder/exit sizing), `06` (isolated process)
  - Live Solana manual stack (keyboard, executor, positions uniqueness, trade locks)
- **Depends on:** `pons_degenscope_port_12`, `pons_degenscope_port_13`, `pons_degenscope_port_06`, `pons_degenscope_port_01` (already landed in production tree — verify, do not re-port)
- **Sibling / downstream:** After Done-when, run `09_post_task_verification_general.md`. Limit-order / milestone / pin-message parity for Pons is **out of scope** for v1.
- **Finding coverage:** `PONS-MANUAL-01` … `PONS-MANUAL-20` (Investigation Findings Matrix below)
- **Owner Intent / Done-when:**
  - Pons Telegram alerts expose Solana-like personal manual rows: **three buy presets** and **three sell presets**, while **keeping** existing vault **Force Sell** and **Hold** buttons unchanged in meaning and custody.
  - Manual buys/sells use a **dedicated EOA wallet** (inventory on that wallet), never `PonsSniperVault` WETH/token balances, never `encode_snipe` / `encode_dump`.
  - Swaps go through the Robinhood Uniswap V3 **SwapRouter** address already recorded in `degenscope_v2.pons.constants.SWAP_ROUTER` (EOA cannot implement `uniswapV3SwapCallback`; vault-internal `pool.swap` remains vault-only).
  - Buy presets are **precoded ETH amounts** (Solana-style fixed presets — **no** runtime USD→ETH oracle): **0.0027 / 0.0054 / 0.0108 ETH** (owner-locked ≈ $5 / $10 / $20 at authoring). Sell presets are **50% / 75% / 100%** of the **remaining** manual position; **100% closes** the open manual position. (Solana live YAML still uses sell presets `[25, 50, 100]` — Pons `[50, 75, 100]` is **owner product spec**, not a copy of Solana YAML.)
  - The dedicated wallet is mapped to Telegram operator **Darwin** (`telegram_user_id` `5797181458` under `telegram.allowed_users` / Solana `manual_trading.user_keys` in `config/config.yaml`). Schema and config must still support additional per-user keys without redesign.
  - Production wiring is complete: typed config, YAML interpolation, `.env.development.example` / `.env.production.example` placeholders, and bot overlay knobs so that after the operator pastes the private key into `.env` and funds the EOA, live manual trading works without further code changes.
  - Auto vault sniping, dump-watch, organic ladder exits, and operator Force Sell **never collide** with the manual book (separate custody, strategy identity, locks, nonces, and persistence tables).
  - Independent dry-run flag for Pons manual trading (must not be forced to share Solana `telegram.manual_trading.dry_run` or vault `pons.trading.dry_run` semantics).
  - `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` exit `0`; focused tests cover presets, idempotency, 100% close, and vault-vs-manual isolation.
- **Allowed production change:**
  - `src/degenscope_v2/core/config.py` — nested manual-trading model under `PonsConfig` + validators; confirm `SECRET_KEYS` / `private_key` suffix redaction still covers new secret fields
  - `config/pons/pons.yaml`, `bots/pons-sniper.yaml`, `.env.development.example`, `.env.production.example` — non-secret defaults + `${PONS_MANUAL_KEY_…}` placeholders
  - `src/degenscope_v2/pons/` — SwapRouter / WETH / ERC-20 approve encoding helpers; extend `operator_commands.py` for manual buy/sell enqueue + consumer; runtime wiring for manual trader lifecycle
  - `src/degenscope_v2/trading/` — new dedicated EOA manual trader module; **do not** expand `PonsVaultTrader` into dual custody
  - `src/degenscope_v2/alerting/pons_message_formatter.py`, `pons_alert_build.py`, `pons_enqueue.py` / `alert_router.py` only as needed for keyboard presets + confirmation messaging
  - `src/degenscope_v2/telegram/callback_handlers.py` — thin webhook handlers that enqueue only
  - `src/degenscope_v2/persistence/schema.sql` / store or ledger methods only if required (prefer extending `pons_operator_commands.payload_json` + Solana-proven `positions` uniqueness; follow existing dual idempotency with `manual_trade_callbacks` as vault Force Sell already does)
  - `docs/knowledge-base/13-pons-operator-runbook.md` — Force Sell vs Manual Sell distinction + fund/seed steps
  - Focused tests under `tests/`
  - Append discrepancy-log entry for behavioral defaults
- **Out of scope:** Solana limit orders / milestones / buy-message pinning on Pons; second Telegram webhook; mempool lead; changing vault FCFS hot path; using SwapRouter for vault snipes; implementing typed-but-unused `clear_hold` unless required for compile cleanliness; intelligence/ScopeDex work; committing real private keys to git.

---

## 2) Objective and Business Context

Operators already trade Solana manually from Telegram: alert keyboards expose personal buy/sell
presets, each whitelisted Telegram user maps to their own keypair, positions are owned per user,
and auto strategies do not share those wallets. Pons today only exposes **vault** operator
controls (Force Sell / Hold) that dump vault inventory via `PonsVaultTrader.dump`. There is
**no** Pons manual buy path and **no** production Python EOA→SwapRouter path.

Owner requirement: add **pure manual** Pons trading buttons with UX parity to Solana's three
buy + three sell presets, funded by a **dedicated wallet** mapped to Darwin, executing against
Uniswap liquidity **without touching the sniper vault**. Auto sniping continues on the vault
book unchanged. The two books must be collision-free at custody, schema, locking, nonce, and
exit automation layers.

This is capital-bearing work. Completeness means production wiring (config + env placeholders +
process bus + trader + UI + persistence + tests), not a demo stub.

Architecture intent (verify against live modules before coding):

```mermaid
flowchart LR
  subgraph vaultBook [Vault book unchanged]
    FS[Force Sell / Hold]
    FS --> CmdV[pons_operator_commands sell/hold]
    CmdV --> Vault[PonsVaultTrader.dump / hold]
  end
  subgraph manualBook [New manual book]
    KB[BUY 3 / SELL 3]
    KB --> CmdM[pons_operator_commands manual_buy/sell]
    CmdM --> Trader[PonsManualTrader]
    Trader --> Router[SwapRouter]
    Router --> Pool[Uniswap V3 pool]
  end
  TG[Telegram webhook API] --> FS
  TG --> KB
  CmdV --> PonsProc[pons-sniper process]
  CmdM --> PonsProc
```

**Bookkeeping contrast (do not conflate):**

| Book | Custody | Durable position state | `trades_taken.mode_id` today |
| --- | --- | --- | --- |
| Vault sniper / Force Sell | Vault contract | `pons_exit_tracking` (+ ledger outcomes) | `pons_vault` (`PONS_MODE_ID` in `pons_vault_trader.py`) |
| Solana manual | Operator Solana keypair | `positions` with `strategy='manual'` + `owner_user_id` | `manual` (via Solana executor) |
| Pons manual (this prompt) | Dedicated EOA | **`positions`** with distinct strategy (e.g. `pons_manual`) + `owner_user_id` — **not** `pons_exit_tracking` | New distinct value (e.g. `pons_manual`) — verify before writing |

---

## 3) Investigation Findings Matrix

Prior investigation (Solana manual stack vs Pons vault/operator stack). Every row must be
re-confirmed against live code before implementation.

| ID | Finding | Evidence (claimed paths — verify) | Production implication |
| --- | --- | --- | --- |
| `PONS-MANUAL-01` | Solana manual UI is three **fixed** buy SOL presets + three sell % presets; separator `"--- Personal Manual Trades ---"`; amounts precoded in config | `alerting/message_formatter.py` `create_trade_action_keyboard`; `config/config.yaml` `buy_amounts_sol` / `sell_percentages` (live Solana sells are `[25,50,100]`) | Mirror **fixed-preset** pattern on Pons via `buy_amounts_eth` + owner sell `%` `[50,75,100]`; no runtime USD conversion |
| `PONS-MANUAL-02` | Solana manual custody is per-operator keypairs via `telegram.manual_trading.user_keys` + `${MANUAL_KEY_<telegram_user_id>}` | `core/config.py` `ManualTradingConfig` / `ManualUserKey` / `validate_live_manual_keys`; `trade_executor._get_manual_keypair` | Separate `SecretStr` keys under `pons.manual_trading.user_keys`; never reuse `TRADING_PRIVATE_KEY` |
| `PONS-MANUAL-03` | Darwin id is `5797181458` in `telegram.allowed_users` and Solana `user_keys` | `config/config.yaml` | Map `PONS_MANUAL_KEY_5797181458` to Darwin only in v1; keep multi-user key list shape |
| `PONS-MANUAL-04` | Solana `manual_buy:` / `manual_sell:` execute **in the API process** via coordinator + `execute_manual_*`; lock is `TradingCoordinator.acquire_trade_lock(mint, "manual", user_id)` (in-memory) | `callback_handlers.py`, `trade_executor.py`, `web/routes/telegram.py` | Do **not** copy API-process live RH execution; Pons process isolation is mandatory |
| `PONS-MANUAL-05` | Pons Force Sell/Hold are thin webhook enqueue → durable bus → pons consumer → vault dump/hold | `operator_commands.py`, `callback_handlers._handle_pons_sell/_hold`, `pons/runtime.py` | Extend the **same bus** with manual buy/sell command types + `payload_json` |
| `PONS-MANUAL-06` | `pons_operator_commands` has `payload_json`, unique `callback_query_id`, statuses `pending`→`processing`→`completed`/`failed`, stale reclaim | `schema.sql`, `PonsLedgerRepository` claim/finish APIs | Prefer payload extension over a second queue table |
| `PONS-MANUAL-07` | Live vault Force Sell **already dual-writes** `store.record_manual_callback` **and** `insert_pons_operator_command`; idempotency checks both | `operator_commands.enqueue_pons_operator_sell` | Manual enqueue must follow this **proven dual idempotency** pattern — do not invent a third scheme or drop `manual_trade_callbacks` |
| `PONS-MANUAL-08` | `build_pons_alert_keyboard(token_address)` takes **token only** (no amounts); always shows Force Sell/Hold; attached from `build_pons_message_and_keyboard` | `pons_message_formatter.py`, `pons_alert_build.py` | Wire amounts from config at build site; keep Force Sell/Hold semantics; personal rows gated by `pons.manual_trading.enabled` |
| `PONS-MANUAL-09` | `pons.operator.enabled` gates enqueue + consumer — **does not** hide Force Sell/Hold buttons today | `PonsOperatorConfig`; keyboard builder has no operator.enabled check | When documenting UX: disabled bus ⇒ buttons may still show but enqueue toasts failure; do not assume keyboard is config-gated unless you add that deliberately |
| `PONS-MANUAL-10` | All live Pons buys/sells go to vault via `encode_snipe` / `encode_dump`; `SWAP_ROUTER` is constant-only (no production Python caller) | `pons_vault_trader.py`, `pons/protocol.py`, `pons/constants.py` | New trader required; vault trader stays vault-only |
| `PONS-MANUAL-11` | Uniswap V3 `pool.swap` needs a callback contract; EOAs cannot be the direct swap callee | Vault design + Uniswap V3 | Manual path = SwapRouter at constant address, not raw `pool.swap` from EOA |
| `PONS-MANUAL-12` | No production encode helpers for WETH `deposit()`, ERC-20 `approve`, or SwapRouter `exactInputSingle` under `src/degenscope_v2/pons/` | Grep of pons modules; `scripts/pons_fund_vault.py` wraps via vault `depositWETH()` only | Spike + new encoding helpers required; do **not** reuse vault `depositWETH` for manual EOA wrap |
| `PONS-MANUAL-13` | Open-position uniqueness: `idx_positions_mint_strategy_owner_open_uq` on `(mint, strategy, COALESCE(owner_user_id,'')) WHERE status='open'` | `schema.sql` | Manual Pons uses `positions` with distinct strategy + mandatory `owner_user_id` |
| `PONS-MANUAL-14` | Vault book is **`pons_exit_tracking`**, not `positions`; `trades_taken.mode_id` for vault is `pons_vault` | `PonsExitRepository`; `PONS_MODE_ID` in `pons_vault_trader.py` | Never query `pons_exit_tracking` for manual sizing; never write vault exit rows for manual fills |
| `PONS-MANUAL-15` | Solana 100% sell uses DB `entry_tokens` (no live balance fetch on 100%), closes position; partials reduce `entry_tokens` | `trade_executor.execute_manual_sell` | Port remaining-balance + close semantics for 50/75/100 |
| `PONS-MANUAL-16` | Vault ladder `fraction >= 1.0` dumps full **vault** balance via `PositionExitLock` | `pons_strategy._dump_full` | Analogy only; manual must not share `PositionExitLock` |
| `PONS-MANUAL-17` | Dump-watch / exit engine / Force Sell compete on vault balances + exit lock | `pons_dump_watch.py`, `pons_strategy.py`, `operator_commands.py` | Manual fills must not arm dump-watch or clear/set vault operator holds |
| `PONS-MANUAL-18` | Solana buy sizing is precoded `buy_amounts_sol`; `MarketcapService.get_sol_price_usd` is PnL display only | `config/config.yaml`; `trade_executor` / handlers | Precoded ETH `0.0027/0.0054/0.0108` only — no USD oracle |
| `PONS-MANUAL-19` | API and pons-sniper share SQLite via `resolve_degenscope_sqlite_path` → `data/degenscope.db` | `pons/runtime.py`, CLI serve path | Consumer can write `positions` / `trades_taken`; shared DB is intentional |
| `PONS-MANUAL-20` | Non-Solana chains through `create_trade_action_keyboard` get URL-only external keyboards; Pons alerts **never** use that path | `message_formatter.create_trade_action_keyboard` (`chain_id != "solana"`); Pons uses `build_pons_alert_keyboard` | Extend **Pons** keyboard only; do not expect Solana keyboard helper to grow Robinhood manual buttons |

---

## 4) Spike Reference Matrix

| Deliverable | When required | Artifact location |
| --- | --- | --- |
| SwapRouter path: WETH wrap (`deposit`) + ERC-20 approve + router swap `eth_call` (and optional live dry broadcast) on RH against a known pool | **Required before** enabling `dry_run=false` / live overlay | `playground/out/pons_manual_swap/` machine-readable JSON only |
| Forensic narrative | Chat only | Do not write markdown under `playground/out/` |

**Evidence-first rule:** Spike the **EOA router call path** (encoding + simulate) that does not exist in production Python. Do not ritual-spike fee tier / WETH / factory constants already in `pons/constants.py`. **Do not spike USD/ETH pricing.**

**Locked callback prefixes (64-byte budget):** use short prefixes such that checksum token + amount fit under 64 UTF-8 bytes. Verified examples: `pm_buy:{token}:{0.0027}` ≈ 56 bytes; `pm_sell:{token}:{100}` ≈ 54 bytes. Longer names like `pons_manual_buy:…` exceed 64 — **forbidden**. Use `build_telegram_callback_data` from `message_formatter.py` when constructing payloads that need the limit guard (Solana limit-order path already does; raw Solana buy buttons currently concatenate without it — prefer the helper for new Pons prefixes).

---

## 5) Codebase Anchors (verify before edit)

### Solana manual (pattern sources)

- `src/degenscope_v2/alerting/message_formatter.py` — `create_trade_action_keyboard`, `"--- Personal Manual Trades ---"`, `CALLBACK_PREFIX_BUY` / `SELL`, `build_telegram_callback_data`, `TELEGRAM_CALLBACK_DATA_LIMIT_BYTES`
- `src/degenscope_v2/telegram/callback_handlers.py` — `dispatch_callback`, `run_operator_manual_buy`, `_handle_manual_sell`, ACL/cooldown/idempotency; optional `_pin_manual_buy_message` (**out of scope for Pons v1**)
- `src/degenscope_v2/telegram/trade_executor.py` — `MANUAL_STRATEGY = "manual"`, `execute_manual_buy` / `execute_manual_sell`, `_get_manual_keypair`, coordinator trade locks, 100% DB-token authority
- `src/degenscope_v2/core/config.py` — `ManualTradingConfig`, `ManualUserKey`, `validate_live_manual_keys`
- `config/config.yaml` — `telegram.allowed_users`, `telegram.manual_trading.*`
- `src/degenscope_v2/persistence/schema.sql` — `positions` uniqueness, `trades_taken`, `manual_trade_callbacks`

### Pons vault / operator (must remain intact)

- `src/degenscope_v2/alerting/pons_message_formatter.py` — `build_pons_alert_keyboard`, `CALLBACK_PREFIX_PONS_SELL` / `HOLD`
- `src/degenscope_v2/alerting/pons_alert_build.py` — `build_pons_message_and_keyboard`
- `src/degenscope_v2/alerting/pons_enqueue.py` — `PONS_ALERT_TRIGGERS` frozenset
- `src/degenscope_v2/pons/operator_commands.py` — dual idempotency enqueue; consumer; vault sell; `PonsOperatorCommandType` (`sell`/`hold` used; `clear_hold` typed but **unimplemented**)
- `src/degenscope_v2/pons/runtime.py` — consumer registration; shared SQLite open
- `src/degenscope_v2/trading/pons_vault_trader.py` — vault snipe/dump; `PONS_MODE_ID = "pons_vault"`; `LocalNonce`; gas headroom helpers
- `src/degenscope_v2/trading/pons_strategy.py` — ladder / `_dump_full`
- `src/degenscope_v2/trading/pons_dump_watch.py`
- `src/degenscope_v2/pons/exit_lock.py` — vault-only first-wins lock
- `src/degenscope_v2/persistence/pons_exit_repository.py` — vault exit tracking
- `src/degenscope_v2/pons/constants.py` — `SWAP_ROUTER`, `WETH`, `POOL_FEE`, factories, `SNIPER_VAULT`
- `src/degenscope_v2/pons/protocol.py` — pool prediction (read-only reuse); snipe/dump encode (**vault only**)
- `src/degenscope_v2/pons/rpc_client.py` — broadcast, receipt, `eth_call`
- `src/degenscope_v2/pons/repository.py` — `ensure_pons_token_row`; operator command CRUD
- `src/degenscope_v2/pons/trading_identity.py` — address derivation from key (reference only)
- `config/pons/pons.yaml`, `config/pons/operator.yaml`, `bots/pons-sniper.yaml`
- `.env.development.example`, `.env.production.example`
- `docs/knowledge-base/13-pons-operator-runbook.md` — simulate-before-broadcast discipline

### Style / gates

- `AGENTS.md` / `CLAUDE.md`
- `Resources/prompts/pons_degenscope_port/09_post_task_verification_general.md`
- `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`

---

## 6) Scope Contract

### In Scope

1. Typed `pons.manual_trading` configuration with precoded ETH buy presets, sell percentages, cooldown, independent enabled/dry_run, slippage, per-Telegram-user EOA keys (Darwin seeded).
2. Env example placeholders and YAML `${…}` interpolation.
3. Encoding helpers + SwapRouter-based EOA buy/sell trader with **its own nonce lifecycle**, simulate-before-broadcast, dry-run persistence.
4. Command-bus extension for manual buy/sell with **dual idempotency** matching Force Sell.
5. Pons alert keyboard extension: keep Force Sell/Hold; add personal 3× buy and 3× sell rows when manual enabled.
6. Persistence in `positions` / `trades_taken` with owner isolation and 50/75/100 remaining-amount semantics.
7. Confirmation alerts via existing Pons alert families (prefer extending `PONS_EXECUTION` / distinct header — verify router; avoid a new family unless necessary).
8. Focused tests, discrepancy log, runbook note, mandatory source gates.

### Out of Scope

- Changing vault sniper hot path, unlock mode, or stake tiers.
- Arming dump-watch / organic exits / bundle profiler exits on manual positions.
- Pons limit orders, milestones, buy-message pinning, `/buy` slash-command.
- Reusing Solana `execute_manual_buy` for EVM.
- Implementing unused `clear_hold` command (unless removing the dead Literal is required for cleanliness — do not expand scope into hold-clear product work).
- Committing real private key material.

### Non-Goals

- Making Force Sell dump the manual EOA.
- Making manual sell dump the vault.
- Sharing trade lock, exit lock, or nonce state across vault and manual books.

---

## 7) Behavior Contract

### Change 1: Configuration and production env wiring

- **Current:** `PonsConfig` has trading/operator/alerts/exits but no manual-trading subsection; env examples document `TRADING_PRIVATE_KEY` and vault address; Solana manual keys use `MANUAL_KEY_<id>`. Base `config/pons/pons.yaml` keeps `trading.enabled: false` / `dry_run: true`; `bots/pons-sniper.yaml` overrides vault trading to enabled/live.
- **Required:**
  - Nested `pons.manual_trading` with: `enabled`, `dry_run`, `buy_amounts_eth` defaulting to **`0.0027`, `0.0054`, `0.0108`**, `sell_percentages` defaulting to **`50.0`, `75.0`, `100.0`**, cooldown seconds, slippage bps (verify whether to own a field or reuse `pons.exits.slippage_bps` — pick one, document in discrepancy log), optional manual EOA gas-floor/reserve if vault buy reserve must not apply, and `user_keys` list.
  - Darwin (`5797181458`) → `${PONS_MANUAL_KEY_5797181458}` in tracked YAML.
  - Commented placeholders in both env example files + env-key table comments in `config/pons/pons.yaml`.
  - Live validator mirroring `ManualTradingConfig.validate_live_manual_keys`.
  - Skeleton defaults safe (`enabled: false`, `dry_run: true`); bot overlay exposes knobs for soak/live after key seed — record chosen overlay defaults + rollback in discrepancy log.
  - Secrets never logged (`SecretStr` + existing `private_key` redaction).
- **Pattern reference:** `ManualTradingConfig` + `telegram.manual_trading.user_keys`; vault `trading.enabled`/`dry_run` overlay pattern in `bots/pons-sniper.yaml`.
- **Integration:** Readable from webhook enqueue and pons consumer via `EffectiveConfig.pons.manual_trading`.
- **I/O contract:** Operator seeds `PONS_MANUAL_KEY_5797181458`, funds EOA with native ETH (gas + buy notional + wrap), restarts pons-sniper (and API if required). No further code change to place first live manual trade when enabled.

### Change 2: Precoded ETH buy presets (no runtime pricing)

- **Current:** Solana uses fixed `buy_amounts_sol`; handler allowlists the tapped amount; no USD oracle on buy hot path.
- **Required:**
  - Locked `buy_amounts_eth: [0.0027, 0.0054, 0.0108]`.
  - Labels show ETH trade amounts (Solana-style), not live-priced USD.
  - Exact-match allowlist validation server-side.
  - Payload carries allowlisted ETH amount (or identity that resolves only to allowlist). **Forbidden:** USD→ETH conversion / oracle / price spike.
- **Pattern reference:** `buy_amounts_sol` + `run_operator_manual_buy` preset checks.
- **Integration:** Allowlisted ETH → wei is fixed arithmetic (like SOL→lamports), then wrap + SwapRouter `amountIn`.

### Change 3: SwapRouter manual trader (dedicated EOA)

- **Current:** Only vault trader broadcasts; signing/nonce live inside `PonsVaultTrader` for the vault operator EOA; no production WETH/router encode helpers.
- **Required:**
  - New trader owned by pons runtime lifecycle; resolves requesting Telegram user → manual key; never uses vault operator key field.
  - **Separate nonce manager** for the manual EOA (do not share `PonsVaultTrader.LocalNonce` / vault in-flight nonce).
  - Buy: native balance check for gas + notional; WETH `deposit()` on the **WETH** contract (not vault `depositWETH`); approve SwapRouter; swap WETH→token at `POOL_FEE` pool (predict via existing protocol helpers); parse receipt Transfer logs for tokens in; dry-run without broadcast; live `eth_call` simulate-before-broadcast.
  - Sell: size from remaining manual `entry_tokens`; approve token; swap token→WETH; same dry-run + simulate discipline.
  - Gas/fee: reuse vault trader’s EIP-1559 / headroom **patterns**, with manual-wallet-specific floor/reserve config (vault `eoa_gas_reserve_wei` / buy circuit breaker must **not** silently govern or trip on manual trades unless explicitly designed — default is independence).
  - Persist `trades_taken` with distinct `mode_id` (e.g. `pons_manual`) and route fields that cannot be confused with `pons_vault`.
  - Failures: structured logs + honest operator feedback; never close positions on failed broadcast.
  - On-chain token restrictions (`maxBuyBps` / transfer limits from launch config) may revert buys — surface honest failure; do not invent vault L1-tick unlock waits on the manual path unless soak proves a need (label and discrepancy-log if deferred).
- **Pattern reference:** `PonsVaultTrader` broadcast/receipt/gas culture; Solana `execute_manual_*` dry-run vs live split; `pons/constants.py` addresses; runbook simulate-before-broadcast.
- **External dependency:** `PonsRpcClient`; SwapRouter; WETH; ERC-20.
- **Non-interaction:** No `encode_snipe` / `encode_dump`; no calldata/`to` = vault address; no `PositionExitLock`; no `pons_exit_tracking` writes; no clearing vault operator holds.

### Change 4: Operator command bus extension (cross-process)

- **Current:** Command types actually executed: `sell`, `hold`. `clear_hold` is only a Literal alias. Webhook enqueues; consumer executes vault actions. Force Sell dual-writes `manual_trade_callbacks` + `pons_operator_commands`.
- **Required:**
  - Add `manual_buy` / `manual_sell` command types (exact string literals — verify Literal/type updates) with `payload_json` carrying Telegram user id + ETH amount or sell %.
  - Enqueue: ACL (`is_telegram_user_allowed` + existing `allowed_chat_ids` overlay rules); reject if manual trading disabled; preset allowlist; cooldown; **dual idempotency** (`record_manual_callback` + unique `callback_query_id`); toast only — no signing in API.
  - Consumer: claim/process/finish unchanged; branch to manual trader; persist positions/trades; enqueue confirmation; failures finish with reason + honest alert/toast path.
  - Live mode requires configured key for the user; dry-run behavior must deliberately match Solana dry-run UX after verification (simulated persistence without broadcast).
- **Pattern reference:** `enqueue_pons_operator_sell` dual-write + `run_pons_operator_command_consumer`.
- **Integration:** Register in `dispatch_callback` with short prefixes (`pm_buy:` / `pm_sell:` or verified equivalents ≤64 bytes). Leave Force Sell/Hold custody semantics untouched.

### Change 5: Telegram keyboard and confirmation UX

- **Current:** `build_pons_alert_keyboard(token)` → Force Sell, Hold, research URLs. Amounts not passed. Pons alerts do not use `create_trade_action_keyboard`.
- **Required:**
  - Extend builder (and `build_pons_message_and_keyboard` call site) to receive / read `buy_amounts_eth` + `sell_percentages` when `pons.manual_trading.enabled`.
  - Row order: Force Sell | Hold; personal separator; three buy buttons; three sell buttons; research URLs.
  - When manual trading disabled: omit personal rows; keep Force Sell/Hold as today.
  - After successful manual buy: confirmation + sell keyboard for that token (**no pin required** in v1). After sell: confirmation with PnL/ROI when data exists (reuse Pons MarkdownV2 / PnL helpers already used on vault exits — verify).
- **Pattern reference:** Solana personal separator + buy/sell rows; prompt `12` honest execution status; existing `PONS_EXECUTION` operator confirmations.
- **Integration:** Every Pons family that currently attaches `build_pons_alert_keyboard` gets the extended keyboard when enabled.

### Change 6: Position book, 50/75/100% remaining semantics, collision isolation

- **Current:** Vault: `pons_exit_tracking` + `mode_id=pons_vault`. Solana manual: `positions` strategy `manual` + `owner_user_id`.
- **Required:**
  - Manual Pons opens/closes in `positions` / `trades_taken` with distinct strategy string and mandatory `owner_user_id`.
  - At most one open row per `(mint, strategy, owner)`.
  - Call `ensure_pons_token_row` before inserts (same helper Force Sell uses).
  - Define `entry_tokens` storage units explicitly (EVM wei as decimal/string — verify Solana integer convention vs EVM and stay consistent in sizing math).
  - Sell 50/75: fraction of **current remaining** `entry_tokens`; update remaining after success.
  - Sell 100: full remaining `entry_tokens`; close position; prefer DB authority over live balance fetch on 100% (Solana invariant).
  - **Collision rules:**
    - Manual never sizes from vault `balanceOf`.
    - Force Sell never sells manual EOA balances.
    - Manual never uses `PositionExitLock` or `pons_exit_tracking`.
    - Dump-watch / ladder / max-hold never target manual strategy positions.
    - Manual concurrency lock is per-owner/token in pons process and must not block vault dump of the same token (and vice versa) except honest on-chain contention.
    - Distinct `mode_id` / route fields vs `pons_vault`.
    - Manual fills must not clear or set `pons_operator_holds`.
  - Multi-user queries always owner-scoped.
- **Pattern reference:** `trade_executor` remaining-token close; schema uniqueness index; vault tables only as contrast.
- **Integration:** Shared SQLite already supports cross-process writes.

### Change 7: Confirmation alerting and observability

- **Current:** Operator vault sells enqueue `PONS_EXECUTION` (and related) via `enqueue_pons_alert` after dump attempts. Live families: `PONS_LAUNCH`, `PONS_TRADE`, `PONS_EXIT_TP`, `PONS_EXIT_SL`, `PONS_CREATOR_EXIT`, `PONS_EXECUTION`.
- **Required:** Manual buy/sell success and failure produce operator-visible confirmation with honest status (tx hash or failure reason). Prefer extending `PONS_EXECUTION` (or `PONS_TRADE`) with a distinct header/payload kind over adding a new trigger unless router/frozenset changes are justified. Never imply a vault fill.
- **Pattern reference:** `operator_commands` execution alert enqueue; prompt `12` honesty rules.
- **Integration:** AlertWorker sends; consumer only enqueues facts.

### Change 8: Tests and verification

- **Required focused coverage:**
  - Preset allowlist rejection.
  - Dual idempotency / duplicate `callback_query_id`.
  - ACL denial.
  - Missing Darwin key rejects live execute.
  - 50% then 100% closes on remaining, not original size.
  - Vault Force Sell still calls vault trader; manual path calls manual trader.
  - Callback payloads ≤ 64 bytes for checksum addresses + amounts.
  - Dry-run does not broadcast.
  - Manual trader does not touch vault address / exit tracking / exit lock.
- **Mandatory gates:** mypy / black / ruff on `src/`.
- **Pattern reference:** Locate existing operator_commands / manual handler tests and extend; do not invent filenames.

---

## 8) Locked Owner Parameters (do not “improve” away)

| Parameter | Locked value |
| --- | --- |
| Buy presets | Precoded ETH **0.0027**, **0.0054**, **0.0108** (≈ $5 / $10 / $20; fixed like Solana SOL presets) |
| Sell presets | **50%**, **75%**, **100%** of remaining manual position |
| Primary wallet mapping | Darwin **`5797181458`** → `PONS_MANUAL_KEY_5797181458` |
| Custody | Dedicated EOA; **not** sniper vault |
| Swap venue | Uniswap V3 `SWAP_ROUTER` constant on RH |
| Process model | API enqueue / pons-sniper execute |
| Auto exits on manual book | **None** |
| Force Sell / Hold | Remain vault operator controls |
| Buy-message pin | **Out of scope** v1 |
| Callback prefixes | Short (`pm_buy:` / `pm_sell:` or verified ≤64-byte equivalents) |

---

## 9) Implementation Order (binding)

1. Mandatory Claim Verification Gate (§11).
2. Bounded SwapRouter spike (wrap + approve + swap `eth_call`); artifacts under `playground/out/pons_manual_swap/`.
3. Config models + YAML + env examples + Darwin mapping.
4. Encoding helpers + manual trader with own nonce + dry-run.
5. Command bus enqueue/consume + dual idempotency + persistence/locks isolation.
6. Keyboard + callbacks + confirmation alerts.
7. Focused tests + source gates + runbook + discrepancy log.
8. Run `09_post_task_verification_general.md`.

Do not set live `dry_run=false` in overlay until spike artifacts and simulate-before-broadcast coverage exist.

---

## 10) Acceptance Criteria

1. With `PONS_MANUAL_KEY_5797181458` seeded and EOA funded, Darwin can tap BUY **0.0027 / 0.0054 / 0.0108** ETH and get SwapRouter confirmation (or honest dry-run); tokens on **manual EOA**; vault balances unchanged.
2. SELL 50% / 75% / 100% works on remaining; 100% closes the open owner-scoped manual position.
3. Force Sell still dumps **vault** only; Hold still suppresses **vault** auto exits only.
4. Auto sniper / dump-watch / ladder do not create or close manual positions.
5. Non-allowlisted users cannot enqueue; duplicate callbacks do not double-spend (both callback tables/bus paths respected).
6. Env examples document the new key; YAML interpolates it; no secrets committed.
7. mypy/black/ruff clean; focused tests pass; discrepancy log + runbook updated.

---

## 11) Mandatory Claim Verification Gate (before any code)

Before writing production code, the coding agent **must**:

1. Re-read Codebase Anchors and open the live modules.
2. Confirm findings matrix claims against live names (especially: vault uses `pons_exit_tracking` + `mode_id=pons_vault`; Force Sell dual-writes `manual_trade_callbacks`; `build_pons_alert_keyboard` takes token only; `clear_hold` unimplemented; no production SwapRouter encode).
3. Confirm Darwin id and Solana `MANUAL_KEY_*` pattern in `config/config.yaml`.
4. Confirm `SWAP_ROUTER` / `WETH` / `POOL_FEE` in `pons/constants.py`.
5. Confirm operator command claim/finish APIs and status strings.
6. Confirm Solana 100% remaining-token close in `trade_executor.py`.
7. Confirm vault `_dump_full` / `PositionExitLock` isolation.
8. Confirm shared SQLite path for API + pons processes.
9. Measure callback UTF-8 length for chosen prefixes + checksum token + amount; keep ≤64.
10. Flag discrepancies in `03_discrepancy_log.md` before implementing the affected slice.
11. Spike any still-open SwapRouter ABI/call item before encoding it as production truth. Buy-size pricing is **not** an open item.

If a claim in this prompt is wrong, **live code wins**.

---

## 12) Acceptance Evidence Contract

Task completion chat must include:

1. Requirement traceability table.
2. Spike artifact paths and settled SwapRouter call decisions.
3. Env key names added to example files (never secret values).
4. Explicit vault-vs-manual isolation proof (tables, locks, nonces, traders).
5. mypy / black / ruff / focused pytest outcomes.
6. Discrepancy-log summary + rollback for overlay defaults.
7. Confirmation Force Sell/Hold custody was not redefined.
8. Confirmation callback payloads are ≤64 bytes.

---

## 13) Requirement Traceability (pre-filled skeleton for the executor)

| Requirement | Implemented (fill) | Verified (fill) | Gaps / follow-up |
| --- | --- | --- | --- |
| 3× precoded ETH buy + 3× sell % on Pons keyboard; keep Force Sell/Hold | | | |
| Dedicated EOA via Darwin-mapped env key; production env examples | | | |
| SwapRouter path; never vault snipe/dump for manual | | | |
| Own nonce + wrap/approve/swap encode helpers | | | |
| Cross-process enqueue/consume with dual idempotency | | | |
| `positions` book (not `pons_exit_tracking`); 50/75 remaining; 100% close | | | |
| No collision with auto vault trading / exit locks / holds | | | |
| Independent dry-run; simulate-before-broadcast | | | |
| Tests + mypy/black/ruff + runbook + discrepancy log | | | |

---

## 14) Final reminder

This feature loses money if books collide, if 100% does not mean remaining, if the vault key or vault nonce is reused for manual trades, if callbacks double-fire, or if swaps broadcast without simulation. Reuse Solana manual granularity and the Pons operator bus (including its dual idempotency). Port patterns; do not reinvent. Verify every claim first.
