# TASK TITLE: Pons Operator Overrides — Cross-Process Sell/Hold Command Bus and Webhook Ingress

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not**
> open `External_Projects_to_Reference/` — every callback prefix, ACL rule, and command-bus
> contract you need is inlined below. **Fail closed:** if any Codebase Anchor does not match
> live code, stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest
> proven seam instead of inventing one. No MVP, "placeholder until capable", "stub for
> future", or "defer to later prompt" language — wire **complete** operator control.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_13`
- **Task Type:** `implementation`
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt
  - `AGENTS.md` / `CLAUDE.md`
  - Live Telegram webhook + callback modules (Codebase Anchors)
  - Prompt `12` keyboards (`pons_sell`, `pons_hold` callback data)
  - Prompt `06` isolated process architecture
  - Series Hot-Path Latency Isolation (`00_series_overview.md`)
- **Depends on:** `pons_degenscope_port_12`, `pons_degenscope_port_06`, `pons_degenscope_port_09`
- **Finding coverage:** `PONS-OP-01` … `PONS-OP-05`, `PONS-LAT-01`
- **Owner Intent / Done-when:**
  - Shared FastAPI Telegram webhook remains **single ingress** — isolated Pons process does
    **not** open a second public webhook.
  - Callbacks `pons_sell:{token}` and `pons_hold:{token}` enqueue durable commands consumed by
    Pons runtime → vault `dump()` / hold flag with ACL, cooldown, idempotency.
  - **Sell:** trading-critical FCFS dump; confirmation Telegram **after** broadcast with honest
    execution status (prompt `12`).
  - **Hold:** suppress automated dump-watch/organic exits until cleared or timeout; surface HOLD
    alert; hold takes effect locally without Telegram round-trip.
  - V1 operator actions: **sell + hold only** (no manual ETH buy presets unless later prompt).
  - **After Done-when, run `09_post_task_verification_general.md` before starting `07`.**
- **Allowed production change:**
  - `src/degenscope_v2/telegram/callback_handlers.py` — register `pons_*` handlers (thin: enqueue
    only in webhook process)
  - `src/degenscope_v2/web/routes/telegram.py` — ensure callback routing reaches handlers
  - `src/degenscope_v2/pons/operator_commands.py` (new) — command model, enqueue, consumer
  - `src/degenscope_v2/pons/runtime.py` — command consumer task wired into isolated process
  - `src/degenscope_v2/persistence/schema.sql` — `pons_operator_commands` table (or reuse
    existing command queue table if proven equivalent)
  - `config/pons/operator.yaml` — ACL chat ids, cooldown seconds, hold timeout
  - Focused tests under `tests/`
  - Discrepancy log entry
- **Out of scope:** manual ETH buy keyboard presets; second webhook server; editing vault trader
  FCFS algorithm (`04`).

## 2) Objective and Business Context

The Pons lane runs in an **isolated process** (`06`), but Telegram has **one** webhook endpoint
(Bags pattern). Inline keyboard buttons from prompt `12` must work: operator force-sell and hold
must reach the isolated runtime without coupling the shared API process to vault signing keys.

Architecture:

```mermaid
flowchart LR
  tg[Telegram webhook shared FastAPI]
  enqueue[Persist pons_operator_commands]
  ponsProc[Isolated Pons runtime]
  vault[vault.dump or hold flag]
  alert[Enqueue PONS_EXECUTION alert]
  tg -->|"pons_sell/hold callback"| enqueue
  enqueue --> ponsProc
  ponsProc --> vault
  vault --> alert
```

**Sell is trading-critical** — same urgency class as dump-watch. **Confirmation is secondary** —
enqueue exit/execution alert after dump broadcast is in flight; never await Telegram before
broadcast.

## 3) Investigation Findings Matrix

| ID | Finding | Evidence | Production implication |
| --- | --- | --- | --- |
| `PONS-OP-01` | Isolated process cannot receive Telegram callbacks directly | `06` lifecycle | Cross-process durable command bus required |
| `PONS-OP-02` | Bags uses strategy sell/hold with ACL + idempotency | `callback_handlers.py` | Mirror `_handle_strategy_sell` / `_handle_strategy_hold` patterns |
| `PONS-OP-03` | Webhook must stay thin | thin-route AGENTS.md | Webhook enqueues; Pons consumer executes |
| `PONS-OP-04` | Double-tap callbacks must not double-dump | manual_trade_callbacks idempotency | Idempotency key per callback query id |
| `PONS-OP-05` | Hold must block automated exits | exit engine in `05` | Local hold flag checked before dump-watch/organic fire |
| `PONS-LAT-01` | Webhook must not await vault dump | latency contract | Bounded enqueue; consumer async |

