# Deadline-Bounded Interpretation and Token Association Pipeline

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_09`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_06`, `event_intelligence_replacement_07`, `event_intelligence_replacement_08a`, `event_intelligence_replacement_08b` (consume locked extraction/retrieval/rerank findings); budgets from `event_intelligence_replacement_05`
- **Parallel track:** none
- **Finding coverage:** `EIR-ARCH-01`, `05`, `06`; plan todo `interpretation-pipeline`
- **Allowed production change:** `src/degenscope_v2/intelligence/`, bounded Groq/pair adapters, config models/defaults justified by spikes, focused tests

## 2) Objective and Business Context

Close the epistemic gap without making an LLM the token picker. Jupiter DCA must abstain; ANSEM may link only with semantic support and valid low-cap market evidence. Preserve Role A/B contracts and add Role S independently.

## 3) Investigation Findings Matrix

| Finding | Locked requirement |
| --- | --- |
| Role A | Pre-pair relevance, fail-closed |
| Role B | Top-K movement candidates; provider failure may fail-open only with independent movement plus explicit CA/cashtag relation |
| Role S | Independent semantic claims, fail-closed for tweet-first alert |
| Identity | Exact CA/cashtag/event relation first; fuzzy/dense similarity never establishes mint |
| Timing | `market_too_late` and `internal_budget_exceeded` are orthogonal |

## 4) Codebase Anchors

- `src/degenscope_v2/social/groq_role_gates.py`, `groq_eval_claim.py`, `groq_key_pool.py`
- `src/degenscope_v2/social/signal_ranking.py`, `pair_resolution.py`, `forward_paths.py`
- `src/degenscope_v2/catalyst/cluster_enumerator.py`
- `src/degenscope_v2/contracts/launchpad_mint_shape.py`, `src/degenscope_v2/contracts/identity.py` (use `TokenIdentity.from_address` for EVM/Solana/TON validation)
- Artifacts: `playground/out/role_s_spike/` (**consume `08a_spike_artifact_reference.md` + `role_s_contract.json` payload_v2 only**), `playground/out/entity_retrieval_spike/` (**consume `08b_spike_artifact_reference.md` + verdicts**), `playground/out/media_evidence_spike/` (**consume `08d_spike_artifact_reference.md` for multi-chain validation details**), `event_intelligence_latency/`, `01_spike_artifact_reference.md`, `05_spike_artifact_reference.md`
- **Prompt 06 landed contracts (consume):** `degenscope_v2.intelligence` — `RoleAAssessment` / `RoleBAssessment` / `RoleSAssessment` / `MarketAssessment`, `DecisionScores`, `LatencyAttribution`, `AlertDecision`, `TokenCandidate`, `EntityMention`; persist via `IntelligenceRepository.record_decision` (+ event/association writers). Do not invent a second score/decision schema.
- **Prompt 07 landed contracts (consume):** After each durable decision, persist the research row via `IntelligenceRepository.record_policy_ledger` with `feature_cutoff_at`, `DenominatorBucket`, candidates/ranks/`selection_probability` under an explicit `SelectionPolicy`, and per-feature `IntelligenceFeatureSnapshot` rows (`available_at` + missingness). Reuse `filter_features_by_cutoff` / `map_decision_to_denominator_bucket` / `build_policy_candidates_from_associations`. Do not invent parallel policy/feature tables or rewrite prior decisions for threshold sweeps (append `DecisionLabel` only). Leakage semantics: `playground/out/event_intelligence_replay/leakage_spec.json`.

## 5) Scope Contract

**In:** entity extractor; Role A/B adapters unchanged in meaning; Role S production evaluator; token linker; market timing/provenance scorers; deterministic aggregator inputs; shared monotonic deadline; component versions/reasons/tokens/latency persistence.

**Out:** coordinator routing, webhook merge, alert formatting, Role N/media, outbound search, Groq Batch online, external DB, or trading intent.

## 6) Behavior Contract

