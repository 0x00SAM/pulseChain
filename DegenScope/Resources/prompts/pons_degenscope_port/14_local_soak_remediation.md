# TASK TITLE: Pons Local Soak Remediation — Config Vault-Cap Alignment, Buy-Only Gas Reserve, Operator Webhook, Exit PnL, and WSS Exit Pricing

> **Executor weakness header.** You are a context-free executor. You have **zero** prior
> knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not** open
> `External_Projects_to_Reference/` for runtime behavior — every soak finding, spike verdict,
> and remediation decision you need is inlined below. **Fail closed:** if any Codebase Anchor,
> module name, config key, or architectural relationship does not match live code, stop that
> slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest
> proven seam instead of inventing one. No MVP, "placeholder until capable", "stub for future",
> or "defer to later prompt" language for in-scope hot paths — wire **complete** behavior for
> each Change below. Follow `AGENTS.md` / `CLAUDE.md` for Python style, typing, structlog,
> PersistenceStore authority, lifecycle ownership, and the task completion verification gate.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> Soak forensics and the WSS pricing spike already produced machine-readable artifacts under
> `playground/out/` — consume them; do not re-run broad on-chain scans unless a bounded
> verification gap remains after claim verification.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_14`
- **Task Type:** `implementation` (remediation from completed local soak forensics + WSS exit-pricing spike)
- **Priority:** P0 (local workspace must exit positions and accept operator Force Sell before any further live soak)
- **Authoritative inputs:**
  - This prompt (binding)
  - Consolidated remediation plan (owner-approved 2026-07-24): laptop/local scope; R6/B2 deferred
  - Machine-readable artifacts:
    - `playground/out/pons_soak_forensics/timeline.json`
    - `playground/out/pons_soak_forensics/onchain_audit.json`
    - `playground/out/pons_soak_forensics/competitive_scorecard.json`
    - `playground/out/pons_soak_forensics/pnl_summary.json`
    - `playground/out/pons_exit_price_wss_spike/results.json`
    - Spike driver: `playground/tests/pons_exit_price_wss_spike.py`
    - Spike driver: `playground/tests/pons_soak_forensics_spike.py`
  - Live modules listed in Codebase Anchors
  - `AGENTS.md` / `CLAUDE.md`
- **Depends on:** `pons_degenscope_port_07` (parity harness + local smoke attempted),
  `pons_degenscope_port_04` (vault trader + gas reserve seam),
  `pons_degenscope_port_05` (exit engine + dump-watch),
  `pons_degenscope_port_06` (isolated runtime),
  `pons_degenscope_port_13` (operator command bus + Telegram callback enqueue),
  `pons_degenscope_port_12` (Pons Telegram keyboards including Force Sell)
- **Parallel track:** none that edits the same trader gas-reserve seam, exit monitor loop, or
  Telegram webhook route without coordinating
- **Finding coverage:** `PONS-SOAK-01` … `PONS-SOAK-10` (Investigation Findings Matrix)
- **Owner Intent / Done-when:**
  - Local Pons soak can restart without repeating the 2026-07-23 failure modes: tracked config
    depth caps and stake sizing match the **immutable** deployed vault spend limits (not 37
    on-chain reverts from config overshoot), sells/dumps/operator exits are not blocked by
    buy-oriented gas reserve, Telegram Force Sell works after the documented 3-step local webhook
    checklist, exit rows persist `weth_out`/ROI, and exit-engine price delivery uses spike-backed
    `newHeads` WSS + `slot0` with a **2s** HTTP heartbeat fallback when heads are quiet.
  - **After Done-when, run `09_post_task_verification_general.md`.**
- **Allowed production change:**
  - `config/pons/pons.yaml` + `bots/pons-sniper.yaml` — align depth caps and stake sizing to deployed vault (Change 1)
  - `src/degenscope_v2/trading/pons_vault_trader.py` — buy-only gas reserve policy
  - `src/degenscope_v2/trading/pons_strategy.py` — exit monitor driven by price feed events
  - `src/degenscope_v2/trading/pons_exit_price_feed.py` (new) — WSS newHeads + slot0 + heartbeat
  - `src/degenscope_v2/trading/pons_post_fill.py` — wire price feed lifecycle with dump-watch / exit engine
  - `src/degenscope_v2/pons/eth_calls.py` and/or trader — dump receipt WETH decode helper
  - `src/degenscope_v2/pons/repository.py` — callers pass decoded exit economics (no schema change required if columns exist)
  - `src/degenscope_v2/web/routes/telegram.py` — webhook receive observability log
  - `src/degenscope_v2/core/config.py` + `config/pons/pons.yaml` — typed exit price mode + heartbeat keys
  - `scripts/deploy_development.sh`, `scripts/monitor_pons_deploy.sh`, `scripts/_soak_health_check.py` — webhook registration vs ngrok distinction
  - Focused tests under `tests/`
  - Append behavioral entries to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`
