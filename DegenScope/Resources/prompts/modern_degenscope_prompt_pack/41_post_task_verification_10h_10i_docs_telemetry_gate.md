# TASK TITLE: End-of-Task Verification and Prompt-Chain Alignment for Documentation Sync and Post-Alert Telemetry

## 1) Task Metadata

- **Task Type**: `verification_only`
- **Priority**: `P1`
- **Target Branch/Range**: active branch; only after completed `10h` and `10i` task work is accepted for the subset being verified
- **Stack Surface**: `cross_stack`
- **Owner Intent**: Verify the documentation alignment and post-alert telemetry bundle, fix only confirmed regressions, and keep the remaining prompt chain aligned with the actual owner mapping and measurement decisions.

## 2) Objective and Business Context

This is the verification pass for:

- `10h_documentation_taxonomy_and_discrepancy_log_sync.md`
- `10i_post_alert_horizon_telemetry_and_bags_mcap_replay.md`

Intended workflow trigger:

> Now run the verification in `Resources/prompts/modern_degenscope_prompt_pack/41_post_task_verification_10h_10i_docs_telemetry_gate.md` for the completed 10h and 10i task subset and update any later prompt-pack files or the runbook where needed to align with the changes and decisions we have made so far.

Primary goals:

1. Verify the completed 10h–10i work against the Telegram audit, PRD/TDD, `prompt_structure.md`, and the task prompts themselves.
2. Confirm the discrepancy log, closure checklist, horizon telemetry, and Bags replay join decisions are implemented as written.
3. Fix only confirmed defects inside the 10h–10i bundle and update later prompt-pack files or the discrepancy log in place when implementation reality changed.

Prompt-chain alignment rule:

- Keep continuity updates inside existing prompt-pack files, the discrepancy log, and the runbook.
- Do not create separate handoff artifact files.

## 3) Codebase Anchors

- `Resources/prompts/prompt_structure.md`
- `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `Resources/prompts/production_integrity_remediation/06_final_remediation_verification_and_audit_closure.md`
- `Resources/prompts/production_integrity_remediation/10h_documentation_taxonomy_and_discrepancy_log_sync.md`
- `Resources/prompts/production_integrity_remediation/10i_post_alert_horizon_telemetry_and_bags_mcap_replay.md`
- `src/degenscope_v2/scopedex/copycat_meta_worker.py` (live meta-cluster / exit-polling path; do not invent `intelligence/copycat_meta_*`)
- `src/degenscope_v2/persistence/copycat_meta_repository.py`
- `src/degenscope_v2/persistence/store.py`
- `playground/tests/alert_performance_analysis.py`
- `playground/out/alert_performance_analysis/alert_performance_analysis.json`
- `Resources/prompts/modern_degenscope_prompt_pack/26_narrative_meta_clustering_recent_migrations.md`
- `Resources/prompts/modern_degenscope_prompt_pack/27_scopealert_analyzer_and_chain_safe_action_rendering.md`

## 4) Scope Contract

### In Scope

- Verify task docs, dependencies, filenames, claims, headings, anchors, and discrepancy mappings for 10h–10i.
- Validate discrepancy-log alignment, final closure checklist references, horizon telemetry, and Bags replay join behavior.
- Verify that docs distinguish implementation reality from open unknowns and that `§P` / `10a`–`10i` references are present where they should be.
- Verify that later prompt assumptions are updated in place if any of the completed tasks changed a shared contract.

### Out of Scope

- New production features beyond the 10h–10i subset.
- Broad refactors not required to correct a confirmed gap.
- Treating unknown join behavior as proof of success.

### Non-Goals

- Rewriting the implementation prompts again.
- Hiding a telemetry gap by calling it a documentation success.

## 5) Behavior Contract

The verification must enforce all of these:

1. The discrepancy log and final closure prompt name the Telegram remediation extension explicitly.
2. Canonical taxonomy and owner mapping are visible in the docs.
3. Horizon telemetry is written during exit polling or the exact blocker is recorded.
4. Bags replay join improvement is measured or the exact schema blocker is recorded.
5. Python changes continue to follow the repo-local baseline if any docs-adjacent source was touched: typed boundaries, structured redacted logs, absolute imports, explicit errors, lifecycle ownership, and Poetry gates.
6. Later prompt files and the discrepancy log are updated in place when implementation reality changed a shared assumption.

## 6) Verification Plan

```bash
git status --short --untracked-files=all
git diff --stat
git diff --cached --stat
git diff --check
rg -n "10h|10i|§P|Telegram remediation extension|meta_mcap_cluster|argus_deprioritized|pump_attention|pump_direct_launch" Resources/prompts/modern_degenscope_prompt_pack Resources/prompts/production_integrity_remediation
poetry run python playground/tests/alert_performance_analysis.py
poetry run pytest tests/ playground/tests/ -k 'performance or replay or copycat or docs or discrepancy' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

