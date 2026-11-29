# TASK TITLE: Pump Direct Launch Without Argus No-Op Drop

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11c`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `11b_stop_young_age_as_copycat_label.md`
- **Finding coverage:** `COUPLE-F03`
- **Owner Intent / Done-when:** Complete-flow + minimum materiality can emit `PUMP_DIRECT_LAUNCH` even when Argus policies are `unknown`/`no_op`; silent complete-window drops are eliminated
- **Allowed production change:** primary anchors — `src/degenscope_v2/pumpfun/signals.py`, `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/pumpfun/alert_payload.py`, `src/degenscope_v2/social/argus_ravn_response.py` (direct-path policy degrade), focused tests. **Any additional production file may be touched when required for a robust, production-grade fix** (decision traces, flow models, config, sibling seams); listed paths are anchors, not hard ceilings.

## 2) Objective and Business Context

Owner rules allow young launchpad alerts when entry gates pass. Soak showed complete direct windows with policies stuck on missing fields (`unknown`/`suppress`), so Argus returns `no_op` and the worker never builds `PUMP_DIRECT_LAUNCH`. Direct delivery must not require full policy richness.

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Complete windows, no direct alert | soak: complete direct windows, 0 `PUMP_DIRECT_LAUNCH` | soak-verified |
| Policies unknown → no_op | Argus direct path requires qualify fields | verified |
| Suppress gate (pre-11a) | copycat blocked even if plan existed | verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `11_alert_decoupling_and_true_copycat_overview.md`
- `src/degenscope_v2/pumpfun/signals.py` — direct-path policy degrade to available flow fields
- `src/degenscope_v2/pumpfun/worker.py` — direct-window evaluation, `_queue_argus_ravn_response`
- `src/degenscope_v2/pumpfun/alert_payload.py` — `PUMP_DIRECT_LAUNCH` builders and materiality gate
- `src/degenscope_v2/social/argus_ravn_response.py` — direct-launch planning / policy evaluation
- `tests/test_pumpfun_bounded_delivery_triggers.py`, `tests/test_argus_og_pump_delivery.py`
- Additional files as needed for production-grade consistency (anchors above are not hard ceilings)

## 5) Scope Contract

### In Scope

- When complete-flow gate passes and minimum direct materiality is met, produce a deliverable direct plan (`PUMP_DIRECT_LAUNCH`) even if full policy richness is missing
- Degrade policies to available fields for direct path in `signals.py` (minimum materiality acceptance; full policy richness is residual follow-up in overview)
- Preserve incomplete-flow suppress and budget gates
- Prefer policy-layer degrade so decision traces and candidate materiality stay consistent; delivery-boundary defense-in-depth is allowed

### Out of Scope

- Viewer attention path (`11d`)
- True copycat runner (`11f`)
- Full budget rebase after volume returns (overview residual)

### Non-Goals

- Do not fire direct on incomplete flow
- Do not bypass mcap/quality floors already owned by product gates

## 6) Behavior Contract

### Change 1: Direct plan without full policies

- **Current:** missing policy fields ⇒ `unknown`/`suppress` ⇒ Argus `no_op` ⇒ no enqueue
- **Required:** complete flow + minimum materiality ⇒ actionable direct policy (degraded qualify/watch) and light (and analyzer if configured) plan for `PUMP_DIRECT_LAUNCH`
- **Integration:** `signals.py` direct policies, pump worker direct-window branch, and Argus direct planner

### Change 2: Observability

- **Required:** structured reason when direct degrades policies (`direct_policy_degraded`) vs incomplete suppress

## 7) Implementation Rules

- Follow `AGENTS.md`; keep incomplete-flow suppress; no secrets in logs

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun_bounded or argus_og_pump or direct' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: complete window + materiality fixture yields `PUMP_DIRECT_LAUNCH` plan with policies unknown; incomplete window still suppresses.

## 9) Acceptance Evidence Contract

1. Complete + materiality ⇒ direct alert plan without requiring policy qualify
2. Incomplete flow still suppressed
3. Gates pass

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |
| Direct without Argus no_op | signals/worker/argus | tests | full policy richness residual |

## 11) Mandatory Claim Verification Gate

Confirm no path drops a complete material window solely because policies are `unknown`.

## 12) Post-task verifier

`42_post_task_verification_11a_11d_delivery_unblock_gate.md` (after `11a`–`11d`).

## 13) Sibling alignment

Depends on `11a` suppress removal; `11d` owns attention/viewer path and `quality_completed_launches` emission; `11e` owns operator creator/history lines when facts present; `11i` **requires** async creator enrich after direct (non-blocking) and calibrated creator gates — primary direct enqueue must not wait on creator API.