- **Out of scope:**
  - Changing buy/fire/unlock/presign timing, buy gas envelope, or tip policy (`04` invariants)
  - Swap-only WSS exit pricing as primary path (spike did not support)
  - Mint/Burn log subscriptions for exit pricing (defer unless v2 spike proves need)
  - **R6 / B2 fill−gate remediation on laptop** — deferred to `pons_degenscope_port_08` when on production host
  - Contabo deploy, production host validation, or treating laptop fill−gate 6–9 as a code defect
  - Re-implementing B7/B8 (`ensure_pons_token_row`, alert FK fixes) if already present in live tree
  - Vault redeploy / contract changes
  - Promoting spike scripts under `playground/tests/` into `src/`

## 2) Objective and Business Context

On **2026-07-23**, a dual-process local soak (`degenscope --serve` + `bots/pons-sniper.yaml`)
ran approximately **22:41–22:55 UTC** on the developer laptop. Forensics reconstructed the session
from `logs/pons-sniper.log`, `logs/degenscope.log`, SQLite `data/degenscope.db`, and a bounded
on-chain audit via PublicNode HTTP. A separate **2026-07-24** spike (`pons_exit_price_wss_spike.py`)
compared exit-engine price delivery paths over a five-minute window on live tokens.

The soak proved the ported lane can fill (four successful snipes after vault limits were aligned)
but **failed operator and exit safety** in ways that are fixable in local code and deploy scripts:

- **37 pre-fix buy reverts** from on-chain `maxWethPerSnipe` drift vs config (B1)
- **98 post-fill `pons_eoa_gas_reserve_insufficient`** events blocking dump_watch and operator sell (B4/B5)
- **Zero Telegram webhook hits** — Force Sell never reached the API (B3; likely missing webhook registration despite ngrok)
- **NULL `weth_out` on exit rows** despite successful dumps (B6)
- **Trailing/organic exits absent** — one dump_watch, zero `pons_exit_organic`, slow 2s HTTP slot0 poll (B9)

Owner direction (2026-07-24):

- Vault spend caps on the deployed contract are **immutable** — align tracked config to on-chain limits once; do **not** add per-startup RPC cap checks
- Gas reserve is a **buy-only** capital guard — sells replenish vault WETH and must not be reserve-gated
- Telegram issue is primarily **local dev setup** (ngrok URL acquired but Bot API webhook not registered)
- fill−gate 6–9 vs C8E2 ≤2 is **expected on laptop** — not in scope for this prompt
- Exit price feed HTTP heartbeat when WSS is quiet defaults to **2s** under `pons.exits` (same cadence as legacy poll, but secondary to newHeads-driven updates)

This prompt implements those remediations in **bounded Changes**, one at a time, anchored to
existing DegenScope patterns.

## 3) Investigation Findings Matrix

Treat as **evidence already collected**. Re-open cited modules and artifacts before coding.

