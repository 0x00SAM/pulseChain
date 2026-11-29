# TASK TITLE: Telegram Alert, Manual Trade, and Persistence Integrity

## 1) Task Metadata

- Repository: `DegenScope-V2-Production`
- Prompt ID: `production_integrity_remediation_35`
- Task type: Production implementation and regression remediation
- Priority: P0 (operator-noise, callback correctness, durable trade state, and execution safety)
- Target: Current `main`; the live checkout must be checked for source drift before editing.
- Inputs: The current checkout, the findings and evidence below, `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md`, and `Resources/audits/alerts_audit.md`.
- Repository rules: Follow `AGENTS.md`, `pyproject.toml`, `.cursor/rules/project-rules-and-memories.md`, and `Resources-tracked/prompts/prompt_structure.md`. Existing source, configuration, persisted-state, and test contracts take precedence over stale line numbers.
- Authorization boundary: Local implementation and local verification only. Do not deploy, mutate credentials, trade, sign, broadcast, alter production state, or contact an external operator.

## 2) Objective and Business Context

DegenScope historically emitted analytical entry and exit decisions for opportunities that were not actually traded. That behavior was useful while measuring internal intake and exit logic, but it now creates unacceptable Telegram noise for active manual and automated trading. The remediation must distinguish discovery and analytical monitoring from user-facing operational trade notifications without deleting simulation mechanics needed by tests, soaks, and internal analysis.

The same hot paths contain integrity risks beyond exit noise: callback acknowledgement ownership can suppress later rejection feedback; callback timing is not consistently observable across provider, persistence, and reconciliation stages; and the alert-to-position boundary needs explicit durable-state checks.

Implement the smallest cohesive production change set that corrects these behaviors while preserving discovery alerts, confirmed live execution alerts, existing venue routing, signer isolation, SQLite authority, simulation execution mechanics, and no-broadcast safety.

This handoff contains the completed investigation findings. The implementation agent must not repeat the investigation or invent a parallel architecture. It must perform only the source-drift and contract-consistency gate at the end of this prompt before changing code.

## 3) Investigation Findings Matrix

The following findings were established from the live source, configuration, tests, audit documents, and the focused baseline described below. They are implementation inputs, not open questions.