For Python source changed in the bundle, run the source gates against changed production code under `src/`. Tests and spikes stay in the pytest/spike lane and are not blanket mypy/Black/Ruff targets unless the task explicitly changes production code there.

Assertions:

- the discrepancy log names the new owner set;
- the closure checklist cites the investigation report §P and the `10*` owner chain;
- horizon telemetry is writeable or the blocker is explicit;
- Bags replay join is measured or the blocker is explicit;
- no doc claims exceed the measured evidence.

## 7) Deliverables

- Findings-first verification report.
- Prompt-pack updates for any downstream files affected by the 10h–10i decisions.
- Discrepancy log updates for every confirmed drift.
- Evidence paths for the spike or test commands that proved the bundle shape.
- Python style-baseline compliance note listing applicable rules, changed paths, command results, and exceptions when source was touched.

## 8) Blocking Conditions

Documentation that omits the 10a–10i owner set, a mismatch between docs and live code, unmeasured telemetry claims, a replay join claimed as successful without evidence, a Python change that contradicts `prompt_structure.md` or `AGENTS.md`, a skipped mandatory source gate without cause, or missing prompt-chain updates for changed assumptions blocks completion.

## 9) Traceability Map

Telegram audit §P -> 10h–10i bundle -> docs/tests/spikes and live code -> Python style baseline check -> downstream prompt updates -> runbook synchronization.

## 10) Mandatory Claim Verification Gate

Re-verify the actual filenames, symbols, tests, measured outcomes, and affected Python boundaries before marking the 10h–10i bundle aligned. Structural success is not semantic proof. If any claim disagrees with live code or the docs already match the new owner mapping, stop, record the prompt claim, observed reality, and proposed adjustment or blocker, and update `03_discrepancy_log.md` before proceeding.

## 11) Upstream handoffs (verifier 39 / 40 / D70 / D73)

**`10f` accepted (verifier 40, 2026-07-04, D73):** pending dedupe, confirm-before-exit pairing, and meta-cluster formatter hygiene are live. `10i` must not reopen those contracts; horizon telemetry attaches to the existing exit-polling path in `scopedex/copycat_meta_worker.py`.

**`10g` accepted (verifier 40, 2026-07-04, D71):** docs/sync work in `10h` **may** claim Telegram internal-ref stripping and a shared `AlertViewModel` base seam for Scope/Pump/Argus/meta-cluster operator bodies. Residual SCOPE_REVIEW ref leakage remains outside the 10g family set.

**`10h` accepted (2026-07-04, D64):** `03_discrepancy_log.md` section **Telegram remediation extension (`10a`–`10i`)** records owner map, REM/REM-INT inventory, and §P.4 taxonomy glossary; `06_final_remediation_verification_and_audit_closure.md` cites §P and includes a Telegram extension closure checklist. REM-025 / REM-026 / REM-INT-03 doc/sync items closed via that section.

**`10i` partially accepted (2026-07-04):**

- Horizon write path live (`copycat_meta_worker._build_horizon_results` + `store.get_market_snapshot_near_observed_at`); exit-vs-peak measured for 30 exited outcomes.
- Bags SOCIAL_LEAD join **blocked** with explicit schema/owner note (`bags_social_lead_no_market_cap_snapshots`).
- Change 4 Pump live soak **blocked** with exact owners in `playground/out/pumpfun_bounded_delivery_activation/post_fix_replay.json` (PUMP_*=0, velocity complete=0, flow windows=0 on historical soak DB).

Full `10h`–`10i` bundle acceptance for **live Pump delivery** remains blocked until a post-deploy soak supersedes D70 blockers. Final remediation `06` must not PASS Pump direct delivery until those counters are non-zero.

