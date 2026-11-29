# TASK TITLE: End-of-Task Verification and Prompt-Chain Alignment for Argus Gates, Meta-Cluster Formatting, and AlertViewModel

## 1) Task Metadata

- **Task Type**: `verification_only`
- **Priority**: `P1`
- **Target Branch/Range**: active branch; only after completed `10e` through `10g` task work is accepted for the subset being verified
- **Stack Surface**: `cross_stack`
- **Owner Intent**: Verify the completed budget, meta-cluster, and formatter bundle, fix only confirmed regressions, and keep the remaining prompt chain aligned with the actual delivery-mix and presentation decisions.

## 2) Objective and Business Context

This is the verification pass for:

- `10e_argus_primary_gates_delivery_mix_and_budgets.md`
- `10f_meta_mcap_cluster_confirm_exit_formatter_and_dedupe.md`
- `10g_telegram_formatting_quick_wins_and_alert_view_model.md`

Intended workflow trigger:

> Now run the verification in `Resources/prompts/modern_degenscope_prompt_pack/40_post_task_verification_10e_10g_argus_meta_formatter_gate.md` for the completed 10e through 10g task subset and update any later prompt-pack files or the runbook where needed to align with the changes and decisions we have made so far.

Primary goals:

1. Verify the completed 10e–10g work against the Telegram audit, PRD/TDD, `prompt_structure.md`, and the task prompts themselves.
2. Confirm the primary gate, delivery budgets, meta-cluster formatter/dedupe, and AlertViewModel seam are implemented as written.
3. Fix only confirmed defects inside the 10e–10g bundle and update later prompt-pack files or the discrepancy log in place when implementation reality changed.

Prompt-chain alignment rule:

- Keep continuity updates inside existing prompt-pack files, the discrepancy log, and the runbook.
- Do not create separate handoff artifact files.

## 3) Codebase Anchors

- `Resources/prompts/prompt_structure.md`
- `Resources/audits/DegenScope-Telegram-Alert-Investigation-Report.md`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `Resources/prompts/production_integrity_remediation/10e_argus_primary_gates_delivery_mix_and_budgets.md`
- `Resources/prompts/production_integrity_remediation/10f_meta_mcap_cluster_confirm_exit_formatter_and_dedupe.md`
- `Resources/prompts/production_integrity_remediation/10g_telegram_formatting_quick_wins_and_alert_view_model.md`
- `src/degenscope_v2/scopedex/worker.py`, `src/degenscope_v2/social/argus_ravn_response.py`, `src/degenscope_v2/alerting/argus_delivery.py`, `src/degenscope_v2/alerting/worker.py`
- `src/degenscope_v2/scopedex/copycat_meta_worker.py`, `src/degenscope_v2/persistence/copycat_meta_repository.py` (live meta-cluster paths; do not invent `intelligence/copycat_meta_*`)
- `src/degenscope_v2/alerting/message_formatter.py`, `src/degenscope_v2/alerting/telegram_client.py`, `src/degenscope_v2/alerting/alert_router.py`
- `config/config.yaml`
- `playground/out/alert_performance_analysis/alert_performance_analysis.json`
- `playground/out/scope_signal_remediation/missed_winners_price_mcap_analysis.md`

## 4) Scope Contract

### In Scope

- Verify task docs, dependencies, filenames, claims, headings, anchors, and discrepancy mappings for 10e–10g.
- Validate primary alert gating, budget rebalance, meta-cluster confirm/exit formatting, mcap sanity, and the shared AlertViewModel seam.
- Verify that operator-facing copy uses canonical names and that internal refs/reason codes are not leaked into Telegram bodies.
- Verify that later prompt assumptions are updated in place if any of the completed tasks changed a shared contract.

### Out of Scope

- New production features beyond the 10e–10g subset.
- Broad refactors not required to correct a confirmed gap.
- Treating bucketed budgets as a substitute for movement/age gating.

### Non-Goals

- Replacing the 10h–10i bundle.
- Hiding budget or formatter gaps by claiming a generic review has already covered them.

## 5) Behavior Contract

The verification must enforce all of these:

1. `primary_alert` obeys the PRD movement/age gate and does not collapse into stale or flat delivery.
2. Delivery budgets remain lane-aware and observable.
3. meta_mcap_cluster confirm/exit formatting is sane, deterministic, and pair-aware.
4. The shared AlertViewModel seam is actually consumed by more than one alert family and keeps canonical taxonomy terms.
5. Telegram bodies do not leak Analysis Ref, evidence hashes, or raw reason codes.
6. Python changes continue to follow the repo-local baseline: typed boundaries, structured redacted logs, absolute `degenscope_v2.*` imports, explicit errors, lifecycle ownership, and Poetry gates.
7. Later prompt files and the discrepancy log are updated in place when the verified implementation changes a shared assumption.

## 6) Verification Plan