| ID | Established finding | Current source/evidence anchor | Required consequence | Pattern reference |
| --- | --- | --- | --- | --- |
| ALERT-001 | ScopeDex exit tracking is registered while a delivered entry alert is processed, before a trade exists. | `scopedex/worker.py`; `register_gainer_exit_tracking`; `scopedex/gainer_exit_worker.py` | Preserve internal tracking, but do not treat registration or delivery as proof of a position or enqueue a user-facing exit without a real position. | The existing gainer exit worker registration/progress lifecycle, with the position authority from `persistence/store.py`. |
| ALERT-002 | Pump.fun attention exit tracking is registered during attention alert enqueue, before a trade exists. | `pumpfun/worker.py`; `register_attention_exit_tracking`; `pumpfun/attention_exit_worker.py` | Apply the same real-position gate to Pump.fun exit delivery while retaining monitoring state and exit evaluation. | The existing attention exit worker lifecycle and the current Pump.fun alert enqueue path. |
| ALERT-003 | Coordinator `_emit_alert_queued` suppresses a no-position HOLD but still permits simulated and no-position SELL/PANIC_SELL alerts. | `trading/coordinator.py:_emit_alert_queued` | Suppress operational SELL alerts with no eligible real open position; preserve a confirmed live sell alert and do not suppress a sell merely because the position is being closed after execution. | The existing HOLD suppression and confirmed live sell alert path in the coordinator. |
| ALERT-004 | Simulated branches persist simulation trade/position facts and emit operational decision, runner, volume, trade-event, and milestone signals. | `trading/coordinator.py` simulated BUY/SELL branches; `_emit_trade_event`; `telegram/manual_position_milestone_worker.py` | Keep simulation execution and durable facts required by tests/soaks, but suppress simulation-facing operational notifications and telemetry by explicit policy. | The existing `is_simulated` fields and the real execution event/alert ownership in coordinator and persistence. |
| ALERT-005 | Alert worker and router have dedicated paths for trade decisions, trade failures, and fee claims but no complete general family controls. | `alerting/worker.py`; `alerting/alert_router.py`; `core/config.py:AlertsConfig` | Add typed, default-off simulation notification control and explicit family controls for trade decisions, failures, and fee claims at their producer/consumer boundaries. | Existing `AlertsConfig.rules`, `alert_family_modes`, and the worker/router event-specific handlers. |
| ALERT-006 | Pons family checks do not consistently enforce the top-level `config.pons.alerts.enabled` control. | `alerting/pons_enqueue.py:pons_alert_family_enabled`; `core/config.py`; `config/pons/pons.yaml` | Require top-level Pons alert disablement to stop Pons alert enqueueing while preserving per-family switches and creator-exit safety. | Existing Pons per-family enqueue guard and the established launch/trade/exit family configuration. |
| ALERT-007 | Coordinator backfill can execute a sell and then emit another trade decision; the closed-empty path can emit `SELL_ALL` without a real sell. | `trading/coordinator.py` backfill handling and `_handle_no_tokens_to_sell` | Centralize alert ownership, remove duplicate sell notifications, and suppress closed-empty/no-position operational exits while retaining accurate internal state and logs. | The coordinator’s single confirmed live execution alert path and existing no-position HOLD guard. |
| ALERT-008 | The milestone worker can send Telegram messages for simulated open positions because its open-position query is not an explicit real-position query. | `telegram/manual_position_milestone_worker.py`; `persistence/store.py:get_open_positions` | Exclude simulated positions from operational milestone notifications and ensure any new query contract distinguishes simulated, reconciling, and live positions. | Existing position status/lifecycle fields and the manual milestone worker’s direct Telegram send ownership. |
| TG-001 | Callback ACK state already provides a lock, one-successful-ACK intent, and stage timestamps, with a bounded ACK timeout. | `telegram/callback_ack.py:CallbackAckState`; `web/routes/telegram.py` webhook ACK helpers | Retain one ACK owner and make the exactly-once contract explicit across dispatch and timeout fallback, including cancellation and duplicate callback paths. | `CallbackAckState` and `telegram_webhook`’s dispatch/fallback ownership. |
| TG-002 | Accepted manual BUY/SELL actions are acknowledged before provider work, but later `_answer_callback` calls are suppressed by the ACK state; rejection or pending feedback can therefore disappear. | `telegram/callback_handlers.py:_answer_callback`, `dispatch_callback`, `run_operator_manual_buy`, `_handle_manual_sell` | Keep early acknowledgement for accepted work, but deliver every later outcome through a Telegram message or edit. Pre-acceptance invalid/rejected actions must retain direct callback feedback. | Existing `_reply`/message-edit result delivery and the current callback ACK state machine. |
| TG-003 | Callback timing currently does not form one complete trace from webhook receipt through provider, persistence, reconciliation, and final Telegram result. | `web/routes/telegram.py`; `telegram/callback_ack.py`; `telegram/trade_executor.py`; `telegram/manual_trade_reconciler.py` | Record UTC wall-clock timestamps and monotonic durations for each callback stage with redacted, low-cardinality structured fields. | Existing `structlog` conventions and callback stage timestamp fields. |
| TG-004 | Manual Solana success/failure lifecycle persistence spans multiple writes and is not uniformly one idempotent lifecycle transaction. | `telegram/trade_executor.py`; `persistence/store.py:transactional`, `record_position_lifecycle_change`; `persistence/models.py` | Make the accepted provider fact, trade record, position transition, and lifecycle metadata durable atomically where they belong, with replay-safe idempotency and no network await while the SQLite write lock is held. | `PersistenceStore.transactional()` and `record_evm_uniswap_trade_and_position`, the functioning EVM lifecycle transaction. |
| TG-005 | Manual SELL has an in-flight BUY wait, but no-position, reconciliation-pending, and accepted-provider states must remain distinct under callback concurrency and restart. | `telegram/callback_handlers.py:_handle_manual_sell`; `manual_trade_reconciler.py`; store reconciliation queries | Preserve legitimate no-position rejection, wait or report pending reconciliation safely, and prevent duplicate broadcast or duplicate durable transitions. | Existing manual in-flight BUY coordination, `get_manual_trades_requiring_reconciliation`, and `reconcile_manual_trade`. |
| BASELINE-002 | Full-suite collection currently has eight unrelated collection errors involving stale playground fixtures, missing intelligence exports, missing Pons constants, and a Pump conftest helper. | Full `pytest` collection baseline from the investigation | Do not hide or conflate those pre-existing collection errors with this remediation; report them separately unless a direct dependency of this change is proven. | Existing repository test collection and prompt completion evidence rules. |

