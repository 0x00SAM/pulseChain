# TASK TITLE: Pons Telegram Alerts, Keyboards, PnL Exits, and Honest Execution Feedback

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not**
> open `External_Projects_to_Reference/` — every message field, URL template, and keyboard
> contract you need is inlined below. **Fail closed:** if any Codebase Anchor or alert family
> seam does not match live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest
> proven seam instead of inventing one. No MVP, "placeholder until capable", "stub for
> future", or "defer to later prompt" language — wire **complete** alert behavior.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_12`
- **Task Type:** `implementation`
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt (binding field contracts)
  - `AGENTS.md` / `CLAUDE.md`
  - Live alerting modules (Codebase Anchors)
  - Prompt `11` ledger APIs for enrichment reads
  - Series Hot-Path Latency Isolation (`00_series_overview.md`)
- **Depends on:** `pons_degenscope_port_11` (ledger reads), `pons_degenscope_port_09` (verifier).
  Consumes enqueue events from `03`–`06`; does **not** re-implement fire/dump.
- **Finding coverage:** `PONS-ALERT-01` … `PONS-ALERT-05`, `PONS-LAT-01`
- **Owner Intent / Done-when:**
  - View models + formatters for discovery, entry fill, exit, and execution confirmation.
  - Inline keyboards: `pons_sell`, `pons_hold`, research links (𝕏, DexScreener, Pons, Explorer,
    GMGN RH).
  - Exit messages include **realized PnL + ROI %** and **honest execution status** (confirmed tx
    **or** failure reason) — never silent omit.
  - **No pool address** in discovery/entry body.
  - **GMGN RH locked:** `https://gmgn.ai/robinhood/token/{token}`.
  - **DexScreener RH locked:** `https://dexscreener.com/robinhood/{token}`.
  - Route to **same** `telegram.destinations` / bot token as Bags/Pump/ScopeDex (no Pons-specific
    bot config).
  - **All sends:** `disable_web_page_preview=True`.
  - Producers call thin `enqueue_pons_alert(...)` only — formatters live in AlertWorker path.
  - **Do not** inherit Bags automated SELL-without-PnL gap.
  - **After Done-when, run `09_post_task_verification_general.md` before starting `13`.**
- **Allowed production change:**
  - `src/degenscope_v2/alerting/pons_alert_models.py` (new view models)
  - `src/degenscope_v2/alerting/message_formatter.py` — Pons formatters (or dedicated
    `pons_message_formatter.py` if separation keeps Bags diff small)
  - `src/degenscope_v2/alerting/venue_links.py` — register venue `pons`
  - `src/degenscope_v2/alerting/alert_router.py` — route `PONS_*` families; preview settings
  - `src/degenscope_v2/pons/alert_enqueue.py` (or `alerting/pons_enqueue.py`) — thin producer API
  - `config/pons/alerts.yaml` — pin policy, alert type toggles (not Telegram master disable)
  - Focused tests under `tests/`
  - Discrepancy log entry
- **Out of scope:** operator callback handling (`13`); Supabase; pool address in body; synchronous
  send from trader/dump-watch.

## 2) Objective and Business Context

Operators need Telegram messages comparable to Bags discovery + Pump creator history, but for
Robinhood EVM Pons launches: token identity, creator, dev buy, our fill, prior launches, first-buyer
soft flags, research links, and **exit PnL**. Bags' automated SELL alerts often omit PnL — Pons
must **not** copy that hole. Every sell path (dump-watch, bundled TP, organic, operator) must show
realized gain/loss when data exists, plus **honest execution feedback** (confirmed or failed).

Alerts are **secondary** to FCFS. The trader and dump-watch enqueue minimal facts; AlertWorker
formats and sends asynchronously. Enrichment sections (prior launches, first buyers) may show
"pending" or omit if ledger joins are not ready — **never** block core identity+tx+execution alert.

**Producer contract (post–CodeRabbit remediation, prompt ``05``):** `enqueue_pons_alert` for
`PONS_CREATOR_EXIT` and `PONS_EXECUTION` is scheduled **only after successful**
`vault.dump` (`DumpResult.success=True`). Failed dumps (e.g. on-chain `SlippageFailed`) do not
enqueue exit/execution alerts — operators learn of failures via structured logs +
`pons_exit_*` retry paths, not false-positive Telegram exits. Formatters must still handle
honest execution feedback when producers enqueue confirmed exits.

## 3) Investigation Findings Matrix

