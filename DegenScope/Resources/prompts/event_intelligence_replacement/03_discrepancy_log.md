# Event Intelligence Replacement — Discrepancy Log

Record only claims that affect this series. Preserve historical entries and add date, prompt id, observed reality, affected downstream prompts, evidence, resolution, and rollback/stop condition.

## 2026-07-12 — Missing inherited verification contract

- **Prompt claim:** The authoring task, `AGENTS.md`, and `Resources/prompts/prompt_structure.md` cite `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`.
- **Observed reality:** The file is absent from the active workspace; `modern_degenscope_prompt_pack/` contains nine other Markdown files.
- **Evidence status:** `repo-verified`.
- **Affected prompts:** all Event Intelligence Replacement prompts.
- **Resolution:** Until the file is restored, use `AGENTS.md` Task completion verification gate and `Resources/prompts/prompt_structure.md` §§8–11 as the executable evidence contract. Child prompts must not claim the missing file was read. If restored, re-verify and adopt only non-conflicting requirements.
- **Rollback/stop condition:** Remove this fallback only after the file exists and an owner confirms its contract does not conflict with `AGENTS.md`.

## 2026-07-12 — TwitterFetcher documentation omits fast-lane event

- **Prompt claim:** The tracked API documentation is the full contract for both `tweet_detected` and `new_tweet`.
- **Observed reality:** `Resources-tracked/TwitterFetcher_API_Documentation.md` documents complete `new_tweet` / `SocialDataTweet` payloads but not `tweet_detected`; the cloned Twitter-Fetcher source defines the partial WebPush-derived shape.
- **Evidence status:** `repo-verified` for current docs/source; runtime timing remains `unknown-needs-spike`.
- **Affected prompts:** `04`, `10`, `22`.
- **Resolution:** Prompt `04` measures runtime behavior and emits a versioned capability matrix. Production logic must treat `tweet_detected` as provisional and `new_tweet` as a material revision without assuming arrival order.
- **Rollback/stop condition:** Do not enable direct fast-lane `alert_now` unless the specific matrix row is PROCEED.

## 2026-07-12 — Existing substrate retained until verified cutover

- **Prompt claim:** The Event Intelligence Core replaces F1/F2/F3/reverse.
- **Observed reality:** The fresh-baseline discrepancy entry intentionally retains those paths and Role A/B. Prompt `06` landed additive `degenscope_v2.intelligence` contracts + `034` tables without deleting the substrate.
- **Evidence status:** `repo-verified`.
- **Affected prompts:** `06`–`21`.
- **Resolution:** Build additively, evaluate on identical observations without duplicate delivery, cut over by event family, then remove old orchestration only in prompt `21`.
- **Rollback/stop condition:** If prompt `19` is not GO or any active family lacks rollback proof, retain the compatibility adapter and do not execute `21`.

## 2026-07-12 — Jupiter DCA tweet ID locked (prompt 01)

- **Prompt claim:** Jupiter DCA protocol-product tweet is a required abstention gate (`EIR-GATE-01`).
- **Observed reality:** Owner-verified tweet ID `2076025979492028858` (`@JupiterExchange`, “Earn on Recurring” / DCA yield; “Live for USDC now”). CDN: `https://cdn.syndication.twimg.com/tweet-result?id=2076025979492028858&token=0`.
- **Evidence status:** `repo-verified` (owner-provided) + CDN fetch during `event_intelligence_replacement_01`.
- **Affected prompts:** `01`, all replay consumers.
- **Resolution:** Corpus row `EIR-JUPITER-DCA` uses this ID only; no grok Case-1 fallback (`2076033788044599352`).
- **Rollback/stop condition:** Change ID only with owner confirmation and a new discrepancy entry.

## 2026-07-12 — ANSEM pass vs ANSOM regression are distinct rows

- **Prompt claim:** Full anchor/quoted ANSEM conversation is a required token-linked pass.
- **Observed reality:** Tweet `2075951140672286755` is the ANSOM *knockoff failure* regression (retweet `$ANSEM` → fuzzy `ansom`), not the pass case. Local working-set/CDN candidate for pass-class `$ANSEM` mention: `2076128603524276451` (`@salxyz` infra holders tweet; kind may be retweet in working set).
- **Evidence status:** `repo-verified` for regression ID; pass-case context remains CDN-resolved in prompt `01`.
- **Affected prompts:** `01`, `09`, `19`.
- **Resolution:** Manifest separates `EIR-ANSEM-ANSOM` (regression) from `EIR-ANSEM-PASS` (token-linked expected pass). If CDN cannot supply quote/parent context for the pass row, mark `fixture_status=unresolved` rather than inventing text.
- **Rollback/stop condition:** Do not treat the ANSOM regression tweet as the ANSEM pass gate.

## 2026-07-12 — CDN syndication unwraps retweet wrappers

- **Prompt claim:** Corpus rows for `2075951140672286755` (ANSEM/ANSOM) and `2076128603524276451` (ANSEM pass) use those tweet IDs as fixtures.
- **Observed reality:** `cdn.syndication.twimg.com/tweet-result` returns the *original* tweet body/id for retweet wrappers (`2075697870158569763` and `2076126566199763015` respectively). Text/cashtag content remains suitable for token-link and cashtag-wins replay; retweet-kind Role A skip is not preserved by the CDN payload alone.
- **Evidence status:** `spike-verified` during `event_intelligence_replacement_01`.
- **Affected prompts:** `01`, `04`.
- **Resolution:** Fixtures stamp `_replay_meta.requested_tweet_id` + `cdn_resolved_tweet_id`. Manifest `required_gate_ids` keep the owner/incident IDs. Prompt `04` owns dual-lane kind fidelity.
- **Rollback/stop condition:** Do not invent nested `retweeted_status` from CDN absence; use webhook fixtures when kind must be exact.

## 2026-07-12 — Fixture expected outcome vs current baseline

- **Prompt claim:** Required incidents replay records semantic/token expected outcomes.
- **Observed reality:** `baseline_decisions.json` distinguishes `expected_outcome` (fixture/research truth) from `actual_outcome` (legacy `resolve_f2_cashtag_alert`). Jupiter (`EIR-JUPITER-DCA`), retweet, stale-move, and pre-mint rows mismatch today (`confusion_buckets` in `baseline_metrics.json`).
- **Evidence status:** `spike-verified` during `event_intelligence_replacement_01` closure rerun.
- **Affected prompts:** `09`, `19`, `23`, all replay consumers.
- **Resolution:** Downstream prompts use `01_spike_artifact_reference.md`; GO/closure requires clearing Jupiter confusion in **replacement** pipeline, not asserting legacy F2 already abstains.
- **Rollback/stop condition:** Do not treat `verdict.json` PROCEED on `required_incidents_replay` as proof current substrate is correct.

## 2026-07-12 — Per-row Groq token field deferred to prompt 05

- **Prompt claim:** Baseline captures Groq-token usage per row.
- **Observed reality:** `baseline_decisions.json` sets `groq_tokens: null`; pool logs ~549–2336 tokens per Role A call. `baseline_metrics.json` includes `groq_role_a_token_note`.
- **Evidence status:** `spike-verified`.
- **Affected prompts:** `05`, `08a`, `09`.
- **Resolution:** Prompt `05` owns per-role token budgets and structured capture; prompt `01` supplies workload seed and log-derived ranges only.
- **Rollback/stop condition:** None; do not block prompt `01` PROCEED on per-row token JSON.

## 2026-07-12 — Dual-lane runtime contract measured (prompt 04)

- **Prompt claim:** Dual-lane ordering, inter-event lag, new-tweet-only accounts, CDN reliability, and loser-lane re-evaluation are unknown or assumed (including a folklore ~500ms lag).
- **Observed reality:**
  - Tracked docs still omit `tweet_detected`; TF `TweetDetectedData` has no relation/entity/engagement fields (`capability_matrix.json`).
  - Both arrival orders observed in local logs: `tweet_detected` first n=47; `new_tweet` first proxy n=149 (`arrival_latency.json`). Combined lag p50≈1105ms, p95≈2792ms (not 500ms).
  - Cross-lane merge is monotonic and preserves earliest `created_at`; loser path still sets `evaluate_forward_paths=False` (EIR-ARCH-02 gap confirmed live).
  - CDN parent hydration succeeded for sampled prompt-01 gate IDs; CDN still unwraps retweets and does not preserve retweet kind alone.
  - Exclusive new-tweet-only *account census* from tweet_id logs: measurement gap only (`non_blocking_measurement_gap`). **Does not block** dual-lane implementation or cutover — complete-lane-only delivery is expected when fast lane is off; prove with synthetic single-lane tests.
  - Direct fast-lane `alert_now`: **HOLD** (kind/parent hidden; truncation can drop cashtags). This HOLD blocks only fast-only alerts, not complete-lane or revision paths.
