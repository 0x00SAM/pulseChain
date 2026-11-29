# Twitter Dual-Lane and Provider Contract Spike

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `event_intelligence_replacement_04`
- **Task Type:** `spike`
- **Priority:** P0
- **Target Branch/Range:** main
- **Depends on:** `event_intelligence_replacement_00`
- **Parallel track:** A
- **Finding coverage:** `EIR-ARCH-02`, `EIR-GATE-02`
- **Owner Intent / Done-when:** observed provider shapes/order and deterministic replay define a safe provisional-to-complete revision contract
- **Allowed production change:** `playground/tests/twitter_dual_lane_spike/`, `playground/out/twitter_dual_lane_spike/` only

## 2) Objective and Business Context

Prove what `tweet_detected`, `new_tweet`, and syndication provide. The fast event cannot be assumed to identify tweet kind; the complete revision must enrich and re-evaluate without duplicate alert side effects.

## 4) Codebase Anchors

- `Resources-tracked/TwitterFetcher_API_Documentation.md` — `new_tweet`, `SocialDataTweet`
- `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/src/models/socialdata.py` — `TweetDetectedData`
- `src/degenscope_v2/web/routes/twitterfetcher.py` — `_claim_user_tweet_lane`
- `src/degenscope_v2/trading/models.py` — `TwitterDataWebhookPayload`
- `src/degenscope_v2/social/working_set_ingest.py`
- `src/degenscope_v2/persistence/social_working_set_repository.py` — `merge_working_set_row`
- `tests/test_social_substrate_dedupe_merge.py`, `tests/test_soak_enable_tweet_kind.py`

## 5) Scope Contract

**In:** sanitized live/replayed payload matrix, either arrival order, new-tweet-only accounts, truncated/full text, hidden quote/reply/retweet context, author/entity differences, CDN parent hydration, material-change hash, and current loser-lane behavior.

**Out:** source/config changes, production webhook mutation, new Redis primitive, or direct fast-lane alert enable.

## 6) Behavior Contract

| Hypothesis | Required evidence | Gate |
| --- | --- | --- |
| Fast payload is partial | Field-presence matrix from provider/reference payloads | PROCEED when absent relation/entity fields are explicit |
| Full payload is a monotonic revision | Both-order replay preserves earliest receipt and richest valid fields | PROCEED with deterministic merge |
| Material revision can re-evaluate once | Replay simulates partial winner/full loser and dedupes side effects | PROCEED only with exactly-once outcome |
| CDN is bounded context fallback | Reply/quote fetch success/error/latency samples | PROCEED for decision-critical hydration or HOLD with safe abstain |
| Direct fast alert is safe | Hidden-context counterexamples and precision evidence | Separate PROCEED row; default HOLD |

## 7) Spike Contract

- Write `probe_payloads.py` and `replay_merge_orders.py`.
- Artifacts: `capability_matrix.json`, `arrival_latency.json`, `merge_replay.json`, `syndication_matrix.json`, `verdict.json`.
- Measure inter-event lag; do not hardcode 500ms.
- Record automated-account/new-tweet-only behavior when observable.
- RESOLVE retrievable payload gaps; redact user/private fields not needed by the contract.

## 9) Verification Plan

```bash
poetry run python playground/tests/twitter_dual_lane_spike/probe_payloads.py
poetry run python playground/tests/twitter_dual_lane_spike/replay_merge_orders.py
poetry run python -m json.tool playground/out/twitter_dual_lane_spike/verdict.json >/dev/null
poetry run pytest -q tests/test_social_substrate_dedupe_merge.py tests/test_soak_enable_tweet_kind.py
```

## 10) Acceptance Evidence Contract

Chat reports measured payload/latency facts, unavailable rows, and direct-fast-alert verdict. JSON records commands, SHA, UTC time, sample counts, missingness, and no secrets.

## 11) Deliverables

- Five artifacts under `playground/out/twitter_dual_lane_spike/`.
- Explicit rows consumed by prompts `06`, `10`, `19`, and `22`.
- Consumer handoff: `Resources/prompts/event_intelligence_replacement/04_spike_artifact_reference.md` (downstream prompts must consume artifacts; do not re-measure provider shape/lag/CDN).

## 13) Mandatory Claim Verification Gate

Re-open both provider sources and live merge/dedupe code. Confirm whether tracked docs now include `tweet_detected` and whether loser-lane re-evaluation already landed. Update `03_discrepancy_log.md` before changing the spike contract.

## 14) Prompt 01 Spike Consumer Contract

**Do not manually re-fetch gate tweet IDs or re-open F2 hardening fixtures.** Consume `Resources/prompts/event_intelligence_replacement/01_spike_artifact_reference.md` and:

- `playground/out/event_intelligence_replay/corpus_manifest.json` — gate IDs, leakage fields, tweet kinds
- `playground/out/event_intelligence_replay/fixtures/*.json` — sanitized syndication payloads with `_replay_meta.requested_tweet_id` / `cdn_resolved_tweet_id`
- `playground/out/event_intelligence_replay/baseline_decisions.json` — current substrate confusion on `EIR-RETWEET` (`expected_abstain_alerted`)

**Live finding for this spike:** CDN syndication unwraps retweet wrappers to original tweet id/body; retweet-kind Role A skip is **not** preserved by CDN alone (`03_discrepancy_log.md`). Prompt `04` must measure webhook `new_tweet` / `tweet_detected` shapes for kind fidelity; use prompt `01` fixtures only as syndication fallback samples, not as dual-lane ground truth.
