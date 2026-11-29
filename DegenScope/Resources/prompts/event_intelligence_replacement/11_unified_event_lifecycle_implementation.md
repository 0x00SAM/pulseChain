# Unified Social-First Event Lifecycle

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_11`
- **Task Type:** `implementation`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_07`, `event_intelligence_replacement_09`, `event_intelligence_replacement_10`; budgets/deadline from `event_intelligence_replacement_05`
- **Parallel track:** none
- **Finding coverage:** `EIR-ARCH-01`, `03`; plan todo `unified-lifecycle`
- **Owner Intent / Done-when:** one deterministic coordinator owns social-first event state and the four decisions without sending production alerts yet
- **Allowed production change:** intelligence coordinator/services, lifecycle wiring, typed config for evaluation mode, focused tests

## 2) Objective and Business Context

Replace fragmented decision semantics with `alert_now`, `arm_for_market`, `accumulate_narrative`, and `abstain`. This slice lands social-first ownership additively; legacy paths remain the live delivery owner until cutover.

## 3) Investigation Findings Matrix

| Finding | Requirement |
| --- | --- |
| Fragmented F1/F2/F3/reverse | Shared event identity, evidence, scores, revisions, and decisions |
| Pre-mint evidence | Credible evidence arms rather than disappearing as abstain |
| Deadline failure | Persist explicit internal/external reason; never silent allow |
| Dual alert risk | Evaluation mode only; no second Telegram producer |

## 4) Codebase Anchors

- `src/degenscope_v2/social/substrate_service.py` — current orchestration
- `src/degenscope_v2/social/forward_paths.py`, `armed_watch.py`
- `src/degenscope_v2/intelligence/` outputs from `09`/`10`
- `src/degenscope_v2/core/lifecycle.py`, `web/main.py`
- `src/degenscope_v2/persistence/store.py`
- `Resources/prompts/event_intelligence_replacement/04_spike_artifact_reference.md` — provisional vs revision alert policy
- `Resources/prompts/event_intelligence_replacement/05_spike_artifact_reference.md` — stage budgets + deadline fallback
## 5) Scope Contract

**In:** `EventCoordinator`/equivalent service; event lookup/revision; social-first interpretation; **production social-first `market_lookup`** (replace prompt-10 lifecycle stub); four outcomes; expiry/arming; deterministic score/reason aggregation; lifecycle ownership; evaluation-only adapter from webhook observations.

**Out:** market-first **producer bridges** (ScopeDex/Pump/Bags/Gecko → event re-eval — owned by prompt `12`), product alert triggers, Role N/media, dynamic subscriptions, production cutover, or old-path deletion.

**Do not skip:** leaving `InterpretationPipeline.market_lookup` as `return []` is **not** acceptable for prompt-11 done-when. That stub is an intentional prompt-10 handoff seam, not a finished social-first path.

## 6) Behavior Contract

1. Coordinator consumes typed evidence only; provider payloads do not leak into decision logic.
2. Same event revision is idempotent; newer material revision may upgrade/downgrade before delivery policy, with full history retained.
3. `alert_now` requires identity, semantic, market, timing, provenance, and policy sufficiency; `arm_for_market` requires credible identity/event but insufficient market confirmation.
4. `accumulate_narrative` never identifies a mint without independent token evidence.
5. Every path persists scores/reasons/latency, including timeout, policy suppression, and abstention.
6. Evaluation mode cannot enqueue Telegram or create `TradeIntent`.

## 7) Spike Contract

Use frozen budgets/Role S from prompts `05`/`08a`; no new threshold may be invented. If aggregation thresholds remain unproved, start with versioned conservative rules derived from required corpus expectations and mark calibration fields, not TODO behavior.

## 8) Implementation Rules

- One lifecycle owner; inject existing clients/repositories; awaited stop and cancellation propagation.
- No network I/O in transactions; SQLite event/decision facts precede optional Redis mirrors.
- Stable, low-cardinality event names/reasons.
- Keep a compatibility adapter, not two live alerting owners.

## 9) Verification Plan

