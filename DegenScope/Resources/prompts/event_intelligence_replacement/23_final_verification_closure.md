# Final Event Intelligence Replacement Verification and Closure

> **Handoff from prompts 20/21 (2026-07-16).** Cutover + delivery cleanup are
> production-landed. Closure must verify against **owner-corrected** reality
> (full legacy deletion, no dual-delivery, clean-slate schema, ≤30d retention,
> launchpad→EI, exact-CA skip Groq) — not the original staged-rollback plan text
> in prompts `18`/`20` bodies. Also consume `ei_sole-owner_cutover` plan decisions
> recorded in `03_discrepancy_log.md`.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_23`
- **Task Type:** `verification`
- **Priority:** P0
- **Target Branch/Range:** completed series branch
- **Depends on:** `22`; all required prior prompts complete or explicitly blocked
- **Parallel track:** none
- **Finding coverage:** all `EIR-*`, all plan todos
- **Owner Intent / Done-when:** live code, artifacts, tests, config, docs, and cleanup independently prove the replacement or identify explicit residual owners
- **Allowed production change:** bounded fixes proven by closure; no redesign or new feature

## 2) Objective and Business Context

Re-read the original plan **and** 2026-07-16 owner corrections in the discrepancy
log; verify scope against the actual diff. Do not close from prior chat summaries.

## 4) Codebase Anchors

- `.cursor/plans/event_intelligence_core_b73753b0.plan.md` (series intent)
- Owner cutover plan decisions in `03_discrepancy_log.md` (2026-07-16 entries)
- `00_event_intelligence_series_overview.md`, `03_discrepancy_log.md`
- All `playground/out/` artifacts named by this series
- `Resources/prompts/event_intelligence_replacement/01_spike_artifact_reference.md` — prompt `01` completion handoff
- `src/degenscope_v2/intelligence/` (incl. `observation_ingest.py`, `author_alpha/qualification.py`), webhook, persistence (`schema.sql` + `001_clean_slate_baseline` only), lifecycle, alerting, market producers
- `config/`, focused tests, aligned knowledge-base/API docs

## 5) Scope Contract

**In:** requirement traceability, code/artifact/config/doc review, replay/SLO/failure/restart reruns, dead-path/consumer scan, full Python gates, residual-risk ownership.

**Out:** new architecture, threshold tuning, unrelated cleanup, remote deploy, or rewriting evidence.

## 5b) Explicit residual owners (must classify PASS vs CONDITIONAL_PASS)

| Residual | Closure action |
| --- | --- |
| ScopeForge / `narrative_repository` SQL on dropped `narrative_cluster_*` | Soft-fail/delete readers **or** mark ScopeLab offline-only with docs |
| Offline `analysis/entity_graph.py` (no repository) | Delete export or document shadow-only |
| Playground scoreboard importing deleted `intelligence/evaluation/` | Rewrite offline tooling or retire scripts |
| Historical `SCOPE_SOCIAL_*` formatters | Keep read-only; prove zero producers |
| `market_snapshots_raw_json_strip_after_days` / unimplemented strip | Confirm config honesty or implement in maintenance |
| Coordination suppression still off | Record as policy defer, not cutover failure |

## 6) Behavior Contract

Closure PASS requires:

1. Every plan todo maps to implemented/verified evidence or explicit owner-approved defer.
2. Jupiter/ANSEM and regression suites pass; all active chains reported separately.
3. Four outcomes, Roles A/B/S/N, dual revisions, market bridges, ledgers, alerts, outcomes, author alpha + operator curation integration (`17b`) match enabled scope — no intelligence TF monitor mutation.
4. Receipt→decision p95 meets two seconds under accepted workload; stalled calls remain in denominator.
5. Restart/replay, Redis outage, provider failures, cancellation, Argus, dedupe, and no-network-in-transaction assertions pass.
6. One delivery owner per live family; legacy F1/F2/F3/reverse **producers deleted** (not parked); no dual-delivery knobs.
7. No hidden trade path, secret leak, external runtime import, write-only producer, or stale docs claim.
8. Bags Social Lead remains intact unless separately proven superseded.
9. Clean-slate schema boots; retention caps ≤30d; SQLite authority / one `PersistenceStore` unchanged.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_*.py tests/test_groq_role_gates.py tests/test_social_alert_link_preview.py tests/test_catalyst_corroboration_regression.py
poetry run python playground/tests/event_intelligence_replay/run_evaluation_scoreboard.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
git diff --check
```

Also validate every JSON verdict/scoreboard parses and references the current SHA/version.

## 10) Acceptance Evidence Contract

Completion chat follows `AGENTS.md`: requirement table (requirement, implementation, proof, gaps), exact commands/results, fixes made, source claims re-opened, discrepancies, residual risks with owner/stop condition, and final `PASS|CONDITIONAL_PASS|FAIL`. Forensic narrative stays in chat.

## 12) Requirement Traceability

Map all nine plan todos and `EIR-ARCH/GATE` rows to files, tests, artifacts, and remaining owners. No “verified manually” without a path/command.

## 13) Mandatory Claim Verification Gate

Re-open the plan, overview, every completion artifact, live implementation/config/schema, and documentation before verification. Confirm branch SHA and artifact versions align. Treat all prior reports as hypotheses; stale/missing proof is a blocker, not PASS evidence.

## 14) Prompt 01 Spike Consumer Contract

Closure must re-run (not trust chat) prompt `01` baseline and confirm Jupiter/ANSEM gate rows against `01_spike_artifact_reference.md`. Pre-replacement baseline SHA `10557966` documented Jupiter FP (`expected_abstain_alerted`); post-replacement must clear that bucket for `EIR-JUPITER-DCA`.
