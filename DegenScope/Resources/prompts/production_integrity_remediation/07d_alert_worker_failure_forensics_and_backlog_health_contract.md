# Alert Worker Failure Forensics and Backlog Health Contract

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_07d`
- **Priority:** P0
- **Finding coverage:** SOAK-F05, SOAK-F06
- **Depends on:** `07_local_soak_remediation_overview.md`; coordinates with `07c`; precedes `08b` SCOPE_ALERT content fixes
- **Primary output:** diagnosable alert processing failures, backlog health signals, and clarified dead-letter policy impact on downstream delivery
- **Allowed production change:** `alerting/worker.py`, `alerting/alert_router.py` logging boundaries, metrics helpers, focused tests, forensics artifacts

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Dead letters without root cause | 222 `alert_processing_dead_letter` in soak logs; note says max retries reached | repo-verified |
| Retries without exception detail | 444 `alert_processing_failed_will_retry`; worker logs `event_id` and `retries` only | repo-verified |
| Generic exception swallow | `alerting/worker.py` uses broad `except Exception` without structured exception type/message on retry path | repo-verified |
| SCOPE_ALERT likely failure class | Dead letters began during early ScopeDex Argus enqueue burst; formatter/upsert/MarkdownV2 hypothesized | inferred-needs-spike |
| Dead-letter advances cursor | On max retries, worker calls `complete_event` and continues batch — may skip permanently | repo-verified |
| Skipped not discovered volume | 11,031 `alert_queued_skipped_token_not_discovered` in alerting component log | repo-verified |
| Idempotency path exists | `check_idempotency`, `alerts_sent.message_hash`, `check_duplicate_alert` in alert_router | repo-verified |

## Objective and Business Context

Alert diversity cannot be restored until operators and engineers can see why `SCOPE_ALERT` and related triggers fail. Soak produced hundreds of dead letters and thousands of skips while the worker logs lacked exception forensics. This prompt establishes observability and failure taxonomy before content fixes in `08b`.

The proposed work is not to guess the formatter bug and patch blindly. It is to make every retry and dead-letter diagnosable, quantify backlog health, and document how dead-letter cursor advance interacts with priority lanes from `07c`.

## Codebase Anchors

- `src/degenscope_v2/alerting/worker.py` — retry loop, dead-letter branch, cursor update
- `src/degenscope_v2/alerting/alert_router.py` — `process_alert_queued_event`, skip paths, `format_scope_alert_message` invocation
- `src/degenscope_v2/alerting/message_formatter.py` — scope and trade formatters
- `src/degenscope_v2/persistence/store.py` — event claim/complete/fail APIs
- `logs/components/alerting.log`, `logs/errors.log` — soak failure evidence
- `AGENTS.md`, `src/degenscope_v2/shared/logging_config.py` — structured logging and redaction

## Scope Contract

### In Scope

- Add structured exception forensics on alert processing retry and dead-letter paths (type, message, trigger, mint, event_id; no secrets)
- Define backlog health contract: cursor age, oldest queued event by trigger, rates for sent/skipped/retried/dead-lettered
- Investigate dead-letter cursor advance policy and document starvation risk for later events — feed into `07c`
- Capture sanitized failure samples from soak replay or fixtures for top failure classes
- Prepare failure taxonomy artifact for `08b` implementer

### Out of Scope

- Full SCOPE_ALERT formatter fix (owner `08b` unless forensics prove trivial bounded fix)
- Priority lane implementation (`07c`)
- ScopeDex candidate gating (`08a`)
- Telegram transport changes

### Non-Goals

- Do not log full alert payloads or tokens in forensics events
- Do not disable dead-letter advance without analyzing stall risk
- Do not convert all skips into errors — `token_not_discovered` may remain debug-level with counting

## Behavior Contract

1. **Structured failure forensics on retry**
   **Current Behavior:** `alert_processing_failed_will_retry` logs event_id and retry count only.
   **Required Behavior:** On processing failure, log exception class and safe message, trigger family, mint prefix, and stage (format, send, persist) without raw payload secrets.
   **Input/Output Contract:** Input is caught exception during `process_alert_queued_event`; output is structured warning event suitable for aggregation.
   **Integration points:** worker retry branch, alert_router error boundaries.
   **Pattern reference:** `coordinator_loop_error` with `exc_info=true` in trading logs; `AGENTS.md` stable event names with structured fields.

2. **Dead-letter record with diagnosable context**
   **Current Behavior:** `alert_processing_dead_letter` logs event_id and retry count; root exception not visible in soak exports.
   **Required Behavior:** Dead-letter log and optional durable forensics row or artifact entry must include exception class, trigger, and last failure stage so `08b` can target fix without re-soak guessing.
   **Input/Output Contract:** Input is exhausted retry budget; output is dead-letter event plus sanitized forensics snapshot under playground out path.
   **Integration points:** worker max-retry branch, `complete_event` call.
   **Pattern reference:** production integrity remediation verification contract requiring skipped checks with cause; TwitterFetcher DLQ forensics pattern as reference-only concept, not runtime dependency.

3. **Backlog health metrics**
   **Current Behavior:** Operators infer stall from missing Telegram messages only.
   **Required Behavior:** Worker exposes periodic backlog health log or metric: main cursor timestamp, priority cursor if present, count of pending `alert_queued` by trigger family, oldest event age.
   **Input/Output Contract:** Input is DB poll each worker cycle or interval; output is low-cardinality health snapshot exportable to `09b` soak artifact.
   **Integration points:** worker loop, persistence queries on `token_events` and `event_consumer_offsets`.
   **Pattern reference:** `07c` proposed lag metrics; SQLite soak summary artifacts from prompt-pack `30`.

4. **Skip vs fail taxonomy**
   **Current Behavior:** `alert_queued_skipped_token_not_discovered` at debug level; high volume hidden in component log.
   **Required Behavior:** Aggregate skip counters by reason and trigger; distinguish benign skip from processing failure in health contract.
   **Input/Output Contract:** Input is router return with `skipped=True`; output is counted skip reason in worker/router metrics.
   **Integration points:** `process_alert_queued_event` token existence gate, worker result handling.
   **Pattern reference:** `alert_router.py` `check_token_exists` skip path; Bags `SOCIAL_LEAD_SIGNAL` success path where token exists.

5. **Dead-letter policy documentation**
   **Current Behavior:** After max retries, event marked complete and cursor advances past it.
   **Required Behavior:** Document whether this policy is intentional stall prevention, its impact on never-delivered alerts, and whether failed SCOPE_ALERT should move to a quarantine stream instead of silent advance.
   **Input/Output Contract:** Input is failure class policy review; output is written decision in artifact consumed by `08b` and `07c`.
   **Integration points:** worker cursor update, optional future quarantine table.
   **Pattern reference:** worker comment "prevent pipeline stall"; coordinate with priority lane fairness in `07c`.

## Acceptance Criteria

- Reprocessing a known failing soak `alert_queued` event produces exception class in logs
- Backlog health snapshot generated during test or short local run
- Failure taxonomy artifact lists top classes with counts from soak or replay
- No secret values in new log fields
- Source gates pass if code changed

## Verification Plan

- poetry run pytest for worker retry logging and dead-letter behavior
- Replay subset of dead-letter event IDs from soak DB (redacted payloads in chat or JSON fixture)
- poetry run mypy src/, poetry run black src/ --check, poetry run ruff check src/

Forensic artifact bundle (deliver in task completion **chat**, not as markdown under `playground/out/`):

- failure taxonomy (top classes, stages, metrics)
- dead-letter samples (redacted JSON snippet in chat; optional `playground/out/alert_worker_forensics/dead_letter_samples_redacted.json` for replay fixtures only)
- backlog health contract (event names, gauge labels, skip vs fail distinction)
- dead-letter policy decision (cursor advance vs quarantine recommendation)
- redaction check (fields allowed/excluded)

Per `AGENTS.md`, narrative forensic bundles belong in chat; only machine-readable fixtures belong on disk when tests require them.

## Deliverables

- Forensics logging and backlog health contract implementation
- Failure taxonomy for `08b`
- Tests and artifacts
- Sibling scan: worker, alert_router, message_formatter, persistence event APIs

## Blocking Conditions

- Forensics would log secrets or full Markdown payloads
- Cannot access soak DB or logs to validate taxonomy — record blocker
- Quality gates fail without documented cause

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-F06 | Dead-letter events diagnosable by exception class and stage |
| SOAK-F05 | Backlog health contract exportable for soak artifact extension |

## Scope Signal Remediation Handoff (2026-07-03)

### Already landed outside `07d`

- `07c` priority lane, cursor lag metrics, and fairness policy for execution-critical alerts.
- Scope identity skip path now logs at info with reason (`scope_alert_queued_skipped_invalid_identity`) instead of legacy `token_not_discovered` debug skip for Tier-2 payloads.
- Soak taxonomy quantifies skip classes: 8,029 cross-chain legacy-gate rows, 11,686 Solana missing-discovery rows, 40 invalid candidates (`playground/out/scope_signal_remediation/`).

### Landed in `07d` (2026-07-03)

- Structured retry/dead-letter forensics: `alert_processing_failed_will_retry` and `alert_processing_dead_letter` include `exception_type`, `exception_message`, `stage`, `trigger`, `mint_prefix`, `exc_info=True` via `alerting/forensics.py` and `alerting/worker.py`.
- Router stage tagging: `format` / `send` / `persist` on `AlertProcessingError`; skip counters via `alert_worker_skipped_total{trigger,reason}`.
- Backlog health: `alert_worker_backlog_health` info log; gauges `alert_worker_cursor_lag_seconds`, `alert_worker_pending_alert_queued_total`, `alert_worker_oldest_unprocessed_event_age_seconds`; `PersistenceStore.summarize_alert_queued_backlog()`.
- Dead-letter policy: cursor advance unchanged (stall prevention); quarantine deferred to `08b` after dominant failure class confirmed.
- Tests: `playground/tests/test_alert_worker_forensics.py` (6 cases).
- Forensic bundle delivered in chat per `AGENTS.md` (not markdown under `playground/out/`).

### Dominant failure class for `08b` (synthetic + soak contract; live soak DB replay still recommended)

| Stage | Trigger | Hypothesis | Action owner |
| --- | --- | --- | --- |
| `format` | `SCOPE_ALERT` | MarkdownV2 escape / view-model field contract | `08b` |
| `validate` | non-Scope | `token_not_discovered` benign skip (counted, not dead-letter) | `08a` / enqueue contract |
| `validate` | Scope | `scope_alert_queued_skipped_invalid_identity` | `08a` |

### Still owned by `07d`

- None (implementation complete). Live soak DB replay of dead-letter `event_id` rows remains optional evidence for `08b`.

## Mandatory Claim Verification Gate

Re-read `alerting/worker.py` exception handling at the current line numbers, confirm `process_alert_queued_event` return shape and which exceptions propagate vs return skipped results. Inspect a sample dead-letter `event_id` from soak in `token_events` payload and verify trigger values before claiming failure class. If worker loop structure changed (for example priority lane from `07c`), reconcile this prompt with live code first. Do not implement SCOPE_ALERT content fixes until forensics artifact confirms the dominant failure class.