```bash
poetry run pytest -q tests/test_event_coordinator.py tests/test_intelligence_interpretation.py tests/test_intelligence_dual_lane.py tests/test_social_substrate_integration.py
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

Cover four outcomes, Jupiter/ANSEM, pre-mint arm, timeout, material revision, restart/replay, Redis outage, cancellation, no alert enqueue, and no trade intent.

## 10) Acceptance Evidence Contract

Report coordinator API, score aggregation/version, lifecycle owner, before/after behavior, commands, and legacy compatibility. State explicitly that live alert ownership has not cut over. **State explicitly that social-first `market_lookup` is no longer `return []`**, with the cache/Dex surface reused and tests proving pairs reach the linker.

## 11) Deliverables

- Social-first coordinator and evaluation-mode wiring.
- Real social-first `market_lookup` injected in `web/main.py` (no empty-list stub when EI is enabled).
- Focused lifecycle/persistence/non-delivery tests (include linker with non-empty pairs).

## 12) Requirement Traceability

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Four outcomes | coordinator decision API | coordinator tests | alerts `14` |
| Durable scored abstention | ledger writes | restart tests | outcomes `15` |
| Social-first pair lookup live | `market_lookup` ≠ `[]` | linker/interpret tests with pairs | market-first bridges `12` |
| Legacy remains sole delivery | compatibility mode | no-enqueue tests | cutover `20` |

## 13) Mandatory Claim Verification Gate

Re-open current substrate/lifecycle and all consumed intelligence contracts. Confirm no duplicate coordinator or alert producer already landed and evaluation config is typed. Record drift in `03_discrepancy_log.md`; do not change production enable flags.

## 14) Prompt 04 Spike Consumer Contract

**Do not re-derive dual-lane policy.** Consume `04_spike_artifact_reference.md` via prompt `10` outputs:

- Provisional `tweet_detected` may arm/extract/exclude; `alert_now` from fast alone is **HOLD**
- Complete `new_tweet` revision may re-score once on material hash change without duplicate Telegram
- Both arrival orders must produce identical durable event state after merge
- Retweets stay online-ineligible once kind is established from the complete lane

Coordinator tests must include material-revision then exactly-once decision; do not invent a second alert producer for loser-lane enrichment.

## 15) Prompt 05 Spike Consumer Contract

**Do not re-soak latency or invent new stage budgets.** Consume `05_spike_artifact_reference.md`:

1. Shared monotonic deadline with stage budgets from `stage_budget_verdict.json` (warm sum ≈855 ms after prompt-09 `pair_rank_and_gates_ms=150` amendment; still under 2000 ms target). See `03_discrepancy_log.md`.
2. On deadline/timeout: `arm_for_market` or scored `abstain` — never silent allow (`deadline_fallback_safe` **PROCEED**).
3. Provider dual-lane inter-event lag stays **outside** the internal deadline denominator (prompt 04).
4. Current-baseline `internal_p95_le_2s` **HOLD** does **not** block coordinator implementation; it blocks claiming legacy F2 already meets the SLO.

Persist latency attribution on every outcome including timeouts. Missing pre-replacement `latency_samples` rows are a non-blocking observability gap closed by this wiring.

## 16) Prompt 06 Landed Contracts (consume — coordinator writes here)

| Landed type / API | Coordinator duty |
| --- | --- |
| `AlertDecisionOutcome` | Sole four-outcome vocabulary |
| `AlertDecision` + `SuppressionKind` | Persist every path incl. epistemic vs policy suppressions |
| `IntelligenceEvent` / `IntelligenceEventRevision` | Event identity + append-safe revisions |
| `DecisionScores` / `LatencyAttribution` | Score vector + orthogonal latency buckets |
| `IntelligenceRepository` | `upsert_event`, `append_event_revision`, `record_decision`, `record_token_association` |

Evaluation mode must write intelligence decisions without Telegram enqueue. Do not redefine outcomes or fork a second event table family.

## 17) Prompt 07 Landed Contracts (consume — full-denominator ledger)

After each durable `record_decision`, also write the research/policy row:

| Landed type / API | Coordinator duty |
| --- | --- |
| `IntelligenceRepository.record_policy_ledger` | Compound insert: `PolicyEvaluation` + feature snapshots + optional labels |
| `PolicyEvaluation.feature_cutoff_at` | Required exact cutoff for replay |
| `DenominatorBucket` + `map_decision_to_denominator_bucket` | alerted/armed/narrative/abstained/unresolved/non_moving/policy_blocked/provider_failure |
| `SelectionPolicy` + candidates/ranks/`selection_probability` | Log true policy (`deterministic_top1` until exploration) |
| `IntelligenceFeatureSnapshot` + `available_at` | Point-in-time features; never future facts |
| `DecisionLabel` | Append-only research truth; never rewrite decision rows |
| Leakage spec | `playground/out/event_intelligence_replay/leakage_spec.json` |

Do not invent parallel policy/feature tables. Retention owner is `MaintenanceCoordinator` family `intelligence_research_ledger` (90d), not the 1h working set.

## 18) Prompt 09 Handoff (consume — do not reimplement interpretation)

Prompt `09` landed a production-complete `InterpretationPipeline` under `src/degenscope_v2/intelligence/interpretation/`. Prompt `11` **wires** it; it must not rewrite assessment fields, association bases, score vectors, latency buckets, claim lanes, or ledger shapes.

| Landed surface | Coordinator duty |
| --- | --- |
| `InterpretationPipeline.interpret(...)` | Call with lifecycle-owned `httpx.AsyncClient`, `GroqKeyPool`, `IntelligenceRepository`, and `store_for_claims=PersistenceStore` so Role S claim-once is live |
| `EventIntelligenceConfig` | Use typed stage budgets (`pair_rank_and_gates_ms=150` per 08b amendment); `max_market_lookups_on_hot_path=1` |
| Four-outcome `AlertDecision` + `record_policy_ledger` | Already written by the pipeline when `persist=True`; coordinator routes outcomes / evaluation mode — do not duplicate decision writers |
| Retweet exclusion | Once `tweet_kind=retweet`, online association abstains (`retweet_not_independent`). `EIR-ANSEM-PASS` retweet-kind → abstain; ANSEM content `alert_now` is original-kind / `EIR-ANSEM-ANSOM` |
| Replay artifact | `playground/out/event_intelligence_replay/interpretation_decisions.json` via `run_interpretation_pipeline.py` (Jupiter/PRE-MINT flipped) |

HOLD remains absent: SpaCy, FlashRank, multi-stem Dex cascade, Role N/media. Soft Role S envelope / dossier miss = measurement/omit-on-miss (`blocks_implementation: false`).

## 19) Prompt 10 Handoff (consume — dual-lane ingest already production-complete)

Prompt `10` landed dual-lane revision ingest + candidate policy. Prompt `11` must **not** reimplement merge, material-hash claims, eligibility order, or webhook observation persistence.

| Landed surface | Coordinator duty |
| --- | --- |
| `DualLaneRevisionService.ingest_webhook` | Already called from `twitterfetcher` for **winner and loser** user-tweet events when `event_intelligence.enabled`; coordinator consumes durable observations/decisions |
| `CandidatePolicy` | Reuse for market-first tweet selection (`rank_social_candidates` / online-eligibility); do not invent a parallel eligibility module |
| `ParentContextHydrator` | Decision-critical CDN hydrate already wired; on failure arm/abstain — never invent nesteds |
| Material re-eval | SQLite `inserted_revision` + `material_revision_hash` is authority; Redis `intel_revision_eval` is fail-open acceleration only |
| Cross-lane Redis `tweet_dedupe_key` | Still owns legacy F-path exactly-once side effects until cutover — keep separate from intelligence revision claims |
| Fast `alert_now` | Remains **HOLD** (`direct_fast_alert_safe`); coordinator must not enable fast-only alerts |
| Groq claims | Intelligence Role S passes `material_revision_hash`; legacy F-path omits hash |
| Lifecycle | `web/main.py` injects `dual_lane_revision_service` / optional `interpretation_pipeline` when enabled |
| Tests | `tests/test_intelligence_dual_lane.py` — both orders, NT-only, RT/quote/reply, CDN fail, restart, Redis-disabled, claim-key separation |
| Social-first `market_lookup` | **Prompt-10 left a deliberate stub** in `web/main.py`: `async def _market_lookup(...) -> list[LinkablePair]: return []`. Role S/aggregator/ledger still run; **token linker gets no live pairs**. Prompt `11` **must** replace this with cache-first + at most one bounded Dex/pair lookup (respect `max_market_lookups_on_hot_path=1`). Reuse existing pair/cache surfaces (`pair_resolution`, ScopeDex/Dex working-set evidence) — do not invent a parallel client. This is **not** prompt `12` (market-first producer bridges). |

Coordinator evaluation mode routes dual-lane / interpretation outcomes without Telegram enqueue. Do not create a second observation merge path in the route.

## 20) Mandatory — Social-first `market_lookup` (do not skip)

Prompt `10` correctly did **not** own market pair retrieval. With `event_intelligence.enabled`, interpret can run today, but linking is incomplete until this prompt fills the seam.

| Must do | Must not do |
| --- | --- |
| Replace lifecycle `_market_lookup` stub with a real injectable that returns `LinkablePair` candidates for cashtag/stem (+ optional `chain_id`) | Ship coordinator “done” while `return []` remains |
| Cache-first; ≤1 hot-path market lookup per interpret budget | Multi-stem Dex cascade / FlashRank / SpaCy (still HOLD) |
| Keep failures explicit (empty/timeout/error → arm or scored abstain); never invent pairs | Treat empty stub as “no keys” or as prompt-12 work |
| Prove with tests that non-empty lookup reaches `TokenLinker` / associations | Confuse with market-first bridges (ScopeDex/Pump/Bags/Gecko → tweets) — those remain prompt `12` |

Handoff to `12`: market-first producers reuse `CandidatePolicy`; they assume social-first events can already associate when cache/Dex evidence exists.
