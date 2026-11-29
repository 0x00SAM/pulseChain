# Soak Operator Visibility, Manual Trade Messaging, and Exit-Block Alerts

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_09b`
- **Priority:** P2
- **Finding coverage:** SOAK-F13, SOAK-F14; extends remediation `04` soak ops
- **Depends on:** `07a`, `07c` recommended; consumes metrics from `07d`, `08b`, `09a`
- **Primary output:** actionable operator Telegram messages for policy blocks and exit-path failures; extended local soak artifact contract
- **Allowed production change:** telegram trade_executor messaging, optional high-priority alert enqueue, soak artifact templates, focused tests

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Opaque manual buy error | Telegram showed `Manual buy blocked by policy: blocked` for mint `2gcALmJ…`; SQLite had `reserve_exhausted` and tradeability degraded codes | repo-verified |
| No exit-failure alert | `BbqcCT…` position wanted panic sell; coordinator errors repeated; no operator Telegram explaining exit blocked | repo-verified |
| Soak artifact gap | Remediation `04` defines deploy/soak artifacts but lacks cursor lag, alert-family counters, exit-block reason fields | repo-verified |
| Priority lane dependency | Exit-block alert should use execution-critical path from `07c` not main Argus backlog | repo-verified |
| Capital policy codes exist | `capital_allocation_decisions.reason_codes_json` and tradeability tables store detailed codes | repo-verified |
| Lifecycle wants panic sell | Position `lifecycle_reason=insider_dump_detected` while still `open_active` during soak | repo-verified |

## Objective and Business Context

Production operators cannot safely run local soak or live trading when Telegram surfaces generic failures and silent exit-path breakage. Manual buy policy enforcement worked during soak but hid `reserve_exhausted` and tradeability reasons. Automated trading entered a position then failed to exit while strategy correctly chose panic sell — without any operator-facing explanation.

This prompt improves operator visibility and extends the soak artifact contract so future regressions are caught before hours of silent failure. It coordinates with but does not duplicate `07a` fix work: even during partial failures, operators must be informed.

## Codebase Anchors

- `src/degenscope_v2/telegram/trade_executor.py` — manual buy/sell error messages to Telegram
- `src/degenscope_v2/trading/capital_policy.py` — capital allocation decisions and reason codes
- `src/degenscope_v2/trading/coordinator.py` — exit signals, panic sell, lifecycle updates
- `src/degenscope_v2/alerting/alert_router.py` — TRADE_DECISION and optional operator alert triggers
- `src/degenscope_v2/alerting/worker.py` — priority lane from `07c`
- `Resources/prompts/production_integrity_remediation/04_local_soak_deploy_and_lifecycle_ops.md`
- `07d` backlog health contract (chat handoff: `alert_worker_backlog_health` event and gauge names) and `08b` alert_family_counters

## Scope Contract

### In Scope

- Surface capital and tradeability reason codes in manual buy Telegram failures (human-readable, no internal jargon-only codes)
- Propose high-priority operator alert when open position has panic-sell intent but sell execution fails (infrastructure error class from `07a`)
- Extend local soak artifact template with: alert worker cursor lag, alert-family counters, open position exit-block reason, Redis timeout count, Bags auth failure count
- Focused tests for message content mapping from policy decisions
- Sanitized operator messaging samples in artifacts

### Out of Scope

- Changing capital reserve thresholds or manual wallet funding
- Fixing semantic runner root cause (`07a`) — this prompt adds visibility even when exit still fails
- Full alert diversity restoration (`08b`)
- Remote production deploy

### Non-Goals

- Do not expose secret values or wallet balances beyond what existing trade messages show
- Do not spam operators on every coordinator retry — dedupe exit-block alerts
- Do not weaken policy blocks to make messages prettier

## Behavior Contract

1. **Manual buy policy message enrichment**
   **Current Behavior:** `trade_executor` raises or returns errors summarized as `blocked by policy: blocked` in Telegram.
   **Required Behavior:** Investigate mapping from `capital_allocation_decisions` and `tradeability_decisions` reason codes to operator-readable Telegram text (for example reserve exhausted, quote stale, impact excessive, position cap).
   **Input/Output Contract:** Input is policy decision objects or exception context at manual buy boundary; output is Telegram message including primary reason code and suggested operator action where safe.
   **Integration points:** `execute_manual_buy`, coordinator `evaluate_buy_policy` if shared, Telegram callback handlers.
   **Pattern reference:** existing `format_trade_decision_message` clarity in `message_formatter.py`; structured reason codes in SQLite soak evidence for manual buy window.

2. **Exit-blocked operator alert**
   **Current Behavior:** Repeated `coordinator_loop_error` / `semantic_uq` without Telegram notification.
   **Required Behavior:** When lifecycle indicates panic sell or exit intent and sell submission fails due to classified infrastructure error, enqueue or send high-priority operator alert with mint, strategy, error class, and pointer to logs — rate-limited dedupe.
   **Input/Output Contract:** Input is failed sell attempt with position context; output is single operator alert per position/error class window.
   **Integration points:** coordinator sell error handler, optional `alert_queued` with execution-critical trigger via `07c` lane.
   **Pattern reference:** `coordinator_panic_sell_triggered` and `coordinator_exit_signal` logs; `TRADE_DECISION` priority delivery pattern from `07c`.

3. **Manual sell context messages**
   **Current Behavior:** `No open position` when buy never succeeded — correct but terse.
   **Required Behavior:** Optionally clarify when sell rejected because no position vs because position on other strategy — only if live code distinguishes these paths without scope creep.
   **Input/Output Contract:** Input is hold/sell callback; output is accurate reason string.
   **Integration points:** telegram trade_executor sell paths, position lookup by strategy.
   **Pattern reference:** `operator_hold_rejected_no_position` logs from soak manual attempts.

4. **Soak artifact contract extension**
   **Current Behavior:** `04` requires 15-minute soak artifacts without cursor lag and alert-family fields.
   **Required Behavior:** Add required fields to soak checklist and template: per-consumer cursor timestamps, alert sent/skipped/dead-letter counts by trigger, count of open positions with exit intent vs exit executed, Redis pop errors, Bags 401 count.
   **Input/Output Contract:** Input is post-soak DB queries and log grep counts; output is filled template delivered in task completion chat (per `AGENTS.md`).
   **Integration points:** deploy script docs, `07d` metrics (`alert_worker_backlog_health`, `runtime_metrics` alert_worker_* counters), `08b` counters, `09a` redis metrics.
   **Pattern reference:** `04_local_soak_deploy_and_lifecycle_ops.md` Required Evidence Format; `07_local_soak_remediation_overview.md` findings matrix.

5. **Deduped operator alert storms**
   **Current Behavior:** Panic sell logged 1,000+ times in soak for one mint.
   **Required Behavior:** Operator alert for exit-block should use idempotency window so repeated loop errors do not flood Telegram.
   **Input/Output Contract:** Input is repeated failure events; output is one alert per dedupe key per time window.
   **Integration points:** alert_router dedupe helpers, message_hash or trigger composite keys.
   **Pattern reference:** `check_duplicate_alert` time window in `alert_router.py`; TRADE_DECISION BUY/SELL composite trigger key.

## Acceptance Criteria

- Manual buy failure test/fixture shows `reserve_exhausted` or equivalent in Telegram text when that code present
- Simulated sell infrastructure failure produces one deduped operator alert on priority lane
- Soak artifact template updated and sample filled from Jul 2 soak data (redacted) in task completion chat
- No secrets in messages or artifacts
- Source gates pass if code changed

## Verification Plan

- poetry run pytest for trade_executor error mapping and optional exit-block alert enqueue
- Manual callback fixture or integration test with mocked policy decisions
- poetry run mypy src/, poetry run black src/ --check, poetry run ruff check src/

Artifacts (narrative sections in task completion **chat** per `AGENTS.md`; optional JSON on disk for automation):

- manual_buy_message_mapping (chat)
- exit_block_alert_proof (chat)
- soak_artifact_template_extended (chat)
- jul02_soak_retrospective_filled_redacted (chat)
- redaction_check (chat)

## Deliverables

- Operator messaging improvements
- Extended soak artifact template synced to `04` prompt reference
- Tests and samples
- Sibling scan: trade_executor, capital_policy, coordinator sell errors, alert_router, worker priority lane

## Blocking Conditions

- `07c` priority lane not available — document interim fallback or block exit-block alert requirement
- Message changes would leak secrets or private keys
- Quality gates fail without documented cause

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-F13 | Manual buy Telegram shows actionable policy reason |
| SOAK-F14 | Exit-block operator alert delivered or documented dependency on `07a`+`07c` |

## Scope Signal Remediation Handoff (2026-07-03)

### Distinct from `08d` copycat meta Exit alerts

- **Copycat meta Exit** (`copycat_meta_exit` sub-trigger) is a **Tier-2 external-action** `SCOPE_ALERT` via `format_copycat_meta_cluster_message` — not a trade-executor or coordinator panic-sell path. Do not conflate with `SOAK-F14` internal position exit-block messaging owned by this prompt.
- **Rich cluster Telegram** landed in `08d`: copyable CAs, per-member mcap trends, cluster snapshot — reuse `_format_scope_identity_block` patterns when extending operator visibility here.
- **Deferred from `08d`:** populate `launchpad_dex` on member blocks; optional Early-lane formatted internal operator digest (today: `copycat_meta_early` event JSON + structlog).

## Mandatory Claim Verification Gate

### `07d` metrics available for soak template extension

| Field | Source |
| --- | --- |
| Per-consumer cursor lag | `alert_worker_cursor_lag_seconds{consumer}` |
| Pending by trigger | `alert_worker_pending_alert_queued_total{consumer,trigger}` |
| Oldest pending age | `alert_worker_oldest_unprocessed_event_age_seconds{consumer,trigger}` |
| Skips | `alert_worker_skipped_total{trigger,reason}` |
| Retries / dead letters | `alert_worker_retries_total`, `alert_worker_dead_letters_total` |
| Periodic snapshot | structured log `alert_worker_backlog_health` |

Re-read `trade_executor.py` manual buy error path and confirm how exceptions map to Telegram replies today. Verify capital and tradeability decision objects available at that boundary. Confirm `07c` consumer names if implementing exit-block alerts. Read `07d` chat handoff for backlog health contract and `04_local_soak_deploy` checklist before extending template. If reason code field names differ from soak SQLite export, update mapping table in chat handoff before coding messages.
