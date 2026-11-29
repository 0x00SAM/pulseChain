# Signal Outcomes, Horizon Attribution, and Counterfactual Facts

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_15`
- **Task Type:** `implementation`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `07`, `11`, `12`, `14`
- **Parallel track:** E
- **Finding coverage:** `EIR-ARCH-04`, `09`; plan todo `alpha-subscriptions`
- **Owner Intent / Done-when:** alerts, arms, suppressions, and sampled abstentions receive durable point-in-time outcome facts without rewriting decisions
- **Allowed production change:** intelligence outcome models/repositories/workers/config/lifecycle, reuse of market snapshot parsers, focused tests

## 2) Objective and Business Context

Measure alpha decay, misses, false positives, and unscorable cases across the full denominator. Market reaction is a product outcome, not semantic truth or causal proof.

## 3) Investigation Findings Matrix

| Finding | Required behavior |
| --- | --- |
| Working set expires | Durable decision/enqueue/delivery facts remain |
| Selection bias | High-score plus stratified random low-score abstentions |
| Later data | Append outcome observations; never mutate original cutoff |
| Missing quotes | Explicit unscorable/excluded state |

## 4) Codebase Anchors

- Intelligence decisions/policy ledger from `07` — **consume landed API:** `IntelligenceRepository.record_policy_ledger` / `sample_denominator` / `append_decision_label`; types `PolicyEvaluation`, `DenominatorBucket`, `DecisionLabel`, `IntelligenceFeatureSnapshot`; leakage `playground/out/event_intelligence_replay/leakage_spec.json`. Outcome rows must join decision/evaluation ids and **append** labels/outcome facts — never rewrite `intelligence_decisions` or prior cutoffs. Threshold reclassification → new `DecisionLabel` / policy evaluation version only.
- Existing market snapshot and gainer/copycat horizon patterns — verify live symbols
- `src/degenscope_v2/persistence/store.py`, `maintenance_coordinator.py` (retention owner; not `maintenance.py`)
- `src/degenscope_v2/alerting/alert_router.py` delivery timestamps
- `src/degenscope_v2/shared/measurement_telemetry.py` if present; verify
- Prompt-`13b` coordination facts: `IntelligenceRepository.get_coordination_observation(observation_id=...)` / `list_coordination_observations_by_subject(...)`; model `CoordinationEvidence` (`coordination_observation_id`, `observable_class`, `independence_weight`, `would_suppress_at_json` null until `18` versions thresholds); feature snapshots `coordination_*` on `intelligence_feature_snapshots` via `EventCoordinator._maybe_record_coordination`

## 5) Scope Contract

**In:** decision/enqueue/delivery baselines; configured horizons; future price/mcap, MFE/MAE, peak upside/drawdown, lead time/alpha decay; `true_positive|false_positive|missed_opportunity|unscorable`; policy suppressions and sampled abstentions; completion/retry/retention; join to prompt-`13b` coordination facts (`coordination_observation_id`, `observable_class`, `independence_weight`, null `would_suppress_at_*` counterfactual hooks until `18` versions thresholds).

**Out:** author scoring (prompt `16b`), automatic threshold promotion, causal claims, minute-average entry substitution, trading PnL, or rewriting decisions.

## 6) Behavior Contract

1. Baseline quote and availability are captured at decision/enqueue/delivery as distinct facts.
2. Horizon worker is idempotent, restart-safe, bounded, and lifecycle-owned.
3. Outcome thresholds are versioned; reclassification writes policy evaluation, not historical mutation.
4. Missing/unavailable/provider-failed states remain explicit.
5. Sampling probability/stratum is durable for valid counterfactual analysis.
6. Metrics remain low-cardinality and report by active chain/launchpad offline.
7. Outcome/policy rows that have a coordination observation store its id + class + independence_weight for organic-control calibration (`18`).

## 7) Spike Contract

Reuse repo-verified horizon patterns. Any new provider field or horizon default requires a bounded replay spike before config promotion; do not infer missing prices as zero.

## 8) Implementation Rules

- SQLite authority; no network in transaction.
- Reuse shared clients/parsers and one scheduler owner.
- Preserve cancellation and bounded retries.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_signal_outcomes.py tests/test_intelligence_research_ledger.py tests/test_intelligence_alert_contracts.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover horizon completion, retry/restart, duplicate, missing quote, cutoff leakage, suppressions, stratified sampling, threshold version, and retention.

## 10) Acceptance Evidence Contract

Report horizons/config evidence, sample policy, outcome taxonomy, lifecycle owner, commands, and unscorable cases. State that reactions do not prove semantic correctness.

## 11) Deliverables

- Outcome facts/worker/store/config and focused tests.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Full-denominator outcomes | worker/store | sampling tests | author alpha `16a/b` |
| Point-in-time integrity | immutable baselines | leakage tests | none |
| Alpha decay | horizon metrics | deterministic fixture tests | live scoreboard `19` |

## 13) Mandatory Claim Verification Gate

Re-open current snapshot/horizon/maintenance/delivery symbols and ledger schema. Confirm provider fields and timestamps exist before use. Record missing or renamed anchors in `03_discrepancy_log.md`; spike unverified fields rather than inventing defaults.