```bash
git status --short --untracked-files=all
git diff --stat
git diff --cached --stat
git diff --check
poetry run pytest tests/ playground/tests/ -k 'argus or delivery or budget or meta or copycat or formatter or telegram' -q
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

For Python source changed in the bundle, run the source gates against changed production code under `src/`. Tests and spikes stay in the pytest/spike lane unless the task explicitly changed production code there.

Assertions:

- flat/stale scopedex gainers do not enqueue `ARGUS_RAVN_PRIMARY_ALERT`;
- per-lane budget suppressions remain visible and low-cardinality;
- meta-cluster member sorting, exit pairing, and mcap formatting are deterministic;
- internal refs and raw reason codes do not appear in Telegram bodies;
- the shared AlertViewModel seam is consumed by more than one family.

## 7) Deliverables

- Findings-first verification report.
- Prompt-pack updates for any downstream files affected by the 10e–10g decisions.
- Discrepancy log updates for every confirmed drift.
- Evidence paths for the spike or test commands that proved the bundle shape.
- Python style-baseline compliance note listing applicable rules, changed paths, command results, and exceptions.

## 8) Blocking Conditions

Missing movement/age gating, budget-bucket drift, formatter leakage of internal refs or raw codes, unverified AlertViewModel consumption, Python changes that contradict `prompt_structure.md` or `AGENTS.md`, a skipped mandatory source gate without cause, or missing prompt-chain updates for changed assumptions blocks completion.

## 9) Traceability Map

Telegram audit §P -> 10e–10g bundle -> tests/spikes and live code -> Python style baseline check -> downstream prompt updates -> runbook synchronization.

## 10) Mandatory Claim Verification Gate

Re-verify the actual filenames, symbols, tests, measured outcomes, and affected Python boundaries before marking the 10e–10g bundle aligned. Structural success is not semantic proof. If any claim disagrees with live code, stop, record the prompt claim, observed reality, and proposed adjustment or blocker, and update `03_discrepancy_log.md` before proceeding.

## 11) Upstream dependency (verifier 39, 2026-07-03)

Before measuring Argus delivery mix or formatter quick wins, confirm verifier `39` status: **`10a`–`10d` accepted** (D69 resolved). Pump lanes enqueue `PUMP_*` triggers — do not rebalance budgets assuming analyzer-only Pump delivery. Universal lineage status line and launchpad-member discovery gate are live; **`10g`** may populate `context_json` with `primary_launchpad_id` / `lineage_status` but must not invent launchpad labels without spike/registry evidence.

**Verifier 40 status (2026-07-04 post-`10g` re-run):**

| Prompt | Status | Notes |
| --- | --- | --- |
| `10e` | **accepted** | Primary gate (`scopedex.primary_alert_gate`), independent ScopeDex budgets, family counters/`alert_worker_sent_total`, Pump cursor → `process_flow_window` (D70 wiring). Tests: `tests/test_argus_primary_gate_and_delivery_budget.py`, `tests/test_pump_direct_flow_cursor.py`. |
| `10f` | **accepted** | Stable pending `(cluster_key, candidate_key)` dedupe; `confirm_delivery_ref` on cluster `context_json`; exit Telegram gated by `exit_telegram_allowed` / `copycat_meta_exit_suppressed`; member sort, pipe mcap, humanized routes, B/T compact USD. Live paths: `scopedex/copycat_meta_worker.py`, `persistence/copycat_meta_repository.py`, `message_formatter.py`. Tests: `tests/test_copycat_meta_pending_dedupe.py`, `tests/test_copycat_meta_confirm_before_exit.py`, `tests/test_copycat_meta_formatter.py`. Storage ids remain `copycat_meta_*` (D73). |
| `10g` | **accepted** | Shared `AlertViewModel` base (`scope_models.py`); Scope + Pump VMs inherit; shared identity/headline helpers; Scope/Pump/analyzer bodies strip Analysis Ref / Reason Codes / Report Ref / evidence ids; operator trigger/rank labels; Argus symbol/name headlines; meta headers `META CLUSTER CONFIRM`/`EXIT`; `strip_markdown_v2` preserves URLs. Tests: `tests/test_alert_view_model_formatter.py`, `tests/test_scopealert_rendering.py`. Residual: `format_scope_review_message` still prints review/reason/evidence refs (SCOPE_REVIEW, outside 10g family set) (D71). |

**D70:** wiring half accepted in `10e`; live soak proof remains **`10i` Change 4** (verifier `41`).

**D74:** two pre-existing tier-2 action-surface/keyboard failures under the broad verifier pytest filter (`tests/test_telegram_integration.py`) are **not** `10e`/`10f`/`10g` regressions (chain-profile registry vs stale “bots unavailable” expectations).

**Full 10e–10g bundle acceptance:** **accepted**. Downstream `10h`/`10i`/final `06` may assume formatter/AlertViewModel hygiene for Scope/Pump/Argus/meta-cluster operator bodies.

