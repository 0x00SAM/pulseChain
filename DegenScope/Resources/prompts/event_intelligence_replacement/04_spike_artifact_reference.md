# Prompt 04 Spike Artifact Reference (Consumer Contract)

**Spike id:** `event_intelligence_replacement_04`  
**Status:** COMPLETE — git SHA `10557966bd02dad162febad75bfcb5fbf0ed8b55` (2026-07-12 UTC)  
**Rule:** Downstream prompts **must consume these artifacts** instead of re-opening TwitterFetcher docs/source for field presence, re-measuring inter-event lag, re-deriving loser-lane behavior, or re-probing CDN unwrap. Do not enable direct fast-lane `alert_now` unless a later spike adds an explicit PROCEED row.

## Artifact paths

| Artifact | Path |
| --- | --- |
| Field-presence / payload matrix | `playground/out/twitter_dual_lane_spike/capability_matrix.json` |
| Inter-event lag + order evidence | `playground/out/twitter_dual_lane_spike/arrival_latency.json` |
| Merge / material-hash / loser-lane replay | `playground/out/twitter_dual_lane_spike/merge_replay.json` |
| CDN hydration samples | `playground/out/twitter_dual_lane_spike/syndication_matrix.json` |
| Hypothesis verdict + downstream rows | `playground/out/twitter_dual_lane_spike/verdict.json` |
| Spike scripts | `playground/tests/twitter_dual_lane_spike/probe_payloads.py`, `replay_merge_orders.py`, `common.py` |
| Discrepancy log | `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md` (entry “Dual-lane runtime contract measured”) |
| Prompt 01 handoff (syndication samples only) | `01_spike_artifact_reference.md` |

Rebuild commands (only after provider/route/merge contract change):

```bash
poetry run python playground/tests/twitter_dual_lane_spike/probe_payloads.py
poetry run python playground/tests/twitter_dual_lane_spike/replay_merge_orders.py
poetry run python -m json.tool playground/out/twitter_dual_lane_spike/verdict.json >/dev/null
```

## Locked verdict rows (do not re-litigate)

| Hypothesis id | Verdict | Meaning for downstream |
| --- | --- | --- |
| `fast_payload_is_partial` | **PROCEED** | Treat `tweet_detected` as provisional; relation/entity/engagement absent |
| `full_payload_is_monotonic_revision` | **PROCEED** | Both orders merge; preserve earliest receipt + richest valid fields |
| `material_revision_reeval_exactly_once` | **PROCEED** | Implement hash-gated re-eval; current production loser path does **not** re-eval |
| `cdn_bounded_context_fallback` | **PROCEED** | Hydrate decision-critical parents when CDN ok; abstain/arm on error — never invent nesteds |
| `direct_fast_alert_safe` | **HOLD** | Fast lane may `arm_for_market` / extract / exclude; **no** `alert_now` from fast alone |

`verdict.json` → `downstream_rows` already slices these for prompts `06`, `10`, `19`, `22`.

## Provider shape (consume `capability_matrix.json`)

**`tweet_detected` (TweetDetectedData / WebPush builder):**
`id`, `id_str`, `tweet_created_at`, `full_text`, `truncated`, `lang`, thin `user` (`screen_name` / `name` / `profile_image_url_https` only).

**Absent on fast (explicit):** all relation fields (`retweeted_status`, `quoted_status*`, `in_reply_to_*`, `conversation_id_str`), `entities` / `extended_entities`, engagement counts, full author (`id_str`, verified, followers, …). DegenScope may backfill `user.id_str` from `meta.monitored_id_str`.

**`new_tweet`:** complete `SocialDataTweet` / `APITweet` — kind-discriminating relations, entities, engagement, full author.

**Builder facts (do not re-open TF source unless contract drifts):**
- `full_text` = WebPush notification body
- `truncated` = body ends with `...` or `…`
- Tracked API docs still **omit** `tweet_detected` (`tracked_docs_include_tweet_detected: false`) — prompt `22` owns doc sync

**Kind fidelity:**
- Fast lane **cannot** classify kind → `classify_tweet_kind_from_webhook_data` defaults to `original`
- Complete lane classifies correctly
- CDN **unwraps** retweet wrappers; Role A retweet skip requires webhook `new_tweet`, not CDN alone

Payload counterexample case ids in matrix / merge replay:
`original_truncated_then_full`, `retweet_hidden_on_fast`, `quote_hidden_parent`, `reply_hidden_parent`.

## Arrival order and lag (consume `arrival_latency.json`)

| Metric | Measured value |
| --- | --- |
| Both orders observed | `true` |
| `tweet_detected` first pairs | 47 (TD win → NT lose logs) |
| `new_tweet` first pairs | 149 (social-first proxy → TD lose; NT winner webhook lines omit `tweet_id`) |
| Combined lag p50 / p95 / max | **1105 / 2792 / 10136 ms** |
| Fast truncated winners | 25 / 129 |
| Hardcoded 500ms | **rejected** — use measured percentiles |

**New-tweet-only path — NON-BLOCKING:**

| Claim | Resolution |
| --- | --- |
| Live exclusive-account census | Measurement gap only (`non_blocking_measurement_gap` in `arrival_latency.json`) — winner `new_tweet` logs omit `tweet_id` |
| Production functionality | **Fully known and required.** When only `new_tweet` arrives (fast lane off/disabled/missed), process the complete `SocialDataTweet` as the sole observation: classify kind, extract, decide — no provisional merge |
| Implementation / cutover | **Must not HOLD or NO_GO** waiting for a live NT-only account census |
| Tests | Synthetic single-lane `new_tweet` fixture is sufficient proof |