| ID | Finding | Evidence | Production implication |
| --- | --- | --- | --- |
| `PONS-ALERT-01` | Bags+Pump hybrid fields needed | `message_formatter.py`, `pump_alert_models.py` | Hybrid view model: prior launches list + compact counts |
| `PONS-ALERT-02` | Exit must include PnL % | Bags gap on auto SELL; gainer exit + manual sell patterns | Require `realized_pct`, `roi_pct`, ETH Δ on exits |
| `PONS-ALERT-03` | Honest execution status required | Owner intent | Confirmed tx hash **or** failure reason on every sell confirmation |
| `PONS-ALERT-04` | Link previews noisy for CA-heavy alerts | `resolve_alert_link_preview_settings` | `disable_web_page_preview=True` on all Pons sends |
| `PONS-ALERT-05` | GMGN RH URL verified | Owner example token URL | Locked template in keyboards |
| `PONS-ALERT-06` | DexScreener RH URL locked | Owner: `dexscreener.com/robinhood` | `https://dexscreener.com/robinhood/{token}` |
| `PONS-ALERT-07` | Same Telegram bot + destinations | `config/config.yaml` `telegram.*` | No separate Pons bot; route `PONS_*` to existing chats |
| `PONS-LAT-01` | Formatters on hot path = FAIL | AlertWorker pattern | Import guard tests on trader/dump-watch |

## 4) Pattern Reference Matrix (Bags + Pump → Pons)

| Concern | Bags Pattern | Pump Pattern | Pons choice |
| --- | --- | --- | --- |
| Discovery body | `format_alert_message` + prior launches | `format_pump_*` + creator counts | Hybrid: identity + prior list + counts |
| Trade fill | `format_trade_decision_message` | N/A | Entry: ETH in / tokens out; tier/unlock |
| Exit | gainer exit mcap Δ | `GainerExitAlertViewModel` | Gainer shape **+** trade PnL % |
| Creator section | `_format_prior_launches_lines` | compact history state | Reuse Bags lines shape for EVM deeplinks |
| Venue | `bags.fm` | `pump.fun/coin/{mint}` | `ponsfamily.com/launchpad/{token}` |
| Research | DexScreener + GMGN sol | same | DexScreener RH + GMGN RH + Blockscout |
| Keyboard trades | SOL presets | SOL presets | ETH terms + `pons_sell` / `pons_hold` |

## 5) Codebase Anchors

- `src/degenscope_v2/alerting/message_formatter.py` — `format_trade_decision_message`,
  `format_gainer_exit_alert_message`, `format_manual_sell_success_message`,
  `_format_prior_launches_lines`, `_format_creator_info_line`
- `src/degenscope_v2/alerting/pump_alert_models.py` — compact creator history view models
- `src/degenscope_v2/alerting/venue_links.py` — venue URL builders
- `src/degenscope_v2/alerting/alert_router.py` — `resolve_alert_link_preview_settings`, routing
- `src/degenscope_v2/alerting/worker.py` — AlertWorker poll of `alert_queued`
- `src/degenscope_v2/alerting/known_entity_enrichment.py` — known creator enrichment pattern
- `src/degenscope_v2/scopedex/chain_profiles.py` — GMGN/Blockscout templates
- Prompt `11` store methods — `list_pons_creator_launches`, `get_pons_creator_summary`,
  `get_pons_trade_outcome`, first buyers

## 6) Alert Families and Triggers (locked)

| Family | When enqueued | Pin default |
| --- | --- | --- |
| `PONS_LAUNCH` | Listener accepts launch (post dev-buy gate) | no |
| `PONS_TRADE` | BUY fill, HOLD set, dry-run simulated fill | pin first BUY fill per token |
| `PONS_EXIT_TP` / `PONS_EXIT_SL` | Bundled TP or organic trailing exit | no |
| `PONS_CREATOR_EXIT` | dump-watch observes creator sell (optional follow-up) | no |
| `PONS_EXECUTION` | After dump/sell attempt — **confirmed or failed** | no |

Enqueue payload is JSON-serializable minimal facts; AlertWorker hydrates view model from ledger.

## 7) Message Field Contracts

### 7.1 Discovery / entry body (must include)

- Header: `🅿️ PONS LAUNCH 🅿️` or `🟢 PONS BUY 🟢` (fill)
- Token **name** + **symbol**
- **CA** (copyable monospace) — token contract address
- **Creator address** (copyable)
- **No pool address** — omit entirely (not required for operator UX)
- Dev buy size in **ETH** (from `initial_buy_wei`)
- On fill: our buy size (WETH in) / tokens received
- Unlock/restrictions L1 context; tier T1–T3 when classified (`05`)
- **Known creator** section (when ledger data available):
  - Prior launches a/b/c with deeplinks (Pons launchpad + Blockscout)
  - Recorded **creator exit %** on prior launches when known
  - Compact launch count (Pump-style) when list truncated