- **Evidence status:** `spike-verified` — `playground/out/twitter_dual_lane_spike/{capability_matrix,arrival_latency,merge_replay,syndication_matrix,verdict}.json` + consumer handoff `04_spike_artifact_reference.md`.
- **Affected prompts:** `06`, `10`, `19`, `22`.
- **Resolution:** Provisional ingest from `tweet_detected`; treat `new_tweet` as material revision with hash-gated exactly-once re-eval. Do not enable direct fast `alert_now` until a separate PROCEED row exists. Use measured lag percentiles — never hardcode 500ms. Do **not** treat the NT-only census gap as STOP/HOLD for prompts `10`/`11`/`19`.
- **Rollback/stop condition:** If prompt `10` cannot implement revision re-eval without duplicate alerts, keep loser merge-only and retain HOLD on fast direct alert. NT-only census gap alone is never a stop condition.

## 2026-07-12 — Latency / Groq / market budgets (prompt 05)

- **Prompt claim:** Internal p95 `webhook_received_at → decision_completed_at` ≤ 2s is achievable; stage budgets must be measured; Groq ~400–420 tok/call; one market lookup fits; deadline fallback never silent-allows.
- **Observed reality:**
  - Synthesis-first spike reused prompt 01 baseline (p50/p95/max ≈ 373/2187/6259 ms; 2/24 rows >2s) and prompt 04 provider lag (kept **out** of internal SLO). Current F2 wall-clock **falsifies** ≤2s → hypothesis **HOLD** (narrow: legacy path only).
  - Redesign with enforced stages (local ≤5 + Groq ≤350 + market warm ≤300 + rank ≤5 + assemble ≤50 ≈ **710 ms**, ~1290 ms slack) → **PROCEED** as design gate only.
  - Market: cache-first + at-most-one lookup **PROCEED** (warm 300 ms; cold miss ceiling 1000 ms; live cold sample ≈740 ms). Sequential multi-stem Dex cascade **HOLD**.
  - Groq: 5-org independence unchanged; compact proxy p50 ≈498 tok / provider p95 ≈190 ms; Role A/B estimates + mocked queue/timeout replay **PROCEED**. No live Groq soak this spike.
- **Residuals (impact-classified):**
  | Residual | Class | `blocks_implementation` | `blocks_cutover` | Minimum proof instead |
  | --- | --- | --- | --- | --- |
  | Empty historical F2 `latency_samples` | Measurement / observability gap | false | true **for latency GO only** until enforced-path samples exist | Instrument in `09`/`11`; measure under accepted workload |
  | No concurrency webhook soak | Measurement gap | false | soft / report separately | Gate-corpus budgets still PROCEED |
  | No Dex cache-hit histogram | Measurement gap | false | false | Enforce cache-first + ≤1 miss policy |
  | Role A/B tokens not live-resoaked | Measurement gap | false | false | Compact actuals + Role A log notes; `08a` owns Role S live tokens |
  | Thin cold Dex sample (n=1) | Measurement gap | false | false | Structural warm ~200 ms + cold ceiling 1000 ms |
- **Evidence status:** `spike-verified` — `playground/out/event_intelligence_latency/{workload_manifest,latency_attribution,groq_pool_budget,market_lookup_budget,stage_budget_verdict}.json` + consumer handoff `05_spike_artifact_reference.md`.
- **Affected prompts:** `08a`, `09`, `11`, `19` (consumer contracts updated).
- **Resolution:** Downstream must enforce stage budgets and single lookup; do not claim latency GO from current baseline alone; keep provider lag in a separate attribution bucket. Current-baseline HOLD must **not** be treated as series-wide STOP.
- **Rollback/stop condition:** If redesign cannot keep hot-path market lookups ≤1 with deadline arm/abstain, retain HOLD on internal ≤2s GO. Latency GO stop condition for `19`: enforced-path p95 >2000 ms or silent-allow on timeout.

## 2026-07-12 — Prompt 06 event contracts landed

- **Prompt claim:** `EIR-ARCH-03` / plan todo `event-contracts` — no intelligence package or four-outcome decision type.
- **Observed reality:** Additive package `src/degenscope_v2/intelligence/` + migration `034_intelligence_event_contracts` + `IntelligenceRepository` now exist. Working-set / F-path tables are unchanged. Redis is not used for durable intelligence facts.
- **Evidence status:** `repo-verified` — focused tests `tests/test_intelligence_contracts.py`, `tests/test_intelligence_persistence.py`; gates `mypy`/`black`/`ruff` on `src/`.
- **Affected prompts:** `07`, `09`, `10`, `11` (and later consumers of observation/decision/event IDs).
- **Resolution:** Downstream prompts must import the landed public API (see each child prompt’s “Prompt 06 landed contracts” section) and must not redefine parallel observation/decision types or `intelligence_*` tables. Dual-lane merge/hash API is ready for route wiring in `10`; scoring/evaluators remain `09`; research ledger tables remain `07`.
- **Deliberate deltas vs substrate:** durable `SocialObservation` revisions (not lossy working-set projection); fast-lane `tweet_kind=unknown` (not default `original`); four-outcome `AlertDecision` (not F2 booleans). Fast-lane `alert_now` remains HOLD.
- **Rollback/stop condition:** Do not delete working-set tables or cut over alerts until `19`/`20`/`21`. If a downstream prompt needs a field rename, record a new discrepancy rather than forking a second contract package.

## 2026-07-12 — Prompt 07 research ledger landed

- **Prompt claim:** `EIR-ARCH-04` / plan todo `research-ledger` — alerts dominate durable evidence; abstentions disappear; leakage and counterfactual bias.
- **Observed reality:** Additive migration `035_intelligence_research_ledger` + typed `degenscope_v2.intelligence.ledger` (`IntelligenceFeatureSnapshot`, `PolicyEvaluation`, `DecisionLabel`, cutoff/propensity helpers) + `IntelligenceRepository` ledger API (`record_policy_ledger`, snapshots, labels, `sample_denominator`, prune). Extended `playground/out/event_intelligence_replay/leakage_spec.json` from prompt-01 semantics (not re-authored). Replay sample: `replay_manifest_sample.json`.
- **Retention owner (prompt §4 said `maintenance.py`):** live owner is [`PersistenceMaintenanceCoordinator`](src/degenscope_v2/persistence/maintenance_coordinator.py) + `persistence.retention.intelligence_research_ledger_days` (default 90). There is no `persistence/maintenance.py`. Working-set 1h TTL remains separate via `purge_expired`.
- **Evidence status:** `repo-verified` — `tests/test_intelligence_research_ledger.py`, `tests/test_intelligence_persistence.py`; gates `mypy`/`black`/`ruff`.
- **Affected prompts:** `09`, `11`, `15`, `16b`, `17b`, `18` — must call `record_policy_ledger` / append labels; must not invent parallel policy/feature tables; must not rewrite `intelligence_decisions` for threshold sweeps.
- **Propensity note:** baseline JSON lacks propensity columns (fixture measurement gap, not a capability blocker). Production logs `selection_policy=deterministic_top1` with 1.0/0.0 until exploration rows exist (`17`).
- **Resolution:** Downstream consumes landed public symbols below; SQLite remains sole research authority.
- **Rollback/stop condition:** Do not prune research ledger with working-set TTL; do not put unique research facts in Redis.

### Prompt 07 landed public API (consume)

| Artifact | Path / symbol |
| --- | --- |
| Migration | `035_intelligence_research_ledger` (+ `schema.sql`) |
| Types | `IntelligenceFeatureSnapshot`, `PolicyEvaluation`, `PolicyCandidateEntry`, `DecisionLabel`, `DenominatorBucket`, `SelectionPolicy`, `LabelKind` |
| Helpers | `filter_features_by_cutoff`, `map_decision_to_denominator_bucket`, `build_policy_candidates_from_associations`, `build_replay_manifest(_row)`, `assert_no_post_cutoff_feature_use` |
| Persistence | `IntelligenceRepository.record_policy_ledger`, `record_feature_snapshots`, `record_policy_evaluation`, `append_decision_label`, `sample_denominator`, `prune_intelligence_research_ledger` |
| Retention | `persistence.retention.intelligence_research_ledger_days` via `MaintenanceCoordinator` family `intelligence_research_ledger` |
| Leakage | `playground/out/event_intelligence_replay/leakage_spec.json` |

## 2026-07-12 — Role S payload_v2 supersedes prior 08a freeze