| ID | Finding | Evidence | Artifact / log signal | Production implication |
| --- | --- | --- | --- | --- |
| `PONS-SOAK-01` | Config depth caps overshot immutable vault limits | 37 `pons_buy_reverted` / `ExceedsSnipeCap()` before manual alignment; soak forensics: on-chain cap 0.00018 ETH vs config 0.0011 ETH | `playground/out/pons_soak_forensics/timeline.json`; `onchain_audit.json` | **Fix config once** to match deployed vault; no per-startup RPC cap check |
| `PONS-SOAK-02` | fill−gate 6–9 on four fills; rank #1 same-block | All fills rank #1 in fill block; fill_minus 6–9 vs C8E2 bar ≤2 | `competitive_scorecard.json`; `pons_fill_metrics` events | **Deferred** — laptop RTT; metrics only; do not change fire/unlock timing here |
| `PONS-SOAK-03` | Gas reserve blocked exits after EOA drained | 98 `pons_eoa_gas_reserve_insufficient`; dump_watch + operator sell failures | `timeline.json`; `pons-sniper.log` | Reserve applies to **buys only**; dumps require tx gas only |
| `PONS-SOAK-04` | Telegram Force Sell never reached API | Zero `POST /webhook/telegram` in `degenscope.log`; zero `manual_trade_callbacks`; zero Telegram-originated `pons_operator_commands` | Soak forensics chat + DB query | Local checklist: ngrok + `WEBHOOK_BASE_URL` + `setup_telegram_webhook.py`; add receive log + health checks |
| `PONS-SOAK-05` | Exit ledger missing economics | `pons_trade_outcomes.weth_out` NULL on CLI/operator exits | SQLite forensics; `patch_trade_outcome` accepts but callers omit | Decode WETH from dump receipt; pass ROI fields on all exit paths |
| `PONS-SOAK-06` | Alert FK + import cycle mid-soak | FK errors on alert enqueue before fix | Owner noted fixed via `ensure_pons_token_row` + import cycle fix | Verify present; do not re-implement unless regression found |
| `PONS-SOAK-07` | Exit engine uses 2s HTTP slot0 poll | `PonsExitEngine._monitor_loop` sleeps `poll_interval_s`; `_current_price` → `PonsRpcClient.eth_call` | Live `pons_strategy.py`; config `pons.exits.poll_interval_s: 2.0` | Replace with event-driven pricing per spike |
| `PONS-SOAK-08` | Trailing/ladder exits did not fire in soak | 0 `pons_exit_organic` events; 1 dump_watch; 3 CLI operator sells | `timeline.json` | Downstream of SOAK-03 + SOAK-07; fixed by Changes 2 + 5 |
| `PONS-SOAK-09` | `newHeads` WSS + eth_call beats 2s poll | 7/9 first-seen wins; p50 lag 51–69ms vs 709–3376ms for http_poll_2s | `playground/out/pons_exit_price_wss_spike/results.json` | Production exit price feed uses this path |
| `PONS-SOAK-10` | Swap-only WSS pricing incomplete vs slot0 | Sparse Swap samples; missed oracle slot0 changes | Same spike results | **Defer** Swap-only; do not primary-path |

### Soak session anchors (for traceability — do not re-derive)

- Vault: `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`
- Signing EOA: `0x64B0644a37723Dd17117472e6aa34D48682677a4`
- Four fills documented in `onchain_audit.json` (tokens include `0xec3d982e…`, `0xd32bfd5e…`, `0x16dc3df6…`, `0x8ff4b366…`)
- Net vault WETH PnL and EOA gas burn documented in `pnl_summary.json`

## 4) Spike Reference Matrix

| Deliverable | Spike / forensic module | Machine-readable artifact | Binding verdict |
| --- | --- | --- | --- |
| Soak timeline + counters | `playground/tests/pons_soak_forensics_spike.py` | `playground/out/pons_soak_forensics/timeline.json` | Session phases and error histograms |
| On-chain fill/revert audit | same | `onchain_audit.json`, `pnl_summary.json` | Per-trade forensics; revert root cause B1 |
| Competitive vs C8E2 | same + `pons_metrics.is_contested_success` | `competitive_scorecard.json` | fill−gate gap documented; **not fixed here** |
| Exit price path comparison | `playground/tests/pons_exit_price_wss_spike.py` | `playground/out/pons_exit_price_wss_spike/results.json` | Promote **newHeads + slot0**; defer Swap-only |
| On-chain cap read (one-time, Change 1 only) | `scripts/pons_set_vault_limits.py` read selectors | soak `onchain_audit.json` | Source of truth for config alignment; **not** a recurring runtime check |
| C8E2 contested bar (metrics only) | prompt `07` oracle | `playground/out/pons_parity_spike/c8e2_oracle.json` | Do not treat laptop soak as contested proof |