1. Role calls are independent, claim-once, lifecycle-client-owned, bounded by accepted stage budgets, and persist success/error/timeout.
2. Role A/S error cannot yield unreviewed `alert_now`; credible evidence may arm. Generic Role B stem collisions cannot fail open.
3. Exact valid CA is strong identity evidence but still requires semantic/market/lineage policy.
4. Pair candidates are chain-matched, suffix/lineage-valid where applicable, liquid, and at or below the configured $50M ceiling; above-ceiling candidates cannot win by score.
5. BTC/ETH/SOL/BNB/TON/GRAM chain/native mentions are context, not author/coordination penalties; explicit low-cap target evidence controls resolution.
6. Every result records component scores, closed reasons, top counterfactual, lexical risk, and latency attribution.

## 7) Spike Contract

Adopt only explicit PROCEED rows from prompts `05`, `08a`, and `08b`; copy frozen Role S prompt/schema by versioned production constant plus parity test. HOLD retrieval/reranker components remain absent, not half-enabled. Never import spike modules.

## 8) Implementation Rules

- Preserve Role A/B prompt constants and their existing regression tests.
- Use config/Pydantic for stage budgets and model names; secrets remain `SecretStr`.
- Run independent evidence producers concurrently only where dependencies allow; preserve cancellation.
- No network await inside SQLite transactions; structured stable logs with low-cardinality reasons.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_interpretation.py tests/test_groq_role_gates.py tests/test_f2_narrow_forward.py tests/test_social_forward_paths.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Required: Jupiter/ANSEM, Role A/S outage, constrained Role B fail-open, exact CA, fuzzy-only abstain, multi-chain/MC/suffix, timeout/cancellation, prompt parity, and token/latency capture.

## 10) Acceptance Evidence Contract

Report adopted spike rows, files/behavior delta, exact gates, per-role versions/failures, commands, and non-adopted options. Cite `AGENTS.md` and prompt template §8 fallback.

## 11) Deliverables

- Typed interpretation components and adapters.
- Focused regression/failure/deadline tests.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Roles A/B preserved; S added | `role_adapters` + `RoleSEvaluator` | role gate regressions + Role S prompt parity | Role N `13a` |
| Market-backed identity | `TokenLinker` RRF+RF + `EntityExtractor` | collision/MC/exact-CA/suffix tests + interpretation replay | lifecycle wiring `11` |
| Deadline/latency | `DeadlineClock` + `LatencyAttribution` on every decision | timeout/outage aggregator + pipeline tests | load GO `19` |
| Locked corpus flips | Jupiter abstain; PRE-MINT arm; ANSEM-ANSOM cashtag wins; ANSEM-PASS retweet abstain | `interpretation_decisions.json` | cutover scoreboard `19` |

## 13) Mandatory Claim Verification Gate

Re-open all live role/ranking/linker symbols and every consumed artifact row. Confirm prompts, models, config keys, and failure semantics have not drifted and no component already exists. On mismatch, stop and update `03_discrepancy_log.md`; do not reinterpret a HOLD row as PROCEED.

## 14) Prompt 01 Spike Consumer Contract

**Locked acceptance tests** (interpretation path must flip Jupiter/PRE-MINT confusion; compare via `run_interpretation_pipeline.py` → `interpretation_decisions.json`):

| Row | Tweet id | Must achieve |
| --- | --- | --- |
| `EIR-JUPITER-DCA` | `2076025979492028858` | `abstain` (not stem `dca` alert) |
| `EIR-ANSEM-PASS` | `2076128603524276451` | `abstain` when manifest/fixture `tweet_kind=retweet` (`retweet_not_independent` / online-association exclusion). ANSEM **content** `alert_now` + stem `ansem` is verified on `tweet_kind=original` unit/replay paths (same cashtag text), not by overriding retweet exclusion. Pure retweet exclusion also covered by `EIR-RETWEET`. |
| `EIR-BYTE-NUTHOUSE` | `2075949469200187884` | preserve pass (`alert_now`) |
| `EIR-ANSEM-ANSOM` | `2075951140672286755` | cashtag `ansem` wins over fuzzy `ansom` (`alert_now`, selected stem `ANSEM`) |
| `EIR-PRE-MINT` | synthetic | `arm_for_market`, not `alert_now` |

Retain `playground/tests/event_intelligence_replay/run_current_baseline.py` as the F2 substrate comparator (cutover ownership is prompt `11`). Do not re-fetch fixtures. Handoff: `01_spike_artifact_reference.md`. See `03_discrepancy_log.md` entry for ANSEM-PASS retweet vs content-pass split (prompt 09).