- **Prompt claim:** Early 08a completion claimed overall PROCEED with enriched payloads including verified/followers/engagement, softened Jupiter/ANSEM gates, and optional prompt compression as the primary fix.
- **Observed reality:** Live lean `payload_v2` replay (`role_s_semantic_classifier_2026_07_12_payload_v2`) shows correctness depends on epistemic user JSON + descriptive `author_context`, not alert_prior or Premium blue-tick. Oracle-strict Jupiter requires `protocol_product` **and** `abstain=true`. Synthetic `EIR-PROTOCOL-LOWCAP-MENTION` proves `protocol_official` must not force abstain when an explicit low-cap cashtag is present. `tweet_id` and Premium `verified` convey nothing useful to Groq and are omitted by design.
- **Evidence status:** `repo-verified` via `playground/out/role_s_spike/{role_s_replay,payload_ab,verdict,role_s_contract,author_dossiers}.json`.
- **Affected prompts:** `08a` consumers, `09`, later author-alpha/dossier cache (`16*`).
- **Resolution:** Prompt `09` must copy `payload_v2` contract only. Do not inject `alert_prior` / suppress language into Groq. Budget HOLD remains an envelope, non-blocking.
- **Rollback/stop condition:** Do not revive the softened-gate or verified/engagement-heavy payload freeze without a new discrepancy entry and owner review.

## 2026-07-12 — Asynchronous media evidence ASR decommissioned & OCR CAs validated (prompt 08d)

- **Prompt claim:** All media (photos and videos) must run ASR and OCR stages independently, and OCR-derived CAs do not have strict format checks.
- **Observed reality:** 
  - ASR (Whisper/mp4 download) causes severe latency overhead (seconds to download large video files) and Twimg CDN mp4 variant URLs return 400 Bad Request errors.
  - Video thumbnails (poster or mediaDetails[0] JPEG) are tiny (20-30KB) and contain all text signals required to determine product collision (e.g., Jupiter DCA "Earn on Recurring" text) or token logos.
  - OCR-derived CAs can have characters cut off or misread at image boundaries (e.g., CHOG launch sign CA returned as length 41 instead of 42).
- **Evidence status:** `spike-verified` via `playground/out/media_evidence_spike/{verdict,media_capability_matrix,live_enrichment_results}.json` + `08d_spike_artifact_reference.md`.
- **Affected prompts:** `13c`, `19`.
- **Resolution:** 
  - Decommission ASR. Video content is processed using static thumbnails only via the Vision OCR & classification pipeline. Whisper and video download logic are excluded from the production system.
  - Multi-chain format validation: Extract `ocr_addresses` via Groq vision (with explicit prompt instruction to concatenate multi-line splits). Validate strictly using `TokenIdentity` for EVM (lowercase), Solana (case-sensitive base58), and TON (EQ/UQ, case-sensitive base64url). Invalid formats are logged as observability warning logs but excluded from alert candidates to ensure fail-closed contract.
- **Rollback/stop condition:** Do not implement ASR or video download logic in `13c` without a new verified spike demonstrating safe latency budgets. Do not alert on invalid-format CAs.


## 2026-07-12 — Pair-rank stage budget amended by 08b ML reranker (prompt 09)

- **Prompt claim:** Prompt 05 locked `pair_rank_and_gates_ms` at **5 ms** as part of the warm stage sum (~710 ms) under the 2000 ms internal SLO.
- **Observed reality:** Prompt 08b PROCEED `reranker_earns_promotion` ships sklearn `RandomForestClassifier` with measured avg CPU **~24.59 ms** and an explicit handoff ceiling of **150 ms**. The 5 ms pair-rank row predates the ML reranker freeze and cannot host it.
- **Evidence status:** `repo-verified` via `playground/out/event_intelligence_latency/stage_budget_verdict.json` and `playground/out/entity_retrieval_spike/{reranker_verdict,resource_profile}.json` + `08b_spike_artifact_reference.md`.
- **Affected prompts:** `09`, `11`, `19`.
- **Resolution:** Prompt `09` adopts **`pair_rank_and_gates_ms=150`** in `EventIntelligenceConfig` (warm stage sum ~855 ms, still under 2000 ms SLO). Local extract/rank remains 5 ms. FlashRank stays HOLD/absent. Do not reinterpret SpaCy HOLD as PROCEED.
- **Rollback/stop condition:** Revert to 5 ms only with a new spike proving a sub-5 ms ranker that matches 08b MRR/NDCG on the Jupiter/ANSEM corpus, or an owner-approved budget redesign entry.

## 2026-07-12 — ANSEM-PASS retweet kind vs content alert_now (prompt 09)

- **Prompt claim (pre-09):** Locked acceptance required `EIR-ANSEM-PASS` → `alert_now` / stem `ansem` (prompt 01 / early 09 §14).
- **Observed reality:** Manifest/fixture meta for `2076128603524276451` stamps `tweet_kind=retweet` (working-set / CDN unwrap of a retweet wrapper; same text family as `EIR-RETWEET`). Master plan and Role S contract exclude retweets from online association (`retweet_not_independent`). Interpreting the row as `alert_now` would override that exclusion.
- **Evidence status:** `repo-verified` via `corpus_manifest.json`, fixture `_replay_meta.tweet_kind`, `DecisionAggregator` retweet gate, and interpretation replay.
- **Affected prompts:** `09` (amended §14), `01` consumer reference, `11`, `19`.
- **Resolution:** Prompt `09` §14 now requires `EIR-ANSEM-PASS` → **`abstain`** when `tweet_kind=retweet`. ANSEM **content** `alert_now` + stem `ansem` is verified on `tweet_kind=original` unit tests and via `EIR-ANSEM-ANSOM` cashtag-wins. `EIR-RETWEET` remains the dedicated exclusion regression. Corpus `expected_outcome=alert_now` on the retweet-kind row is aspirational content truth, not EI online-association policy.
- **Rollback/stop condition:** Only restore `alert_now` for this row with an owner-confirmed original-kind fixture (or webhook proof the observation is not a retweet) plus a new discrepancy entry.

## 2026-07-12 — Dual-lane revision ingest + candidate policy landed (prompt 10)

- **Prompt claim:** Loser lane merges but skips forward evaluation; material revision must re-evaluate once under hash claim; candidates must be context-safe; fast `alert_now` HOLD.
- **Observed reality:** `DualLaneRevisionService` wired on winner **and** loser `tweet_detected`/`new_tweet` paths; SQLite `inserted_revision` + material hash gates re-eval; Redis `intel_revision_eval` fail-open acceleration; `CandidatePolicy` + `ParentContextHydrator` landed; Groq evaluations hash-scoped via migration `036`; legacy cross-lane claim unchanged for F-path side effects.
- **Evidence status:** `repo-verified` via `tests/test_intelligence_dual_lane.py` + prompt-04 spike artifacts consumed (no re-probe).
- **Affected prompts:** `11`, `12`, `19`, `20`, `22`.
- **Resolution:** Prompt `11` owns coordinator/Telegram evaluation-mode routing **and** must replace the social-first `_market_lookup` stub (`return []` in `web/main.py`) with a real cache/Dex injectable — do not reimplement dual-lane merge. Prompt `12` reuses `CandidatePolicy` for market-first producer bridges only; it does not own social-first pair lookup. Fast `alert_now` remains HOLD until a later PROCEED spike. Default `event_intelligence.enabled: false`.
- **Rollback/stop condition:** Disable via `event_intelligence.enabled: false`; do not delete substrate F-path until cutover GO.

## 2026-07-12 — Social-first `market_lookup` stub ownership (prompt 10 → 11/12)

- **Prompt claim risk:** Implementers may treat empty `_market_lookup` as “no API keys,” skip it in `11` (“Out: market bridges”), or try to fix it only in `12`.
- **Observed reality:** Prompt `10` intentionally injects `market_lookup → []` so dual-lane/pipeline lifecycle can land without owning Dex/pair retrieval. Interpret still runs; pair linking has no candidates until the stub is replaced.
- **Evidence status:** `repo-verified` via `web/main.py` lifecycle EI block + `InterpretationPipeline._market_lookup` call sites.
- **Affected prompts:** `11` (mandatory fill), `12` (prerequisite check; market-first only), `10` §17 handoff.
- **Resolution:** Documented in prompts `10` §17, `11` scope/`§19`/`§20`, `12` scope/`§15`. Social-first = tweet→pairs (`11`); market-first = producers→tweets (`12`).
- **Rollback/stop condition:** N/A (documentation gate); do not enable production cutover claiming full token association while stub remains.

## 2026-07-12 — Social-first EventCoordinator + live market_lookup (prompt 11)

