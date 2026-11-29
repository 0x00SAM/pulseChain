# Dual-Lane Revision Merge and Candidate Policy

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_10`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_04`, `event_intelligence_replacement_06`, `event_intelligence_replacement_07`, `event_intelligence_replacement_09`; required dual-lane rows PROCEED
- **Parallel track:** none
- **Finding coverage:** `EIR-ARCH-02`, `EIR-GATE-02`
- **Owner Intent / Done-when:** partial and complete Twitter revisions merge monotonically, materially re-evaluate once, and select only context-complete eligible candidates
- **Allowed production change:** intelligence ingest/revision modules, narrow Twitter route/working-set adapters, dedupe helpers, focused tests

## 2) Objective and Business Context

Exploit the early event without misclassifying hidden quote/reply/retweet context. Observation merge and once-only alert side effects are separate concerns.

## 3) Investigation Findings Matrix

| Finding | Live behavior | Required behavior |
| --- | --- | --- |
| Fast shape | No relation/entities/full author | Provisional ingest/arm only unless spike row allows more |
| Loser lane | Merges but skips forward evaluation | Material revision re-evaluates under revision hash |
| Tweet kind | Fast payload appears original | Full event establishes kind; retweets online-ineligible |
| Context storage | Working set drops parent/quote body/media | Bounded evidence references/context in intelligence store |

## 4) Codebase Anchors

- `src/degenscope_v2/web/routes/twitterfetcher.py` — cross-lane claim
- `src/degenscope_v2/social/working_set_ingest.py`
- `src/degenscope_v2/persistence/social_working_set_repository.py` — `merge_working_set_row`
- `src/degenscope_v2/social/tweet_kind.py`, `tweet_syndication_client.py`
- `src/degenscope_v2/social/content_exclusion.py`
- `playground/out/twitter_dual_lane_spike/verdict.json`, `capability_matrix.json`, `arrival_latency.json`, `merge_replay.json`, `syndication_matrix.json`
- `Resources/prompts/event_intelligence_replacement/04_spike_artifact_reference.md` — locked dual-lane contract
- `playground/out/event_intelligence_replay/baseline_decisions.json` — retweet baseline confusion (`EIR-RETWEET`)
- `01_spike_artifact_reference.md` — CDN unwrap finding (samples only; not dual-lane ground truth)

## 5) Scope Contract

**In:** provider-to-observation adapters; monotonic merge; material-change fingerprint; revision evaluation claim; candidate eligibility/ranking; parent hydration only when decision-critical; author/content exclusions before Groq; retweet exclusion; stored role evaluation invalidation/versioning for materially changed input.

**Out:** final coordinator outcomes, old-path deletion, new provider session, unbounded CDN calls, or duplicate alerts.

## 6) Behavior Contract

1. Always persist/merge both events keyed by tweet id regardless of cross-lane side-effect claim.
2. Preserve earliest receive time; add richer valid fields without replacing complete data with partial data.
3. Material changes include completeness, entities/CA/stems, author evidence, relation/context, or corrected kind; same material hash is no-op.
4. Fast event performs exclusions, exact extraction/cache lookup, and arm eligibility. `alert_now` requires its explicit prompt `04` PROCEED row.
5. Full event classifies kind; originals/quotes/replies may proceed; retweets cannot enter online association.
6. Candidate order: exact moving CA, explicit cashtag, active event id, semantic narrative membership, exact stem; fuzzy/dense only expand.
7. Prior abstention is offline-only; only latest alert/arm/narrative state can join market-first online candidates.

## 7) Spike Contract

Implement exactly the accepted merge/context/direct-fast rows from prompt `04`. If CDN reliability row is HOLD, missing required parent context must arm/abstain, not guess. Never import spike code.

## 8) Implementation Rules

- Keep existing cross-lane key for once-only legacy side effects until cutover; add a versioned revision/material claim without making Redis authoritative.
- SQLite idempotency must survive Redis outage/restart.
- Reuse lifecycle-owned syndication client and bounded timeout; no per-event client.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_intelligence_dual_lane.py tests/test_social_substrate_dedupe_merge.py tests/test_soak_enable_tweet_kind.py tests/test_scopesocial_twitterfetcher_adapter.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover either order, duplicate same revision, new-tweet-only, hidden quote/reply/RT, CDN failure, material re-eval, stale Groq input, Redis outage, restart, and exactly-once side effects.

## 10) Acceptance Evidence Contract