- **First buyers** summary when available:
  - Top ranks with truncated addresses
  - Soft flag if tip+gasLimit cluster detected (bundle fingerprint)
  - If not ready: omit or single line `"First buyers: pending"` — never block send
- use 'N/A' If no info is available, expected in the early phase before we accoumulate data.
- **Dry-run banner** when `dry_run=true`: `"⚠️ DRY RUN — no broadcast"`
- Footer links (text or keyboard — see §8)

### 7.2 Exit / execution-feedback body (must include)

- Header by reason: `🔴 PONS SELL 🔴`, `🎯 PONS TP 🎯`, `📉 PONS SL 📉 `, `👤 CREATOR DUMP 👤`, etc.
- Token name + symbol + CA
- **Exit reason** (`dump_watch`, `bundled_tp`, `organic`, `operator_sell`, …)
- **Realized PnL** — USD when price available, else ETH Δ; **ROI %** required when computable
- Entry→exit progress (WETH graduation % toward 4.2 WETH) when tracked
- Creator dump **lead** (blocks/seconds) when dump-watch fired
- **Honest execution status (mandatory):**
  - **Confirmed:** `"✅ Executed"` + tx hash (copyable) + explorer link
  - **Failed:** `"❌ Failed"` + reason (`revert`, `timeout`, `broadcast_miss`, `dry_run_only`, …)
  - **Never** omit outcome — prefer success messaging but surface failures honestly
- Same identity block + keyboard as entry

### 7.3 Explicit non-inheritance

- Do **not** ship Bags' pattern of automated SELL alerts without PnL when exit data exists in
  `pons_trade_outcomes`.
- Do **not** claim success without tx receipt when live trading enabled.

## 8) Inline Keyboard Contract

### Row 1 — operator actions (callbacks — handled in `13`)

- `pons_sell:{token_address}` — label `"Force Sell"`
- `pons_hold:{token_address}` — label `"Hold"`

Optional row (V1 if config enabled): partial sell presets in **ETH** terms — not Solana SOL
presets.

### Row 2 — research links (URL buttons)

| Button | URL template (locked) |
| --- | --- |
| 𝕏 Search | `https://x.com/search?q={token_address}` |
| DexScreener | `https://dexscreener.com/robinhood/{token_address}` |
| Pons | `https://www.ponsfamily.com/launchpad/{token_address}` |
| Explorer | `https://robinhoodchain.blockscout.com/address/{token_address}` |
| GMGN | `https://gmgn.ai/robinhood/token/{token_address}` |

Register venue **`pons`** in `venue_links.py` with launchpad template above.

### Link previews

**All** Pons Telegram sends MUST pass `disable_web_page_preview=True` to the send API.
- Extend `resolve_alert_link_preview_settings` so **`PONS_*` triggers always return
  `(True, None)`** regardless of `matching_items` / tweet preview (default path only disables
  preview when `preview_url is None`, which is insufficient if substrate items appear later).
- **Pattern reference:** `alert_router.py` `resolve_alert_link_preview_settings` + send path.

## 9) Behavior Contract (Changes 1–8)

### Change 1: View models (`pons_alert_models.py`)

- **Required frozen dataclasses / Pydantic models:**
  - `PonsLaunchAlertViewModel`
  - `PonsTradeAlertViewModel` (BUY/HOLD)
  - `PonsExitAlertViewModel` (includes PnL + execution status enum)
  - `PonsCreatorExitAlertViewModel` (optional)
- Fields match §7 contracts; `execution_status: confirmed | failed`; `failure_reason` optional str.
- **Pattern reference:** `pump_alert_models.py`, `GainerExitAlertViewModel`.

### Change 2: Formatters

- **Required functions:**
  - `format_pons_launch_alert_message(view) -> str`
  - `format_pons_trade_alert_message(view) -> str`
  - `format_pons_exit_alert_message(view) -> str`
  - `build_pons_alert_keyboard(view) -> InlineKeyboardMarkup` (or equivalent structure)
- Reuse `_format_prior_launches_lines` logic adapted for EVM checksum addresses and Pons/Blockscout
  deeplinks (do not import Solana-specific helpers blindly).
- **Pattern reference:** `message_formatter.py` Bags/Pump formatters.

### Change 3: Thin enqueue producer API