## 15) Prompt 05 Spike Consumer Contract

**Do not re-derive stage budgets or re-measure dual-lane provider lag.** Consume `05_spike_artifact_reference.md` + `playground/out/event_intelligence_latency/stage_budget_verdict.json`:

| Locked row | Verdict | Implementation duty |
| --- | --- | --- |
| Stage budgets | redesign **PROCEED** | Config/Pydantic defaults from handoff table (local 5 / Groq 350 / market warm 300 / rank 5 / assemble 50; SLO 2000) |
| Market lookups | **PROCEED** cache-first | `max_market_lookups_on_hot_path=1`; no serial multi-stem cascade (**HOLD**) |
| Current F2 ≤2s | **HOLD** | Do not assert legacy path meets SLO; instrument receipt→decision here |
| Deadline | **PROCEED** | Persist timeout/error in denominator; fail-closed A/S for `alert_now` |

Empty historical `latency_samples` is a **measurement gap** (`blocks_implementation: false`) — close by writing samples on the new path. Thin Dex cache-hit census is non-blocking if the cache-first + one-miss policy is enforced.

## 16) Prompt 08a Spike Consumer Contract

**Do not re-run Role S Groq soak, re-open Groq structured-output docs, or revive the superseded v1 softened-gate freeze.** Consume `08a_spike_artifact_reference.md` and:

| Locked input | Source | Value / duty |
| --- | --- | --- |
| Prompt/schema versions | `role_s_contract.json` | `role_s_semantic_classifier_2026_07_12_payload_v2` / `role_s_schema_v2_2026_07_12_payload` |
| Response format | same | `json_object` only (`json_schema` unsupported on `llama-3.1-8b-instant`) |
| User payload | `payload_schema` in contract | Lean epistemic JSON; **omit** `tweet_id`, Premium `verified`, followers, engagement, t.co URLs, `alert_prior` |
| `author_context` | `author_dossiers.json` shape | Descriptive only (`account_class`, affiliations, products, collision_terms, reach_band, summary_text). Omit when cache miss; never invent; never send alert policy |
| Mandatory regressions | `verdict.json` / `role_s_replay.json` | Jupiter: `protocol_product` **and** `abstain=true`; ANSEM: `specific_low_cap_token` + cashtag, `abstain=false`; Sendor cashtag; `EIR-PROTOCOL-LOWCAP-MENTION` (protocol_official ≠ auto-abstain) |
| Overall Role S contract | `verdict.json` | **PROCEED** — copy into production Role S evaluator + parity test |
| Budget envelope | `verdict.json` `budget_fits` | **HOLD (measurement/envelope only)** — `blocks_implementation: false`, `blocks_cutover: false` (soft report). Do not block Role S wiring |
| Corpus abstain exact ~0.48 | oracle metrics | **Calibration residual** — `blocks_implementation: false`; improve via research ledger / lingua fixtures; do not HOLD Role S production path |
| Production dossier store | residual | **Capability for enrichment only** — `blocks_implementation: false` for Role S itself (omit field until cache exists); dossier refresh ownership → `16*` / bounded follow-up, not a STOP for `09` |

Parity tests must assert frozen system prompt + lean payload builder behavior against the four mandatory rows above (fixture paths under `playground/out/event_intelligence_replay/fixtures/`).

## 17) Prompt 08b Spike Consumer Contract

**Do not re-run extraction, candidate retrieval, or pair reranker spikes, or re-open provider docs.** Consume `08b_spike_artifact_reference.md` and:

| Locked input | Source | Value / duty |
| --- | --- | --- |
| CA Validation Authority | `08d_spike_artifact_reference.md` | Use `TokenIdentity.from_address()` (`src/degenscope_v2/contracts/identity.py`) for Solana, EVM, and TON addresses. Raw regex extraction is superseded. |
| Candidate Retrieval | same | Hybrid RRF combining Lexical/Fuzzy matching and TF-IDF Cosine Similarity. |
| Pair Reranking | same | ML GBDT/Random Forest Classifier utilizing text similarity, temporal age, liquidity, and market cap. |
| SpaCy NLP Model | `resource_profile.json` | **HOLD** due to missing dependency in environment — non-blocking. |
| FlashRank Reranker | same | **HOLD** due to missing dependency in environment — non-blocking. |