- **Prompt claim:** Unified social-first lifecycle with four outcomes in evaluation mode; replace `_market_lookup` stub; cutover is **not** prompt 11.
- **Observed reality:** `EventCoordinator` owns interpret routing, fast HOLD, `append_event_revision`, and `armed_until` (TTL 3600 mirroring `ArmedWatchRegistry`). `SocialMarketLookup` is cache-first (meta prior + SQLite hydrate) then ≤1 `enumerate_cluster`. Pipeline remote market stage uses `market_cold` budget. Aggregator emits `accumulate_narrative` for Role S `low_cap_narrative` / narrative event kinds without mint identity. Dual-lane calls coordinator (no parallel interpret/HOLD owner). `evaluation_mode: true` by default; `enabled: false` unchanged. Live Telegram remains substrate-owned.
- **Evidence status:** `repo-verified` via `tests/test_event_coordinator.py` + existing dual-lane/interpretation suites; spike budgets consumed from prompts `04`/`05` (`market_lookup_budget.json`, `stage_budget_verdict.json`) without re-soak.
- **Measurement gaps (non-blocking):** empty pre-replacement F2 `latency_samples`, thin Dex cold n=1 — not capability blockers; enforced-path attribution persists on decisions.
- **Affected prompts:** `12` (market-first bridges), `14`/`20` (alerts/cutover), narrative Role N prompts.
- **Resolution:** Social-first association works when cache/Dex evidence exists; do not claim cutover or product Telegram ownership.
- **Rollback/stop condition:** `event_intelligence.enabled: false`; evaluation_mode stays true until cutover GO.

## 2026-07-12 — Market-first bridges landed (prompt 12)

- **Prompt claim:** ScopeDex/Pump/Bags/Gecko observations re-evaluate active events through one market-first contract (`EIR-GATE-05` / `unified-lifecycle`); F3/reverse semantics replaced for EI path while substrate callbacks remain until cutover.
- **Observed reality:**
  - Prompt-11 social-first `SocialMarketLookup` confirmed live (prerequisite met; not conflated with market-first).
  - `EventCoordinator.evaluate_market_observation` + `MarketBridgeService` (BagsCanonicalBridge queue pattern) wire all four sources via typed `MarketObservation` adapters; Gecko gains an explicit EI consumer beside catalyst registration.
  - `CandidatePolicy.rank_social_candidates` is the sole retrieval/rank owner; Role B stem/outage guard (`role_b_outage_stem_no_fail_open`) prevents generic stem fail-open to `alert_now`.
  - `ContentExclusionEngine` is injected into market-path `CandidatePolicy` from `web/main.py` (shared with dual-lane); exclusions apply before Role B.
  - Migration `037_intelligence_market_bridge_indexes` + `intelligence_market_eval_claims` (SQLite authority; Redis `intel_market_eval_claim` fail-open acceleration — Redis deny after SQLite claim skips eval with `market_eval_redis_claim_lost`, matching dual-lane).
  - Lifecycle delta: Bags + Pump discovery listeners start when `trading.enabled OR event_intelligence.enabled` so evaluation mode receives launches without trading workers.
  - `evaluation_mode` remaps market-first `alert_now` → `arm_for_market` with `market_first_evaluation_mode_non_delivery`; no Telegram / trade enqueue from EI.
- **Evidence status:** `repo-verified` via `tests/test_intelligence_market_bridges.py` (incl. exclusion + mature-move/latency orthogonality) + legacy movement/armed/reverse/suffix suites; gates `mypy`/`black`/`ruff` on `src/`.
- **Measurement gaps (non-blocking):** empty historical F2 `latency_samples`, thin live Gecko attribute samples — recorded as `missingness` / availability on observations; not capability blockers for bridge wiring.
- **Affected prompts:** `13a`/`14`/`19`/`20` (alerts/cutover), `21` (substrate cleanup of parallel F3/reverse).
- **Resolution:** Market-first path is production-complete in evaluation mode; do not claim product Telegram ownership or delete F3/reverse until cutover GO.
- **Rollback/stop condition:** `event_intelligence.enabled: false`; retain parallel substrate hooks until prompt `21`.

## 2026-07-12 — Coordination soak slotting + CNT pattern_matrix (prompt 13b)

- **Prompt claim:** Prompt `02` emits `pattern_matrix.json` with a coordination-windows row; deferred coordination capabilities must have numbered owners before soak.
- **Observed reality:** `playground/out/event_intelligence_reference_review/` was empty at 13b start. CNT clone present at `External_Projects_to_Reference/coordination-network-toolkit` SHA `daa0e11…` MIT. Partial `pattern_matrix.json` + `clone_ledger.json` emitted during 13b for the coordination-windows row (`adapt`, do-not-import). Sibling prompts `13c`/`15`/`16a`/`16b`/`18`/`19`/`20`/`00` amended with soak ownership. `coordination_suppression_enabled` remains false until `19` GO / `20` enable.
- **Evidence status:** `repo-verified` (clone LICENSE/SHA) + `prompt-amended`.
- **Affected prompts:** `02`, `13b`–`13c`, `15`, `16a`/`16b`, `18`–`20`, `22`.
- **Resolution:** Adapt CNT Jaccard/co-window algorithms into `degenscope_v2.intelligence.coordination`; never import the package; never copy research numeric raid thresholds as live Telegram gates.
- **Rollback/stop condition:** `event_intelligence.coordination_enabled: false`; suppression flag stays false.

## 2026-07-12 — Coordination evidence production complete (prompt 13b)

- **Prompt claim:** Full sync coordination stack (features, persistence, Redis fail-open, adapters, enrichment bridge, coordinator/candidate wire) with metadata-only posture.
- **Observed reality:** Package `src/degenscope_v2/intelligence/coordination/` shipped; migration `039` + `schema.sql` mirror; `IntelligenceRepository` upsert/get/list-by-subject + fingerprint rebuild; `CoordinationEvidenceService` + `CoordinationEnrichmentBridge` lifecycle in `web/main.py`; `EventCoordinator._maybe_record_coordination` persists evidence + `coordination_*` feature snapshots; narrative imports shared `fingerprints.py`; `coordination/__init__.py` leaf-only (models/fingerprints) to avoid repository import cycle — service/bridge import submodules directly.
- **Evidence status:** `repo-verified` via `tests/test_intelligence_coordination.py`, narrative independence tests, `tests/test_event_coordinator.py`; gates `poetry run mypy src/`, `black`, `ruff` clean.
- **Affected prompts:** `13c` (media fingerprint consumer), `15` (outcome join), `16a`/`16b` (cohorts), `18`–`20` (calibration/GO/enable), `19` §21 GO anchors.
- **Resolution:** `coordination_enabled` default `false` in config; `coordination_suppression_enabled` stays false until `19` GO / `20` enable; Redis acceleration optional with SQLite reconstruct on `start()`.
- **Rollback/stop condition:** `event_intelligence.coordination_enabled: false`; suppression flag stays false.

## 2026-07-12 — Narrative lane adopts 08c PROCEED (prompt 13a)

- **Prompt claim:** Narrative events + Role N off hot path; adopt only 08c PROCEED algorithm/Role N/alert rows; HOLD alert means watch-only.
- **Observed reality:**
  - All five 08c hypothesis rows are **PROCEED** (cluster replayable, semantic beats lexical, hot path unaffected, Role N value, narrative alert useful) — **no HOLD**. Artifacts: `playground/out/narrative_intelligence_spike/{cluster_baseline_verdict,role_n_contract,role_n_replay,narrative_alert_verdict}.json`.
  - Locked algorithm: streaming sparse TF-IDF + cosine (`similarity_threshold=0.15`, `window_minutes=720`, cashtag/CA TF-IDF weight `3.0`), version `streaming_tfidf_v1`. Restart serialize/resume proven.
  - Locked Role N: `role_n_narrative_intelligence_v1` / `role_n_schema_v1` / `llama-3.1-8b-instant` / max completion 350; digest shape from spike `format_cluster_digest`.
  - Dual architecture: new live owner is `intelligence/narrative/` streaming TF-IDF. Dormant analyzer `narrative.meta.v1` / shadow `narrative_cluster_*` writers remain offline (ID/hash patterns only). Catalyst + meta_mcap (`scopedex.copycat_meta` legacy keys) are evidence adapters — not re-eligibility.
  - Canonical operator name `meta_mcap_cluster` maps to live config/tables `copycat_meta_*` / `CopycatMetaClusterWorker`.
  - Alert posture: Role N `alert_narrative`/`watch_narrative`/`abstain` persisted as scored decisions with `narrative_key`; Telegram/`NARRATIVE_EMERGENCE` remains prompt `14` product boundary. `evaluation_mode` matches token-path non-delivery.
  - Accepted characteristic (not a blocker): `semantic_purity=0.625`; threshold changes require a new PROCEED spike version bump.
