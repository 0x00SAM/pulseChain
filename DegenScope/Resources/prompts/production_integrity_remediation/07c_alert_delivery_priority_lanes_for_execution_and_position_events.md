# Alert Delivery Priority Lanes for Execution and Position Events

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_07c`
- **Priority:** P0
- **Finding coverage:** SOAK-F04, SOAK-F05
- **Depends on:** `07_local_soak_remediation_overview.md`; recommended after `07a` so exit alerts align with working sell path
- **Primary output:** execution-critical Telegram alerts (`TRADE_DECISION` and proposed held-position risk family) delivered without FIFO starvation behind ScopeDex Argus backlog
- **Allowed production change:** `alerting/worker.py`, `alerting/alert_router.py`, persistence consumer cursor patterns, metrics, focused tests

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Trade alert queued but not sent | `token_events` `alert_queued` with `trigger=TRADE_DECISION`, `action=BUY` at `2026-07-02T15:19:30.256Z` for `BbqcCT…` | repo-verified |
| No alerts_sent row for mint | `alerts_sent` count 0 for `BbqcCT…`; operator received no buy Telegram for auto-trade | repo-verified |
| Alert worker cursor lag | `event_consumer_offsets` consumer `alert_worker:alert_queued` at `created_at_cursor=2026-07-02T14:53:02.979Z`, updated `2026-07-02T16:04:12Z` | repo-verified |
| Massive FIFO backlog | 20,207 `alert_queued` events since soak start; queue growth from ScopeDex/Pump Argus fanout | repo-verified |
| Only early SOCIAL_LEAD delivered | 22 `SOCIAL_LEAD_SIGNAL` in `alerts_sent` between 13:53–14:54 UTC; delivery stopped before reference mint launch | repo-verified |
| TRADE_DECISION handler exists | `alert_router.py` formats `TRADE_DECISION` via `format_trade_decision_message`, bypasses score filtering | repo-verified |
| Multi-cursor precedent | `AlertWorker` maintains separate cursors for `alert_queued`, `fee_claimed`, `trade_failed` | repo-verified |
| Priority lane design | Whether to split cursor, poll by trigger, or hybrid dequeue | inferred-needs-spike |

## Objective and Business Context

Operators must receive Telegram notification when the system executes live trades. During soak, the system correctly queued a `TRADE_DECISION` BUY after auto-execution but the alert worker never reached that event because a single FIFO cursor processed thousands of ScopeDex and Pump Argus `alert_queued` events first.

This prompt proposes priority delivery lanes for execution-critical alerts. The design must be verified against existing multi-consumer patterns in the alert worker and must not break idempotency, ordering guarantees needed for deduplication, or SQLite authority.

## Codebase Anchors

- `src/degenscope_v2/alerting/worker.py` — `_run_loop`, `_alert_cursor`, `_fee_cursor`, `_trade_failed_cursor`, retry and dead-letter policy
- `src/degenscope_v2/alerting/alert_router.py` — `process_alert_queued_event`, `TRADE_DECISION` branch, idempotency helpers
- `src/degenscope_v2/alerting/message_formatter.py` — `format_trade_decision_message`
- `src/degenscope_v2/persistence/store.py` — `get_consumer_cursor`, `update_consumer_cursor`, `get_new_events`, `claim_event`, `complete_event`, `fail_event`
- `data/degenscope.db` — `event_consumer_offsets`, `token_events`, `alerts_sent`
- `Tracked_Resources/modern_degenscope_prd.md` — Telegram-first operator surface for execution and risk

## Scope Contract

### In Scope

- Investigate FIFO single-cursor suitability for mixed trigger families in `alert_queued`
- Design and implement priority lane(s) for execution-critical triggers, at minimum `TRADE_DECISION`
- Evaluate whether held-position risk signals (insider dump, panic-sell intent, exit-blocked) need the same lane — coordinate with `07a` and `09b`
- Expose cursor lag / oldest-critical-event age metric for soak artifacts
- Prove `TRADE_DECISION` delivery under simulated or replayed ScopeDex backlog

### Out of Scope

- Fixing SCOPE_ALERT formatter failures (`08b` after `07d` forensics)
- ScopeDex candidate validation (`08a`)
- Changing Telegram transport or destination config
- Removing Argus `alert_queued` emission entirely

### Non-Goals

- Do not drop durable `alert_queued` events from SQLite authority
- Do not bypass `check_idempotency` or `alerts_sent` message hash contract
- Do not starve all Tier-2 alerts permanently — bounded fairness policy may be required

## Behavior Contract

1. **Execution-critical alert priority lane**
   **Current Behavior:** One `alert_worker:alert_queued` cursor processes events in timestamp order; `TRADE_DECISION` waits behind ScopeDex/Pump Argus volume.
   **Required Behavior:** Investigate and implement a priority consumption path so `TRADE_DECISION` (and explicitly documented companion triggers if justified) reaches Telegram within a bounded SLO after `trade_executed`, independent of Tier-2 backlog depth.
   **Input/Output Contract:** Input is `alert_queued` events with trigger metadata; output is Telegram send and `alerts_sent` row for execution alerts while backlog cursor continues for non-critical families.
   **Integration points:** `AlertWorker._run_loop`, consumer offset keys in `event_consumer_offsets`, `process_alert_queued_event`.
   **Pattern reference:** separate `fee_claimed` and `trade_failed` consumer loops in `alerting/worker.py`; `TRADE_DECISION` branch in `alert_router.py`.

2. **Consumer cursor contract extension**
   **Current Behavior:** `event_consumer_offsets` stores per-consumer `created_at_cursor` and `event_id_cursor`.
   **Required Behavior:** If new consumer name(s) are introduced (for example priority execution lane), follow the same cursor claim/complete/fail semantics as existing alert worker consumers.
   **Input/Output Contract:** Input is event batch poll; output is monotonic cursor advance per consumer without duplicate sends or skipped unprocessed critical events.
   **Integration points:** `PersistenceStore.get_consumer_cursor`, `update_consumer_cursor`, `claim_event`, `complete_event`.
   **Pattern reference:** `alert_worker:fee_claimed` and `alert_worker:trade_failed` offset rows observed in soak DB.

3. **Ordering and idempotency under split lanes**
   **Current Behavior:** `TRADE_DECISION` uses composite trigger key including action for deduplication; `check_idempotency` uses `message_hash`.
   **Required Behavior:** Priority lane must preserve existing dedupe semantics for BUY vs SELL and must not double-send on cursor replay.
   **Input/Output Contract:** Input is event payload with trigger and action; output is skip/send decision identical to current router contract.
   **Integration points:** `check_idempotency`, `check_duplicate_alert`, `alerts_sent.message_hash` unique index.
   **Pattern reference:** `alert_router.py` TRADE_DECISION dedupe comments and composite trigger key logic.

4. **Backlog lag observability**
   **Current Behavior:** Cursor lag inferable only by manual DB comparison.
   **Required Behavior:** Emit structured metrics/logs for alert worker lag: per-consumer cursor timestamp, oldest unprocessed event age by trigger family, sends per minute.
   **Input/Output Contract:** Input is worker poll cycle; output is low-cardinality lag fields suitable for soak artifact export.
   **Integration points:** structlog events in worker; optional health endpoint if existing pattern supports it.
   **Pattern reference:** `AGENTS.md` structured logging conventions; coordinator `coordinator_safety_poll` operational logging style.

5. **Fairness policy for non-critical backlog**
   **Current Behavior:** Tier-2 Argus alerts enqueue faster than worker drains.
   **Required Behavior:** Propose bounded fairness so priority lane does not permanently freeze main `alert_queued` cursor; document policy (ratio, time slice, or materiality cap tie-in with `08b`).
   **Input/Output Contract:** Input is worker scheduling; output is deterministic progress on both lanes under load test.
   **Integration points:** worker loop scheduling, optional config knobs in effective config.
   **Pattern reference:** Pump calibration `bounded_delivery_alert_cap_per_hour` in `pumpfun/calibration.py` as rate-cap precedent.

## Acceptance Criteria

- Replayed or load-tested scenario: `TRADE_DECISION` delivers while main `alert_queued` backlog remains nonzero
- Soak-style evidence shows cursor lag metric for priority vs main lane
- No duplicate Telegram sends for same trade decision hash
- Existing `SOCIAL_LEAD_SIGNAL` path still delivers for Bags-discovered tokens
- Source gates pass if code changed

## Verification Plan

- poetry run pytest with selectors for alert worker, alert router TRADE_DECISION, consumer cursor behavior
- Synthetic backlog test fixture or replay of soak `token_events` subset (sanitized)
- poetry run mypy src/, poetry run black src/ --check, poetry run ruff check src/

Artifacts under `playground/out/alert_priority_lanes/`:

- priority_lane_design.md
- trade_decision_delivery_under_backlog.md
- cursor_lag_metrics_sample.md
- idempotency_regression.md
- redaction_check.md

## Deliverables

- Priority lane implementation or documented alternative meeting SLO
- Metrics/logs for cursor lag
- Tests and sanitized artifacts
- Sibling scan: worker, alert_router, message_formatter, persistence store event APIs

## Blocking Conditions

- Design would bypass `alerts_sent` persistence or FK constraints
- Design requires Redis as sole alert authority
- Cannot reproduce backlog scenario in test/replay environment — record blocker
- Quality gates fail without documented pre-existing cause

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-F04 | `TRADE_DECISION` for reference mint scenario delivers in replay or equivalent test |
| SOAK-F05 | Delivery rate for execution alerts decoupled from ScopeDex queue depth |

## Mandatory Claim Verification Gate

Re-read `alerting/worker.py` loop structure and confirm how many consumer cursors exist today, how `get_new_events` filters by `event_type`, and whether `TRADE_DECISION` is only carried inside `alert_queued` payloads. Verify `process_alert_queued_event` still handles `TRADE_DECISION` as described. Inspect `event_consumer_offsets` schema and sample rows in `data/degenscope.db`. If priority lane requires new consumer names, confirm no migration conflict. Flag any mismatch between this prompt and live code before implementation.