**Spike rules:** Forensic narrative belongs in completion chat; machine JSON under
`playground/out/` only. Do not import spike modules from production `src/`.

## 5) Codebase Anchors (verify before edit)

Read these modules **in full** on the hot paths you touch before writing code:

- `AGENTS.md` / `CLAUDE.md` — style, verification gate, spikes-first contract
- `src/degenscope_v2/pons/runtime.py` — `run_pons_runtime`, listener/trader startup order, operator consumer
- `src/degenscope_v2/trading/pons_vault_trader.py` — `_ensure_eoa_gas_headroom`, `_fire_signed_tx`, `dump`, buy path context labels
- `scripts/pons_set_vault_limits.py` — on-chain cap **read** selectors (`maxWethPerSnipe`, `maxWethPerBlock`); verify whether `setLimits` is applicable to this deployed vault before relying on deploy write path
- `src/degenscope_v2/trading/pons_strategy.py` — `PonsExitEngine._monitor_loop`, `_current_price`, `_after_dump`, `patch_trade_outcome` enqueue
- `src/degenscope_v2/trading/pons_dump_watch.py` — WSS subscribe pattern for pool/token logs
- `src/degenscope_v2/trading/pons_post_fill.py` — post-fill orchestrator wiring exit engine + dump-watch
- `src/degenscope_v2/monitoring/pons_listener.py` — parallel WSS race lanes (3 provider classes)
- `src/degenscope_v2/core/config.py` — `PonsExitsConfig`, `PonsDepthConfig`, `PonsRpcConfig.listener_wss_race_lanes`
- `config/pons/pons.yaml` — `eoa_gas_reserve_wei`, `exits.poll_interval_s`, exit toggles
- `src/degenscope_v2/pons/rpc_client.py` — `eth_call`, shared HTTP client ownership
- `src/degenscope_v2/pons/eth_calls.py` — `encode_slot0`, `decode_slot0_sqrt_price`, price helpers
- `src/degenscope_v2/pons/repository.py` — `patch_trade_outcome`, `PonsLedgerRepository`
- `src/degenscope_v2/pons/operator_commands.py` — sell consumer → `trader.dump`
- `src/degenscope_v2/web/routes/telegram.py` — shared webhook ingress
- `src/degenscope_v2/telegram/callback_handlers.py` — Pons callback enqueue (prompt `13`)
- `src/degenscope_v2/alerting/pons_message_formatter.py` — ROI/PnL display consumes `weth_out`
- `scripts/setup_telegram_webhook.py`, `scripts/deploy_development.sh`, `scripts/monitor_pons_deploy.sh`, `scripts/_soak_health_check.py`
- `tests/test_pons_vault_trader.py` and any existing Pons exit/operator tests (verify names live)

## 6) Scope Contract

### In Scope (implement in order)

1. **Change 1** — Config vault-cap alignment to immutable deployed vault (B1 / `PONS-SOAK-01`)
2. **Change 2** — Buy-only gas reserve on signed txs (B4/B5 / `PONS-SOAK-03`)
3. **Change 3** — Telegram webhook registration guardrails + receive log (B3 / `PONS-SOAK-04`)
4. **Change 4** — Exit PnL persistence from dump receipts (B6 / `PONS-SOAK-05`)
5. **Change 5** — WSS newHeads exit price feed + heartbeat (B9 / `PONS-SOAK-07`, `PONS-SOAK-09`)
6. **Change 6** — Ops hardening: webhook vs ngrok health, low-EOA warning, discrepancy log (R7–R10)

### Out of Scope

- fill−gate / Contabo / `pons_degenscope_port_08` competitive validation on laptop (`PONS-SOAK-02`)
- Swap-only exit pricing (`PONS-SOAK-10`)
- Buy hot-path timing changes (`04` ownership)
- Second Telegram webhook server (prompt `13` architecture)