## 4) Codebase Anchors

- `src/degenscope_v2/telegram/callback_handlers.py` — `_handle_strategy_sell`,
  `_handle_strategy_hold`, ACL + idempotency via `store.is_callback_processed` /
  `store.record_manual_callback` (backs **`manual_trade_callbacks` table** — there is no
  `manual_trade_callbacks.py` module)
- `src/degenscope_v2/web/routes/telegram.py` — webhook ingress (`POST /webhook/telegram`);
  ingress ACL via `store.is_telegram_user_allowed(user_id)` before `dispatch_callback`
- `src/degenscope_v2/trading/coordinator.py` — operator sell enqueue pattern (reference only)
- `src/degenscope_v2/persistence/store.py` — durable command persistence
- `src/degenscope_v2/persistence/redis_cache.py` — optional list queue acceleration (fail-open)
- `src/degenscope_v2/pons/runtime.py` — consumer registration point
- `src/degenscope_v2/trading/pons_vault_trader.py` — `dump()` entry point
- `src/degenscope_v2/trading/pons_strategy.py` / dump-watch — hold flag check before auto exit
- Prompt `12` — `enqueue_pons_alert`, execution status messaging, `resolve_pons_duplicate_action`,
  `build_pons_alert_keyboard`, caption vs text limits (`TELEGRAM_CAPTION_LIMIT`)

## 5) Locked Architecture

### 5.1 Single webhook ingress

- Shared FastAPI process owns **`POST /webhook/telegram`** (router prefix `/webhook` — see
  `web/routes/telegram.py`). **Not** `/telegram/webhook`.
- Isolated Pons process **never** binds a public Telegram webhook port.
- Callback handlers for `pons_*` run in webhook process but **only** validate ACL + enqueue command.

### 5.2 Command bus (SQLite authority)

**Table `pons_operator_commands` (minimum columns):**

| Column | Purpose |
| --- | --- |
| `id` | autoincrement PK |
| `command_type` | `sell` \| `hold` \| `clear_hold` |
| `token_address` | target token (checksum normalized) |
| `chain_id` | `4663` |
| `callback_query_id` | Telegram idempotency |
| `operator_chat_id` | ACL audit |
| `payload_json` | optional percent sell, hold timeout override |
| `status` | `pending` \| `processing` \| `completed` \| `failed` |
| `created_at`, `processed_at` | UTC ISO |
| `failure_reason` | nullable text |

**Optional Redis:** `LPUSH` notify on new command — fail-open; SQLite poll remains authority.

### 5.2b Durable hold state — `pons_operator_holds` (schema from prompt `11`)

**Table `pons_operator_holds`** (defined in prompt `11` Change 5b) is the **authoritative** hold
flag — not in-memory-only and not overloaded onto `pons_operator_commands`.

| Column | Purpose |
| --- | --- |
| `(chain_id, token_address)` | unique active hold key |
| `held_by_chat_id` | operator audit |
| `held_at`, `expires_at` | UTC ISO; auto-clear when expired |
| `source_callback_query_id` | idempotency / audit |
| `active` | `1` while automated exits suppressed |

- **`pons_hold` callback:** upsert active row via `PonsLedgerRepository.upsert_pons_operator_hold`.
- **Clear hold:** explicit operator action or timeout → `clear_pons_operator_hold`.
- **Consumer check:** dump-watch + organic/bundled exit engine call
  `is_pons_token_held(token)` before initiating `vault.dump`.

### 5.3 Callback data format (locked — must match prompt `12`)

- `pons_sell:{token_address}` — force full vault dump (V1 full only; partial % is follow-up)
- `pons_hold:{token_address}` — set hold until timeout or operator clear

Parse with strict prefix match; reject malformed token addresses fail-closed.

### 5.4 Prompt ``12`` shipped contracts (do not re-implement)

Prompt ``13`` consumes keyboards already built in prompt ``12`` — register handlers only; do not
fork callback prefixes or URL templates.

| Contract | Live module / constant |
| --- | --- |
| Callback prefixes | ``CALLBACK_PREFIX_PONS_SELL`` / ``CALLBACK_PREFIX_PONS_HOLD`` in ``pons_message_formatter.py`` |
| Keyboard builder | ``build_pons_alert_keyboard(token_address)`` |
| Post-dump alerts | ``enqueue_pons_alert`` in ``pons_enqueue.py`` — never format in webhook |
| Exit dedup key | ``resolve_pons_duplicate_action`` — scopes exit/execution by ``exit_tx`` / ``tx_hash`` / ``event_id`` so ladder partials are not suppressed |
| Photo + caption | ``photo_url`` on LAUNCH/TRADE → ``sendPhoto``; body truncated to ``TELEGRAM_CAPTION_LIMIT`` (1024 Bot API) in ``pons_alert_build.py`` |
| Dry-run UX | Successful simulated dump → ``✅ Executed (simulated)`` banner; failed sim → ``execution_status=failed``, ``failure_reason=dry_run_only`` |
| Honest execution | All dump outcomes enqueue with ``execution_status`` + optional ``failure_reason`` — never silent omit |