## 4) Codebase Anchors and Prior Evidence

Use these anchors as the implementation map. They are deliberately grouped by ownership so the change remains within existing architecture.

- Alert production and routing: `scopedex/worker.py`, `scopedex/gainer_exit_worker.py`, `pumpfun/worker.py`, `pumpfun/attention_exit_worker.py`, `trading/coordinator.py`, `alerting/worker.py`, `alerting/alert_router.py`, `alerting/pons_enqueue.py`, `core/config.py`, and `config/config.yaml`/`config/pons/pons.yaml` where the live configuration defines the relevant families.
- Telegram transport and callback ownership: `web/routes/telegram.py`, `telegram/callback_ack.py`, `telegram/callback_handlers.py`, `telegram/trade_executor.py`, `telegram/manual_position_milestone_worker.py`, and the existing manual trade UX tests.
- Durable trade state: `persistence/store.py`, `persistence/sqlite.py`, `persistence/models.py`, `telegram/manual_trade_reconciler.py`, `trading/read_only_rpc.py`, `core/trading_rpc.py`, and `trading/settle.py`.
- Alert and manual-trade integrity anchors: the audit documents above, the current alert producers and consumers, Telegram callback ownership, and the existing durable lifecycle patterns are the implementation map. Use only the current checkout’s live relationships and the functioning analogous components named below.

## 5) Scope Contract

### In scope

- Real-position gating for user-facing ScopeDex and Pump.fun exit alerts.
- Suppression and configuration of simulated operational notifications while retaining simulation mechanics and required internal facts.
- Coordinator duplicate/no-position exit cleanup and family-level alert controls.
- Consistent top-level and per-family Pons alert enablement.
- Exactly-once Telegram callback acknowledgement, post-ACK outcome delivery, and end-to-end callback timing.
- Atomic, idempotent manual Solana trade/position lifecycle persistence and restart-safe reconciliation.

### Out of scope

- Removing discovery, intelligence, analyst, social, catalyst, or other non-operational alerts that are not covered by an explicit family control.
- Removing simulation execution, simulation database facts, or internal analysis needed by tests and soaks.
- Adding new trading venues, changing signer ownership, or expanding this alert and manual-lifecycle remediation into unrelated provider work.
- New provider features, speculative threshold changes, broad database redesign, or a new Redis source of truth.
- Live provider probing that requires production credentials, live signing, live orders, or broadcasts.
- Deployment, production migration, credential rotation, or changes to production runtime state.

## 6) Behavior Contract and Required Changes

### 6.1 Separate monitoring state from real trade alert eligibility

Update ScopeDex and Pump.fun exit workers so their internal registration, polling, progress, and analytical exit evaluation can continue, but user-facing exit enqueueing requires a narrow eligible position: open, non-simulated, and belonging to the relevant trade/strategy scope. A delivered alert, tracking row, historical position, simulated position, or unrelated strategy position is not sufficient. Preserve the worker’s internal cleanup and outcome semantics when an exit is evaluated without an eligible live position.

The gate must not race a confirmed live sell transition. A confirmed execution alert remains deliverable even when the position is about to become closed. A no-position, closed-empty, or simulation-only outcome must not become an operational exit alert.

**Pattern reference:** `PersistenceStore` position status/lifecycle authority plus the existing gainer and attention worker tracking lifecycles; use the coordinator’s confirmed live execution alert ownership for the ordering of a genuine sell notification.

### 6.2 Define alert-family controls and suppress simulation noise