## 7) Behavior Contract

Implement **one Change at a time**. After each Change, run targeted tests before proceeding.

### Change 1: Config vault-cap alignment (B1)

- **Current:** `config/pons/pons.yaml` and `bots/pons-sniper.yaml` set `depth.max_weth_per_snipe` / `max_weth_per_block` (and matching `strategy.stake_weth_t*`) above the **immutable** on-chain vault spend caps. The soak burned EOA gas on 37 doomed buys (`ExceedsSnipeCap`) before an operator manually aligned limits; config still overshoots unless corrected.
- **Required (one-time fix, not recurring runtime work):**
  - Read on-chain `maxWethPerSnipe` and `maxWethPerBlock` from the deployed vault at `config.pons.vault.sniper_vault_address` using the same `eth_call` selectors as `scripts/pons_set_vault_limits.py` — **once** during this Change to establish authoritative wei values.
  - Update tracked config so `pons.depth.max_weth_per_snipe`, `max_weth_per_block`, and any dependent stake sizing (`strategy.stake_weth_t1` … `t3` where they must not exceed snipe cap) **match** those on-chain values exactly.
  - Add a concise comment in `config/pons/pons.yaml` documenting that these fields mirror immutable vault constructor limits and must be updated only when deploying a new vault address.
  - Append a discrepancy-log entry recording the aligned wei values and rollback path.
- **Explicitly out of scope for Change 1:** Adding a per-startup vault-cap preflight or `eth_call` cap check in `run_pons_runtime` — owner direction: fix config once; do not pay RPC cost on every process start for an immutable contract surface.
- **Pattern reference:** Config-as-contract for deployed vault posture already used in `config/pons/pons.yaml` depth block comments and `bots/pons-sniper.yaml` overlay; bounded one-time on-chain read pattern in `scripts/pons_set_vault_limits.py` `_read_uint` — reuse read path only, not a new runtime guard.
- **Deploy script note:** If claim verification shows vault caps are constructor-immutable and `setLimits` cannot change them, treat `pons_set_vault_limits.py` write path as non-applicable and document in discrepancy log — do **not** push config values on-chain; align config downward instead.
- **Input contract:** Vault address from config; live RPC read (implementation-time only).
- **Output contract:** Tracked yaml depth + stake fields equal on-chain caps; buys sized from config no longer revert `ExceedsSnipeCap`.
- **Tests:** Config validation or trader sizing test asserting configured snipe cap does not exceed a mocked vault cap constant matching the aligned yaml value — no runtime preflight test required.

### Change 2: Buy-only EOA gas reserve (B4/B5)

- **Current:** `_ensure_eoa_gas_headroom` in `pons_vault_trader.py` gates `_fire_signed_tx` for both buy and dump contexts. Reserve is `config.pons.depth.eoa_gas_reserve_wei` (default 0.00055 ETH) plus estimated tx cost.
- **Required product rule:**
  - **Buys** (`pons_buy` / snipe fire path): retain reserve check — signing EOA must keep reserve + estimated buy gas so future exits remain possible.
  - **Sells/dumps** (`pons_dump` context via `trader.dump`): **do not** require reserve; require only `balance >= estimated_tx_cost` for the dump transaction. Rationale: dumps recover WETH to the vault; blocking dumps when balance is low defeats the reserve’s purpose.
- **Pattern reference:** Context-labeled gas gating already exists via `context=` passed into `_fire_signed_tx` from buy vs dump call sites in `pons_vault_trader.py` — extend policy at that seam rather than a parallel guard.
- **Integration:** All exit paths (`pons_strategy`, `pons_dump_watch`, `pons/operator_commands`) call `trader.dump` — no caller changes required if policy is centralized in trader.
- **Config:** Document buy-only semantics in comment on `eoa_gas_reserve_wei` in `config/pons/pons.yaml`. Do **not** add a separate bypass flag if structural buy-only check suffices.
- **Tests:** EOA balance below reserve but sufficient for dump gas → dump path succeeds; buy path still fails closed.

### Change 3: Telegram Force Sell — local webhook registration gap (B3)