## 6) Behavior Contract (Changes 1–7)

### Change 1: Webhook callback registration

- **Required:** In `callback_handlers.py` (or dedicated registrar called from webhook startup):
  - Route `pons_sell:` → `_handle_pons_sell_callback`
  - Route `pons_hold:` → `_handle_pons_hold_callback`
- Handler steps:
  1. Verify operator ACL — reuse **`store.is_telegram_user_allowed(user_id)`** (same gate as
     webhook ingress) **and/or** optional `config.pons.operator.allowed_chat_ids` overlay for
     Pons-only operators
  2. Verify cooldown per token (`pons.operator.sell_cooldown_seconds`, default 30)
  3. Check idempotency via **`store.is_callback_processed(callback_query_id)`** (may also record
     in `manual_trade_callbacks` for audit) before inserting `pons_operator_commands`
  4. Insert `pons_operator_commands` row status=`pending`
  5. Answer callback query immediately ("Sell queued" / "Hold set") — **do not** call vault here
- **Pattern reference:** `_handle_strategy_sell`, `_handle_strategy_hold`.

### Change 2: Pons runtime command consumer

- **Required:** Dedicated asyncio task in `pons/runtime.py`:
  - Poll pending commands (SQLite) on interval or Redis notify + poll
  - Claim row with `status=processing` inside short `transactional()`
  - Dispatch by `command_type`
  - Mark `completed` or `failed` with reason
- Concurrency: single consumer per process (avoid double dump race); bounded queue depth log.
- **Pattern reference:** AlertWorker poll loop; lifecycle `create_task` registration.

### Change 3: Sell execution semantics

- **Required flow:**
  1. Confirm vault holds token balance (on-chain or trader cache) — **do not** query Solana
     `positions` table (Bags pattern does not apply to Pons vault holdings)
  2. Invoke `PonsVaultTrader.dump(token, ...)` with FCFS urgency (same broadcast path as `05`)
  3. Respect `dry_run` — simulate dump, still enqueue honest execution alert
  4. **After** dump broadcast initiated: patch `pons_trade_outcomes`, enqueue `PONS_EXIT_*` /
     `PONS_EXECUTION` via prompt `12` enqueue API with `exit_reason=operator_sell`
  5. Never await Telegram HTTP in dump coroutine
- **Pattern reference:** dump-watch dump path in `pons_dump_watch.py`.

### Change 4: Hold semantics (`pons_operator_holds`)

- **Required:**
  - On `pons_hold` callback: after ACL/idempotency, insert `pons_operator_commands` **and**
    upsert **`pons_operator_holds`** row with `active=1`, `expires_at=now+hold_timeout`.
  - **No** in-memory-only hold map as sole authority — restart must survive via SQLite.
  - While hold active (`is_pons_token_held` true): dump-watch and organic/bundled exit engine
    **skip** automated sells for token.
  - Configurable timeout (`pons.operator.hold_timeout_seconds`, default e.g. 3600); auto-clear
    expired rows on consumer tick + optional maintenance prune.
  - Enqueue `PONS_TRADE` HOLD alert via prompt `12`
  - Clearing hold: timeout, operator `pons_sell`, or future `clear_hold` callback (document V1:
    sell clears hold implicitly)
- Hold flip is **local state** — effective before any Telegram delivery completes.
- **Pattern reference:** strategy hold patterns in Bags callback handlers.

### Change 5: ACL, cooldown, idempotency

- **ACL:** Reject unauthorized chat ids with structured log `pons_operator_acl_denied` — no command
  row inserted.
- **Cooldown:** Reject rapid repeat sell on same token within window — ack "cooldown active".
- **Idempotency:** `store.is_callback_processed` + unique index on `callback_query_id` in
  `pons_operator_commands`; duplicate → safe ack without second dump.
- **Pattern reference:** `callback_handlers.py` + `manual_trade_callbacks` table via store methods.

### Change 6: Failure handling and honest feedback

- Consumer failures (revert, timeout, no position): mark command `failed`, enqueue alert with
  `execution_status=failed` + `failure_reason` — never silent.
- Webhook enqueue failures: log ERROR to `errors.log`, answer callback with generic failure message.
- **Pattern reference:** prompt `12` honest execution contract.

