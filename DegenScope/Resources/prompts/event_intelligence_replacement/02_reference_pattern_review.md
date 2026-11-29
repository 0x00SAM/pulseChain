# Bounded Reference-Pattern Review

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_02`
- **Task Type:** `spike`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_00`
- **Parallel track:** B
- **Finding coverage:** plan todo `reference-pattern-review`
- **Owner Intent / Done-when:** prioritized repositories are cloned and their smallest relevant modules are mapped to bounded DegenScope patterns
- **Allowed production change:** `External_Projects_to_Reference/`, `playground/out/event_intelligence_reference_review/`; no `src/`, config, tests, or dependency files

## 2) Objective and Business Context

Learn production-grade patterns without importing an external architecture or making the clones dependencies. Record exact commit so later prompts can adapt only proved seams.

## 4) Codebase Anchors

- `AGENTS.md`; `.cursor/plans/event_intelligence_core_b73753b0.plan.md`
- `Resources/prompts/external/claude_social_event_system_references.md`
- `Resources/prompts/external/grok_social_event_system_references.md`
- `External_Projects_to_Reference/Twitter-Fetcher/` — existing reference pattern
- `src/degenscope_v2/persistence/store.py`, `social/groq_role_gates.py`

## 5) Scope Contract

**Clone/review:** `dottxt-ai/outlines`, `online-ml/river`, `asg017/sqlite-vec`, `QUT-Digital-Observatory/coordination-network-toolkit`, `PrithivirajDamodaran/FlashRank`, `sublee/trueskill`, `scikit-learn-contrib/MAPIE`, `st-tech/zr-obp`, `liamca/sqlite-hybrid-search`.

**Conditional:** clone `glandfried/TrueSkillThroughTime.py`

**Out:** package installation or runtime imports.

## 6) Behavior Contract

| Concern | Required output |
| --- | --- |
| Reproducibility | Remote URL, resolved SHA, branch/tag. |
| Minimal seam | Exact modules/tests to inspect and pattern they demonstrate |
| Fit | Python/type/lifecycle/persistence assumptions versus DegenScope |
| Adoption boundary | `adapt`, `spike-first`, or `reject`, with downstream prompt id |

## 7) Spike Contract

- Clone into uniquely named children of `External_Projects_to_Reference/`; do not alter existing clones.
- Inspect source and tests, not only READMEs.
- Write `playground/out/event_intelligence_reference_review/clone_ledger.json`, `pattern_matrix.json`, and `verdict.json`.
- Required pattern rows: SQLite vector/FTS/RRF, TextClust lifecycle/replay, local reranking, coordination windows, author uncertainty, OPE/propensities, calibration, and structured output.
- A clone/auth/network failure is HOLD for that optional pattern, not permission to invent behavior.

## 9) Verification Plan

```bash
poetry run python -m json.tool playground/out/event_intelligence_reference_review/clone_ledger.json >/dev/null
poetry run python -m json.tool playground/out/event_intelligence_reference_review/pattern_matrix.json >/dev/null
git status --short
```

Expected: each successful clone has a SHA row; modified paths are limited to allowed locations; no `pyproject.toml`/lock/config/source change.

## 10) Acceptance Evidence Contract

Follow `AGENTS.md` and prompt template §8. Completion chat lists successful/blocked clones, strongest patterns, rejected assumptions, and downstream consumers. JSON contains no credentials or private remote URLs.

## 11) Deliverables

- Reference clones and three machine-readable artifacts.
- Explicit no-runtime-dependency statement.

## 13) Mandatory Claim Verification Gate

Before cloning, verify parent directory, existing clone names/remotes, source URLs from the research file. Never overwrite a dirty/reference checkout. Record changed upstream availability in `03_discrepancy_log.md`.
