# Versioned Author Alpha Snapshots

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_16b`
- **Task Type:** `implementation`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `15`, `16a` required rows PROCEED
- **Parallel track:** E
- **Finding coverage:** `EIR-GATE-06`
- **Owner Intent / Done-when:** versioned multi-capability author snapshots update from independent outcome facts and serve conservative point-in-time reads
- **Allowed production change:** intelligence author models/repositories/service/config/lifecycle, bounded coordinator/provenance integration, focused tests

## 2) Objective and Business Context

Convert accepted author-model evidence into durable snapshots without making popularity or one lucky hit authoritative.

## 3) Investigation Findings Matrix

| Finding | Required behavior |
| --- | --- |
| `author_history.hits_*` | Promotion-frequency context only |
| Follower/verification | Context, never alpha |
| Delayed outcome | Recompute/version snapshot without rewriting old snapshot |
| Unknown author | Neutral wide uncertainty plus exploration eligibility |

## 4) Codebase Anchors

- `playground/out/author_alpha_spike/`
- `src/degenscope_v2/intelligence/` outcomes/research ledger — join via `author_id` / grouping keys on `intelligence_policy_evaluations` and the landed `intelligence_signal_outcomes` rows; consume `SignalOutcomeRecord`, `SignalOutcomeEligibilityState`, `SignalOutcomeMeasurementState`, `SignalOutcomeClass`, `SignalOutcomeStageSnapshot`, and `SignalOutcomeHorizonResult` rather than inventing a parallel author feature store that bypasses ledger cutoffs. Snapshot cutoffs must respect prompt-07 `available_at` / `feature_cutoff_at` leakage contract, and the downstream author snapshot must preserve the explicit `excluded` vs `unscorable` distinction carried by prompt `15`.
- `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md` and
  `Resources-tracked/TwitterFetcher_API_Documentation.md` for the normalized
  dossier/profile projection that feeds the snapshot store
- Existing Twitter profile/Bags Social Lead repositories — preserve
- `src/degenscope_v2/persistence/store.py`, `maintenance_coordinator.py` lifecycle

## 5) Scope Contract

**In:** accepted posterior/prior; lane observations; effective sample size; uncertainty/lower bound; snapshot version/time/cutoff; scheduled recalculation; hot-path read; provenance feature integration; cross-launch cohort snapshot fields approved by `16a` (hot-path reads snapshot only); signal-outcome facts from `15`, including `sampled_abstention`, `coordination_observation_id`, `observable_class`, and `independence_weight`.

**Out:** dynamic monitor mutations, alert-family activation, follower-based ranking, Bags profile contract replacement, or thresholds not approved by spike.

Implementation notes:

- Store the normalized dossier projection separately from the raw Grok prose.
- Preserve TwitterFetcher profile facts (`followers_count`, `friends_count`,
  `listed_count`, `statuses_count`, `verified`, `created_at`, `description`,
  `url`) as context records, not as alpha inputs.
- If a row cannot be resolved to live profile data, retain the dossier row and
  mark the profile-specific fields as a measurement gap instead of collapsing the
  record away.

## 6) Behavior Contract

1. One independent call key is enforced; duplicates/copied tweets cannot inflate evidence, and signal-outcome rows preserve the sampled/eligible/excluded states rather than collapsing them into a single denominator.
2. Separate capability posteriors remain separate; no unversioned scalar “alpha.”
3. Snapshot uses only outcomes available at cutoff and preserves prior snapshots, with `unscorable` and `excluded` handled as distinct measurement states.
4. Unknown/new authors receive neutral uncertain output.
5. Coordinator reads are bounded and failure returns unknown, never unsafe allow/block.
6. Author/mint ids stay out of aggregate metric labels.
7. Cross-launch cohort features update the `independence` capability only through versioned snapshots; never invent Twitter raid/organic labels from on-chain wallets.

## 7) Spike Contract

Implement the exact `16a` selection:

- `hierarchical_lower_bound`
- `prior_strength = 2.0`
- `time_decay_half_life_days = 21.0`
- `lower_bound_quantile = 0.8`

Treat pairwise AUC as the ranking proof that cleared the global-mean baseline.
HOLD capabilities remain unknown and cannot influence production decisions.

## 8) Implementation Rules

- SQLite authority, one recalculation owner, short transactions, no network I/O.
- Reuse outcome facts from `intelligence_signal_outcomes`; do not maintain a competing denominator or reclassify historical facts in place.
- Stable model/schema versions and structured reason logs.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_author_alpha.py tests/test_intelligence_signal_outcomes.py tests/test_event_coordinator.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover duplicate calls, delayed outcome, cutoff, new author, separate lanes, restart/recalc idempotency, read timeout/failure, and Bags non-regression.

## 10) Acceptance Evidence Contract

Report adopted prior/model rows, table/service versions, read budget, commands, and unknown behavior. State no subscription or alert cutover occurred.

## 11) Deliverables

- Author observation/snapshot service and tests.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Multi-lane posterior | snapshots + signal-outcome joins | lane tests + signal outcome regression slice | operator integration `17b` (audit export + dossier ingest) |
| Conservative uncertainty | lower-bound reads | new/small-sample tests | calibration ongoing |
| Pairwise rank lift | hierarchical lower bound vs global mean | `16a` pairwise AUC benchmark | none |
| Point-in-time versions | immutable snapshots | cutoff/recalc tests | none |
| Explicit excluded vs unscorable | landed signal outcome states | signal outcomes regression slice | none |
| Normalized dossier projection | Grok/TwitterFetcher structured cache input | prompt contract updated to require machine-readable dossier block | TwitterFetcher enrichment for synthetic-only handles stays measurement-gap classified |

## 13) Mandatory Claim Verification Gate

Re-open prompt `16a` artifacts, live outcome schema, profile/Social Lead paths, and lifecycle. Confirm model/license/version and PROCEED rows. Record conflicts in `03_discrepancy_log.md`; do not collapse capabilities or use followers as alpha.

## 14) Prompt 09 Role S dossier handoff

Prompt `09` Role S lean payload already accepts optional `author_context` (`account_class`, affiliations, products, collision_terms, reach_band, `summary_text` ≤240) and **omits the entire key on cache miss** (never invent; never send alert policy). Prompt `16b` owns the durable dossier/snapshot store and the lookup injected into `InterpretationPipeline` / Role S (`author_dossier_lookup`). Do not change Role S prompt/schema versions (`role_s_semantic_classifier_2026_07_12_payload_v2`). Missing dossier is not a capability blocker for interpretation.

The durable dossier store should consume the normalized Grok/TwitterFetcher
projection, not the raw vendor prose, and should preserve explicit measurement-gap
markers for unresolved or synthetic-only author rows.

## 15) Prompt 17b handoff (operator integration)

Prompt `17b` consumes 16b snapshots for **operator workflows only** — not TwitterFetcher monitor mutation:

- **Curated cross-ref:** compare `intelligence_author_alpha_snapshots` against `Resources/audits/accounts.txt` mirror; export `candidate_for_curation` for launchpad-only high-alpha authors.
- **Grok dossier ingest:** parse `Resources/audits/Curated_Accounts_Grok_Response.md` → `intelligence_author_dossiers` (Role S lookup already wired).
- **Denylist:** export `denylist_candidate` only; operator edits `blocked_authors.json` — no provider demotion API.
- **Out of scope for 17b:** `HIGH_ALPHA_AUTHOR_SIGNAL` activation (prompt `20`); any intelligence-side `POST`/`PATCH`/`DELETE` monitors.

See `03_discrepancy_log.md` §2026-07-13 (17a/17b rescope).
