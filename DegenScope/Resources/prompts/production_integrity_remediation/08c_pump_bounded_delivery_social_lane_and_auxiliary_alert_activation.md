# Pump Bounded Delivery, Social Lane, and Auxiliary Alert Activation

> **Errata (2026-07-04):** Notes that per-copycat Pump/ScopeDex Telegram remains
> suppressed when `copycat_deprioritized` are **superseded** for wrong (age-only)
> labels by `11_alert_decoupling_and_true_copycat_overview.md` and series
> `11a`–`11h` (D75). Pump bounded-delivery activation matrix in this prompt
> otherwise remains authoritative.

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_08c`
- **Priority:** P1
- **Finding coverage:** SOAK-F09, SOAK-F10, SOAK-F15
- **Depends on:** `07d`, `07_local_soak_remediation_overview.md`; coordinates with `08b` and remediation `02`, `03`
- **Primary output:** documented and verified activation matrix for Pump bounded alerts, fee-claim alerts, and Twitter/social lane; config vs code gaps closed where proven
- **Allowed production change:** pumpfun config gates, social monitor wiring, fee_claimed alert path fixes, focused tests, soak matrix artifacts

## Investigation Findings Matrix

| Finding | Evidence | Status |
|---|---|---|
| Pump listener live | ~6,557 `pumpfun_event_detected` in `logs/components/pumpfun.log`; WSS connected | repo-verified |
| Intelligence shadow mode | `pumpfun.intelligence.shadow_mode` queues Argus `alert_queued` without bounded operator delivery promotion | repo-verified |
| Social lane idle | `logs/components/social.log` ~5 lines; no material Twitter search activity after early soak | repo-verified |
| Fee events persisted | 6 `fee_claimed` token events in soak DB | repo-verified |
| Fee cursor advanced | `alert_worker:fee_claimed` cursor at `2026-07-02T15:28:45.707Z` | repo-verified |
| Fee Telegram not observed | No fee-claim messages reported by operator during soak window | repo-verified |
| Monitor creation error | 1 `monitor_creation_failed` in `logs/errors.log` near auto-buy window | repo-verified |
| Separate fee consumer exists | `AlertWorker` polls `fee_claimed` with distinct cursor and `process_fee_claimed_event` | repo-verified |
| Bounded delivery config | `config/config.yaml` and `config/local_product_gates.yaml` host pumpfun intelligence settings | repo-verified |

## Objective and Business Context

Operators expected diverse alerts beyond Bags `SOCIAL_LEAD_SIGNAL`. Pump.fun direct listening was live, but intelligence remained in shadow mode — observing and enqueueing without bounded Telegram promotion per calibration policy. The social/Twitter lane barely ran. Fee-claim events were persisted and the fee alert consumer cursor moved, yet operators did not report fee Telegram alerts.

This prompt clarifies product boundaries (listener vs shadow vs bounded delivery), verifies auxiliary alert paths, and closes code gaps only where soak evidence and live code review prove activation failure rather than intentional config gating.

## Codebase Anchors

- `src/degenscope_v2/pumpfun/runtime.py` — enrichment runtime lifecycle
- `src/degenscope_v2/pumpfun/worker.py` — shadow gating, `_queue_argus_ravn_response`, `_apply_candidate_decisions`
- `src/degenscope_v2/pumpfun/calibration.py` — bounded delivery promotion policy
- `src/degenscope_v2/pumpfun/listener.py` — direct WSS path (not shadow-gated)
- `config/config.yaml`, `config/local_product_gates.yaml` — `pumpfun.intelligence.enabled`, `shadow_mode`
- `src/degenscope_v2/alerting/worker.py` — `fee_claimed` poll loop
- `src/degenscope_v2/alerting/alert_router.py` — `process_fee_claimed_event`
- `src/degenscope_v2/social/` — Twitter search worker and monitor creation (verify live modules)
- `Resources/prompts/production_integrity_remediation/02_pumpfun_launch_attention_and_manual_trade_closure.md`
- `Resources/prompts/production_integrity_remediation/03_scopesocial_search_and_scopewallet_internal_evidence.md`

## Scope Contract

### In Scope

- Document three Pump layers: direct listener, intelligence shadow, bounded delivery — map each to config keys and expected Telegram outcomes
- Verify fee-claim path from `fee_claimed` event through `process_fee_claimed_event` to Telegram; fix code gap if events processed but not sent
- Investigate `monitor_creation_failed` and social worker idle state; align with remediation `03` outbound search foundation
- Produce soak alert-family matrix: expected vs blocked-by-config vs broken-code
- Document config-only steps to test bounded Pump delivery (`shadow_mode: false`) without auto-trading promotion

### Out of Scope

- Disabling Pump listener
- Promoting ScopeTrade from Pump shadow without calibration evidence
- Full Argus SCOPE_ALERT delivery (`08b`)
- ScopeDex candidate validation (`08a`)
- Remote production deploy

### Non-Goals

- Do not set `shadow_mode: false` in production config in this task without owner-approved soak overlay and calibration checklist
- Do not conflate listener activity with intelligence delivery
- Do not enable trading from Pump attention alerts

## Behavior Contract

1. **Pump layer boundary documentation and enforcement**
   **Current Behavior:** Logs show listener events and shadow intelligence enqueue; operators interpret `shadow_mode: true` as system not running.
   **Required Behavior:** Verify in code and config which subsystems ignore `shadow_mode` (listener) vs which honor it (intelligence worker, bounded delivery). Publish operator-facing matrix in artifact clarifying expected Telegram outcomes per layer.
   **Input/Output Contract:** Input is effective config; output is layer activation table consumed by soak operators.
   **Integration points:** `pumpfun/runtime.py`, `pumpfun/worker.py`, `pumpfun/listener.py`, config overlays.
   **Pattern reference:** `07_local_soak_remediation_overview.md` SOAK-F09; Pump prompt `02` direct vs attention separation.

2. **Bounded delivery enablement contract**
   **Current Behavior:** Shadow mode queues `alert_queued` with `execution_bypass_disabled`; calibration caps exist but bounded delivery not observed in Telegram.
   **Required Behavior:** Investigate calibration gates required to promote `approved_bounded_delivery` and document exact config + evidence prerequisites before `shadow_mode: false` soak test. Implement only if code prevents delivery when config and calibration say delivery is allowed.
   **Input/Output Contract:** Input is calibration report fields and config profile; output is enablement checklist or code fix with tests.
   **Integration points:** `pumpfun/calibration.py`, intelligence worker decision application, alert router, `pumpfun.intelligence.argus_delivery` budgets.
   **Pattern reference:** `14d_pumpfun_shadow_calibration_and_rollout.md` in prompt pack; granular 15-minute `argus_delivery.budgets` (primary gate); `bounded_delivery_alert_cap_per_hour` in calibration settings is legacy fallback reference only.

3. **Fee-claim Telegram path verification**
   **Current Behavior:** `fee_claimed` events exist; fee alert cursor advances; operator did not see fee messages.
   **Required Behavior:** Trace `process_fee_claimed_event` end-to-end; determine if failure is missing destinations, formatter error, dedupe skip, or no qualifying fee events for alert template — fix bounded code issues or document config threshold not met.
   **Input/Output Contract:** Input is `fee_claimed` payload; output is Telegram send or explicit skip reason logged at info level.
   **Integration points:** alert worker fee loop, alert_router fee handler, telegram destinations config.
   **Pattern reference:** separate `alert_worker:fee_claimed` consumer in `alerting/worker.py`; Bags fee monitoring logs in `logs/components/monitoring.log`.

4. **Social lane activation and monitor creation**
   **Current Behavior:** `social.log` nearly empty; `monitor_creation_failed` once during soak.
   **Required Behavior:** Investigate whether Twitter search worker is started, credentialed, and wired to post-buy or launch correlation per `03`. Fix transaction nesting or monitor store errors if proven; otherwise document credential/config blocker.
   **Input/Output Contract:** Input is token scored/discovered events; output is social search request or monitor row with failure reason.
   **Integration points:** social worker modules, persistence `upsert_social_search_request`, TwitterFetcher adapter boundaries.
   **Pattern reference:** remediation `03_scopesocial_search_and_scopewallet_internal_evidence.md`; pumpfun worker search request enqueue side effect.

5. **Soak alert-family matrix deliverable**
   **Current Behavior:** Operator perception: only `SOCIAL_LEAD_SIGNAL`.
   **Required Behavior:** Produce matrix listing each alert family (SOCIAL_LEAD, TRADE_DECISION, SCOPE_ALERT, SCOPE_ANALYZER, fee claim, TWEET_ALERT if applicable, Pump bounded) with columns: enqueued, sent, skipped reason, config gate, code owner prompt.
   **Input/Output Contract:** Input is soak DB queries and logs; output is markdown/json matrix under playground out path.
   **Integration points:** all alert workers and routers.
   **Pattern reference:** `08b` alert_family_counters; `04_local_soak_deploy` artifact expectations.

## Acceptance Criteria

- Pump layer matrix artifact completed and matches live config/code
- Fee-claim path traced with send or documented skip threshold
- Social lane blocker classified: config, credentials, or code — with owner
- Bounded Pump delivery enablement checklist documented
- Source gates pass if code changed

## Verification Plan

- poetry run pytest with selectors for pumpfun worker gating, fee_claimed alert processing, social worker startup
- Inspect effective config for pumpfun intelligence and telegram destinations
- Optional short soak with documented overlay changes (owner-approved, local only)
- poetry run mypy src/, poetry run black src/ --check, poetry run ruff check src/

Artifacts (deliver narrative sections in task completion **chat** per `AGENTS.md`; optional machine-readable JSON under `playground/out/pump_social_fee_alert_matrix/` for automation only — **no markdown forensic bundles on disk**):

- pump_layer_activation_matrix (chat)
- fee_claim_path_trace (chat)
- social_lane_blocker (chat)
- bounded_delivery_enablement_checklist (chat)
- alert_family_matrix.json (optional on disk)
- redaction_check (chat)

## Deliverables

- Activation matrix and any bounded code fixes
- Tests where code changed
- Enablement checklist for bounded Pump soak
- Sibling scan: pumpfun runtime/worker/listener, alerting fee path, social modules, config overlays

## Blocking Conditions

- TwitterFetcher credentials missing — record blocker per `03` without secret values
- Bounded delivery test would enable auto-trading — reject
- Cannot reproduce fee_claimed event in test — use soak DB redacted fixture

## Traceability Map

| Soak finding | Stop condition |
|---|---|
| SOAK-F09 | Pump layers and shadow vs delivery documented; bounded path verified or gated |
| SOAK-F10 | Fee-claim alert path explained and fixed or threshold documented |
| SOAK-F15 | Social/monitor failure classified with owner |

## Scope Signal Remediation Handoff (2026-07-03)

### Already landed outside `08c`

- Pump Argus enqueue registers alert-tracking identities via `upsert_alert_tracking_token()` and suppresses invalid candidates before `alert_queued` append (`pump_scope_alert_enqueue_suppressed`).
- ScopeDex pre-enrich invalid-mint gate (`08a`, `evaluate_scopedex_enrich_candidate`) reduces upstream Argus enqueue noise before Pump/Scope shared alert paths see bad keys.
- Soak taxonomy shows 8,838 Pump Solana rows lacked discovery/token rows before this contract; alert router can now deliver when tracking rows exist.
- Copycat cluster evidence for Pump attention route: 9,260 rows / 41 distinct candidates over ~139 minutes (`playground/out/scope_signal_remediation/copycat_meta_analysis.md`).
- **Granular Argus budgets (2026-07-03):** Pump intelligence enqueue now uses `pumpfun.intelligence.argus_delivery` 15-minute per-lane caps via `resolve_argus_budget()`; direct-flow lane override `pumpfun_direct_flow` (`SCOPE_ALERT=6`, `SCOPE_ANALYZER=2` per 15m). `bounded_delivery_alert_cap_per_hour` remains in calibration artifacts as transitional fallback reference only — tune caps via `argus_delivery.budgets` and `alert_family_counters.by_bucket` metrics, not the scalar alone. Shadow-mode gating of Telegram promotion remains separate from budget enforcement.

### Still owned by `08c`

- _(none — completed 2026-07-03; see **Completed in 08c pass** below)_

### Completed in 08c pass (2026-07-03)

- **Pump layer activation matrix** documented in task completion chat: three layers (direct listener / intelligence shadow / AlertWorker delivery); `shadow_mode=true` **enables** intelligence enqueue; `shadow_mode=false` **disables** runtime — not a Telegram promotion switch.
- **Bounded delivery enablement checklist** documented: keep `shadow_mode=true`, tune `argus_delivery.budgets`, ensure `AlertWorker` + Telegram destinations; calibration `approved_bounded_delivery` remains policy artifact only (not wired to runtime).
- **Architecture decision:** shadow intelligence **may** enqueue Telegram-bound `alert_queued` events; delivery is `AlertWorker`'s job and is **not** shadow-gated. No separate intelligence-only mode added.
- **Fee-claim path (`SOAK-F10`):** traced end-to-end; soak showed 537 `FEE_CLAIM` sends; dominant skips were threshold/missing `amount_sol`. Code fix: removed `token_not_scored` hard-gate; promoted skip logs to `info` with `skip_reason`. Tests: `playground/tests/test_fee_claim_alert_processing.py`.
- **Social lane (`SOAK-F15`):** classified as **runtime/credentials** blocker — 10,089 `social_search_requests` pending with `attempts=0` (worker never claimed); `monitor_creation_failed` is trading monitor path (`TwitterMonitorManager`), not ScopeSocial search. No enqueue bug in Pump worker. Owner: prompt `03` + ops credentials.
- **Pump shadow layer test:** `test_pump_intelligence_disabled_when_shadow_mode_false` in `playground/tests/test_argus_scope_alert_delivery.py`.
- **Alert-family matrix:** `playground/out/pump_social_fee_alert_matrix/alert_family_matrix.json` (machine-readable only; narratives in chat per `AGENTS.md`).
- **Soak tuning of `argus_delivery.budgets` from `by_bucket` utilization** — deferred until owner-approved bounded-delivery overlay soak (handoff to `08b` live proof).
- **`08d` copycat meta-cluster contract (2026-07-03):** landed — Confirm/Exit use `SCOPE_ALERT` + `copycat_meta_cluster_alert` payload. **Historical:** “per-copycat Telegram remains suppressed when `copycat_deprioritized`” is **superseded by `11*`** (owner rules; individuals may fire when entry gates pass). Pump candidates register via `pumpfun/worker.py` → `register_copycat_for_cluster_tracking`. Confirm-lane Argus budget applies via existing `08b` `resolve_argus_budget` in `copycat_meta_worker._enqueue_cluster_alert`.

## Mandatory Claim Verification Gate

Re-read `pumpfun/worker.py` shadow_mode guards on `process_flow_window` and related methods. Confirm `fee_claimed` handler name and event schema in `alert_router.py`. Locate social worker entrypoint in lifecycle manager and verify it is registered in local deploy script. Read `monitor_creation_failed` log context from soak before attributing cause. Do not toggle `shadow_mode` in committed production config without explicit checklist artifact approval.