- **Evidence status:** `spike-verified` (08c) + `repo-verified` (no prior live narrative event owner; Role N was `role_n_narrative_pending_spike`).
- **Affected prompts:** `14`/`19`/`20` (product alert + cutover), `21` (substrate cleanup).
- **Resolution:** Ship production-complete narrative lifecycle + async Role N; do not put Role N on the token hot path; do not revive dormant meta.v1 writers.
- **Rollback/stop condition:** `event_intelligence.narrative_enabled: false` (or parent `enabled: false`); retain substrate until cutover GO.

## 2026-07-13 — Outcome-oriented alert contracts (prompt 14)

- **Prompt claim:** Closed product families, evaluation→enqueue adapter, Argus/router/formatter integration; evaluation mode non-delivering; dual substrate delivery retained until cutover.
- **Observed reality:**
  - Shipped `intelligence/alert_contracts.py` + `intelligence/alert_enqueue.py` with all five families (`SOCIAL_CATALYST_EARLY`, `SOCIAL_MOVE_CONFIRMED`, `NARRATIVE_EMERGENCE`, `HIGH_ALPHA_AUTHOR_SIGNAL`, `SOCIAL_RISK_WARNING`) as complete payloads/labels/Argus seats/router/formatter paths.
  - Operator Telegram copy is trader-facing: outcome headers, why-this-fired bullets, confidence as `0–100%` only when probability-scale; unbounded aggregates (e.g. `2.004`) are never shown raw.
  - Defaults: `evaluation_mode: true`; EARLY/CONFIRMED/NARRATIVE → `evaluation_preview`; HIGH_ALPHA + RISK → `disabled` (series gates `16a` / dedicated risk replay — not incomplete stubs).
  - Durable preview via `intelligence_policy_evaluations` (`policy_version=intelligence_alert_delivery_v1`) with `telegram_enqueued` + full preview JSON; Redis claim-once on `event_id|family|decision_id|revision`.
  - Wired from `EventCoordinator` (social + market) and `NarrativeEventService`; substrate F-path enqueue unchanged (dual delivery until `20`/`21`).
  - Consumed 08c PROCEED (`narrative_alert_verdict.json`) and 08d media field locks (surface collision/conflict only; ASR EXCLUDED; no OCR-only family).
- **Evidence status:** `repo-verified` via `tests/test_intelligence_alert_contracts.py` + link-preview / MarkdownV2 / materiality suites; `mypy`/`black`/`ruff` clean.
- **Affected prompts:** `15` (outcomes), `18`–`20` (eval/GO/cutover), `16a` (high-alpha enable).
- **Resolution:** Product boundary complete under evaluation non-delivery; do not flip family modes or `evaluation_mode` here.
- **Rollback/stop condition:** keep `event_intelligence.evaluation_mode: true` and family modes non-live; or unset alert enqueue wiring by not constructing `IntelligenceAlertEnqueue`.

## 2026-07-13 — Telegram tweet preview uses plain fxtwitter URLs (prompt 14 + operator fix)

- **Prompt claim:** Pinned first-tweet preview via `LinkPreviewOptions`; source tweets visible in alert body.
- **Observed reality:**
  - Markdown-embedded tweet links (`[@handle](https://fxtwitter.com/...)`) do **not** generate FxTwitter previews in Telegram; Dexscreener body links could steal preview when pinning failed.
  - Fix: all Telegram alert formatters with status URLs emit **plain** `https://fxtwitter.com/{handle}/status/{id}` bullets (not markdown-embedded). Shared helpers: `resolve_fxtwitter_status_url`, `append_plain_fxtwitter_tweet_bullets` in `social/tweet_embed.py`; `escape_markdown_v2_plain_url` for handles with MDV2 special chars.
  - `matching_items_from_alert_payload` now also reads `catalyst_cluster_alert.tweet_bullets` so `SCOPE_CATALYST_CLUSTER_ALERT` pins preview. Preview enablement is any alert with extractable `matching_items` when `telegram.social_substrate_link_preview_enabled: true`.
  - Profile/creator links (`[@user](https://x.com/...)`) remain embedded — out of scope (not status previews).
- **Evidence status:** `repo-verified` via `tests/test_social_alert_link_preview.py` + `test_alert_markdown_v2_audit.py`.
- **Affected prompts:** `19` (live Telegram soak must confirm FxTwitter card), `20`/`21` (cutover/cleanup must preserve plain-URL + pinned-preview contract).
- **Resolution:** Do not reintroduce embedded status URLs in Telegram bodies; cutover prompts must treat this as a delivery invariant.
- **Rollback/stop condition:** `telegram.social_substrate_link_preview_enabled: false` disables pinned preview; reverting to embedded links is not an acceptable rollback (preview regression).

## 2026-07-13 — Versioned author alpha snapshots (prompt 16b)

- **Prompt claim:** Multi-capability versioned snapshots from `intelligence_signal_outcomes` joins; conservative lower-bound hot reads; dossier store separate from alpha; no subscription/alert cutover.
- **Observed reality:**
  - Shipped `intelligence/author_alpha/` (`posterior.py`, `models.py`, `observation_mapper.py` `author_obs_mapper_v1`, `service.py`, `worker.py`); migration `043_intelligence_author_alpha.sql` + `schema.sql` mirror (`intelligence_author_dossiers`, `intelligence_author_signal_observations`, `intelligence_author_alpha_snapshots`, `intelligence_author_alpha_recalc_claims`).
  - Model locked to 16a PROCEED: `author_alpha_hierarchical_lower_bound_v1`, `prior_strength=2.0`, `time_decay_half_life_days=21.0`, `lower_bound_quantile=0.8`, `author_alpha_read_timeout_ms=5.0`.
  - Lifecycle: `AuthorAlphaService` + `AuthorAlphaRecalculationWorker` wired in `web/main.py` alongside `SignalOutcomeWorker`; `author_dossier_lookup` → `InterpretationPipeline`; `EventCoordinator` + `CandidatePolicy` + `ProvenanceScorer` consume bounded reads.
  - `author_alpha_enabled: true` (config default + `config/config.yaml`) — worker ticks and hot-path reads active when `event_intelligence.enabled` is true.
  - `HIGH_ALPHA_AUTHOR_SIGNAL` remains `disabled`; Bags Social Lead / `twitter_profiles` upsert paths preserved (measurement gaps only, never alpha inputs).
  - HOLD capabilities (`ESS < 2.0`) cannot move allow/block thresholds; missing dossier/profile is measurement gap, not interpretation blocker.
- **Evidence status:** `repo-verified` via `tests/test_intelligence_author_alpha.py`, `test_event_coordinator.py` (seeded snapshot rank), `test_intelligence_persistence.py` (043); `mypy`/`black`/`ruff` clean.
- **Affected prompts:** `17b` (operator integration — not TF mutation), `18`–`20` (evaluation/cutover; `HIGH_ALPHA_AUTHOR_SIGNAL` activation), `22` (docs).
- **Resolution:** 16b is the intelligence author-credibility surface. Prompt `17b` consumes snapshots for operator audit/dossier ingest only — not automated TwitterFetcher subscription mutation.
- **Rollback/stop condition:** `event_intelligence.author_alpha_enabled: false` disables worker ticks and hot-path reads (neutral 0.5 prior); wiring remains intact.

## 2026-07-13 — Author ingress operator model; rescoped 17a/17b (EIR-GATE-07)

- **Prompt claim (original plan + 17b v1):** DegenScope runs a SQLite-authoritative subscription policy that promotes/demotes TwitterFetcher monitors from 16b alpha, with budget caps and provider reconciliation.
- **Observed reality / owner consensus:**
  - **Ingress:** TwitterFetcher already monitors a curated upstream list (`Resources/audits/accounts.txt` audit mirror, ~1.3k handles). If a user-tweet webhook arrives, that author is already monitored — DegenScope does not need intelligence-side `POST` monitors for continued delivery.
  - **Launchpad/search:** Shared launchpad monitors surface occasional new authors; operator adds proven handles to the curated list during audit — not runtime DegenScope mutation.
  - **Demotion/noise:** Operator periodic audit + `config/content_exclusion/blocked_authors.json` (`ContentExclusionEngine.should_exclude_author`) — **no** TwitterFetcher `PATCH`/`DELETE` from intelligence.
  - **Trade watches:** Bags Social Lead → `TwitterMonitorManager` / `twitter_monitors` remains the only trade-scoped monitor owner (create/delete on trade lifecycle).
  - **Provider API proof:** `TwitterFetcherClient.create_monitor`/`delete_monitor` exercised by Bags/trading; `PATCH` documented in `Resources-tracked/TwitterFetcher_API_Documentation.md` — no duplicate live spike required when repo evidence suffices.
  - **Budget/max monitors:** Not an operator gate — `budget_model.json` not required.
  - **16b remains authoritative** for author credibility on the decision path (`CandidatePolicy`, `ProvenanceScorer`, future `HIGH_ALPHA_AUTHOR_SIGNAL`).