- **Current:** Shared FastAPI `telegram_webhook` route exists; Pons operator callbacks enqueue via prompt `13` architecture. Soak showed **zero** webhook requests — consistent with ngrok running but **Bot API webhook never registered** after URL change.
- **Required local dev contract (document in deploy script output, not only this prompt):**
  1. Start ngrok tunnel to API port
  2. Export `WEBHOOK_BASE_URL` to the HTTPS origin (no path suffix)
  3. Run `poetry run python scripts/setup_telegram_webhook.py` so Telegram targets `{WEBHOOK_BASE_URL}/webhook/telegram`
- **Production code changes:**
  - Add INFO log `telegram_webhook_received` at start of `telegram_webhook` with `update_id` and whether a callback_query is present — no secrets, no full payload.
  - Harden `scripts/deploy_development.sh` to make webhook setup failure visibly blocking (step already exists — improve operator messaging when ngrok URL changes).
  - Extend `scripts/monitor_pons_deploy.sh` and/or `scripts/_soak_health_check.py` to call Telegram `getWebhookInfo` and report **registered URL vs expected** separately from **ngrok process running**.
- **Pattern reference:** Prompt `13` operator bus (`pons_operator_commands` durable queue consumed by isolated runtime); Bags/shared webhook single-ingress model in `web/routes/telegram.py` — Pons callbacks enqueue only in API process, execution stays in sniper process.
- **Out of scope:** Building a second webhook server or changing Force Sell callback prefixes from prompt `12`.
- **Acceptance:** After 3-step checklist, Force Sell on held token creates `pons_operator_commands` row and reaches `trader.dump` (not blocked by Change 2).

### Change 4: Exit PnL persistence (B6)

- **Current:** `PonsLedgerRepository.patch_trade_outcome` supports `weth_out`, `realized_pct`, `roi_pct` via optional `extra`, but exit paths in `pons_strategy._after_dump`, `pons_dump_watch`, and `operator_commands` patch exit reason/hash without economics.
- **Required:** After a confirmed dump receipt, decode WETH proceeds attributable to the vault exit and pass into `patch_trade_outcome` on **every** successful exit path (organic, dump_watch, operator sell, max-hold, bundled partial/full).
- **Pattern reference:** Forensics spike receipt decoding approach in `playground/tests/pons_soak_forensics_spike.py` (if present — verify live); WETH constant and ERC20 log semantics in `pons/constants.py` and `pons/eth_calls.py`; ROI helpers already in `alerting/pons_message_formatter.py` (`compute_pons_roi_pct`, `compute_pons_pnl_eth`).
- **Integration:** Centralize decode in one helper (narrow boundary) consumed by trader or strategy — avoid three divergent decoders.
- **Input contract:** transaction receipt dict from `PonsRpcClient` poll path; vault address; known `weth_in` from fill/outcome row for ROI.
- **Output contract:** SQLite `pons_trade_outcomes.weth_out` populated; Telegram exit alerts show non-null PnL when entry economics exist.

### Change 5: WSS newHeads exit price feed + heartbeat (B9)

- **Current:** `PonsExitEngine._monitor_loop` loops on `asyncio.sleep(poll_interval_s)` then HTTP `eth_call slot0` via shared `PonsRpcClient` (Alchemy-first rotation). Dump-watch uses separate WSS log subscriptions (`pons_dump_watch.py`). Discovery listener uses three parallel WSS race lanes (`PonsListener` + `listener_wss_race_lanes`).
- **Required:** Event-driven exit pricing using spike-backed **`newHeads` WSS + HTTP slot0 per block**, with **HTTP slot0 heartbeat** when no heads arrive (default **2.0s** — typed under `pons.exits`, e.g. `heartbeat_poll_s`; may alias or reuse existing `poll_interval_s` if claim verification shows that is the correct single knob).
- **Pattern reference:**
  - WSS subscribe/connect/reconnect: `pons_dump_watch.py` `_watch_lane` and `monitoring/pons_listener.py` lane loop
  - WSS endpoint selection: `PonsRpcConfig.listener_wss_race_lanes` (use one lane URL for exit feed initially — publicnode-first in development specs)
  - slot0 encode/decode: `pons/eth_calls.py`
  - HTTP client ownership: shared `PonsRpcClient` injected into post-fill orchestrator (same instance as trader)
  - Lifecycle registration: `pons_post_fill.py` / `run_pons_runtime` cleanup pattern alongside dump-watch stop
