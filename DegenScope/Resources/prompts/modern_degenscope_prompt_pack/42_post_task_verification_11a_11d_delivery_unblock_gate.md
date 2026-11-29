# TASK TITLE: End-of-Task Verification and Prompt-Chain Alignment for Alert Delivery Unblock (11a–11d)

## 1) Task Metadata

- **Task Type**: `verification_only`
- **Priority**: `P1`
- **Target Branch/Range**: active branch; only after completed `11a` through `11d` task work is accepted for the subset being verified
- **Stack Surface**: `cross_stack`
- **Owner Intent**: Verify the delivery-unblock bundle, fix only confirmed regressions, and keep the remaining prompt chain aligned with owner rules in `11_alert_decoupling_and_true_copycat_overview.md`

## 2) Objective and Business Context

This is the verification pass for:

- `11a_remove_copycat_telegram_suppress_gate.md`
- `11b_stop_young_age_as_copycat_label.md`
- `11c_pump_direct_launch_without_argus_noop.md`
- `11d_pump_attention_viewer_gate_first_class.md`

Intended workflow trigger:

> Now run the verification in `Resources/prompts/modern_degenscope_prompt_pack/42_post_task_verification_11a_11d_delivery_unblock_gate.md` for the completed 11a through 11d task subset and update any later prompt-pack files or the runbook where needed to align with the changes and decisions we have made so far.

Primary goals:

1. Verify the completed 11a–11d work against owner rules, soak findings COUPLE-F01–F04, `prompt_structure.md`, and the task prompts themselves.
2. Confirm Telegram is no longer suppressed solely by `is_copycat_deprioritized` or age-only copycat labels; Pump direct and attention paths can enqueue without Argus `no_op` short-circuit.
3. Fix only confirmed defects inside the 11a–11d bundle and update later prompt-pack files or the discrepancy log in place when implementation reality changed.

Prompt-chain alignment rule:

- Keep continuity updates inside existing prompt-pack files, the discrepancy log, and the runbook.
- Do not create separate handoff artifact files.
- Forensic narrative belongs in chat, not as new `.md` under `playground/out/`.

## 3) Codebase Anchors

- `Resources/prompts/prompt_structure.md`
- `AGENTS.md`
- `Resources/prompts/production_integrity_remediation/11_alert_decoupling_and_true_copycat_overview.md`
- `Resources/prompts/production_integrity_remediation/11a_remove_copycat_telegram_suppress_gate.md`
- `Resources/prompts/production_integrity_remediation/11b_stop_young_age_as_copycat_label.md`
- `Resources/prompts/production_integrity_remediation/11c_pump_direct_launch_without_argus_noop.md`
- `Resources/prompts/production_integrity_remediation/11d_pump_attention_viewer_gate_first_class.md`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/pumpfun/worker.py`
- `src/degenscope_v2/pumpfun/signals.py`, `src/degenscope_v2/pumpfun/alert_payload.py`
- `src/degenscope_v2/social/argus_ravn_response.py`
- `config/config.yaml`
- Child prompts list primary anchors; additional files are allowed when required for a robust production-grade fix (see overview file-scope override).

## 4) Scope Contract

### In Scope

- Verify task docs, dependencies, filenames, claims, headings, anchors, and discrepancy mappings for 11a–11d.
- Validate suppress-gate removal, young≠copycat labeling, Pump direct without policy-richness requirement, and first-class viewer attention gate.
- Verify that later prompt assumptions (`11e`–`11h`, `08d` suppress wording) are updated in place if any of the completed tasks changed a shared contract.

### Out of Scope

- New production features beyond the 11a–11d subset (taxonomy, runner ledger, parallel meta — `11e`–`11h`).
- Broad refactors not required to correct a confirmed gap.
- Full policy richness / budget rebase (overview residual).

### Non-Goals

- Replacing the 11e–11i bundle or verifier `43`.
- Claiming live soak PASS without post-deploy counters when environment is blocked.

## 5) Behavior Contract

The verification must enforce all of these:

1. No light/analyzer enqueue path returns early solely on `is_copycat_deprioritized`.
2. Young / `og_age_too_young` alone does not set label `copycat` or `unknown_reason=copycat_deprioritized`.
3. Complete Pump flow + minimum materiality can produce `PUMP_DIRECT_LAUNCH` without requiring full policy richness (degraded direct policies / no Argus `no_op` solely from missing cluster/curve fields).
4. Viewer≥6 (or configured `10c` threshold) is evaluated as a first-class attention path before Argus `no_op` is terminal; attention sampler emits `quality_completed_launches` when creator history is present (`11d` Change 3).
5. Incomplete-flow suppress, primary materiality, budgets, and lineage gates remain intact.
6. Python changes follow the repo-local baseline: typed boundaries, structured redacted logs, absolute `degenscope_v2.*` imports, explicit errors, lifecycle ownership, and Poetry gates.
7. Later prompt files and the discrepancy log are updated in place when the verified implementation changes a shared assumption (D75 progress notes).

## 6) Verification Plan

```bash
git status --short --untracked-files=all
git diff --stat
git diff --cached --stat
git diff --check
poetry run pytest tests/ playground/tests/ -k 'pumpfun_bounded or argus or copycat or primary_alert or attention or viewer or direct' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "copycat_suppressed|is_copycat_deprioritized|copycat_deprioritized|og_age_too_young" src/degenscope_v2/scopedex/worker.py src/degenscope_v2/pumpfun/worker.py src/degenscope_v2/social/argus_ravn_response.py
```

Assertions:

- plans with historical age-copycat codes still enqueue when other gates pass;
- young gainer fixtures are not labeled `copycat` solely by age;
- complete direct window fixtures yield `PUMP_DIRECT_LAUNCH` without full policy qualify;
- attention fixtures with viewers ≥ threshold enqueue without requiring a pre-existing non-suppressed Argus light plan;
- incomplete flow still suppresses.

## 7) Deliverables

- Findings-first verification report (chat).
- Prompt-pack updates for any downstream files affected by the 11a–11d decisions.
- Discrepancy log updates for every confirmed drift (D75 partial resolution notes).
- Evidence paths for the test commands that proved the bundle shape.
- Python style-baseline compliance note listing applicable rules, changed paths, command results, and exceptions.

## 8) Blocking Conditions

Remaining Telegram suppress solely via `is_copycat_deprioritized`, age-only copycat labels, complete-window silent drops, dead viewer gate, Python changes that contradict `AGENTS.md`, a skipped mandatory source gate without cause, or missing prompt-chain updates for changed assumptions blocks completion.

## 9) Traceability Map

Owner rules / COUPLE-F01–F04 -> 11a–11d bundle -> tests and live code -> Python style baseline check -> discrepancy/runbook updates -> handoff to `11e`–`11h` / verifier `43`.

## 10) Mandatory Claim Verification Gate

Re-verify the actual filenames, symbols, tests, and affected Python boundaries before marking the 11a–11d bundle aligned. Structural success is not semantic proof. If any claim disagrees with live code, stop, record the prompt claim, observed reality, and proposed adjustment or blocker, and update `03_discrepancy_log.md` before proceeding.

## 11) Upstream dependency

Before measuring delivery unblock, confirm `11` overview owner rules are acknowledged and `11a`–`11d` implementation prompts were executed in order. Do not start `11e` until this verifier accepts the P0 bundle or records explicit blockers.
