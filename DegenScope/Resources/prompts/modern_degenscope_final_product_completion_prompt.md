# TASK TITLE: Final Production Completion Pass for Modern DegenScope

## 1) Task Metadata

- **Task Type**: `implementation`
- **Priority**: `P0`
- **Target Branch/Range**: active branch; run after the completed 26-31 bundle and the storage/docs closeout, before any production push
- **Stack Surface**: `cross_stack`
- **Owner Intent**: finish the remaining product work so the repository can be pushed as-is, with no deferred implementation work hidden behind documentation.

## 2) Objective and Business Context

This is the final pre-production implementation pass for Modern DegenScope. The task is complete only when the live codebase, configuration, tests, artifacts, and prompt-pack instructions agree that the product is ready to push without further follow-up.

Treat the remaining work as verified implementation proposals, not settled assumptions. Start from the live repo, compare it to the PRD and technical design, and only then implement the confirmed gaps. If a claim cannot be verified locally, research it first, including targeted web search when needed for the relevant upstream reference or current behavior.

Use commit `2bfa1cf6a2dc0c4054020179937c976e015f2fce` as the checkpoint where most production implementation landed, then diff the live branch against it to identify what is still missing or still hidden behind config gates.

Current live evidence after this completion pass shows these important facts:

- The corrected storage soak verdict is `KEEP SQLITE` with reason `all_profiles_stable`; `maintenance-isolation` now passes because the harness classifies a busy `PRAGMA wal_checkpoint(TRUNCATE)` result as refused while a live transaction owns the runtime writer boundary.
- `src/degenscope_v2/shared/logging_config.py` provides structured logging, redaction, per-component fanout under `logs/components/`, and a shared `logs/errors.log` sink while preserving the main `logs/degenscope.log` sink.

Known gaps already identified from the live repo after this pass:

- `config/config.yaml` intentionally keeps major production surfaces default-off; local exercise now uses `config/local_product_gates.yaml` through the existing bot-overlay path, while `creator_follower_features_enabled` and `direct_flow_features_enabled` remain disabled until their capability proof changes.
- Final rollout verification still must exercise the local runtime with the gate overlay and inspect startup, steady-state, restart, maintenance, logging, and persistence behavior before production promotion.

The PRD and technical design still define a broader Phase 1 product than the prompt-pack bundle alone. The next agent must therefore do a live inventory of the implemented repo surface, finish whatever is still missing, and keep the implementation aligned with the actual module boundaries that exist today.

This is not a documentation-only task. Investigate, implement, verify, and only then make the minimum prompt/runbook alignment updates needed to keep future prompts accurate.

## 3) Codebase Anchors

Read these first and treat them as binding:

