# TASK TITLE: End-of-Task Verification and Prompt-Chain Alignment for Taxonomy, True Copycat, Parallel Meta, and Creator History (11e–11i)

## 1) Task Metadata

- **Task Type**: `verification_only`
- **Priority**: `P1`
- **Target Branch/Range**: active branch; only after completed `11e` through `11i` task work is accepted for the subset being verified
- **Stack Surface**: `cross_stack`
- **Owner Intent**: Verify the taxonomy / true-copycat / parallel-meta / legacy-fade / creator-history bundle, fix only confirmed regressions, and keep continuity docs aligned with owner rules

## 2) Objective and Business Context

This is the verification pass for:

- `11e_product_label_taxonomy_and_operator_copy.md`
- `11f_true_copycat_runner_and_related_cluster.md`
- `11g_og_runner_related_and_parallel_meta_registration.md`
- `11h_legacy_pending_fade_and_docs_errata.md`
- `11i_pump_creator_history_enrich_and_calibrated_gates.md`

Intended workflow trigger:

> Now run the verification in `Resources/prompts/modern_degenscope_prompt_pack/43_post_task_verification_11e_11h_taxonomy_meta_gate.md` for the completed 11e through 11i task subset and update any later prompt-pack files or the runbook where needed to align with the changes and decisions we have made so far.

Primary goals:

1. Verify the completed 11e–11i work against owner rules, soak findings COUPLE-F05–F08, creator/history requirements, `prompt_structure.md`, and the task prompts themselves.
2. Confirm `product_label` taxonomy, runner+≥5 true copycat, parallel meta registration, OG runner-related semantics, legacy pending fade, docs errata, async creator enrich after direct (non-blocking), and calibrated creator gates posture.
3. Fix only confirmed defects inside the 11e–11i bundle and update later prompt-pack files or the discrepancy log in place when implementation reality changed.

Prompt-chain alignment rule:

- Keep continuity updates inside existing prompt-pack files, the discrepancy log, and the runbook.
- Do not create separate handoff artifact files.
- Forensic narrative belongs in chat, not as new `.md` under `playground/out/`.

## 3) Codebase Anchors

- `Resources/prompts/prompt_structure.md`
- `AGENTS.md`
- `Resources/prompts/production_integrity_remediation/11_alert_decoupling_and_true_copycat_overview.md`
- `Resources/prompts/production_integrity_remediation/11e_product_label_taxonomy_and_operator_copy.md`
- `Resources/prompts/production_integrity_remediation/11f_true_copycat_runner_and_related_cluster.md`
- `Resources/prompts/production_integrity_remediation/11g_og_runner_related_and_parallel_meta_registration.md`
- `Resources/prompts/production_integrity_remediation/11h_legacy_pending_fade_and_docs_errata.md`
- `Resources/prompts/production_integrity_remediation/11i_pump_creator_history_enrich_and_calibrated_gates.md`
- `Resources/prompts/production_integrity_remediation/08c_*.md`, `08d_*.md`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `Resources/prompts/modern_degenscope_prompt_pack/post_task_verification_runbook.md`
- `src/degenscope_v2/social/argus_ravn_response.py`
- `src/degenscope_v2/scopedex/copycat_meta_cluster.py`, `copycat_meta_worker.py`
- `src/degenscope_v2/persistence/copycat_meta_repository.py`
- `src/degenscope_v2/alerting/message_formatter.py`, `scope_models.py`
- `config/config.yaml`
- Child prompts list primary anchors; additional files are allowed when required for a robust production-grade fix (see overview file-scope override).

## 4) Scope Contract

### In Scope

- Verify task docs, dependencies, filenames, claims, headings, anchors, and discrepancy mappings for 11e–11i.
- Validate `product_label`, operator copy (no blanket Deprioritized for young gainers), creator/history operator lines when facts present, runner ledger + ≥5 related Confirm gate, parallel meta register, OG runner-related labeling, legacy pending fade, 08d/continuity errata, async creator enrich after direct (primary never blocked on API), and calibrated creator gates (config + soak posture; no PumpTires thresholds).
- Verify D75 resolution notes and runbook rows for `42`/`43`.