Report consumed verdict rows, merge fields/material hash, dedupe ownership, exact tests/gates, and degraded behavior. Forensic analysis stays in chat.

## 11) Deliverables

- Revision ingest and candidate policy.
- Dual-lane/restart/failure tests.

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Monotonic revisions | `DualLaneRevisionService` + `append_observation_revision` | both-order + restart tests | coordinator routing `11` |
| Material re-eval once | SQLite `inserted_revision` + Redis `intel_revision_eval` | duplicate/loser/restart/Redis-disabled tests | live cutover `20` |
| Context-safe candidates | `CandidatePolicy` + `ParentContextHydrator` | kind/context/CDN/RT tests | Role N `13a`; market-first reuse `12` |

## 13) Mandatory Claim Verification Gate

Re-open route, merge, tweet-kind, syndication, exclusion, and prompt `04` artifact. Confirm current loser behavior and key semantics. If already changed, test live behavior before editing and record discrepancy; do not overwrite unrelated `alert_router.py` changes.

## 14) Prompt 01 Spike Consumer Contract

Current substrate alerts on `EIR-RETWEET` despite fixture `expected_outcome: abstain` (`expected_abstain_alerted` in `baseline_decisions.json`). CDN fixtures lack nested `retweeted_status`; webhook merge must establish kind and exclude retweets from online association. Use prompt `01` row as **failure evidence**, not as syndication-only proof. Handoff: `01_spike_artifact_reference.md`.

## 15) Prompt 04 Spike Consumer Contract

**Primary consumer of the dual-lane spike. Do not re-open TF `_build_tweet_detected_payload`, re-parse production logs for lag, or re-probe CDN unwrap.** Consume `04_spike_artifact_reference.md` and all five `playground/out/twitter_dual_lane_spike/*.json` artifacts.

Locked implementation inputs:

| Input | Source | Required behavior |
| --- | --- | --- |
| Fast payload partial | `capability_matrix.json` | Provisional ingest/arm/extract/exclude only; kind untrusted |
| Both arrival orders + lag | `arrival_latency.json` | Merge regardless of order; do not hardcode 500ms |
| Monotonic merge | `merge_replay.json` | Earliest receive + richest valid fields |
| Material re-eval | `merge_replay.json` + `verdict` PROCEED | Hash-gated once-only re-eval closes loser `evaluate_forward_paths=False` gap |
| CDN parent hydration | `syndication_matrix.json` | Decision-critical only; abstain/arm on error |
| Direct fast `alert_now` | `verdict` **HOLD** | Must not enable |
| New-tweet-only | `non_blocking_measurement_gap` | **Implement as complete-lane-only happy path.** Synthetic single-lane tests required; live exclusive-account census is optional and must not HOLD this prompt |

Counterexample case ids for tests: `retweet_hidden_on_fast`, `quote_hidden_parent`, `reply_hidden_parent`, `original_truncated_then_full`.

## 16) Prompt 06 Landed Contracts (consume — wire routes here)

| Landed API | Use in prompt `10` |
| --- | --- |
| `social_observation_from_webhook_data` | Provider → `SocialObservation` (fast → `tweet_kind=unknown`, provisional) |
| `merge_social_observation_revision` | Pure monotonic merge; returns `material_changed` + hash |
| `compute_material_revision_hash` | Fingerprint fields: `text`, `text_complete`, `tweet_kind`, `quoted_tweet_id`, `name_stems`, `cas`, `cashtags` (`MATERIAL_REVISION_HASH_VERSION=v1`) |
| `IntelligenceRepository.append_observation_revision` | Durable head + append-only revisions; idempotent on `(observation_id, material_revision_hash)` |
| `ObservationAppendResult.material_changed` | Gate once-only re-eval claim (closes loser `evaluate_forward_paths=False`) |

Do **not** reimplement merge inside the webhook route. Keep working-set merge for the legacy F-path; intelligence merge is the event-core authority. Fast-lane `alert_now` remains HOLD.

## 17) Downstream handoff — social-first `market_lookup` (do not skip in `11`)

Lifecycle wiring in `web/main.py` injects a **deliberate stub**:

```python
async def _market_lookup(stems, chain_id) -> list[LinkablePair]:
    return []
```

This is **not** a “missing Groq keys” issue and **not** complete social-first interpret. Dual-lane merge / Role S / ledger can run; **token linker has no live pairs** until prompt **`11`** replaces the stub (cache-first + ≤1 hot-path lookup). Prompt **`12`** owns market-first **producer bridges** only — it must not be used as an excuse to leave social-first lookup empty.