- **Required:** `async def enqueue_pons_alert(store, *, alert_type, payload: dict, ...) -> None`
  - Persists via **`store.append_event(EventPayload(...))`** with `event_type="alert_queued"`
    (same durable queue as Bags/Pump — **not** a separate alerts table).
  - Set `mint=` to the **EVM token address** (legacy column name retained for router compatibility).
  - Set `payload["trigger"]` to the locked family (`PONS_LAUNCH`, `PONS_TRADE`, …) plus
    `chain_id: "robinhood"` (or `4663`) and minimal facts — mirror coordinator `TRADE_DECISION`
    enqueue in `trading/coordinator.py`.
  - Returns quickly; fail-open on queue errors (log to `pons.log` + `errors.log`)
  - **Must not** call formatters or Telegram HTTP
- Called from **runtime ``06``** `on_launch` handler (trader fire + optional
  `enqueue_pons_alert` for `PONS_LAUNCH`) — **not** directly from `PonsListener` (prompt ``03``
  emits via injectable callback only); trader (fill), dump-watch/exit (sell), operator path
  (`13`).
- **Pattern reference:** `EventPayload` + `PersistenceStore.append_event`; Pump worker enqueue in
  `pumpfun/worker.py`.

### Change 4: AlertWorker routing

- **Required:** Add `PONS_ALERT_TRIGGERS` frozenset (mirror `PUMP_ALERT_TRIGGERS` in
  `pumpfun/alert_payload.py`) and extend `process_alert_queued_event` in `alert_router.py` with
  an `elif trigger in PONS_ALERT_TRIGGERS:` branch — do **not** overload `TRADE_DECISION` (Solana
  SOL keyboard + `format_trade_decision_message` path).
- Branch loads ledger enrichment best-effort (prior launches, first buyers, outcome PnL), builds
  view model → format → send with preview disabled.
- Pin first BUY fill per token when config `pons.alerts.pin_first_fill=true` (default true).
- Route sends to **existing** `telegram.destinations` from merged config — same chats as
  Bags/Pump/ScopeDex; **no** Pons-specific destination map or second bot token.
- Enrichment timeout: bounded (e.g. 2s); on timeout send core alert without optional sections.
- Consider adding exit/operator triggers to `EXECUTION_CRITICAL_ALERT_TRIGGERS` in
  `alerting/worker.py` if sell confirmations must not lag behind normal alert backlog.
- **Pattern reference:** `alert_router.py` `PUMP_ALERT_TRIGGERS` branch; `alerting/worker.py`.

### Change 5: Venue links

- Add `pons` to `KeyboardVenueLink` Literal and `_VENUE_DEEPLINKS` in `venue_links.py` with
  launchpad template `https://www.ponsfamily.com/launchpad/{mint}` (parameter name stays `mint`
  for API compatibility — value is EVM token address).
- Wire GMGN via chain profile `gmgn_url_template`:
  `https://gmgn.ai/robinhood/token/{address}` (`scopedex/chain_profiles.py` `render_gmgn_url`).
- DexScreener RH (locked): `https://dexscreener.com/robinhood/{address}` in chain profile
  `terminal_url_template` / keyboard builder — **required** in V1 (not omit-until-verified).
- **Pattern reference:** `venue_links.py`, `chain_profiles.py`.

### Change 6: PnL computation inputs

- On exit alert, read `pons_trade_outcomes` for entry WETH/tokens and patch exit fields.
- Compute `roi_pct = ((weth_out - weth_in) / weth_in) * 100` when `weth_in > 0`.
- USD PnL optional when ETH/USD reference configured (`05` tier config may expose reference).
- **Pattern reference:** `format_manual_sell_success_message`, gainer exit formatter.

### Change 7: Honest execution feedback

- After dump fire, producer enqueues `PONS_EXECUTION` or enriches `PONS_EXIT_*` with:
  - `execution_status=confirmed` + `exit_tx` when receipt observed
  - `execution_status=failed` + `failure_reason` on revert/timeout/miss
- Dry-run: `failure_reason=dry_run_only` or banner only — still explicit, not silent success.
- **Pattern reference:** manual sell success/failure messaging in Bags coordinator callbacks.

### Change 8: Tests + static guards (`PONS-LAT-01`)

- Unit tests: formatter output contains required fields; keyboard callback data prefixes;
  preview flag passed on send (mock telegram client).
- Static/import test: `trading/pons_vault_trader.py` and `trading/pons_dump_watch.py` do **not**
  import `format_pons_*` or `telegram_client.send_*`.
- Test: slow mocked AlertWorker does not change ordering of fire→broadcast in trader test double.

## 10) Hot-Path Latency Isolation

1. Producers: enqueue only.
2. AlertWorker: format + send + optional ledger join.
3. Optional sections may omit; core identity+tx+execution status must not wait unbounded.
4. Finding `PONS-LAT-01` = series FAIL.

## 11) Input / Output Contracts