### Out of Scope

- Re-opening P0 delivery work (`11a`–`11d`) except to confirm it remains intact (including `quality_completed_launches` from `11d`).
- Full direct-policy richness / budget rebase / broader Launch Entity Graph (overview residual).
- Enabling trading from alerts.

### Non-Goals

- Renaming storage tables (`copycat_meta_*` may persist).
- Hiding a meta Confirm gap by calling docs-only success.

## 5) Behavior Contract

The verification must enforce all of these:

1. Plans/payloads carry `product_label`; young gainers are not operator-labeled Deprioritized solely for age.
2. `true_copycat` and meta Confirm require runner (≥ configurable gain, default 500%) and ≥5 related name/ticker members.
3. Meta registration runs in parallel for quality-gated primary/pump candidates and does not suppress Telegram.
4. OG product semantics use maturity plus optional runner relatedness; age alone is not copycat.
5. Legacy wrong-semantics pending rows are faded or non-Confirmable.
6. Continuity docs supersede `08d` per-token suppress coupling for wrong copycat labels.
7. `10f` Confirm/Exit pairing, mcap quality, blocked dex, and name/ticker relatedness (not chain themes) remain intact.
8. Creator/history operator lines render when facts present; async enrich after direct does not block primary `PUMP_DIRECT_LAUNCH`; calibrated creator gates are config-backed with documented soak posture and no PumpTires thresholds.
9. Python changes follow the repo-local baseline and Poetry gates.
10. Discrepancy log and runbook are updated in place when implementation reality changed.

## 6) Verification Plan

```bash
git status --short --untracked-files=all
git diff --stat
git diff --cached --stat
git diff --check
poetry run pytest tests/ playground/tests/ -k 'copycat_meta or product_label or true_copycat or runner or argus or formatter or operator or legacy_fade or creator or direct or quality' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
rg -n "product_label|true_copycat|runner|og_runner_related|legacy_faded|superseded|D75" src/degenscope_v2 Resources/prompts/production_integrity_remediation Resources/prompts/modern_degenscope_prompt_pack
```

Assertions:

- young gainer fixtures have non-copycat `product_label` and non-Deprioritized operator copy;
- clusters without runner do not Confirm;
- runner + ≥5 related can be true_copycat / Confirm-eligible under quality gates;
- register is not gated on suppress flags;
- legacy pending without runner is faded or non-Confirmable;
- `08d` / overview / D75 document `11*` supersession.

## 7) Deliverables

- Findings-first verification report (chat).
- Prompt-pack updates for any downstream files affected by the 11e–11i decisions.
- Discrepancy log updates (D75 resolved or partial with exact owners).
- Evidence paths for the test commands that proved the bundle shape.
- Python style-baseline compliance note.

## 8) Blocking Conditions

Confirm without runner, age-only true_copycat, meta register still suppress-coupled, operator Deprioritized for young gainers, missing legacy fade, docs still mandating 08d suppress coupling, primary direct blocked on creator API, missing-history treated as invent-safe hard-block, PumpTires thresholds vendored, Python baseline violations, or skipped mandatory gates without cause blocks completion.

## 9) Traceability Map

Owner rules / COUPLE-F05–F08 + creator/history -> 11e–11i bundle -> tests and live code -> Python style baseline check -> D75 / runbook / 08d errata -> series handoff.

## 10) Mandatory Claim Verification Gate

Re-verify the actual filenames, symbols, tests, docs errata, and affected Python boundaries before marking the 11e–11i bundle aligned. If any claim disagrees with live code, stop, record the prompt claim, observed reality, and proposed adjustment or blocker, and update `03_discrepancy_log.md` before proceeding.

## 11) Upstream dependency

Before measuring taxonomy/meta, confirm verifier `42` accepted the 11a–11d delivery-unblock bundle (or recorded explicit blockers that do not invalidate taxonomy work). Do not claim full `11*` series PASS until both `42` and `43` accept or blockers are recorded.