- **Evidence status:** `repo-verified` (client, trade manager, denylist, 16b) + operator-process consensus.
- **Affected prompts:** `17a` (evidence consolidation spike), `17b` (rescoped to operator integration: curated cross-ref, Grok dossier ingest, audit export), `18`–`20`, `22`, `.cursor/plans/event_intelligence_core_b73753b0.plan.md`.
- **Resolution:**
  - **17a:** Record PROCEED/STOP matrix — **STOP** automated intelligence subscription mutation; **PROCEED** upstream ingress + denylist + trade paths.
  - **17b:** Production-complete **operator integration** only — no `IntelligenceSubscriptionReconciliationWorker`, no intelligence monitor desired-state table.
  - **20 stage 4:** Activates `HIGH_ALPHA_AUTHOR_SIGNAL` from 16b snapshots — **not** live TwitterFetcher subscription mutation.
- **Rollback/stop condition:** Revert to plan v1 only with explicit owner decision + new spike; until then treat TF mutation from intelligence as forbidden duplicate work.

## 2026-07-13 — Prompt 17a ingress evidence consolidation landed

- **Prompt claim:** Close `EIR-GATE-07` with repo-verified ingress ownership matrix and explicit STOP for intelligence monitor mutation; no live PATCH probe when docs + trade paths suffice.
- **Observed reality:** Spike script `playground/tests/subscription_policy_spike/verify_ingress_anchors.py` emitted four artifacts under `playground/out/subscription_policy_spike/` with overall `PROCEED` on rescoped `17b` operator-integration track. Curated audit mirror: `Resources/audits/accounts.txt` — 1313 normalized handles (1315 lines). Denylist: 80 `blocked_author_ids` in `config/content_exclusion/blocked_authors.json`. No `IntelligenceSubscriptionReconciliationWorker` or `intelligence_author_subscriptions` in `src/degenscope_v2/intelligence/`.
- **Evidence status:** `spike-verified` — `provider_capability_matrix.json`, `ingress_ownership.json`, `reconciliation_verdict.json`, `verdict.json`.
- **Affected prompts:** `17b` (unblocked), `18`–`20`, `22`.
- **Resolution:** Downstream must consume `verdict.json` STOP row on intelligence automated promote/demote/reconcile; `17b` implements operator integration only.
- **Rollback/stop condition:** If live Bags/trading monitor behavior contradicts matrix, re-run spike and record new discrepancy before any intelligence TF mutation design.


## 2026-07-15 — market_cold_miss_ms YAML drift vs prompt-05 contract (prompt 25 / EIR-SOAK-MKT-04)

- **Prompt claim:** Prompt `05` consumer contract (`05_spike_artifact_reference.md`) locks market cold-miss ceiling at ≤ 1000 ms.
- **Observed reality:** `config/config.yaml` `event_intelligence.stage_budgets.market_cold_miss_ms` was observed at **3000** during the 2026-07-15T11:26Z soak restart window. Code had been tightened toward prompt-05 defaults; soak still showed `market_lookup_timeout` with nested enrich under the outer wait_for.
- **Evidence status:** `soak-verified` — structured log `market_lookup_timeout` with `external_io_delay_ms ≈ 3001 ms`. Spike `ei_market_cold_path_budget_v2` measured dex-only p95 ≈ 979 ms under light concurrency (enrich UNMEASURED).
- **Affected prompts:** `25` (fix); `19`, `20` (cutover SLO GO criteria).
- **Resolution (prompt 25, revised after owner verification):** Prefer **completing Dex I/O** over enforcing the prompt-05 ≤1000 design ceiling during evaluation soak. YAML/code soak posture: `market_cold_miss_ms=8000`, `market_cold_dex_roster_ms=6000`, `market_cold_enrich_ms=2000`, restore peer stage budgets (`local_extract=100`, `market_warm=800`, `pair_rank=500`, `decision_assemble=100`, `internal_slo_p95=30000`). Split Dex vs enrich remains; pipeline **does not** wrap lookup in an outer canceling wait_for. Prompt-05 1000 ms remains a cutover design target for prompts `19`/`20`, not an evaluation-soak abort trigger.
- **Rollback values:** Prior soak yaml before this round (`market_cold_miss_ms: 3000` without split fields) or prompt-05 design ceilings with a new spike proving dual completion under substrate load.
- **Rollback/stop condition:** Do not re-tighten cold Dex budgets without concurrent-load spike evidence that timeouts stay near zero.

## 2026-07-15 — _enrich_cluster_members_volume_buy has no independent deadline (prompt 25 / EIR-SOAK-MKT-03)

- **Prompt claim:** Implied by prompt-05 stage accounting that each cold-path sub-stage has its own budget.
- **Observed reality:** `SocialMarketLookup._pairs_from_dex` passes the full `market_cold_miss_ms` to `enumerate_cluster`, then serially awaits `_enrich_cluster_members_volume_buy` with **no independent timeout**. `InterpretationPipeline.interpret` wraps the entire `_market_lookup` call with a single `asyncio.wait_for`. Spike dex-only p95 = 979 ms leaves only 21 ms of headroom for enrich within the 1000 ms ceiling.
- **Evidence status:** `repo-verified` + `soak-verified`. Spike `playground/out/ei_market_cold_path_budget_v2/cold_path_budget_v2.json` confirms insufficient headroom.
- **Affected prompts:** `25` (fix), `11`, `12`.
- **Resolution (prompt 25):** Split `_pairs_from_dex` into two stages with independent `asyncio.wait_for` guards: (1) Dex roster uses `market_cold_dex_roster_ms`; (2) enrich uses `market_cold_enrich_ms` as best-effort — timeout returns already-fetched Dex candidates rather than empty.
- **Rollback values:** Revert `_pairs_from_dex` to single `enumerate_cluster` timeout; remove split-stage logic.
- **Rollback/stop condition:** Do not revert without also reverting the reason-code fix.

## 2026-07-15 — market_evidence_missing conflates four distinct market states (prompt 25 / EIR-SOAK-RC-01)

- **Prompt claim:** Distinct reason codes for: market not attempted, market timeout, market empty, market present.
- **Observed reality:** `MarketTimingScorer.assess(market=None)` always emits `market_evidence_missing` regardless of whether: (a) lookup never attempted; (b) lookup timed out; (c) lookup returned zero pairs; or (d) other reasons. Inflates "market bridge broken" signal and corrupts scoreboard classification.
- **Evidence status:** `repo-verified` (market_timing.py) + `soak-verified` (stacked reason codes on abstain decisions).
- **Affected prompts:** `25` (fix), `18` (scoreboard), `19` (GO criteria).
- **Resolution (prompt 25):** `MarketTimingScorer.assess` accepts optional `market_skip_reason: str | None`. Pipeline passes: `"market_not_attempted_no_stems"` when stems empty, `"market_lookup_timeout"` on `TimeoutError`, `"market_lookup_empty_dex_universe"` when lookup returns `[]`. `market_evidence_missing` reserved as residual for unknown absence.
- **Rollback values:** Remove `market_skip_reason` param from `assess`; revert pipeline.
- **Rollback/stop condition:** Do not revert unless tests confirm `market_lookup_timeout` path is unreachable.

## 2026-07-16 — Lived-book Dex lineage soft-gate (prompt 26 / SOAK-FB-04/05)

- **Prompt claim:** Prefer true launchpad lineage (e.g. pump.fun) over suffix-only dead clones when associating mints for EI alerts.
- **Observed reality:** Launchpad registry separates `on_curve_dex_ids` (bonding-curve venues: pumpfun/bags/fourmeme/uranus/…) from `migration_venues` / graduated dexIds (meteora/raydium/pumpswap/pancakeswap/dedust). Migration DEXes host many non-launchpad books; they are **not** launchpad proof. True on-chain pump.fun creator/bonding-curve lineage via RPC is **not** implemented.
- **Evidence status:** `repo-verified` (`config/launchpads/*.yaml`, `LaunchpadRegistry.is_launchpad_dex_id`) + spike `playground/out/mint_pick_spike_v1/weight_proposal_v2.json`. RPC lineage remains `unknown-needs-spike`.
- **Affected prompts:** `26` (this soak feedback), future mint-pick calibration.
- **Resolution:** Soft boost only registry `on_curve_dex_ids`; mint suffix remains launchpad-origin admit. Market sanity reuses `passes_copycat_market_quality_gate` (mcap floor/ceiling + mcap/liquidity ratio) plus existing lived-book dormancy/micro volume floors — no parallel EI absurd-MC knobs. Do **not** invent an RPC path in this prompt.
- **Rollback/stop condition:** Do not treat migration DEXes as launchpad labels; do not add Solana-RPC mint lineage without a multi-chain spike.