- **Required behavior:**
  - On fill, start price feed for that token’s pool; push price updates into exit engine evaluation (replace fixed 2s sleep as primary driver)
  - Retain config rollback mode `price_mode: http_poll` using existing `poll_interval_s` behavior
  - On shutdown/fill exit complete, cancel feed tasks without leaking websockets
- **Defer:** Swap log subscriptions as primary price source (`PONS-SOAK-10`).
- **Tests:** Mock WSS head event triggers evaluation; heartbeat path fires when heads absent.
- **Post-implementation:** Re-run `playground/tests/pons_exit_price_wss_spike.py` locally; record results path in completion chat.

### Change 6: Ops hardening (R7–R10)

- **EOA low native balance warning:** When signing EOA balance falls below reserve + one estimated exit tx, emit structured warning (not address-labeled metrics) — optional in runtime or trader heartbeat; do not block sells (Change 2).
- **Deploy monitor:** Optional one-line reminder that depth caps must match deployed vault (config doc, not runtime check); Telegram webhook registered vs ngrok running (Change 3).
- **Discrepancy log:** Append dated entries for aligned vault caps, buy-only reserve, exit `price_mode` default, **2s** heartbeat default, webhook checklist — each with rollback path.
- **Pattern reference:** Existing `scripts/monitor_pons_deploy.sh` process checks; discrepancy append-only style in `03_discrepancy_log.md`.

## 8) Input / Output Contracts

| Seam | Inputs | Outputs |
| --- | --- | --- |
| Vault cap alignment (Change 1 only) | Vault address; one-time RPC read | Updated yaml depth + stake fields matching on-chain caps |
| Buy gas gate | EOA balance; `eoa_gas_reserve_wei`; buy gas estimate | Buy allowed/blocked |
| Dump gas gate | EOA balance; dump gas estimate only | Dump allowed/blocked |
| Telegram webhook | HTTPS update POST | 200 OK; optional `pons_operator_commands` row |
| Exit PnL patch | Receipt; entry `weth_in` | Updated `pons_trade_outcomes` economics |
| Exit price feed | Pool address; WSS URL; RPC slot0 | Async price events to exit engine |

**External dependencies:** Robinhood chain RPC/WSS (Alchemy, Chainstack, PublicNode per `bots/pons-sniper.yaml`); Telegram Bot API for webhook setup/health; SQLite via `PersistenceStore`.

## 9) Implementation Rules

- Implement Changes **1 → 6 in order**; one bounded PR slice per Change preferred.
- Absolute `degenscope_v2.*` imports; Python 3.12; strict mypy; Black/Ruff per `AGENTS.md`.
- Do not change unlock/fire/presign semantics (`04`).
- Do not treat laptop fill−gate as a defect to fix (`08` deferred).
- Consume existing forensics/spike JSON — do not repeat unbounded block scans.
- After all Changes: `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`.
- Run focused pytest suites per Change; full suite not required if disproportionately slow.

## 10) Verification Plan

