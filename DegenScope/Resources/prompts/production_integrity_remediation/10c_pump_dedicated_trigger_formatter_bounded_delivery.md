# TASK TITLE: Pump Dedicated Triggers, Formatter, and Bounded Delivery Activation

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_10c`
- **Task Type:** `implementation`
- **Priority:** `P0/P1`
- **Depends on:** `07d_alert_worker_failure_forensics_and_backlog_health_contract.md`, `08c_pump_bounded_delivery_social_lane_and_auxiliary_alert_activation.md`, `08b_argus_ravn_scope_alert_delivery_and_cross_chain_enqueue_contract.md`
- **Parallel track:** `C`
- **Finding coverage:** `REM-024`
- **Owner Intent / Done-when:** `pump_direct_launch` and `pump_attention` become dedicated Telegram triggers/formatters with a verified bounded activation path; `shadow_mode` semantics remain correct
- **Allowed production change:** `src/degenscope_v2/pumpfun/runtime.py`, `pumpfun/worker.py`, `pumpfun/calibration.py`, `pumpfun/attention.py`, `pumpfun/live_sampler.py`, `alerting/alert_router.py`, `alerting/message_formatter.py`, `config/config.yaml`, `config/local_product_gates.yaml`, tests, sanitized artifacts

## 2) Objective and Business Context

Pump listener activity is live, but the operator surface still collapses direct launch and livestream/attention into analyzer-shaped delivery. That hides the product boundary between direct program-log facts, attention observations, and bounded Telegram promotion. This prompt activates the correct Pump-specific triggers and message shapes without turning `shadow_mode=false` into the one-line “fix.” 

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Pump listener active | §L.2 / §D.2 show ~5,806 listener events and live WSS | verified |
| Shadow-mode semantics | §M and §P.3/§P.4 clarify `true` enables intelligence; `false` disables it | verified |
| No pump-named sends | §D.1 / §L.2 show 0 dedicated Pump triggers in `alerts_sent` | verified |
| Livestream capability | `playground/out/pumpfun_attention_flow_preflight/capability_matrix.json` is PASS | spike-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `pyproject.toml`
- `.cursor/rules/project-rules-and-memories.md`
- `src/degenscope_v2/pumpfun/runtime.py` - lifecycle and shadow gating
- `src/degenscope_v2/pumpfun/worker.py` - `_queue_argus_ravn_response`, `_apply_candidate_decisions`
- `src/degenscope_v2/pumpfun/calibration.py` - bounded delivery promotion policy
- `src/degenscope_v2/pumpfun/attention.py`, `src/degenscope_v2/pumpfun/live_sampler.py` - livestream/viewer context
- `src/degenscope_v2/alerting/alert_router.py`, `src/degenscope_v2/alerting/message_formatter.py`
- `config/config.yaml`, `config/local_product_gates.yaml`
- `playground/out/pumpfun_attention_flow_preflight/capability_matrix.json`
- `playground/out/pumpfun_shadow_calibration_rollout/success_matrix.json`

## 5) Scope Contract

### In Scope

- Promote Pump direct launch and attention into dedicated Telegram triggers and formatters
- Verify the bounded-delivery checklist and keep `shadow_mode` semantics correct
- Render livestream fields when attention policy fires
- Keep Pump promotion separate from auto-trading enablement

### Out of Scope

- Bags-style copy reuse
- Changing trading policy or entry thresholds
- Fixing Argus budgets alone
- Turning `shadow_mode=false` into the only promotion switch

### Non-Goals

- Do not fold Pump into `SCOPE_ANALYZER` only
- Do not add live buy/sell proof to this prompt
- Do not remove the existing listener or direct-lane semantics

## 6) Behavior Contract

### Change 1: Dedicated Pump trigger family

- **Current:** Pump events often surface as analyzer-shaped alerts
- **Required:** direct launch and attention each have their own trigger/title path and do not masquerade as generic analyzer delivery
- **Pattern reference:** `pumpfun/worker.py` queueing and `alert_router.py` trigger branches
- **Integration:** `alerts_sent`, `token_events`, Pump-specific message templates

### Change 2: Bounded delivery activation

- **Current:** bounded delivery exists in calibration policy but not as a clearly proven operator path
- **Required:** publish the exact enablement checklist and enforce the same semantics in code and config
- **Pattern reference:** `pumpfun/calibration.py` + `08c` handoff
- **Integration:** `pumpfun.intelligence.shadow_mode`, `pumpfun.intelligence.argus_delivery.budgets`, local gate overlay

### Change 3: Livestream-aware rendering

- **Current:** livestream fields are not consistently visible in Telegram
- **Required:** when attention policy fires, include title, participants, playlist, and freshness as operator-visible fields
- **Pattern reference:** `playground/out/pumpfun_attention_flow_preflight/capability_matrix.json`
- **Integration:** `attention.py`, `live_sampler.py`, message formatter

## 7) Spike Contract

- **PROCEED:** `playground/out/pumpfun_attention_flow_preflight/capability_matrix.json` and `playground/out/pumpfun_shadow_calibration_rollout/success_matrix.json`
- **HOLD / STOP:** if the code still relies on `shadow_mode=false` as the promotion mechanism, stop and record the discrepancy
- **HANDOFF (not abandon):** production wiring of `consume_direct_event_cursor` → `process_flow_window` is owned by **`10e` Change 4** (consume `playground/out/pumpfun_flow_parser_completion/spike_report.json`; do not invent missing mint fields). Live soak proof of `PUMP_*` sends / velocity / flow population is owned by **`10i` Change 4**.

## 8) Implementation Rules

- Keep Pump listener and intelligence ownership separated
- Preserve `shadow_mode=true` as the intelligence-enabled state
- Use typed renderers and low-cardinality logs
- Do not leak secrets or operator credentials
- Keep the change bounded and production-safe

## 9) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun and (shadow or calibration or attention or alert)' -q
poetry run pytest playground/tests/test_pumpfun_shadow_calibration_rollout.py -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Post-task verifier: `Resources/prompts/modern_degenscope_prompt_pack/39_post_task_verification_10a_10d_scopedex_pump_launchpad_gate.md`.

**Task-specific assertions:**

- at least one pump-named alert is sent or an exact config blocker is documented
- livestream title/participant/playlist fields appear when attention policy fires
- `shadow_mode=false` is not documented as the sole fix

## 10) Acceptance Evidence Contract

1. Dedicated Pump trigger names exist in routed/sent Telegram output or an explicit operator blocker is recorded
2. Livestream-aware fields render in the Pump attention path
3. Bounded delivery enablement checklist matches live config and code
4. Auto-trading is not enabled by this prompt
5. Mandatory Python gates pass if `src/` changed

## 11) Deliverables

- Pump trigger and formatter update
- Bounded delivery enablement checklist
- Focused tests and sanitized artifact under `playground/out/pumpfun_bounded_delivery_activation/` if machine-readable evidence is needed

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Dedicated Pump triggers | `pumpfun/worker.py`, `alert_router.py` | message/sent-row assertions | live `alerts_sent` soak → **`10i`** |
| Livestream fields render | `attention.py`, `live_sampler.py`, formatter | snapshot tests | none |
| `shadow_mode` semantics preserved | runtime/calibration/config | config check + tests | if still blocked, record exact enablement path |
| Direct-lane flow → `PUMP_DIRECT_LAUNCH` | gate + formatter only in `10c` | unit tests for incomplete suppress | **`10e` Change 4** wires cursor → `process_flow_window` |

## 13) Mandatory Claim Verification Gate

Before editing, re-open `pumpfun/runtime.py`, `pumpfun/worker.py`, `pumpfun/calibration.py`, `pumpfun/attention.py`, `pumpfun/live_sampler.py`, and the two Pump artifact matrices. Confirm `shadow_mode` still means what this prompt says it means and that the direct listener is not tied to the intelligence switch. If the pump trigger surface is already dedicated, update the evidence and stop before duplicating it in another formatter branch.

## 14) Downstream alignment (verifier 39, 2026-07-03)

- **Accepted (verifier 39 re-run 2026-07-03):** dedicated `PUMP_*` triggers in `pumpfun/worker.py`, `alert_router.py`, `alerting/argus_delivery.py`; `format_pump_attention_message` / `format_pump_direct_launch_message`; soak-calibrated budgets (2/1/3/1); viewer≥6 or qualify enqueue gate; copycat symbol/name fallback; velocity history load before `attention_features`.
- `shadow_mode: true` enables the intelligence worker; it is not a bounded-delivery promotion switch and must not be documented as the sole activation path.
- `10a`/`10b` ScopeDex ingest fixes are accepted (verifier 39 §11); do not route pool/mint or regex-harvest defects through Pump formatters.
- **`10b` prerequisite satisfied:** structured ScopeDex candidates landed; bounded delivery metrics may proceed without waiting on regex removal.
- **Owned handoffs (must land before redeploy):**
  - **`10e` Change 4:** wire `consume_direct_event_cursor` → `process_flow_window` using flow-parser completion fixtures; unlock `PUMP_DIRECT_LAUNCH` when windows are complete.
  - **`10i` Change 4:** post-deploy soak proof for live `PUMP_*` `alerts_sent`, `viewer_velocity` complete rows, and `pump_flow_windows`.
- **`10d` accepted (verifier 39, 2026-07-03):** universal `format_lineage_status_line` is live; Pump formatters default to pump.fun on-curve when lineage fields are absent.