## 2026-07-16 — working_set_evidence keyword bleed closed (prompt 26 / EI-SOAK-12)

- **Prompt claim:** Keyword/phrase/emoji exclusion is launchpad-webhook only; author denylist remains global.
- **Observed reality:** `ContentExclusionEngine.lane_enabled("working_set_evidence")` previously followed `apply_to_webhook_ingest`, so `load_working_set_evidence` could keyword-filter corroboration rows. Author denylist already ran at webhook ingest via `webhook_ingest` lane.
- **Evidence status:** `repo-verified` (content_exclusion.py + substrate_service.py).
- **Affected prompts:** `26`.
- **Resolution:** `lane_enabled("working_set_evidence")` returns False; keywords remain on `launchpad_webhook` only. Author denylist unchanged on `webhook_ingest`.
- **Rollback/stop condition:** Do not re-enable keyword match on evidence reads without an owner-approved product reason (would reintroduce EI corroboration bleed).

## 2026-07-16 — EI sole-owner cutover; full legacy F1/F2/F3/reverse Telegram removal (prompts 20/21)

- **Prompt claim:** Dual-delivery soak keeps legacy SCOPE_SOCIAL_* enqueue alongside EI; cutover would park legacy behind suppress adapters / re-enable flags.
- **Observed reality / owner decision:** Product Telegram ownership is **EI-only**. Legacy F1/F2/F3/reverse enqueue is **deleted**, not parked. Working-set ingest, GroqRoleGates, Bags Social Lead, catalyst, and historical formatters remain. Evaluation dual-delivery knobs and audit tables were later deleted (see next entries) — do not treat this entry as retaining them.
- **Evidence status:** `repo-verified` — `SocialAlertEnqueue` / `maybe_enqueue_f*` removed; substrate movement/mint hooks removed; `alert_family_modes` all **live**; `high_alpha_delivery_qualified` fail-closed into family mapping; Argus `social_substrate` SCOPE_SOCIAL_* product rules removed.
- **Affected prompts:** `20`, `21`, `22`, `23`.
- **Resolution:** No legacy rollback recipe. Re-enabling dual delivery would require restoring deleted enqueue ownership (explicit new work), not flipping a flag.
- **Rollback/stop condition:** Do **not** add permanent “suppress when EI live” adapters as a substitute for the deleted producers.

## 2026-07-16 — Deep EI-only cleanup: delete dual-delivery knobs and dead delivery modules

- **Prompt claim (shallow cutover):** Leave `evaluation_mode` / `evaluation_dual_delivery_enabled` defaulted false “for future measurement”; leave delivery flags false; leave no-op movement hooks.
- **Owner correction:** Dual-lane legacy delivery is gone — keep those knobs and stubs is redundant architecture, not a rollback path.
- **Observed reality after deep cleanup:**
  - Removed from config models + yaml: `evaluation_mode`, `evaluation_dual_delivery_enabled`, `allows_*`/`blocks_*` delivery guards, and unread substrate delivery knobs (`armed_watch_*`, `forward_f1_*`, `forward_f2_*`, `reverse_lookup_*`, `social_alert_m5_*`).
  - Deleted modules: `movement_reactions.py`, `armed_watch.py`, `materiality_gate.py`, later `forward_paths.py` / `pair_resolution.py` / `reverse_lookup.py`, and `intelligence/evaluation/`.
  - Substrate no longer exposes movement/mint/reverse hooks; ScopeDex/Pump only feed EI `MarketBridgeService`.
  - Knowledge base rewritten for EI sole-owner evidence-plane substrate.
- **Evidence status:** `repo-verified` — `poetry run mypy src/` clean; focused cutover/EI pytest suite green.
- **Affected prompts:** `20`, `21`, `22`, `23`.
- **Resolution:** Product Telegram = EI `IntelligenceAlertEnqueue` + live `alert_family_modes` only.
- **Rollback/stop condition:** Do not reintroduce `evaluation_mode` as a Telegram gate; use per-family `disabled` if shadowing is needed.

## 2026-07-16 — Residual offline readers after clean-slate DDL drop

- **Claim:** Clean-slate removed unused `entity_graph_*` + legacy `narrative_cluster_*` tables.
- **Residual:** `analysis/entity_graph.py` (in-memory only; `persistence/entity_graph_repository.py` deleted in verification pass); `persistence/narrative_repository.py` + `scopeforge/repository.py` still SQL against dropped `narrative_cluster_*` tables; no production webhook writer calls `persist_narrative_cluster_materialization`.
- **Owner:** prompts `22` (docs honesty) and `23` (harden/delete ScopeForge legacy readers or explicitly mark ScopeLab offline-only).
- **Stop condition:** Do not restore dropped tables without a live writer + retention budget.

## 2026-07-16 — EI-only maintainability: launchpad→EI, skip Groq on exact CA, drop eval schema

- **Owner feedback:** Clean DB restart; remove dual-delivery schema/code; wire `new_launchpad_tweet` into EI; skip Groq Role A/S when a contract address is already present (launchpad guarantee + user/detected tweets with CA); stop ingesting unused dual-delivery surfaces.
- **Observed reality / resolution:**
  - `new_launchpad_tweet` → substrate evidence **and** `IntelligenceObservationIngestService` (renamed from DualLane).
  - Exact CA → `evaluate_role_a=False`, `evaluate_role_s=False` in `EventCoordinator` (market-first also skips Role S when `social.cas` set). Role B retained for movement.
  - Deleted: `intelligence/evaluation/`, `forward_paths.py`, `pair_resolution.py`, `reverse_lookup.py`; schema omits legacy/comparison/disagreement tables; migration `046` drops them on upgrade.
  - Removed soak-only `evaluation_*` config keys and retention prune families; dropped `evaluate_forward_paths` dead API.
- **Evidence status:** `repo-verified` — mypy/black/ruff; focused observation-ingest + cutover + exact-CA skip Groq tests.
- **Affected prompts:** `20`/`21` cleanup, `EIR-SOAK-ING-01` (closed by launchpad wiring).
- **Rollback/stop condition:** Do not reintroduce Role A/S Groq on exact-CA launchpad paths without an owner product reason (redundant cost).

## 2026-07-16 — Pump Attention on-chain momentum gate (prompt 27)

- **Prompt id:** `event_intelligence_replacement_27`
- **Claim / product goal:** Viewer-only Pump Attention Telegram (`PUMP_ATTENTION` / `PUMP_ATTENTION_ANALYZER`) must require Dex multi-TF or bonding-curve momentum corroboration.
- **Observed reality (spike):** `playground/out/pump_attention_onchain_gate/alert_vs_momentum.json` — 18 unique recent attention mints; Dex m5 missing ~61%; default contract (m5≥5 + HTF, else curve w300/s3/p2%) would suppress **16/18 (88.9%)**.
- **Production defaults:**
  - `pumpfun.intelligence.attention_onchain_gate.enabled: true`
  - Dex: `min_price_change_m5: 5.0`, non-negative h1/h6/h24, `require_buy_volume_greater_h24: true` (skipped when buy/sell absent)
  - Curve fallback: `curve_window_seconds: 300`, `min_curve_samples: 3`, `min_curve_mcap_change_pct: 2.0`
  - `PUMP_ATTENTION_ANALYZER` Argus `cap_per_window`: **100 → 40** (spike residual flood hygiene; light lane unchanged)
- **Evidence status:** `spike-verified` then `repo-verified` after implementation.
- **Affected prompts:** `27` only for delivery; formatter honesty / creator hard-block remain deferred.
- **Rollback / stop condition:** Set `attention_onchain_gate.enabled: false` and restore analyzer `cap_per_window: 100` if legitimate livestreams are over-suppressed or Dex/curve cold-start rate is unacceptable.
- **Follow-up (same prompt):** Viewer `no_op`→`primary_alert` promotion is **not** dead code — Argus short-circuits on `trigger_kind=no_op` with no Telegram plan. Promotion remains required when on-chain allows; on-chain failure now forces `no_op` **before** Argus plan (gate owns promotion). Public Dex token enrich still omits buy/sell splits; `require_buy_volume_greater_h24` applies only when both sides are present (accepted).