```bash
# After Change 1 (config alignment — no runtime preflight)
poetry run pytest tests/ -q -k "vault_cap or pons_depth or pons_config"  # adjust to actual test names post claim verification

# After Change 2
poetry run pytest tests/test_pons_vault_trader.py -q

# After Change 3
poetry run pytest tests/ -q -k "telegram_webhook or pons_operator"  # adjust post claim verification

# After Change 4
poetry run pytest tests/ -q -k "patch_trade_outcome or pons_ledger"  # adjust post claim verification

# After Change 5
poetry run pytest tests/ -q -k "exit_price or pons_exit"  # adjust post claim verification
poetry run python playground/tests/pons_exit_price_wss_spike.py --duration 300 --listen-seconds 120 --max-tokens 3

# Gates (mandatory after all src/ changes)
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

**Local smoke (manual, after Changes 1–3 minimum):**

1. `./scripts/deploy_development.sh` with ngrok + webhook setup
2. Confirm `telegram_webhook_received` log on button tap
3. Confirm Force Sell enqueues and dump executes with low EOA above tx gas only

## 11) Acceptance Evidence Contract

Completion chat must include:

1. **Requirement traceability table** — each `PONS-SOAK-*` id → Change → files → tests → gaps
2. **Explicit deferrals** — `PONS-SOAK-02` (fill−gate), `PONS-SOAK-10` (Swap-only), `08` ownership
3. **B7/B8 verification** — confirm `ensure_pons_token_row` + alert FK fixes present; note if unchanged
4. **Spike re-run** — path to post-Change-5 `pons_exit_price_wss_spike` results (if Change 5 shipped)
5. **Mandatory gate results** — mypy/black/ruff commands and outcomes
6. **Discrepancy log** — append-only entries with rollback for buy-only reserve, price_mode, webhook checklist
7. **Cross-cutting verification pass** per `AGENTS.md` task completion gate

## 12) Deliverables

- Production changes for Changes 1–5 (and 6 ops items as scoped)
- Config alignment for vault caps (Change 1) plus focused tests for buy-only reserve, webhook log, exit PnL decode, exit price feed
- Updated `config/pons/pons.yaml` + typed config models for new exit price keys
- Hardened deploy/monitor/health scripts for webhook registration vs ngrok
- Discrepancy log entries in `03_discrepancy_log.md`
- Optional: one-line addition to `00_series_overview.md` Generated File List for prompt `14` (governance)

## 13) Out-of-Scope Guardrails

- Do not "fix" laptop fill−gate by editing fire/unlock timing.
- Do not require C8E2 contested success on local soak acceptance.
- Do not primary-path Swap-only WSS exit pricing.
- Do not add a second Telegram webhook or move signing keys into the API process.
- Do not re-implement prompt `07` parity harness or prompt `08` Contabo validation.

## 14) Mandatory Claim Verification Gate (read before any `src/` write)

Before writing a single line of production code, the coding agent **must**:

1. Re-read this entire prompt and the Investigation Findings Matrix; treat artifacts under `playground/out/pons_soak_forensics/` and `playground/out/pons_exit_price_wss_spike/` as authoritative for soak/spike facts.
2. Grep-verify every module, function, config key, table column, script name, and architectural relationship cited in Sections 5 and 7 against the **live tree same-day**. Prefer reading full hot-path files (`pons_vault_trader.py`, `pons_strategy.py`, `runtime.py`, `operator_commands.py`, `telegram.py`) over trusting line numbers in this prompt.
3. Confirm `scripts/pons_set_vault_limits.py` read selectors and live on-chain cap wei values before editing yaml — align config to chain, not chain to stale config; do **not** add runtime preflight unless claim verification proves vault caps are mutable and config-first is unsafe.
4. Confirm `_ensure_eoa_gas_headroom` call graph: which contexts reach it today for buy vs dump — verify `context=` strings before restructuring policy.
5. Confirm prompt `13` still enqueues operator sells through `pons_operator_commands` consumed in `run_pons_runtime` — Force Sell acceptance depends on this path plus Change 3 webhook registration.
6. Confirm `patch_trade_outcome` column contract in `repository.py` and schema — do not add columns if `weth_out` already exists.
7. Confirm `PonsExitEngine` ownership in `pons_strategy.py` and post-fill wiring in `pons_post_fill.py` before adding `pons_exit_price_feed.py`.
8. Confirm `listener_wss_race_lanes` dev ordering (publicnode, chainstack, alchemy) matches your WSS URL choice for Change 5.
9. Flag **every discrepancy or uncertainty** in completion chat **before** editing. If a claim in this prompt cannot be verified, stop and ask — do not invent replacements.
10. Re-read the Scope Contract after the diff; refuse scope creep into `08`, buy hot-path timing, or Swap-only exit pricing.

This verification layer exists because soak forensics and owner feedback supersede stale assumptions — especially Telegram webhook registration, buy-only gas reserve semantics, and laptop fill−gate deferral.