Extend the typed alert configuration with explicit controls for trade-decision notifications, trade-failure notifications, fee-claim notifications, and simulation notifications. Use stable, documented configuration keys and safe defaults consistent with the existing Pydantic configuration and YAML loading path; simulation notifications must remain disabled by default unless deliberately enabled by an operator.

Enforce controls at the producer/consumer boundary that owns each event, not only at the final Telegram transport. Ensure worker polling and router handling cannot reintroduce a disabled family. Preserve existing ScopeDex, Pump.fun, intelligence, social, catalyst, and Pons family controls. Keep real confirmed execution and real failure behavior independently controllable.

For simulation, retain simulated trade execution mechanics and durable facts required by existing tests and soaks, but suppress Telegram-facing operational notifications, operational trade-event telemetry, runner outcomes, opportunity decisions, volume records, and milestone notifications when the new simulation policy is disabled. Do not suppress real failures or real execution facts. Make the simulation discriminator explicit at every affected event path and test both enabled and disabled policy.

**Pattern reference:** `AlertsConfig.rules`, existing `alert_family_modes`, `alerting/worker.py` event polling, `alerting/alert_router.py` handlers, and the coordinator’s existing `is_simulated`/real execution branches.

### 6.3 Repair coordinator and Pons alert ownership

Ensure `_emit_alert_queued` cannot emit a SELL or PANIC_SELL for an absent, simulated-only, or otherwise ineligible position. Preserve the existing no-position HOLD suppression and make sell eligibility use durable real-position state rather than a broad historical or mint-only test. Ensure a confirmed live sell alert is emitted from exactly one owner after the execution fact is known.

Remove or consolidate the backfill duplicate where a sell execution is followed by another coordinator trade decision. Suppress the `SELL_ALL`/closed-empty operational path when no real sell occurred, while retaining safe internal closure and diagnostic state.

Make `pons_alert_family_enabled` honor the top-level Pons `alerts.enabled` switch before evaluating family-specific toggles. Keep family-specific launch, trade, exit, and creator-exit controls intact, and do not weaken creator-exit safety or the existing Pons lane enablement boundaries.

**Pattern reference:** coordinator HOLD suppression and confirmed live sell alert path; Pons’ current per-family enqueue guard; `PersistenceStore.transactional()` for any resulting durable state change.

### 6.4 Make Telegram callback acknowledgement exactly once and outcomes visible

Retain early acknowledgement for an accepted manual action so provider latency does not cause Telegram callback timeout retries. The callback state machine must have one successful ACK owner across normal dispatch and timeout fallback, must tolerate duplicate callback delivery without duplicate work, and must preserve fail-closed authorization, rate-limit, and idempotency behavior.

After the accepted callback has been acknowledged, later provider, persistence, reconciliation, rejection, pending, or failure results must not attempt to replace the ACK. They must be sent as a Telegram message or delivered through an edit using the existing response helpers. A rejection discovered before acceptance may use the callback answer. A no-position rejection, settlement-pending result, provider error, or durable failure discovered after the ACK must always have a visible follow-up outcome.

Record one coherent trace using UTC wall-clock timestamps for correlation and monotonic durations for latency: webhook receipt, dispatch start, callback claim, ACK attempt, ACK completion, external provider start/end, confirmation observation, persistence transaction stages, reconciliation, and final Telegram result. Use structured, redacted, low-cardinality logging; never include secrets, signed payloads, raw authorization data, or unbounded provider responses.

**Pattern reference:** `CallbackAckState`, `telegram_webhook` dispatch/fallback ownership, `_answer_callback`, `_reply`/edit behavior in `callback_handlers.py`, and repository-wide `structlog` conventions.

### 6.5 Make manual Solana lifecycle persistence atomic and restart-safe

Use `PersistenceStore.transactional()` for the multi-statement durable portion of a manual Solana trade lifecycle. The transaction must record the accepted provider fact, idempotency identity, trade row, position row or transition, and lifecycle metadata atomically according to the existing model contract. Do not await RPC, external providers, Telegram, or other network work while the SQLite write lock is held. Preserve the single long-lived `PersistenceStore` ownership and centralized lock retry.

