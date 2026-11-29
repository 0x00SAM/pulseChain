# Point-in-Time Research Ledger and Leakage Contract

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_07`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_06`
- **Parallel track:** none
- **Finding coverage:** `EIR-ARCH-04`, plan todo `research-ledger`
- **Owner Intent / Done-when:** immutable feature/candidate/policy snapshots preserve the full denominator and can be replayed without future leakage
- **Allowed production change:** intelligence ledger models/repositories/migrations, replay manifest tooling, focused tests

## 2) Objective and Business Context

Make decisions, abstentions, failures, and later labels independently auditable. The one-hour working set is operational acceleration, not a research dataset.

## 3) Investigation Findings Matrix

| Finding | Current risk | Required control |
| --- | --- | --- |
| `EIR-ARCH-04` | Alerts dominate durable evidence; abstentions disappear | Full-denominator policy ledger |
| Leakage | Later engagement/market/reputation can contaminate replay | Per-feature `available_at` and cutoff |
| Counterfactual bias | Selection probability not recorded | Candidate set, rank, propensity, policy version |

## 4) Codebase Anchors

- `src/degenscope_v2/intelligence/` and migrations from prompt `06`
- `src/degenscope_v2/persistence/store.py`
- `src/degenscope_v2/persistence/maintenance_coordinator.py` / `persistence.retention` — live retention owner (prompt historically said `maintenance.py`; that path does not exist — see `03_discrepancy_log.md`)
- `playground/out/event_intelligence_replay/corpus_manifest.json`
- `Resources/prompts/external/grok_ct_author_alpha.md`, `research_paper_1.md`

## 5) Scope Contract

**In:** immutable point-in-time feature snapshots; candidate sets/ranks/selection probabilities; source/model/schema/prompt/calibrator versions; missingness/failure states; alerted/armed/narrative/abstained/unresolved/policy-blocked denominator; replay manifests and retention ownership.

**Out:** learned production model, thresholds, author promotion, rewriting historical facts, storing secret/raw auth data, or using future outcomes as input features.

## 6) Behavior Contract

1. Every feature records observation time and availability time; each decision records an exact cutoff.
2. Historical replay filters by availability, not row creation order alone.
3. Later labels append to immutable decision facts; threshold sweeps never rewrite prior decisions.
4. Campaign/token/author/narrative grouping keys support purged chronological splits.
5. Retention/pruning has one lifecycle owner and preserves referential integrity.

## 7) Spike Contract

No new provider assumption is required. If retention/FK ordering is unclear, add a bounded spike under `playground/tests/event_intelligence_ledger/` before production schema changes and cite its JSON verdict.

## 8) Implementation Rules

- SQLite remains authority; Redis cannot hold unique research facts.
- Use short transactions and centralized lock retry; no network work in transaction.
- Store bounded normalized evidence/reference hashes, not duplicate unbounded provider blobs.
- Add a machine-readable leakage specification at `playground/out/event_intelligence_replay/leakage_spec.json`; narrative explanation belongs in chat.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_research_ledger.py tests/test_intelligence_persistence.py
poetry run python -m json.tool playground/out/event_intelligence_replay/leakage_spec.json >/dev/null
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Tests must prove cutoff filtering, missingness preservation, denominator sampling, idempotent labels, restart/replay, rollback, and purge integrity.

## 10) Acceptance Evidence Contract

Report schema/model changes, leakage cases tested, retention owner, exact commands, and any fields intentionally excluded. Cite prompt template §8 fallback; keep forensic reasoning in chat.

## 11) Deliverables

- Research/policy ledger tables and typed repository API.
- Leakage spec JSON, replay-manifest support, focused tests.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Full denominator | policy evaluation rows | sampling tests | outcome completion `15` |
| Point-in-time safety | cutoff/available-at contract | leakage tests/spec | model use later |
| Counterfactual logging | candidates/ranks/propensities | round-trip tests | OPE later |

## 13) Mandatory Claim Verification Gate

Re-open prompt `06` outputs, current schema, retention coordinator, corpus manifest, and every named column before editing. Confirm no equivalent ledger already exists. Record conflicting table/retention reality in `03_discrepancy_log.md`; do not create a parallel source of truth.

## 14) Prompt 01 Spike Consumer Contract

**Do not re-author leakage rules from prose.** Copy field semantics from `playground/out/event_intelligence_replay/leakage_spec.json` (emitted by prompt `01` `build_corpus.py`). Row-level cutoffs live in `corpus_manifest.json` (`observed_at`, `available_at`, `market_cutoff_at`, `context_source`).

Use `baseline_decisions.json` as the initial **full-denominator sample** (alerted + abstained + confusion rows). Fixture `expected_outcome` is research truth; `actual_outcome` is legacy substrate only. Handoff: `01_spike_artifact_reference.md`.

## 15) Prompt 06 Landed Contracts (consume — do not redefine)

Prompt `06` shipped the durable foundation. **Extend** it; do not create parallel observation/decision packages or duplicate `intelligence_*` base tables.

| Landed artifact | Path / symbol |
| --- | --- |
| Migration | `034_intelligence_event_contracts` (+ mirrored `schema.sql`) |
| Types | `degenscope_v2.intelligence` — `SocialObservation`, `MarketObservation`, `AlertDecision`, `IntelligenceEvent`, `TokenCandidate`, `EvidenceRef`, `DecisionScores`, `LatencyAttribution`, `FieldAvailability` / missingness |
| Outcomes | `AlertDecisionOutcome`: `alert_now` / `arm_for_market` / `accumulate_narrative` / `abstain` via `map_corpus_expected_outcome()` |
| Persistence | `degenscope_v2.persistence.intelligence_repository.IntelligenceRepository` — `append_observation_revision`, `record_decision`, `upsert_event`, associations/evidence |
| Authority | SQLite only; Redis must not hold unique research facts |

Reuse observation/event/decision IDs and per-field `available_at` / `missingness` already on `SocialObservation` / `MarketObservation` / `AlertDecision` when adding `intelligence_policy_evaluations` and feature snapshots. Do not widen hot observation rows with unbounded provider blobs.
