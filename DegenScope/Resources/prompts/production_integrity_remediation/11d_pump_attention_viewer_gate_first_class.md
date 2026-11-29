# TASK TITLE: Pump Attention Viewer Gate First-Class

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_11d`
- **Task Type:** `implementation`
- **Priority:** `P0`
- **Depends on:** `11c_pump_direct_launch_without_argus_noop.md`
- **Finding coverage:** `COUPLE-F04`
- **Owner Intent / Done-when:** Viewer≥6 / qualify attention gate is evaluated as a first-class product path before Argus `no_op` short-circuit; eligible attention can emit `PUMP_ATTENTION` (or configured attention alert type)
- **Allowed production change:** primary anchors — `src/degenscope_v2/pumpfun/worker.py`, `src/degenscope_v2/pumpfun/alert_payload.py`, `src/degenscope_v2/pumpfun/signals.py`, `src/degenscope_v2/social/argus_ravn_response.py` (attention planning), focused tests, config keys only if already present for viewer threshold. **Any additional production file may be touched when required for a robust, production-grade fix**; listed paths are anchors, not hard ceilings.

## 2) Objective and Business Context

Owner rules allow young launchpad alerts when entry gates pass. Prompt `10c` introduced viewer≥6 qualify, but soak showed the gate is dead: it only runs when a light plan already exists and is not copycat-suppressed. Attention must be a first-class path independent of Argus no_op and legacy copycat suppress (`11a`).

## 3) Investigation Findings Matrix

| Finding | Evidence | Status |
| --- | --- | --- |
| Viewer gate after plan | worker only checks viewers when `light_alert` present | verified |
| Copycat suppress dead path | pre-11a `copycat_suppressed` skipped attention | verified |
| Soak: viewer≥6 obs, 0 attention alerts | 644 viewer≥6 observations, 0 `PUMP_*` attention | soak-verified |

## 4) Codebase Anchors

- `AGENTS.md`
- `11_alert_decoupling_and_true_copycat_overview.md`
- `src/degenscope_v2/pumpfun/worker.py` — attention / viewer evaluation order
- `src/degenscope_v2/pumpfun/alert_payload.py`
- `src/degenscope_v2/social/argus_ravn_response.py` — attention / light plan builders
- `tests/test_pumpfun_bounded_delivery_triggers.py`
- Config: viewer threshold from existing `10c` settings (do not invent a second threshold)

## 5) Scope Contract

### In Scope

- Evaluate viewer≥6 (or configured qualify threshold) **before** treating Argus `no_op` as terminal for attention
- Build and enqueue attention alert when viewer gate + other product gates pass, even if Argus ranking is neutral/unknown
- Preserve budgets, incomplete-flow rules, and mcap floors already in product path
- Emit `quality_completed_launches` from existing creator-history sampler facts so `quality_confirmed` can use completed/migrated prior-launch counts (required; see Change 3)

### Out of Scope

- Direct launch path (`11c`) primary enqueue contract
- Async creator enrich after direct alert (`11i`)
- Calibrated creator hard-gates (`11i`)
- True copycat (`11f`)
- Meta registration (`11g`)

### Non-Goals

- Do not lower viewer threshold below configured `10c` value
- Do not fire attention without live viewer evidence
- Do not invent creator-history fields; use `complete` (and related) already persisted from `/coins-v2/user-created-coins`

## 6) Behavior Contract

### Change 1: Gate order

- **Current:** Argus plan → if no light / suppressed → never check viewers
- **Required:** product attention path: viewers qualify → build attention plan → enqueue (Argus may enrich but must not veto solely via `no_op` or legacy copycat)
- **Integration:** pump worker attention branch

### Change 2: Observability

- **Required:** structured logs for `attention_viewer_gate_pass` / `attention_viewer_gate_fail` with low-cardinality fields

### Change 3: Emit `quality_completed_launches` (required)

- **Current:** `creator_quality_context` computes `completed_launch_count` from launch-history `complete` flags, but `process_sample_batch` only emits `quality_social_link` and `quality_launch_count`. `quality_confirmed` reads `quality_completed_launches` and never receives it.
- **Required:** emit `PumpFeatureSnapshot` `feature_name="quality_completed_launches"` with `value=completed_launch_count` alongside existing quality features in the attention sampler path (`worker.process_sample_batch` / creator context features).
- **Integration:** [`signals.py`](../../src/degenscope_v2/pumpfun/signals.py) `quality_confirmed` already consumes the feature; no threshold invention here. Serial-launcher suppress (`quality_launch_count >= 5`) remains as-is.
- **Non-goal for this change:** do not hard-gate Telegram attention solely on completed-launch rate (delivery gate remains viewer/qualify per Change 1). Downstream `11i` owns calibrated creator gates.

## 7) Implementation Rules

- Follow `AGENTS.md`; reuse existing viewer threshold config from `10c`

## 8) Verification Plan

```bash
poetry run pytest tests/ -k 'pumpfun_bounded or attention or viewer' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Assertions: fixture viewers ≥ threshold + materiality ⇒ attention plan/enqueue even when Argus would be `no_op`; viewers below threshold ⇒ no attention; sampler path emits `quality_completed_launches` when creator history includes `complete` flags.

## 9) Acceptance Evidence Contract

1. Viewer gate is first-class and not behind Argus no_op / copycat suppress
2. `quality_completed_launches` is emitted and visible to `quality_confirmed`
3. Focused tests green
4. Gates pass

## 10) Requirement Traceability

| Requirement | Implemented | Verified | Gaps |
| --- | --- | --- | --- |
| Viewer gate first-class | worker | tests | none for P0 |
| Emit `quality_completed_launches` | worker features | tests | calibrated gates → `11i` |

## 11) Mandatory Claim Verification Gate

Confirm attention evaluation does not require a pre-existing non-suppressed light plan from Argus alone.

## 12) Post-task verifier

`42_post_task_verification_11a_11d_delivery_unblock_gate.md` (run after this prompt).

## 13) Sibling alignment

Completes P0 delivery unblock with `11a`–`11c`; taxonomy/meta in `11e`–`11h`. Creator async enrich after direct alert and calibrated creator gates are **required** in `11i` (not optional residual).