An accepted provider signature or equivalent provider success must not be lost because confirmation metadata, balances, or enrichment arrive later. Persist accepted/provisional state immediately, distinguish pending, degraded, failed, and confirmed states, and make reconciliation updates idempotent. Restarting or replaying the reconciler must converge without duplicate trades, duplicate positions, duplicate broadcasts, or erasing an accepted fact.

Manual SELL must safely coordinate with an in-flight BUY. It must distinguish no eligible position from a position whose settlement is pending, and it must not broadcast a second transaction merely because metadata is delayed or a callback was duplicated. Preserve manual trade UX messages for accepted, pending, failed, and confirmed states.

**Pattern reference:** `PersistenceStore.transactional()`, `record_evm_uniswap_trade_and_position`, `record_position_lifecycle_change`, `get_manual_trades_requiring_reconciliation`, `reconcile_manual_trade`, and `ManualTradeReconciliationManager` startup/replay ownership.

## 7) Spike and Unknowns Contract

No new discovery spike is required for the findings above: the live source, existing audits, prior remediation prompts, configuration, and focused baseline already establish the implementation contract. Do not delay implementation by recomputing settled findings.

If the source-drift gate exposes a genuinely unresolved provider or schema behavior that changes a safety decision, stop that slice and report it as `unknown-needs-spike` with the exact path, contract, and reason. Do not encode a guessed provider response, threshold, timeout, or fallback policy into production.

## 8) Implementation Rules

- Use absolute `degenscope_v2.*` imports, Python 3.12 typing, Pydantic v2 configuration, `SecretStr` at secret boundaries, structured `structlog`, and the existing lifecycle/resource ownership patterns.
- Keep SQLite authoritative. Use `PersistenceStore` and `open_sqlite`; do not add ad hoc database connections or a Redis source of truth.
- Keep transactions short and free of network awaits. Preserve centralized SQLite contention retry and explicit failure propagation.
- Make unknown, stale, unavailable, degraded, pending, failed, simulated, and confirmed states distinct where safety or operator action depends on them.
- Do not log private keys, API keys, tokens, signed transactions, authorization headers, or full provider payloads.
- Do not alter signer isolation, execution-disabled defaults, venue ownership, or the no-broadcast boundary.
- Prefer minimal changes at existing producers, consumers, stores, and lifecycle owners. Do not leave a new producer without a live consumer or create parallel unread state.
- Tests belong in the local `tests/` workspace under the repository’s existing policy. Do not import test or playground code into production.
- Do not change this prompt or prior prompt contracts to conceal a discrepancy. Record discrepancies in the implementation report and, when a behavioral config contract changes, update the applicable discrepancy log with rollback guidance.

## 9) Verification Plan

Run focused tests first and compare them with the established baseline. At minimum, cover:

- Alert production and routing: `tests/test_pons_alert_enqueue.py`, `tests/test_pons_alert_hot_path_guard.py`, `tests/test_alert_worker_idle_lag.py`, `tests/test_trade_decision_alert_keyboard.py`, `tests/test_alert_router_identity.py`, `tests/test_alert_view_model_formatter.py`, `tests/test_scopedex_alert_first_enrich.py`, and `tests/test_pump_alert_formatting.py`, plus new tests for real-position gating, simulated suppression, family controls, duplicate backfill, closed-empty, and milestone exclusion.
- Callback and manual UX: `tests/test_callback_ack_state.py`, `tests/test_manual_trade_telegram_ux.py`, and new tests for exactly-once ACK, timeout fallback, duplicate callbacks, pre-ACK rejection, post-ACK rejection/pending/failure delivery, and stage timing.
- Persistence and reconciliation: `tests/test_manual_trade_reconciler.py`, `tests/test_manual_trade_recovery_store.py`, and new tests for atomic lifecycle writes, rollback, idempotent replay, delayed metadata, restart recovery, in-flight BUY/SELL coordination, and no duplicate broadcast.

Run all required gates through Poetry:

- `poetry run pytest` for the focused suites and the relevant complete local suite where collection permits.
- `poetry run mypy src/`
- `poetry run black src/ --check`
- `poetry run ruff check src/`
- `git diff --check`