### Change 7: Tests

- Unit: callback parsing, ACL deny, idempotency duplicate, cooldown block
- Integration: enqueue row → consumer calls dump mock → alert enqueued after dump
- Guard: webhook handler does not import `PonsVaultTrader` or sign transactions
- Guard: consumer does not call `telegram_client.send_*` before dump broadcast mock

## 7) Hot-Path Latency Isolation

| Stage | Allowed work | Forbidden |
| --- | --- | --- |
| Webhook handler | ACL, idempotency, SQLite insert, callback answer | vault dump, Telegram send of formatted alert |
| Command consumer | dump broadcast, ledger patch, alert enqueue | await AlertWorker delivery |
| AlertWorker | format + send confirmation | N/A (off hot path) |

Finding `PONS-LAT-01` applies if webhook awaits dump or formatted alert.

## 8) Input / Output Contracts

### Inputs

- Telegram `callback_query` with `data=pons_sell:0x...` or `pons_hold:0x...`
- Operator chat id, message id, callback_query_id

### Outputs

- Durable command row
- Vault dump tx (live) or simulation (dry_run)
- Enqueued execution/exit alert
- Callback answer toast to operator

## 9) Integration and Configuration Considerations

- Signing keys stay in isolated Pons process only — webhook process never loads
  `ROBINHOOD_PRIVATE_KEY`.
- If shared API and Pons process use the **same SQLite file** (default: same `config.yaml`
  `persistence.database_path` + systemd `WorkingDirectory`), command poll uses the shared DB.
  If split DBs are ever used, command table must live in the DB the Pons consumer reads — record
  layout in `03_discrepancy_log.md`. **06 must document the chosen layout.**
- Redis notify is optional acceleration only.
- V1: no manual ETH **buy** presets on keyboard.

## 10) Implementation Rules

1. Thin webhook route — business logic in `operator_commands` service module.
2. Strict typing; structlog: `pons_operator_command_enqueued`, `pons_operator_command_processed`,
   `pons_operator_sell_executed`, `pons_operator_hold_set`, `pons_operator_acl_denied`.
3. Preserve `asyncio.CancelledError` on shutdown — finish or mark in-flight commands failed cleanly.
4. AGENTS.md verification gate.

### Ten hot-path invariants (verbatim)

(Same 10 invariants from series overview.)

## 11) Acceptance Criteria and Verification Plan

### Acceptance criteria

1. Pressing `Force Sell` enqueues command; isolated consumer executes dump without webhook signing.
2. Unauthorized chat id rejected — no command row.
3. Duplicate callback_query_id does not double dump.
4. Hold suppresses automated exit in test harness until timeout/sell.
5. Failed dump produces honest failure alert (mock AlertWorker).
6. Webhook handler completes in bounded time without awaiting dump receipt.

### Verification plan

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/test_pons_operator_callbacks.py tests/test_pons_operator_consumer.py -q
rg -n "PonsVaultTrader|dump\(" src/degenscope_v2/web/routes/telegram.py src/degenscope_v2/telegram/callback_handlers.py | rg -v "enqueue|operator_commands" && echo "REVIEW: dump in webhook" || echo "OK: webhook thin"
rg -n "pons_sell:|pons_hold:" src/degenscope_v2/telegram src/degenscope_v2/pons
```

## 12) Rollback and Deliverables

### Rollback

- `pons.operator.enabled=false` — disables callback registration (buttons become no-ops with log)
- Cooldown=0 and ACL empty list effectively disables operator actions without removing keyboards

Note: disabling Telegram entirely remains forbidden (`06`).

### Deliverables

1. Callback handlers + command table + consumer task.
2. Hold flag integration with dump-watch/exit engine.
3. Tests + discrepancy log entry for prompt `13`.
4. Completion chat + `09` before `07`.

## 13) Mandatory Claim Verification Gate

Before coding:

1. Read live `callback_handlers.py` — confirm registration pattern for strategy sell/hold.
2. Read `web/routes/telegram.py` — confirm webhook update routing.
3. Confirm `pons/runtime.py` exists and supports `create_task` consumer registration.
4. Confirm `PonsVaultTrader.dump` callable from consumer injection point.
5. Confirm prompt `12` enqueue API exists for post-dump alerts.
6. Confirm prompt `12` keyboard callbacks use ``pons_sell:`` / ``pons_hold:`` prefixes (already
   shipped — ``13`` registers handlers only).
7. Resolve shared vs isolated SQLite layout — record in discrepancy log if ambiguous.
8. Flag stale claims before implementing.

Every statement is verifiable against the repository. Unverified assumptions are blockers.