### Inputs (enqueue payload examples)

```python
# Minimal launch enqueue
{"token": "0x...", "creator": "0x...", "symbol": "FOO", "name": "Foo",
 "initial_buy_wei": 50000000000000000, "restrictions_end_block": 123}

# Minimal exit enqueue
{"token": "0x...", "exit_reason": "dump_watch", "execution_status": "confirmed",
 "exit_tx": "0x...", "weth_out": ..., "weth_in": ...}
```

### Outputs

- Telegram HTML/Markdown message + inline keyboard
- `alert_delivered` structured log (AlertWorker)
- Updated pin state when applicable

## 12) Integration and Configuration Considerations

- Telegram always on for Pons (`06`) — no master disable flag in this prompt.
- `dry_run` affects execution status messaging, not alert delivery.
- Multi-chain: all URLs use `4663` / Robinhood profile — no Solana mint helpers.
- Secrets: bot token via existing Telegram config (`SecretStr`).

## 13) Implementation Rules

1. Double quotes; 88-col Black; strict mypy on new modules.
2. Stable structlog events: `pons_alert_enqueued`, `pons_alert_formatted`, `pons_alert_delivered`,
   `pons_alert_delivery_failed`.
3. Never log full operator chat ids in high-cardinality metric dimensions.
4. AGENTS.md verification gate in completion chat.

### Ten hot-path invariants (verbatim)

(Copy from series overview — same 10 invariants as prompt `11`.)

## 14) Acceptance Criteria and Verification Plan

### Acceptance criteria

1. Discovery message includes name, symbol, CA, creator — **no pool address**.
2. Exit message includes ROI % when outcome row populated.
3. Failed dump shows `❌ Failed` + reason — not empty or fake success.
4. GMGN button URL matches `https://gmgn.ai/robinhood/token/{token}`.
5. All send paths use `disable_web_page_preview=True`.
6. Import guard tests pass (`PONS-LAT-01`).
7. Pin first fill works via AlertWorker config.

### Verification plan

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/test_pons_alert_formatters.py tests/test_pons_alert_enqueue.py tests/test_pons_alert_hot_path_guard.py -q
rg -n "format_pons_|send_message" src/degenscope_v2/trading/pons_vault_trader.py src/degenscope_v2/trading/pons_dump_watch.py && echo "FAIL: formatter on hot path" || echo "OK: hot path clean"
rg -n "gmgn.ai/robinhood/token" config/pons src/degenscope_v2/alerting
rg -n "disable_web_page_preview" src/degenscope_v2/alerting -g '*pons*'
rg -n "TELEGRAM_CAPTION_LIMIT|resolve_pons_duplicate_action" src/degenscope_v2/alerting/pons_*.py
```

## 15) Rollback and Deliverables

### Rollback

- `pons.alerts.enabled` per-family toggles (launch/trade/exit) — **not** a global Telegram off
  switch (forbidden by `06`).
- Formatter version flag if message shape breaking change needed.

### Deliverables

1. View models, formatters, keyboard builder, enqueue API, router wiring.
2. Tests including hot-path import guard.
3. `03_discrepancy_log.md` entry for prompt `12`.
4. Completion chat + `09` before `13`.

## 16) Mandatory Claim Verification Gate

Before coding:

1. Read `message_formatter.py` trade/gainer/manual sell formatters — confirm field names to mirror.
2. Read `alert_router.py` preview settings — confirm how to force preview off.
3. Read `alerting/worker.py` — confirm enqueue/delivery loop.
4. Confirm prompt `11` store methods exist for enrichment reads.
5. Record discrepancies in `03_discrepancy_log.md` before implementing.

Every statement is verifiable against the repository. Unverified assumptions are blockers.

## 17) Post-ship remediation (2026-07-24 — CodeRabbit + caption limits)

Recorded in `03_discrepancy_log.md`; do not revert without owner entry.

1. **Exit dedup:** ``resolve_pons_duplicate_action`` — tx/event-scoped keys for
   ``PONS_EXIT_*`` / ``PONS_EXECUTION``; ``PONS_TRADE`` keyed by ``action``; ``PONS_LAUNCH`` keeps
   mint+trigger window.
2. **Formatter truncate:** ``truncate_telegram_markdown`` / ``_finalize_message`` — newline-aware
   cut + strip dangling MarkdownV2 escapes.
3. **First buyers:** per-row validate/skip; ``first_buyers_pending`` only on fetch-level failure.
4. **Photo captions:** when ``photo_url`` present, re-truncate to ``TELEGRAM_CAPTION_LIMIT`` (1024
   Bot API); text-only alerts keep 4000 soft buffer toward 4096 message limit.