If full collection still reports the eight established unrelated errors, record their exact collection output and keep them separate from this remediation’s focused implementation evidence. Do not claim a clean full suite by omitting collection failures.

## 10) Acceptance Evidence Contract

The implementation is acceptable only when evidence demonstrates all of the following:

- Delivered ScopeDex/Pump.fun monitoring entries do not generate user-facing exits without an eligible non-simulated open position, while internal monitoring remains intact.
- Simulated operational notifications are suppressed by default without removing simulation execution mechanics or required internal facts.
- Trade decision, trade failure, fee claim, simulation, existing discovery, and Pons family controls have explicit, tested behavior.
- Pons top-level disablement works and does not bypass family safety controls.
- Coordinator backfill and closed-empty paths do not duplicate or fabricate operational sells.
- Exactly one callback ACK is sent, accepted actions receive early acknowledgement, and every later result is visible through a message or edit.
- Callback stage timestamps and durations cover the complete trace without secret leakage.
- Manual Solana lifecycle facts are atomic and idempotent; accepted provider facts survive delayed metadata and restart; pending/degraded is not reported as failed or confirmed incorrectly.
- Focused tests and source gates provide reproducible local evidence; production readiness, deployment readiness, and live-trading readiness remain explicitly unclaimed.

## 11) Deliverables

Deliver:

1. Minimal production source/config changes implementing Sections 6.1–6.5 and any current, directly evidenced residual defect.
2. Focused regression tests covering every findings-matrix row and every changed contract.
4. A requirement traceability matrix mapping every requirement below to changed paths, tests, and evidence.
5. A discrepancy record listing any source drift, pre-existing failure, skipped gate, or unresolved `unknown-needs-spike` item, with impact and smallest safe follow-up.
6. A residual-risk report separating local test evidence, staging requirements, production readiness, and live-trading readiness.

Do not include secrets, live credentials, signed payloads, production database contents, or unredacted provider responses in artifacts or logs. Do not deploy or broadcast as part of this task.

## 12) Requirement Traceability Matrix

The final implementation report must complete this matrix with exact changed paths, test names, and observed evidence.

| Requirement | Implementation and evidence that must be reported |
| --- | --- |
| R1. Real-position exit gating | ScopeDex/Pump.fun producer and worker paths, durable position predicate, cross-strategy/simulation tests. |
| R2. Simulation-noise suppression | Coordinator event/alert/milestone paths, configuration default, enabled/disabled tests, preserved simulation mechanics. |
| R3. Alert-family controls | `AlertsConfig`, worker/router boundaries, Pons top-level/family behavior, configuration and regression tests. |
| R4. Coordinator sell integrity | `_emit_alert_queued`, backfill, closed-empty, confirmed live sell ownership, duplicate/no-position tests. |
| R5. Callback correctness | ACK state/webhook/handlers, exactly-once and post-ACK Telegram outcome tests, duplicate/rate-limit/ACL evidence. |
| R6. Callback observability | UTC stage timestamps, monotonic durations, redaction and log assertions. |
| R7. Manual persistence | Transaction/store/executor/reconciler paths, rollback/idempotency/restart/delayed-metadata evidence. |
| R8. Verification and safety | Poetry gates, diff check, full-collection residuals, no-broadcast confirmation, discrepancy and residual-risk reports. |

## 13) Mandatory Claim-Verification Gate Before Editing

All investigation claims in this prompt have already been established by the prompt author from the repository’s live source, configuration, tests, audit material, and focused baseline. This is not a request to rediscover or recompute the investigation.

Before writing a single line of implementation code, re-open every pertinent path and symbol named above and confirm that the current checkout still contains the referenced module names, function signatures, configuration keys, schema fields, lifecycle owners, and caller/callee relationships. Confirm whether any listed change is already present and avoid duplicating it. This is a source-drift consistency and safety gate only.

If any discrepancy or uncertainty is found, stop before implementation and report: the prompt claim, the observed current source, the affected requirement, the safety impact, and the smallest contract adjustment needed. Do not guess through a changed name, signature, schema, configuration key, or architectural relationship. Resume implementation only after the discrepancy is resolved within the verified current codebase.
