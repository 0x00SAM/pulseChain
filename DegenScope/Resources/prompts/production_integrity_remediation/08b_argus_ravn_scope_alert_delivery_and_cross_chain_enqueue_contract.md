# Argus/RAVN SCOPE_ALERT Delivery and Cross-Chain Enqueue Contract

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_08b`
- **Priority:** P1
- **Finding coverage:** SOAK-F05, SOAK-F08
- **Depends on:** `07c`, `07d`, `08a`, `07_local_soak_remediation_overview.md`; extends `03a` (`PD-ARGUS-RAVN`)
- **Primary output:** bounded, deliverable Argus/RAVN Telegram alerts (`SCOPE_ALERT`, `SCOPE_ANALYZER` where product requires); clarified Tier-2 enqueue contract; alert-family counters
- **Allowed production change:** scopedex/pumpfun alert enqueue, alerting router/formatter, persistence scope reports, rate caps, focused tests

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Argus queue flood | 10,089 `SCOPE_ALERT` and 10,088 `SCOPE_ANALYZER` `alert_queued` events since soak start | repo-verified |
| Zero Argus Telegram delivery | 0 `SCOPE_ALERT` / `SCOPE_ANALYZER` in `alerts_sent`; only `SOCIAL_LEAD_SIGNAL` (22) delivered | repo-verified |
| Token FK skip volume | 11,031 `alert_queued_skipped_token_not_discovered` in alerting component log | repo-verified |
| Dead letters on early Argus events | 222 `alert_processing_dead_letter` starting ~13:41 UTC during ScopeDex burst | repo-verified |
| Forensics prerequisite | Root exception class for SCOPE_ALERT failures not visible until `07d` completes | repo-verified |
| Successful Bags path | `SOCIAL_LEAD_SIGNAL` delivers when mint exists in `tokens` and worker reaches event | repo-verified |
| Pump shadow enqueue | Pump intelligence `shadow_mode` queues Argus payloads with `execution_bypass_disabled` | repo-verified |
| Tier-2 PRD contract | Cross-chain alerts may use external bot links without Solana execution | repo-verified (PRD) |
| Bounded delivery cap | Pump calibration defines `bounded_delivery_alert_cap_per_hour` | repo-verified |

## Objective and Business Context

Modern DegenScope product DNA requires Argus/RAVN-style market movement alerts paired with social evidence, not only Bags `SOCIAL_LEAD_SIGNAL`. Soak proved enqueue and intelligence loops are active but Telegram delivery collapsed: FIFO starvation (`07c`), processing failures (`07d`), and token existence gate mismatches for Tier-2 candidates (`08a`).

This prompt closes the delivery gap under load. It must consume `07d` failure taxonomy before formatter changes, align cross-chain enqueue with PRD Tier-2 semantics, and apply bounded materiality caps so alert diversity is useful rather than a 20K-event noise flood.

## Codebase Anchors

- `Resources/prompts/production_integrity_remediation/03a_argus_ravn_social_market_response_and_alert_latency.md`
- `Tracked_Resources/modern_degenscope_prd.md` — Tier-1 vs Tier-2 alert classes, external bot links
- `src/degenscope_v2/scopedex/worker.py` — requalification, Argus enqueue
- `src/degenscope_v2/pumpfun/worker.py` — `_queue_argus_ravn_response`, shadow decisions
- `src/degenscope_v2/alerting/alert_router.py` — `process_alert_queued_event`, SCOPE_ALERT and SCOPE_ANALYZER branches
- `src/degenscope_v2/alerting/message_formatter.py` — `format_scope_alert_message`
- `src/degenscope_v2/pumpfun/calibration.py` — bounded delivery caps
- `07d` chat handoff — failure taxonomy, dead-letter policy, backlog health contract (see `07d` Scope Signal Remediation Handoff; not markdown under `playground/out/`)
- `data/degenscope.db` — `token_events`, `alerts_sent`

## Scope Contract

### In Scope

- Consume `07d` forensics and fix dominant SCOPE_ALERT failure class(es) with bounded changes
- Resolve enqueue vs delivery contract for Tier-2 candidates (token row required vs alert-only identity per PRD)
- Implement or wire bounded materiality/rate caps for Argus fanout (coordinate with Pump calibration caps)
- Deliver alert-family counters: queued, skipped, retried, dead-lettered, sent by trigger
- Prove at least one non-`SOCIAL_LEAD_SIGNAL` Argus family delivers in bounded local soak OR document explicit config gate with enablement path

### Out of Scope

- Disabling ScopeDex discovery
- Auto-trading on Argus alerts
- Full Twitter search worker build (`03`, `08c`)
- Redis hot-path optimization (`09a`)
- Remote production deploy

### Non-Goals

- Do not bypass `execution_bypass_disabled` or promote shadow Pump trades
- Do not deliver unbounded cross-chain alert firehose
- Do not remove `check_token_exists` without PRD-approved Tier-2 alternate persistence path

## Behavior Contract

1. **Failure-class remediation from forensics**
   **Current Behavior:** SCOPE_ALERT processing fails with retries then dead-letter; exception detail opaque before `07d`.
   **Required Behavior:** Using `07d` taxonomy, fix the verified dominant failure stage (formatter, scope report upsert, MarkdownV2 escaping, missing fields, or DB FK) with focused tests per class.
   **Input/Output Contract:** Input is failing payload fixture; output is successful `telegram_message_sent` and `alerts_sent` row or documented fail-closed with reason.
   **Integration points:** `process_alert_queued_event`, `format_scope_alert_message`, scope report persistence if applicable.
   **Pattern reference:** working `SOCIAL_LEAD_SIGNAL` and `TRADE_DECISION` branches in `alert_router.py`; `07d` dead-letter forensics in structured logs (`stage`, `exception_type`).

2. **Cross-chain enqueue contract**
   **Current Behavior:** ScopeDex/Pump enqueue `alert_queued` with mints lacking `tokens` rows; router skips with `token_not_discovered`.
   **Required Behavior:** Investigate PRD Tier-2 requirement: either (a) register lightweight alert-only token stubs for deliverable cross-chain identities, or (b) defer enqueue until discovery creates token row, or (c) separate Tier-2 delivery path that does not use Bags FK gate — choose one bounded contract and implement consistently with `08a` validation.
   **Input/Output Contract:** Input is validated Tier-2 candidate; output is enqueue only when delivery path can succeed or explicit Tier-2 external-link alert is formatted without invalid FK writes.
   **Integration points:** scopedex worker enqueue, pumpfun worker enqueue, `alert_router` token check, `tokens` table schema.
   **Pattern reference:** `alert_router.py` `check_token_exists`; Bags discovery creating `tokens` before `SOCIAL_LEAD_SIGNAL`; PRD Tier-2 external bot link rendering in scope alert keyboard helpers.

3. **Bounded materiality and rate caps**
   **Current Behavior:** ~20K Argus alerts enqueued in ~2.5h soak with negligible sends.
   **Required Behavior:** Apply bounded caps aligned with Pump calibration and ScopeDex materiality decisions so operator receives high-signal Argus alerts, not raw preset fanout.
   **Input/Output Contract:** Input is candidate materiality decision; output is enqueue allowed/suppressed with reason and per-lane 15-minute cap counters (`platform`, `chain_id`, `route_family`, `trigger`).
   **Integration points:** scopedex requalification `alert_emit_state`, pumpfun calibration settings, `scopedex.argus_delivery` / `pumpfun.intelligence.argus_delivery` config, `alerting/argus_delivery.py`.
   **Pattern reference:** granular `ArgusDeliveryBudgetRule` budgets (default wildcard `SCOPE_ALERT=4`, `SCOPE_ANALYZER=1` per 15m); Pump direct-flow override `SCOPE_ALERT=6`, `SCOPE_ANALYZER=2`; ScopeDex TON override `SCOPE_ALERT=2`, `SCOPE_ANALYZER=1`; legacy `bounded_delivery_alert_cap_per_hour` fallback only when no rule matches.

4. **Light vs heavy alert split delivery**
   **Current Behavior:** Both `SCOPE_ALERT` and `SCOPE_ANALYZER` enqueue at nearly equal volume; neither delivers.
   **Required Behavior:** Verify product contract from `03a`: light alert deliverable under latency budget; heavy update may follow without blocking light path — ensure worker/fairness policy from `07c` respects both families.
   **Input/Output Contract:** Input is Argus plan with light and heavy components; output is delivered light message and optional analyzer follow-up per PRD.
   **Integration points:** Argus plan builders, alert_router trigger branches, message formatters.
   **Pattern reference:** `03a` behavior contract; pumpfun worker light vs heavy `alert_queued` payload shapes.

5. **Alert-family observability**
   **Current Behavior:** Operators see only `SOCIAL_LEAD_SIGNAL` in Telegram during soak.
   **Required Behavior:** Export counters and sample delivered messages per trigger family in soak artifact matrix.
   **Input/Output Contract:** Input is worker/router events; output is alert_family_counters snapshot.
   **Integration points:** `07d` health contract, `09b` soak artifact extension.
   **Pattern reference:** `07d` backlog health metrics; `03a` deliverables matrix for trigger types.

## Acceptance Criteria

- At least one `SCOPE_ALERT` or approved Argus family message delivered in bounded soak/test OR documented config gate with exact enablement steps
- `alert_queued_skipped_token_not_discovered` rate drops for fixable Tier-2 cases per chosen contract
- Dead-letter rate for SCOPE_ALERT drops for fixed failure class
- Alert-family counters artifact produced in task completion chat (JSON table acceptable in chat; optional `playground/out/argus_scope_alert_delivery_soak/alert_family_counters.json` for automation only)
- Source gates pass if code changed

## Verification Plan

- poetry run pytest with selectors for alert_router scope paths, scopedex/pumpfun enqueue, formatter fixtures
- Bounded local soak or replay with ScopeDex presets enabled
- poetry run mypy src/, poetry run black src/ --check, poetry run ruff check src/

Artifacts (deliver narrative sections in task completion **chat** per `AGENTS.md`; optional machine-readable files under `playground/out/argus_scope_alert_delivery_soak/` for tests only):

- failure_class_fixes (chat)
- tier2_enqueue_contract_decision (chat)
- `alert_family_counters.json` (optional on disk for soak automation)
- delivered_alert_samples_redacted (chat)
- bounded_cap_evidence (chat)
- redaction_check (chat)

## Deliverables

- Delivery and enqueue contract implementation
- Counters and tests
- PRD-aligned matrix of delivered vs gated families
- Sibling scan: scopedex worker, pumpfun worker, alert_router, message_formatter, calibration

## Blocking Conditions

- `07d` forensics not complete — block formatter work except instrumentation
- PRD Tier-2 contract ambiguous after code review — record blocker and propose owner decision
- Fix would create execution bypass from Argus alerts
- Quality gates fail without documented cause

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-F08 | Argus family delivery or documented bounded gate |
| SOAK-F05 | Non-SOCIAL_LEAD alert diversity demonstrated or explicitly gated |

## Scope Signal Remediation Handoff (2026-07-03)

### Already landed outside `08b`

- Tier-2 alert-tracking contract: `PersistenceStore.upsert_alert_tracking_token()` writes `token_identities` plus minimal `tokens` rows for Scope/Pump alert FK/idempotency (not discovery proof).
- Scope triggers bypass legacy Solana-only `check_token_exists` in `alert_router.py`; chain-aware identity is resolved from payload and registered before delivery.
- ScopeDex/Pump enqueue paths register valid identities and attach `alert_identity_contract=scope_alert_tracking_v1` context before `alert_queued` append.
- Focused tests: `playground/tests/test_scope_signal_remediation.py` (Tier-2 delivery, zero-address suppression, tracking-token persistence).
- Evidence: `playground/out/scope_signal_remediation/` taxonomy, copycat clusters, market outcome sample, traceability, redaction check.
- **`08a` pre-enrich gate (2026-07-03):** `evaluate_scopedex_enrich_candidate()` in `scopedex/worker.py` skips invalid/wildcard/liquidity mint keys before cache, budget, HTTP enrich, and Argus planning; emits `scopedex_candidate_skipped`, `scopedex_invalid_candidate_total`, and `NO_OP` decision traces. Tests: `playground/tests/test_scopedex_candidate_gating.py`. Enqueue noise from unvalidatable keys should drop materially; formatter/dead-letter and rate-cap work remain here.
- **Granular Argus delivery budgets (2026-07-03, this branch):** Replaced coarse shared hourly cap with 15-minute per-lane budgets keyed by `platform + chain_id + route_family + trigger`. Typed config: `ArgusDeliveryBudgetRule`, `ArgusDeliveryBudgetConfig` in `core/config.py`; seeded under `scopedex.argus_delivery` and `pumpfun.intelligence.argus_delivery` in `config/config.yaml`. Resolver: `resolve_argus_budget()` in `alerting/argus_delivery.py` with separate `SCOPE_ALERT` / `SCOPE_ANALYZER` slots, light-first enqueue in workers, legacy `bounded_delivery_alert_cap_per_hour` transitional fallback with structured `argus_budget_legacy_hourly_fallback` warning when no rule matches. Metrics: `route_platform` on queued/sent payloads; suppression labels include `platform`, `chain_id`, `route_family`, `trigger`, `window_seconds`. Counters: `alert_family_counters.py` `by_bucket` rollups with cap/utilization. Duplicate window: `alerts.scope_duplicate_window_minutes` (default 15). Tests: `playground/tests/test_argus_scope_alert_delivery.py`.

### Still owned by `08b`

- Bounded soak proof of at least one live `SCOPE_ALERT`/`SCOPE_ANALYZER` Telegram delivery under granular budgets (router replay test exists; operator-facing soak sample still needed).
- Copycat/meta aggregate alert contract — owned by `08d_copycat_meta_cluster_alert_exit_signal_and_outcome_tracking_contract.md` (3-lane Early/Confirm/Exit, link policy, outcome persistence).
- Optional emergency aggregate circuit breaker across all Argus lanes (not implemented; granular per-lane budgets are the normal operator-facing gate).
- `playground/out/argus_scope_alert_delivery_soak/` optional JSON fixtures only; narrative deliverables in chat
- **Post-`08c` soak tuning:** after owner-approved bounded-delivery overlay, tune `pumpfun.intelligence.argus_delivery.budgets` from `by_bucket` utilization metrics (`alert_family_counters.py`).

### Completed with `08c` handoff (2026-07-03)

- **`shadow_mode` semantics clarified:** `shadow_mode=true` enables Pump intelligence enqueue; it does **not** block `AlertWorker` Telegram delivery. Setting `shadow_mode=false` disables the intelligence runtime entirely — not a promotion switch. Enablement checklist in `08c` task completion chat.
- **Fee-claim auxiliary path:** `token_not_scored` hard-gate removed in `process_fee_claimed_event`; skip reasons promoted to info-level structured logs. Soak showed path works (537 sends); threshold was dominant skip. Tests: `playground/tests/test_fee_claim_alert_processing.py`.
- **Alert-family soak matrix:** `playground/out/pump_social_fee_alert_matrix/alert_family_matrix.json` includes Pump bounded lane counts (`route_family LIKE 'pumpfun%'`, ~9,260 enqueued in soak DB).

### Completed in granular-budget pass (no longer blocking `08b` formatter/cap work)

- Consume `07d` chat handoff and fix dominant formatter/persistence failure classes (`upsert_scope_report` `alert_version`, chain-aware MarkdownV2 links).
- Bounded materiality/rate caps for Argus fanout (granular 15-minute budgets; legacy hourly scalar retained as fallback only).
- Full alert-family counters with `by_bucket` dimension preservation for later soak tuning.

## Mandatory Claim Verification Gate

Read `07d` chat handoff and grep structured logs for `alert_processing_dead_letter` / `stage=format` before formatter changes. Re-open `alert_router.py` SCOPE_ALERT processing path and confirm trigger string values in soak `token_events` payloads match handler branches. Verify `format_scope_alert_message` signature and required view model fields. Read PRD Tier-2 sections cited in `03a` before changing `check_token_exists` behavior. If Pump `shadow_mode` blocks bounded delivery, confirm in `pumpfun/runtime.py` and config overlays rather than assuming. Flag discrepancies before merging enqueue and formatter changes.