## 2026-07-16 — Early admit hardening: Role S skip / OCR / news-wire / summary≤400 (prompt 28)

- **Prompt id:** `event_intelligence_replacement_28`
- **Incident:** Cointelegraph chart OCR → `$BASE` meme arm via Role S `SKIPPED` + `arm_despite_role_block` under dual `evt:`/`social:` event ids.
- **Observed reality (spike):** `playground/out/ei_gate_contract_spike/verdict.json` prefers `E_combined_safe` — FP 9/9 suppressed, TP 4/4 kept (incl. meme/OCR-CA keep). Role S prompt tokens with summary≤400 ≈1114–1142.
- **08a vs Grok authoring discrepancy:** 08a / prior docs froze Groq projection `summary_text` at ≤240; authoritative Grok dossier request asks ≤400. Production now projects ≤400 (`author_context_summary_text_max_chars`); tweet text remains untruncated. `ROLE_S_TOKEN_ESTIMATE` 1100→1300 (reservation ≠ truncation).
- **Production defaults / rollback flags:**
  - `early_role_s_skip_fail_closed: true`
  - `early_ocr_identity_gating_enabled: true` (chart demote; meme/token_logo/launch/whale keep; validated OCR CAs always)
  - `early_news_wire_raise_bar_enabled: true` (`account_class=news_wire` or Role A `news_wire_primary`)
  - `author_context_summary_text_max_chars: 400` (rollback → 240 only if live TPM exhaustion proven after reserve update)
  - Media re-eval event id unified to existing/`evt:{observation_id}` (no `social:` namespace)
- **Evidence status:** `spike-verified` then `repo-verified` after implementation.
- **Affected prompts:** `28` (admit-side); do not conflate with Pump Attention `27`.
- **Rollback / stop condition:** Flip the three Early gate flags false; summary cap 400→240 only on proven TPM exhaustion; emergency family-mode shadow of `SOCIAL_CATALYST_EARLY` is last resort.

## 2026-07-16 — News-wire raise-bar gate order (prompt 28 verification)

- **Finding:** `_news_wire_raise_bar_blocks` ran *after* the `role_a_blocked` / `arm_despite_role_block` early return, so typical news-wire Role A `not_relevant` + Role S SUCCESS low-cap without text/CA could still arm.
- **Spike contract:** `D_news_wire_raise_bar` / `E_combined_safe` ignore Role A state; news_wire Early requires Role S SUCCESS + `specific_low_cap_token` + text cashtag/CA.
- **Fix:** Move raise-bar immediately after Role A/S blocked flags are computed and **before** deadline / arm_despite / stem-weak ARM returns. Preserve non-news `arm_despite_role_block` and exact-CA exemption.
- **Evidence:** focused tests `test_news_wire_raise_bar_blocks_when_role_a_not_relevant`, text-path allow, non-news arm_despite preserved; live `news_wire_raise_bar_blocked` hits in SQLite after redeploy.
- **Affected prompts:** `28` only.
- **Rollback:** `early_news_wire_raise_bar_enabled: false`.

## 2026-07-16 — Clean-slate schema canon + ≤30d retention hygiene

- **Owner feedback:** Fresh DB; collapse migration history; max retention 30 days; stop storing unused data; apply Twitter-Fetcher persistence hygiene patterns (chunked prune, short forensic retention) without adopting TF Redis-as-authority.
- **Resolution:**
  - `schema.sql` is sole DDL authority (104 tables). Dead `entity_graph_*` + legacy `narrative_cluster_*` removed. Migration-only runner/pump/catalyst tables folded in. `migrations/` → single `001_clean_slate_baseline.sql`.
  - All day retention fields `Field(..., le=30)`. Fixed yaml nesting under `persistence.retention`. Aggressive defaults: forensic 7–14d, EI research 14d, signal/author alpha 30d, groq evals 7d.
  - New prune families: `alerts_sent`, `latency_samples`, `catalyst_cluster`, `opportunity_audit`, `trade_policy_audit`, `copycat_meta` (chunked 5000 deletes).
  - Observability legacy narrative metrics retired; entity_graph writers remain uncalled (tables gone).
- **Evidence status:** `repo-verified` — fresh bootstrap + retention config load + mypy/black/ruff on persistence.
- **Rollback/stop condition:** Do not reintroduce multi-year author/signal retention or a long migration chain without an explicit upgrade-path design.

## 2026-07-16 — Groq pool role sequencing, 429 fail-closed, and content-only re-evaluation (prompt 29)

- **Prompt id:** `event_intelligence_replacement_29`
- **Incident:** High LLM spend due to parallel role executions on blocked tweets, rate-limit stampedes, and redundant re-evaluations when only tweet metadata changes.
- **Observed reality:** Staggered circuit release, bounded 429 alternate, and sequential Role A → Role S cut concurrent LLM spend. Content-only re-eval tighten is wired through Role A/S claim callers so kind/complete churn does not double-spend.
- **Resolution:**
  - Pool staggered release via `circuit_release_cooldown_s: 2.0`.
  - 429 policy aligned with `Resources/prompts/external/GROQ/groq_API_rate-limits.md`: `retry-after` is seconds-only on 429; log RPD/TPM header fields by Groq semantics; at most one alternate org; do not sleep the throttled org’s `retry-after` before trying the alternate.
  - Sequential Role A then conditional Role S in `InterpretationPipeline.interpret`.
  - Role A claim-skip hydrates prior success via `get_latest_successful_groq_evaluation`; no-prior claim skip returns `unavailable` (fail-closed for Role S).
  - `should_invoke_groq_evaluation` content match is passed `text`/`cashtags`/`cas`/`name_stems`/`quoted_tweet_id` plus `groq_re_eval_tighten_content_only` from Role A and Role S production callers.
  - Aggregator fail-closed on FAILED/UNAVAILABLE; equity `risk_flags`; protocol without exact-CA; thin `generic_crypto` without identity; cashtag grounding for `phrase_not_ticker`.
  - Role S failure logs include exception message string (redacted length-capped).
- **Production defaults / rollback flags:**
  - `groq_sequential_roles_enabled: true`
  - `groq_pool_allow_429_alternate: true` (one alternate org max; set `false` for hard fail-fast)
  - `groq_re_eval_tighten_content_only: true`
- **Evidence status:** `repo-verified` via `tests/test_groq_pool_role_sequencing.py` (pool stagger, 429 one-alternate, content match, sequential A-block, Role A hydrate/persist, Bgp5 fail-closed with selected mint, equity/protocol/generic holes).
- **Rollback / stop condition:** Set `groq_sequential_roles_enabled: false`, `groq_pool_allow_429_alternate: false`, `groq_re_eval_tighten_content_only: false` if latency budgets are violated or re-evaluation missingness occurs under production load.

## 2026-07-17 — Pump Attention entry/exit USD mcap honesty (Retail false TP)

- **Incident:** Retail (`9Kp1…pump`) first `PUMP_ATTENTION` showed Market ~$3.2K / TP ~$4.2K / SL ~$2.6K; ~16s later EXIT claimed TP at **$3,229 → $4,818 (+49%)** using a curve spike already ~2 minutes old.
- **Root causes:**
  1. TP min-age used `entry_observed_at` (observation time) instead of tracking `created_at` / registration wall clock.
  2. `_persist_alert_time_curve_snapshot` backdated `observed_at`/`received_at` to observation time.
  3. Exit `_current_mcap` ordered only by `observed_at` and could latch historical spikes.
  4. Dex attention enrich overlayed `market_cap`/`price_usd` (curve must remain USD authority).
- **Evidence:** `playground/out/pump_attention_exit_mcap/retail_exit_timeline.json`
- **Production changes:**
  - Alert-time curve stamps wall clock (no observation backdate).
  - Exit registration `entry_observed_at` = registration wall clock; guidance / alert / entry share resolved curve `usd_market_cap`.
  - TP min-age from tracking `created_at`.
  - Exit poll: `ORDER BY received_at DESC…`, freshness window (`attention_exit_mcap_freshness_seconds: 120`), outlier guard (`attention_exit_mcap_outlier_ratio: 2.0`).
  - Dex enrich: momentum fields only (no mcap/price/liquidity/fdv overlay).
- **Evidence status:** `spike-verified` then `repo-verified` via `tests/test_pump_attention_exit_mcap.py`.
- **Rollback / stop condition:** Set `attention_exit_monitoring_enabled: false` if EXIT under-fires after freshness/outlier guards; restore prior min-age clock / curve backdate only with a new soak spike (do not silently reintroduce Retail pattern).
