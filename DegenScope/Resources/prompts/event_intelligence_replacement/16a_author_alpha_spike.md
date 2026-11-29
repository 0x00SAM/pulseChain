# Author Alpha Priors and Ranking Spike

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_16a`
- **Task Type:** `spike`
- **Priority:** P1
- **Target Branch/Range:** main
- **Depends on:** `01`, `02`, `15`
- **Parallel track:** E
- **Finding coverage:** `EIR-GATE-06`, plan todo `alpha-subscriptions`
- **Owner Intent / Done-when:** uncertainty-aware author capability posteriors beat follower/mean baselines without leakage or copied-call inflation
- **Allowed production change:** `playground/tests/author_alpha_spike/`, `playground/out/author_alpha_spike/` only

## 2) Objective and Business Context

Validate multi-lane credibility for early discovery and precision. Unknown authors receive neutral uncertainty and bounded exploration, not automatic block.

## 4) Codebase Anchors

- `src/degenscope_v2/intelligence/` outcome facts from prompt `15`
- `src/degenscope_v2/social/models.py` / launchpad `author_history`
- `Resources-tracked/TwitterFetcher_API_Documentation.md` and
  `Resources/prompts/external/GROQ/DegenScope_author_dossier_request.md` for the
  normalized profile+dossier enrichment shape that will later populate the local
  dossier JSON
- Bags Social Lead profile/scoring path — verify live symbols
- `Resources/prompts/external/grok_ct_author_alpha.md`
- Reference matrix rows for TrueSkill/TTT/MAPIE/OPE
- Prompt-`13b` coordination reads: `IntelligenceRepository.list_coordination_observations_by_subject` + fields `earliest_source_rank`, `independence_weight`, `text_fingerprint`, `observable_class` — consume; do not recompute working-set bursts in the spike
- **Descriptive Role S `author_context` dossiers** (shape frozen in `08a_spike_artifact_reference.md` / `playground/out/role_s_spike/author_dossiers.json`) are **not** measured alpha. Do not conflate Grok identity summaries with Bayesian capability posteriors; a future dossier cache may feed Groq payloads while alpha snapshots feed the aggregator/provenance scorer only.

## 5) Scope Contract

**In:** independent observation key `(author_id,event_id,token_identity,lane)`; capabilities `entity_precision`, `early_discovery`, `movement_follow_through`, `risk_warning_precision`, `narrative_leadership`, `independence`; hierarchical/time-decayed priors; effective sample size; conservative lower bounds; delayed outcomes; lift over followers/means; durable **cross-launch cohort** features (authors co-appearing across distinct `token_identity` launches within versioned windows) feeding the `independence` posterior — consume prompt-`13b` earliest-source / independence facts, do not recompute working-set bursts.

**Out:** production thresholds/code, follower count as alpha, copied tweets as independent calls, hidden manual labels, or Bags Social Lead replacement.

Measurement gaps stay explicit:

- Missing follower/profile rows are a measurement gap, not a blocker.
- Synthetic role accounts remain synthetic unless a live profile or user-provided
  dossier resolves them.
- If a handle is unresolved in TwitterFetcher but appears in the replay corpus,
  keep the row in the corpus and mark the profile-specific fields as unavailable
  instead of dropping the author.

## 6) Behavior Contract

| Hypothesis | Gate |
| --- | --- |
| Point-in-time posterior is leakage-free | Mandatory PROCEED |
| Lower-bound ranking beats follower/mean baseline | PROCEED with pre-registered paired metric |
| New authors remain explorable | Mandatory PROCEED |
| Copied/post-move/wrong-token calls are handled explicitly | Mandatory PROCEED |
| Selected method meets hot-read budget | PROCEED for production snapshot |

## 7) Spike Contract

- Pre-register chronological grouped splits and metrics before fitting.
- Scripts: `build_author_observations.py`, `benchmark_author_models.py`.
- Artifacts: `author_observation_manifest.json`, `author_model_comparison.json`, `prior_contract.json`, `verdict.json`.
- Reject external numeric priors. Confirm license before using TTT source; otherwise compare repo-implementable Bayesian baseline.
- Record confidence intervals and sample-size limitations.

## 9) Verification Plan

```bash
poetry run python playground/tests/author_alpha_spike/build_author_observations.py
poetry run python playground/tests/author_alpha_spike/benchmark_author_models.py
poetry run python -m json.tool playground/out/author_alpha_spike/verdict.json >/dev/null
```

## 10) Acceptance Evidence Contract

Report splits, sample sizes, leakage controls, baseline/model metrics, credible-bound behavior, hot-read cost, and HOLD rows. No author IDs in metric labels or chat examples unless sanitized.

## 11) Deliverables

- Four artifacts consumed by `16b`, `17b`, and `19`.

## 13) Mandatory Claim Verification Gate

Verify live outcome columns, `author_history` meaning, Bags Social Lead separation, reference licenses, and no existing alpha snapshot owner. Record drift in `03_discrepancy_log.md`; do not tune on final holdout.

Confirm that any future dossier cache is built from the normalized Grok/TwitterFetcher
projection, not raw prose, and that unresolved follower coverage is reported as an
explicit measurement gap rather than a capability blocker.