- `.vscode/python-style.md`
- `Tracked_Resources/modern_degenscope_prd.md:2518-2535`
- `Tracked_Resources/modern_degenscope_prd.md:2801-2917`
- `Tracked_Resources/modern_degenscope_prd.md:2938-2958`
- `Tracked_Resources/modern_degenscope_technical_design.md:16-23`
- `Tracked_Resources/modern_degenscope_technical_design.md:50-86`
- `Tracked_Resources/modern_degenscope_technical_design.md:429-433`
- `Tracked_Resources/modern_degenscope_technical_design.md:530-532`
- `Tracked_Resources/modern_degenscope_technical_design.md:724-726`
- `Tracked_Resources/modern_degenscope_technical_design.md:806-818`
- `Commit 2bfa1cf6a2dc0c4054020179937c976e015f2fce` (main production implementation anchor)
- `scripts/deploy_development.sh`
- `Resources/prompts/modern_degenscope_prompt_pack/30_sqlite_storage_soak_benchmark_and_postgres_gate.md`
- `Resources/prompts/modern_degenscope_prompt_pack/33_final_audit_and_rollout_verification.md`
- `Resources/prompts/modern_degenscope_prompt_pack/38_post_task_verification_26_31_storage_docs_gate.md`
- `Resources/prompts/modern_degenscope_prompt_pack/post_task_verification_runbook.md`
- `Resources/prompts/modern_degenscope_prompt_pack/02_validated_anchor_inventory.md`
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`
- `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`
- `src/degenscope_v2/shared/logging_config.py`
- `src/degenscope_v2/persistence/store.py`
- `src/degenscope_v2/persistence/sqlite.py`
- `src/degenscope_v2/persistence/redis_cache.py`
- `src/degenscope_v2/core/`
- `src/degenscope_v2/monitoring/`
- `src/degenscope_v2/pumpfun/`
- `src/degenscope_v2/scopedex/`
- `src/degenscope_v2/analysis/`
- `src/degenscope_v2/alerting/`
- `src/degenscope_v2/social/`
- `src/degenscope_v2/telegram/`
- `src/degenscope_v2/trading/`
- `src/degenscope_v2/web/`
- `src/degenscope_v2/narrative/`
- `src/degenscope_v2/scopeforge/`
- `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/config/logging.py`

## 4) Scope Contract

### In Scope

- Perform a live inventory of the implemented product surface against the PRD and technical design, then finish every remaining confirmed gap in code, config, tests, or artifacts.
- Reconcile any stale design text that still describes live modules as proposed-only when the repository now has a concrete implementation.
- Preserve the corrected storage/maintenance evidence by keeping the soak harness classification aligned with SQLite checkpoint result semantics; do not add a Postgres move or production maintenance helper unless a future corrected soak run fails.
- Preserve the logging fanout seam so every verified operational layer/component gets its own log file and all errors also land in a shared error log, while preserving structured logging, redaction, and the current main sink.
- Update tests and spikes for any behavior you change, with sanitized artifacts under `playground/out/`.
- Update prompt-pack or runbook text only when the implementation actually changes the instruction surface that future prompts must follow.

### Out of Scope

- A documentation-only pass.
- A gap matrix or similar reporting artifact as the main deliverable.
- A broad storage rewrite.
- A Postgres migration unless the storage evidence after verified fixes still justifies it.
- New product features that are not already traceable to the PRD, technical design, or accepted prompt-pack work.

### Non-Goals

- Treating prompt text as proof of implementation.
- Hiding unresolved behavior behind vague wording.
- Converting optional Redis support into a second source of truth.
- Introducing a new internal non-Solana execution path.

### Assumptions Allowed

- Live code and accepted artifacts outrank older proposed-only design text.
- If the current repo contradicts a prompt-pack claim, the repo is the authority and the prompt must be corrected or the discrepancy must be recorded.
- Research is allowed before code changes when the live contract is unclear, including targeted web search for current upstream or reference behavior.

## 5) Behavior Contract

### 5.1 Complete the remaining PRD/TDD surface

Inventory the live `src/degenscope_v2` modules against the PRD and technical design, then implement whatever is still missing across the product surface. At minimum, verify the current state of `ScopeStream`, `ScopeSocial`, `ScopeChain`, `ScopeLink`, `ScopeAlert`, `ScopeAnalyzer`, `ScopeTrade`, `ScopeMemory`, `ScopeLifecycle`, and `ScopeReview` against the live package structure and finish any missing behavior in place.

Pattern reference: `Tracked_Resources/modern_degenscope_prd.md:2803-2833`, `Tracked_Resources/modern_degenscope_prd.md:2938-2958`, `Tracked_Resources/modern_degenscope_technical_design.md:50-86`, `Tracked_Resources/modern_degenscope_technical_design.md:806-818`.

### 5.2 Close the storage authority blocker

Investigate the full soak artifacts before changing storage posture. The prior `maintenance-isolation` degradation was a harness classification defect: the probe executed `PRAGMA wal_checkpoint(TRUNCATE)` but did not fetch and classify the busy result row. Keep SQLite as the authoritative hot-path store unless corrected evidence after a future run justifies a move. Do not turn this into a speculative Postgres migration or a raw WAL-copy maintenance assumption.

Pattern reference: `playground/out/sqlite_soak/summary.md`, `playground/out/sqlite_soak/summary.json`, `Tracked_Resources/modern_degenscope_prd.md:2518-2535`, `Tracked_Resources/modern_degenscope_technical_design.md:429-433`, `Tracked_Resources/modern_degenscope_technical_design.md:530-532`, `Resources/prompts/modern_degenscope_prompt_pack/30_sqlite_storage_soak_benchmark_and_postgres_gate.md`.

### 5.3 Add Twitter-Fetcher-style logging fanout

Extend `src/degenscope_v2/shared/logging_config.py` so the current structured logging path keeps working while also routing operational logs into per-layer/component files and a shared error log. Verify the actual component names from the live package before naming files, and keep the existing redaction and main sink behavior intact. This should mirror the operational pattern in the Twitter-Fetcher reference without importing its runtime.

Pattern reference: `src/degenscope_v2/shared/logging_config.py`, `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/config/logging.py`, `.vscode/python-style.md`.

### 5.4 Keep boundaries explicit

Preserve the live architecture rules while you finish the product: routes stay transport-focused, services and workers own behavior, persistence owns SQLite durability, Redis stays optional support, and no new work should silently introduce an internal non-Solana execution path.

Pattern reference: `.vscode/python-style.md`, `Tracked_Resources/modern_degenscope_prd.md:2910-2917`, `Tracked_Resources/modern_degenscope_technical_design.md:16-23`, `Tracked_Resources/modern_degenscope_technical_design.md:85-86`.

### 5.5 Align config, tests, and runtime wiring

If a verified code change needs a config key, environment override, file path, or runtime wiring change, add it in the existing configuration surfaces instead of hardcoding values. For this task, the local development soak must explicitly enable the currently default-off product gates that are masking real behavior, then keep the stack running through `scripts/deploy_development.sh` long enough to surface startup, steady-state, restart, maintenance, logging, and persistence issues before fixing them. Cover the change with focused tests and, when useful, a bounded spike under `playground/tests/` with sanitized outputs under `playground/out/`.

Pattern reference: `src/degenscope_v2/core/config.py`, `.vscode/python-style.md`, `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`.

### 5.6 Update prompt-pack continuity only when needed

If the implementation changes a downstream assumption, update the affected prompt-pack file, discrepancy log, or runbook in place so future prompts stay aligned. Do not create a separate handoff document instead of fixing the live instruction surface.

Pattern reference: `Resources/prompts/modern_degenscope_prompt_pack/02_validated_anchor_inventory.md`, `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md`, `Resources/prompts/modern_degenscope_prompt_pack/post_task_verification_runbook.md`, `Resources/prompts/modern_degenscope_prompt_pack/33_final_audit_and_rollout_verification.md`.

## 6) Implementation Rules

- Verify the live repo first, then research external references or current upstream behavior only when the local contract is unclear.
- Treat every proposed fix in this prompt as a hypothesis until the live code, tests, and artifacts confirm it.
- Do not rely on memory, stale prompt wording, or proposed-only design text when the live repository says otherwise.
- Keep the change set atomic, but finish the full behavior path for any defect you touch: code, tests, artifacts, and any necessary config.
- Preserve unrelated diffs and do not revert user changes.
- Use `poetry run` for tests, spikes, and quality gates.
- Respect `.vscode/python-style.md` as non-negotiable.

## 7) Verification Plan

Run the relevant focused tests for the surfaces you change, plus the storage soak harness, then finish with the required Python gates on `src/`:

- `poetry run python playground/tests/sqlite_soak_benchmark.py --profile all`
- activate the current YAML-controlled product gates in the local dev config used by `scripts/deploy_development.sh`
- `./scripts/deploy_development.sh` followed by a sustained local run long enough to catch startup, maintenance, logging, and runtime regressions
- focused `poetry run pytest` coverage for the changed persistence, logging, runtime, and prompt-alignment surfaces
- `poetry run mypy src/`
- `poetry run black src/ --check`
- `poetry run ruff check src/`

If a gate fails for a pre-existing reason, report the reason explicitly and do not silently downgrade the requirement.

## 8) Deliverables

- Code changes that close the verified remaining product gaps.
- Tests or spikes that prove the new behavior.
- Sanitized artifacts under `playground/out/` for any new or updated spike.
- Minimal prompt-pack or runbook edits only where needed to keep future instructions accurate.
- A concise implementation summary that states what changed, what was verified, and what remains if anything.

## 9) Blocking Conditions

- Any unresolved mismatch between this prompt and the live repo.
- Any storage change that leaves `maintenance-isolation` degraded or weakens SQLite authority without evidence.
- Any logging change that does not produce per-layer/component files plus a shared error log.
- Any attempt to turn this into a documentation-only or gap-matrix task.
- Any new internal non-Solana execution path.
- Any skipped mandatory source gate without a documented cause.

## 10) Mandatory Claim Verification Gate

Before writing a single line of code, re-open the pertinent files and confirm that every module name, function signature, and architectural relationship referenced here is accurate. If anything is off, flag the discrepancy, correct the assumption, and verify the live contract first. Do not proceed on a hunch.

## 11) Detailed Behavior and Pattern References

- **PRD completion surface:** Pattern reference: `Tracked_Resources/modern_degenscope_prd.md:2803-2833`, `Tracked_Resources/modern_degenscope_prd.md:2938-2958`, `Tracked_Resources/modern_degenscope_prd.md:2973-2974`.
- **Storage authority and soak decision:** Pattern reference: `playground/out/sqlite_soak/summary.md`, `playground/out/sqlite_soak/summary.json`, `Tracked_Resources/modern_degenscope_prd.md:2518-2535`, `Tracked_Resources/modern_degenscope_technical_design.md:429-433`, `Tracked_Resources/modern_degenscope_technical_design.md:530-532`.
- **Logging fanout:** Pattern reference: `src/degenscope_v2/shared/logging_config.py:1-220`, `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/config/logging.py:1-214`.
- **Live module inventory:** Pattern reference: `src/degenscope_v2/{core,persistence,monitoring,pumpfun,scopedex,analysis,alerting,social,telegram,trading,web,narrative,scopeforge}`.
- **Prompt-pack continuity:** Pattern reference: `Resources/prompts/modern_degenscope_prompt_pack/02_validated_anchor_inventory.md`, `03_discrepancy_log.md`, `30_sqlite_storage_soak_benchmark_and_postgres_gate.md`, `33_final_audit_and_rollout_verification.md`, `38_post_task_verification_26_31_storage_docs_gate.md`, and `post_task_verification_runbook.md`.
- **Python baseline:** Pattern reference: `.vscode/python-style.md` and `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`.