Do not treat “we didn’t observe exclusive NT-only accounts in logs” as unknown provider behavior. Fast lane is optional in TwitterFetcher; complete-lane-only delivery is an expected configuration, not an exotic residual.

**Working-set hint:** `relation_kind` rows with `last_source_event=tweet_detected` imply NT-first merge then TD loser overwrite of `last_source_event` while richer kind/quote fields were retained.

## Loser-lane / material hash (consume `merge_replay.json`)

**Live production gap (still true):**
`twitterfetcher._claim_user_tweet_lane` loser path calls `_substrate_upsert(..., evaluate_forward_paths=False)`. Merge persists; forward paths do **not** re-run.

**Accepted implementation contract for prompt `10`:**
1. Always merge both lanes by tweet id (independent of Redis claim).
2. Preserve earliest `created_at` / receive time; never shrink complete text with truncated text.
3. Material fingerprint fields (spike helper `material_revision_hash`): `text`, `text_complete`, `tweet_kind`, `quoted_tweet_id`, `name_stems`, `cas`, `cashtags`.
4. On material hash change, re-evaluate **once** under a revision claim even if the lane lost cross-lane side-effect claim.
5. Alert side effects remain exactly-once per tweet id (separate from observation merge).
6. `merge_tweet_kind` prefers more specific kind (`retweet` > `quote` > `reply` > `original`).

Replay summary: 4/4 cases material-change on TD-first; proposed exactly-once alerts hold both orders; fast kind mismatches truth on 3/4 relation cases.

## CDN (consume `syndication_matrix.json`)

| Metric | Value |
| --- | --- |
| Samples / success / error | 10 / 10 / 0 (prompt-01 gate + quote parents) |
| Latency p50 / p95 | ~759 / ~6702 ms |
| Retweet id unwrap | observed (`id_unwrapped_count: 2`) |
| Retweet kind preserved via CDN | **false** |
| Decision-critical hydration | PROCEED when ok; **safe abstain** on error |

Use prompt-01 fixtures as CDN samples only — **not** dual-lane ground truth.

## Per-prompt consumption map

### Prompt `05` (latency budgets)
- Seed **provider** inter-event lag from `arrival_latency.json` → `lag_ms_combined` / `lag_ms_by_order`.
- Keep provider lag **out of** the DegenScope-owned `receipt→decision` SLO denominator; attribute separately.
- Do not re-parse `logs/degenscope.log` for dual-lane lag unless re-running this spike after a provider change.

### Prompt `06` (typed contracts)
- Model provisional vs complete observation revisions using `capability_matrix.field_presence`.
- Persist earliest receive + revision/material hash fields named above.
- Direct-fast HOLD does **not** block schema work; do not encode fast-lane `alert_now` as a default outcome.
- Consume `verdict.json` → `downstream_rows["06"]`.

### Prompt `10` (dual-lane policy — primary implementer)
- Implement exactly the PROCEED rows; keep `direct_fast_alert_safe` as HOLD.
- Close the loser-lane gap with hash-gated re-eval + exactly-once alerts.
- Kind from `new_tweet` only; exclude retweets from online association.
- CDN parent hydration only when decision-critical; on failure arm/abstain.
- Tests must cover both orders, truncated→full, hidden quote/reply/RT, CDN failure, material re-eval, Redis outage/restart, and a **synthetic** new-tweet-only single-lane case.
- New-tweet-only is a required happy path (complete lane alone), not a blocked unknown — see handoff “NON-BLOCKING”.
- Consume all five JSON artifacts + this file; do **not** re-open TF `_build_tweet_detected_payload` unless discrepancy.

### Prompt `11` (coordinator)
- Social-first path must accept provisional observation then revision without duplicate Telegram.
- Fast lane may arm/extract; `alert_now` waits for complete context unless HOLD is later overturned.
- Wire revision re-eval outcomes from prompt `10` into four-outcome decisions.

### Prompt `19` (cutover verification)
- GO requires both arrival orders, material re-eval, exactly-once side effects, and **no** fast-only `alert_now` while HOLD stands.
- New-tweet-only GO proof = synthetic or live single-lane complete path works; **do not NO_GO** for missing exclusive-account census.
- Re-check `verdict.json` hypotheses and `merge_replay.json` production_anchors against live route before GO.
- Do not convert HOLD→GO by prose.

### Prompt `22` (docs)
- Document `tweet_detected` partial shape from `capability_matrix` + TF model path cited there.
- Document measured lag percentiles (not 500ms) and revision/loser-lane semantics.
- Document CDN unwrap / kind caveat; reconcile tracked API docs omission.

## Mandatory claim verification shortcut

Before production edits touching dual-lane ingest:

1. `verdict.json` → each hypothesis `verdict` still matches the table above  
2. `merge_replay.json` → `production_anchors` vs live `twitterfetcher.py` loser `evaluate_forward_paths`  
3. `03_discrepancy_log.md` dual-lane entry for any newer drift  
4. Prompt-01 CDN unwrap entry remains in force for retweet kind

Do **not** treat CDN fixtures or working-set `last_source_event` alone as proof of webhook kind.

## Residuals (impact-classified — do not over-block)

| Residual | Blocks implementation? | Blocks cutover? | What to do |
| --- | --- | --- | --- |
| No raw webhook bodies in logs | No | No | Contract-shaped matrix is enough for field presence / hidden-context tests |
| No live exclusive NT-only *account census* | **No** | **No** | Implement + synthetically test complete-lane-only path; optional later log enrichment |
| `direct_fast_alert_safe` HOLD | Blocks **fast-only alert_now only** | Blocks enabling that row | Arm/extract/exclude from fast still allowed; complete-lane alerts proceed |

Anything labeled a measurement gap must not halt dual-lane merge, material re-eval, coordinator wiring, or family GO unless the gap removes an actual production input contract (this one does not).
