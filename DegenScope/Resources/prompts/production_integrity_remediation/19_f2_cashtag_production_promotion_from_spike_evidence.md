# F2 Cashtag Live-Pair Production Promotion from Spike Evidence

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `social_substrate_f2_production_promotion_01`
- **Task type:** `implementation`
- **Priority:** P0
- **Phase:** Production promotion — spike phase complete; artifacts owner-reviewed under `playground/out/f2_hardening/`
- **Depends on (shipped substrate only):** [`16_social_substrate_tweet_working_set_armed_watch_and_local_first_search_contract.md`](16_social_substrate_tweet_working_set_armed_watch_and_local_first_search_contract.md) — working-set ingest, F1/F3 lanes, Matching Known Tweets seam, `SocialSubstrateService` lifecycle. Do **not** reopen substrate table design.
- **Sibling constraint:** must not regress Prompt 15 catalyst corroboration (`passes_corroboration_gate`; `CatalystClusterConfig.min_anchor_engagement` default **77** — distinct from `SocialSubstrateConfig.min_anchor_engagement` default **10** for armed-watch arming)
- **Primary output:** production F2 pipeline (`SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT`) with Strategy **B** abstain/eligibility gates + Strategy **C** global top-3 pair pick (not early-stop per stem), buy-keyboard wired to rank-1 mint
- **Allowed production change:** `src/degenscope_v2/social/`, `src/degenscope_v2/alerting/`, `src/degenscope_v2/core/config.py`, `config/config.yaml`, `config/f2_market_context/` (runtime meta bundle), `tests/`; offline meta bundle **build** remains in `playground/tests/f2_hardening/`
- **Out of scope:** Groq hot-path blocking, GLiNER production, vision/OCR hot path, global outbound Twitter search, rewriting catalyst cluster fire logic, per-tweet live DexScreener metas HTTP on the hot path, meta vocabulary as denylist
- **Style / verification:** [`AGENTS.md`](../../../AGENTS.md), [`CLAUDE.md`](../../../CLAUDE.md), [`.cursor/rules/project-rules-and-memories.md`](../../../.cursor/rules/project-rules-and-memories.md)

---

## 2) Objective and Business Context

### Social substrate (context)

DegenScope maintains a **1-hour TTL tweet working set** (SQLite authority + optional Redis read-through) indexed by normalized stems and CAs. Three forward early-entry lanes exist:

| Lane | Trigger | Current behavior |
| --- | --- | --- |
| F1 | Validated launchpad CA in tweet | Immediate alert — shipped |
| F2 | No CA; cashtag/name stems present | Dex cluster query → live pair alert — **this prompt** |
| F3 armed watch | Notable stem armed at ingest; mint tick fires | `SCOPE_SOCIAL_ARMED_WATCH_ALERT` — shipped |
| Reverse stem | Movement on stem; working-set hit | `SCOPE_SOCIAL_REVERSE_STEM_ALERT` — shipped (separate from F3) |

Local-first search and catalyst cluster corroboration are separate lanes; do not weaken them.

### F2 product intent

When a tweet has **no validated launchpad CA** but carries cashtag/name stems, F2 should:

1. Rank stems deterministically (not alphabetically).
2. Abstain on macro/news/disclaimer/institutional-acronym noise.
3. Dex-query **every** cascade-eligible stem (up to K), then globally rank pairs (Strategy C).
4. Rank up to **three** pair candidates with meta-aware scoring across all stem queries.
5. Enqueue a Telegram alert showing numbered tickers + copyable mints, tweet context for operator skim, and a buy button targeting **rank #1** mint.

**Product focus:** Solana launchpad memecoins (`*pump`, `*bonk` suffix gate). Abstain when the tweet is macro BTC context, political news, or disclaimer-only noise.

### Current production bug (repo-verified)

| Symptom | Location | Anchor demarcation |
| --- | --- | --- |
| Uses alphabetically first stem | `substrate_service.py` | `_evaluate_forward_paths` **L253–268** — `stem = saved.name_stems[0]` |
| Enqueued stem also alphabetical | `substrate_service.py` | `maybe_enqueue_f2` **L694** — `stem=row.name_stems[0]` |
| Single Dex query per tweet | `_evaluate_forward_paths` | one `enumerate_cluster` call on that stem only |
| F2 evaluator ignores ranked stem | `forward_paths.py` | `evaluate_f2_cashtag_live_pair` **L143** — `stem = tweet.name_stems[0]` |
| Single mint; max liquidity only | `forward_paths.py` | `_pick_live_pair` **L112–132** |
| No ranking payload at F2 time | `models.py` | `WorkingSetTweet` stores `text_trunc`, `cashtags`, `quoted_tweet_id` only — no persisted `entities` or quoted body for re-rank |
| Alert body shows one CA | `message_formatter.py` | `format_social_substrate_message` **L3368–3405** |
| Buy keyboard uses event `mint` | `alert_router.py` | social substrate branch **L906–926** |
| Enqueue payload has one `token_address` | `substrate_service.py` | `_enqueue_social_alert` **L771–788** |

---

## 3) Locked Spike Decisions (binding)

Spike harness: `playground/tests/f2_hardening/`  
Artifacts: `playground/out/f2_hardening/`

| Decision | Locked outcome | Primary artifact |
| --- | --- | --- |
| Query strategy | Strategy B ranked cascade beats A on failure corpus (**4/6**) | `query_strategy_report.json` |
| Stack | Deterministic-first; Groq **shadow only** | `pipeline_stack_decision.json` |
| Groq model | `llama-3.1-8b-instant` for shadow; not production hot path | `groq_shadow_report.json`, `groq_model_matrix.json` |
| Meta vocabulary | DexScreener metas = **match/boost narrative**, never denylist | `market_context/meta_vocabulary.json`, `market_context/meta_stem_index.json` |
| Meta identity | Immutable: `mint`, `symbol`, `name`, `chain_id`; volatile fields excluded | `meta_vocabulary.json` → `identity_contract` |
| Pair pick | Meta-aware top-3 ranking; buy button = rank #1; liquidity tie-break at **query time only** | `pair_resolution_replay_report.json` |
| Noise suppression | Political-news + institutional-acronym cascade gates suppress NATO/ICE/just-class noise | `alert_replay_report.json` |
| GLiNER / vision | Deferred | `third_party_package_audit.json`, `groq_vision_probe_v2.json` |

### Replay baselines (match or explain regressions in task completion chat)

Two replay harnesses sample different subsets of historical F2 alerts; do not merge their denominators.

**`alert_replay_spike.py`** → `alert_replay_report.json` (13 locally replayable rows):

| Metric | Value | Source field |
| --- | --- | --- |
| Failure corpus B improves over A | 4/6 | `query_strategy_report.json` → `summary.strategy_b_improves_over_a` |
| Replayable local | 13 | `summary.replayable_local` |
| Noise suppressed | 4 | `summary.noise_suppressed` |
| Noise still fires | 1 (`gpt` edge) | `summary.noise_still_fires` |
| Strategy C would fire | 5 | `summary.strategy_c_would_fire` |
| Strategy C would abstain | 8 | `summary.strategy_c_would_abstain` |
| Miss bucket: noise suppressed | 4 | `summary.miss_buckets.noise_stem_suppressed` |
| Miss bucket: legitimate stem abstained | 5 | `summary.miss_buckets.legitimate_stem_abstained` |
| Miss bucket: unchanged or better | 2 | `summary.miss_buckets.unchanged_or_better` |

**Acceptance (precision trade-off):** `legitimate_stem_abstained` (5/13 replayable) is **expected acceptable behavior** — noisy historical production fires correctly suppressed. Do not treat these abstains as regressions. `noise_still_fires=1` (`gpt` edge) may remain; document, do not over-fit.

**`pair_resolution_replay_spike.py`** → `pair_resolution_replay_report.json` (11 locally replayable rows):

| Metric | Value | Source field |
| --- | --- | --- |
| Replayable local | 11 | `summary.replayable_local` |
| Strategy C would fire | 3 | `summary.strategy_c_would_fire` |
| Production mint top-1 match | 2 | `summary.production_mint_top1_match` |
| Production mint in top-3 | 2 | `summary.production_mint_in_top3` |
| Top-1 match rate | 0.667 | `summary.top1_match_rate` — **denominator = strategy C fires (3), not all replayable** |

**Offline bundle:** 19 metas, 489 tokens, 831 stems — `market_context/prior_build_report.json`

### Pipeline stack defaults (from `pipeline_stack_decision.json`)

- `forward_f2_query.selected`: `B_ranked_cascade_with_deterministic_abstain`
- `forward_f2_query.max_stem_candidates`: **5**
- `forward_f2_query.max_market_cap_usd`: **50_000_000**
- `forward_f2_pair_pick.selected`: `liquidity_recency_launchpad_suffix_mc_cap` (liquidity tie-break at pair sort, not in offline vocabulary)
- `groq_escalation.selected`: `shadow_only`; `enabled_in_production`: **false**
- `market_context_prior.selected`: `offline_bundle`; refresh `daily_offline_rebuild`

---

## 4) Failure Corpus F2-FAIL-01…06

Regression fixtures: `playground/out/f2_hardening/fixtures/{id}_syndication.json` (quoted body in `{id}_quoted_syndication.json` when present).

| Failure id | tweet_id | alerted_stem | expected | note |
| --- | --- | --- | --- | --- |
| F2-FAIL-01 | `2074800309944144222` | `and` | abstain | CGTN macro news — common word stem |
| F2-FAIL-02 | `2074803664087335293` | `btc` | abstain | Macro BTC context — knockoff mint |
| F2-FAIL-03 | `2074799180925862195` | `b20` | prefer_phrase | Meme Rush phrase beats b20 substring |
| F2-FAIL-04 | `2074796145386147910` | `apple` | prefer_broadcom | BROADCOM ALL-CAPS beats apple title-case — **ranking-alone may still abstain** (`prior_replay_report.json` shows `news_headline_no_launch_signal`); treat as directional, not a hard abstain-fire gate |
| F2-FAIL-05 | `2074796066839699644` | `nfa` | quote_first | NFA disclaimer; sparkleware in quoted tweet (`quoted_tweet_id`: `2074757962854490157`) |
| F2-FAIL-06 | synthetic | — | abstain | POS / function-word noise from ALL-CAPS ticker regex |

Spike source: `playground/tests/f2_hardening/common.py` → `FAILURE_CASES` **L34–72**.

---

## 5) Investigation Findings Matrix

| Finding id | Symptom | Spike evidence | Production implication |
| --- | --- | --- | --- |
| F2-ROOT-01 | F2 uses `name_stems[0]` alphabetically | `substrate_service._evaluate_forward_paths` L253–268 | Replace with ranked stem cascade |
| F2-ROOT-02 | Single mint; max-liquidity only | `forward_paths._pick_live_pair` L112–132 | Top-3 `pair_candidates` payload + formatter |
| F2-ROOT-03 | Stem re-used from sorted `name_stems` downstream | `maybe_enqueue_f2` L694; `evaluate_f2_cashtag_live_pair` L143 | Pass explicit ranked `primary_stem` through cascade |
| F2-PAYLOAD-01 | `WorkingSetTweet` lacks syndication shape for ranking | `models.py`; spike `tweet_payload_resolver._row_to_payload` L73–88 | Build ranking payload at F2 eval (quoted join + entities reconstruction) |
| F2-FAIL-01…06 | Failure corpus misses | `fixtures/`, `market_context/prior_replay_report.json` | Unit tests + replay regression |
| F2-META-01 | Meta slugs were wrongly treated as denylist in early spikes | `build_market_context_prior.py` L48–49 (`knockoff_denylist_removed`); `meta_vocab.meta_boost_for_stem` L151–175 | Boost only; macro/disclaimer via `_penalty_codes` L226–241 |
| F2-ALERT-01 | Operator cannot skim tweet vs tickers | `alert_preview_format.format_multi_candidate_alert` L17–65 | Numbered ticker + copyable mint layout |
| F2-BUY-01 | Buy keyboard uses event `mint` | `alert_router` social branch L906–926 | Event `mint` **must** equal rank-1 pair mint |
| F2-EDGE-01 | `gpt` on dwr model-spam tweet still fires | `alert_replay_report` `noise_still_fires=1` | Document borderline; do not over-fit |
| F2-STORE-01 | `name_stems` stored sorted alphabetically | `substrate_service` L425 `tuple(sorted(name_stems))` | **Do not** change schema order; ranking is stateless at F2 eval from payload builder |

---

## 6) Codebase Anchors (production — read before edit)

| Module | Anchor demarcations | Role |
| --- | --- | --- |
| `src/degenscope_v2/social/substrate_service.py` | `_evaluate_forward_paths` L231–274; stem merge L370–425; `maybe_enqueue_f2` L671–700; `_enqueue_social_alert` L702–792 | F2 hot-path owner |
| `src/degenscope_v2/social/forward_paths.py` | `ForwardPathResult` L25–32; `_pick_live_pair` L112–132; `evaluate_f2_cashtag_live_pair` L135–180 | Current pair pick |
| `src/degenscope_v2/social/models.py` | `WorkingSetTweet` L11–32 | Ranking input — no quoted body / entities persisted |
| `src/degenscope_v2/persistence/social_working_set_repository.py` | `get_row` L150–157 | Quoted-tweet join for ranking payload |
| `src/degenscope_v2/social/tweet_syndication_client.py` | `fetch_tweet` / `parse_syndication_payload` | Bounded re-fetch when text incomplete |
| `src/degenscope_v2/alerting/argus_delivery.py` | budget gate in `_enqueue_social_alert` L734–761 | Must remain on F2 path |
| `src/degenscope_v2/social/stem_extract.py` | `extract_stems_merge_only` L43+ | Stem sources inside ranking payload |
| `src/degenscope_v2/catalyst/cluster_enumerator.py` | `normalize_stem` L31+; `dedupe_by_mint` L124+; `enumerate_cluster` L228+ | Dex universe |
| `src/degenscope_v2/contracts/launchpad_mint_shape.py` | `admit_recognized_launchpad_mint`, `filter_cluster_members_by_mint_suffix` | Launchpad gate |
| `src/degenscope_v2/social/matching_tweets.py` | `matching_tweet_refs_from_rows` L23–45; `render_matching_known_tweets_section` L48–58 | Tweet URL enrichment |
| `src/degenscope_v2/alerting/message_formatter.py` | `build_telegram_callback_data` L70–78; `create_scope_alert_keyboard` L2197+; `format_social_substrate_message` L3368–3405 | Alert body + buy keyboard |
| `src/degenscope_v2/alerting/alert_router.py` | social substrate branch L906–926 | Routes formatter + keyboard |
| `src/degenscope_v2/core/config.py` | `SocialSubstrateConfig` L409–425 | Config extension point |
| `tests/test_social_forward_paths.py` | `evaluate_f2_cashtag_live_pair` tests | Extend for multi-candidate |
| `tests/test_social_matching_tweets_formatter.py` | `test_format_social_substrate_message_renders_md_v2_sections` L30–49 | Extend for top-3 |

**Style / lifecycle:** [`AGENTS.md`](../../../AGENTS.md), [`CLAUDE.md`](../../../CLAUDE.md), `PersistenceStore` / `RedisCache` ownership rules.

---

## 7) Spike Reference Matrix (adapt — never import from production)

**Promotion rule:** adapt spike logic into typed `src/degenscope_v2/social/*`. **Never** `import playground.tests` from `src/`.

| Production concern | Spike module | Anchor demarcations (read these blocks first) | Key artifact |
| --- | --- | --- | --- |
| Stem ranking + abstain | `ranking_spike.py` | `DEFAULT_POS_STEMS` L117+; `_INSTITUTIONAL_ACRONYM_STEMS` L22–43; `_SOURCE_SCORE` L79–88; `_collect_anchor_candidates` L353–376; `_collect_quoted_candidates` L379+; `RankedStemCandidate` L212–224; `_penalty_codes` L226–241; `_meta_boost_codes` L244–250; `is_stem_cascade_eligible` L291–327; `rank_stem_candidates` L404–527 | `market_context/prior_replay_report.json`, `replay_stem_extraction.py` |
| Strategy B cascade | `replay_engine.py` | `replay_strategy_b` L185–266; `classify_production_miss` L356–370 | `query_strategy_report.json` |
| Strategy C top-3 | `replay_engine.py` | `replay_strategy_c` L269–353 | `pair_resolution_replay_report.json` |
| Pair scoring | `pair_resolution.py` | `RankedPairCandidate` L19–31; `_pair_row_score` L57–131; `rank_pairs_for_stems` L134–201; `compare_production_mint` L204–227 | `pair_resolution_replay_report.json` |
| Meta loader + boost | `meta_vocab.py` | `load_meta_stem_index` L17–23; `lookup_stem` L34–41; `find_matches_in_text` L120–148; `meta_boost_for_stem` L151–175; `build_groq_system_prompt` L187–203; `load_market_prior` L206–216 | `market_context/meta_stem_index.json` |
| Meta bundle build (offline) | `extract_meta_vocabulary.py` | `_enrich_token` L18–33; `_build_stem_index` L36–61; output `identity_contract` | `market_context/meta_vocabulary.json` |
| Alert preview layout | `alert_preview_format.py` | `format_multi_candidate_alert` L17–65; `buy_mint` / `buy_button_mint` L46–49 | `pair_resolution_replay_report.json` → `alert_preview.markdown_preview` |
| Groq shadow (optional) | `groq_shadow_spike.py` | `_format_hydrated_case_for_groq` L66–94; `SYSTEM_PROMPT` via `meta_vocab.build_groq_system_prompt` | `groq_shadow_report.json` |
| Offline prior | `build_market_context_prior.py` | `_build_prior_from_vocabulary` L30–51; `prior_replay` L54–91 | `market_context/macro_disclaimer_stems.json` |
| Failure fixtures | `common.py` | `FAILURE_CASES` L34–72; `merge_stems_from_payload` L126–146; `synthetic_pos_noise_payload` L149+ | `fixtures/` |
| Ranking payload shape (replay) | `tweet_payload_resolver.py` | `_row_to_payload` L73–88; `resolve_from_sqlite` L118–149; quoted working-set join L131–138 | `alert_replay_report.json` → `payload_source` |
| Post-impl regression | `alert_replay_spike.py` | full module — replays against `token_events` F2 rows | `alert_replay_report.json` |
| Post-impl pair replay | `pair_resolution_replay_spike.py` | full module | `pair_resolution_replay_report.json` |

### Machine-readable artifact paths (under `playground/out/f2_hardening/`)

- `query_strategy_report.json`
- `pipeline_stack_decision.json`
- `alert_replay_report.json`
- `pair_resolution_replay_report.json`
- `groq_shadow_report.json`, `groq_model_matrix.json`
- `market_context/meta_vocabulary.json`, `meta_stem_index.json`, `macro_disclaimer_stems.json`, `groq_meta_digest.json`, `prior_build_report.json`, `prior_replay_report.json`
- `fixtures/F2-FAIL-01` … `F2-FAIL-05` syndication JSON; **F2-FAIL-06 is synthetic** (`common.synthetic_pos_noise_payload`) — no fixture file

---

## 8) Target Architecture

```mermaid
flowchart TD
    webhook[TwitterFetcher webhook] --> ingest[substrate_service merge_upsert]
    ingest --> f2gate{forward_f2 no CA stems}
    f2gate -->|no| otherLanes[F1 armed_watch reverse]
    f2gate -->|yes| payload[build ranking payload]
    payload --> rank[signal_ranking rank_stem_candidates]
    rank --> abstain{Abstain gates}
    abstain -->|yes| skip[Log f2_stem_rank_abstain]
    abstain -->|no| cascade[Dex fetch each eligible stem]
    cascade --> pairRank[pair_resolution global top N]
    pairRank --> empty{Any pairs}
    empty -->|no| skip2[Log f2_no_ranked_pairs]
    empty -->|yes| enqueue[_enqueue_social_alert rank1 mint]
    enqueue --> formatter[format_social_substrate_message]
    formatter --> router[alert_router keyboard event.mint]
```

**Lane separation:** F2 runs only when `forward_f2_enabled`, no validated CA (`saved.cas` empty), stems present, and shared `httpx` client available (`substrate_service._evaluate_forward_paths` L253–258).

### Unified production hot path (binding — no early-stop)

| Layer | Spike reference | Production rule |
| --- | --- | --- |
| Abstain + per-stem eligibility | Strategy **B** (`replay_strategy_b` L185–266, `is_stem_cascade_eligible`) | `rank_stem_candidates` may abstain globally; skip **ineligible** stems before Dex query |
| Dex fetch | Strategy **C** (`replay_strategy_c` L308–312) | Query **every** cascade-eligible stem up to `forward_f2_max_cascade_stems` — **never** return after first stem with pairs |
| Pair pick | Strategy **C** (`rank_pairs_for_stems`) | Global top-N across all `dex_by_stem` rows |

**Authoritative loop** (matches `replay_strategy_c` L269–353):

1. `build_f2_ranking_payload(row)` → syndication-shaped dict (Change 1b).
2. `rank_stem_candidates(payload, prior=...)` → if `abstain`, log `f2_stem_rank_abstain` and return.
3. Filter `is_stem_cascade_eligible` stems; take first K by score.
4. For **each** eligible stem: `enumerate_cluster` → launchpad filter → `dex_by_stem[stem] = pairs`.
5. `rank_pairs_for_stems(eligible_stems, dex_by_stem, top_n=...)` → global top-N.
6. If empty, log `f2_no_ranked_pairs` and return.
7. `primary_stem = ranked[0].stem`; `EventPayload.mint = ranked[0].mint`; enqueue with full `social_substrate_alert` payload (Change 4).

Use `classify_production_miss` (L356–370) only for replay miss bucketing — not runtime control flow.

---

## 9) Scope Contract

### In scope

- New modules: `signal_ranking.py`, `pair_resolution.py`, `meta_vocabulary.py`, `f2_ranking_payload.py` (or equivalent)
- New orchestrator: `resolve_f2_cashtag_alert()` (name flexible) owning full §8 loop inside `substrate_service` / `forward_paths`
- Extend `ForwardPathResult` with typed F2 fields (defaults preserve F1/F3 — see Change 3)
- Refactor `_evaluate_forward_paths`, `maybe_enqueue_f2`, `_enqueue_social_alert` signatures and wiring (Change 4)
- `format_social_substrate_message` top-3 layout for F2 only
- Lifecycle-load meta JSON from `config/f2_market_context/` (task deliverable — git-tracked; see Change 7)
- Config keys on `SocialSubstrateConfig` + `twitterfetcher.social_substrate` in `config/config.yaml`
- Tests: `test_f2_signal_ranking.py`, `test_f2_pair_resolution.py`, `test_f2_ranking_payload.py`; extend forward-path + formatter tests
- Post-impl spike replay (update imports to production modules)

### Out of scope

- Groq on production hot path
- GLiNER / spaCy / vision / OCR on hot path
- Live per-tweet DexScreener metas HTTP
- Meta vocabulary as denylist
- Catalyst cluster fire changes
- Armed watch / reverse-stem lane changes
- `liquidity_usd` in offline meta vocabulary bundle
- **Per-tweet F2 dedupe / cooldown** (see §15 deferral `F2-DEDUPE-01`)

### Non-goals

- Do not import `playground.tests` from `src/`
- Do not change `WorkingSetTweet.name_stems` storage order or schema (F2-STORE-01)
- Do not hold SQLite write lock during Dex I/O
- Do not weaken catalyst `min_anchor_engagement: 77`

---

## 10) Behavior Contract

### Change 1: `signal_ranking` production module

- **Current:** F2 uses sorted `name_stems[0]` with no abstain logic.
- **Required:** Port into `src/degenscope_v2/social/signal_ranking.py`: `RankedStemCandidate`, `StemRankingResult`, `rank_stem_candidates`, `is_stem_cascade_eligible`, `DEFAULT_MACRO_STEMS`, `DEFAULT_DISCLAIMER_STEMS`, `DEFAULT_POS_STEMS`, `_INSTITUTIONAL_ACRONYM_STEMS`, `_SOURCE_SCORE`, phrase/ticker extractors, quote-first retry.
- **Inputs:** syndication-shaped `dict[str, Any]` from Change 1b + `MarketPrior` from meta loader.
- **Outputs:** `StemRankingResult(candidates, abstain, abstain_reason_codes)`.
- **Spike reference:** `ranking_spike.py` L22–527; `_collect_anchor_candidates` L353–376; `_collect_quoted_candidates` L379+.

### Change 1b: `f2_ranking_payload` builder

- **Owner:** `src/degenscope_v2/social/f2_ranking_payload.py` (or `SocialSubstrateService` private method — prefer standalone module for tests).
- **Signature (illustrative contract, not copy-paste code):**

  `async def build_f2_ranking_payload(*, row: WorkingSetTweet, repository: SocialWorkingSetRepository, syndication: TweetSyndicationClient | None, http: httpx.AsyncClient | None) -> tuple[dict[str, Any], str | None, str | None]`

  Returns `(payload, anchor_text, quoted_text)` where `anchor_text` / `quoted_text` are display strings for the formatter.

- **Required behavior:**
  - `payload["text"]` ← `row.text_trunc`
  - `payload["entities"]["symbols"]` ← reconstruct from `row.cashtags` (spike `tweet_payload_resolver._row_to_payload` L73–82)
  - `payload["favorite_count"]` and engagement fields from row
  - **Quoted body:** if `row.quoted_tweet_id`: `quoted_row = await repository.get_row(quoted_id)`; if present, `payload["quoted_tweet"] = {"text": quoted_row.text_trunc, "entities": {...}}`; `quoted_text = quoted_row.text_trunc`. Else if `syndication` available: bounded fetch via `_fetch_quoted_syndication` pattern; else `quoted_text = None`.
  - **Truncated anchor:** if `not row.text_complete` and `syndication` available, attempt anchor syndication re-fetch; on failure log `f2_ranking_payload_degraded` and proceed with `text_trunc`.
- **Do not** read ranking input from `row.name_stems` order (F2-STORE-01).

### Change 2: F2 orchestrator + multi-stem Dex fetch (Strategy C loop)

- **Current:** `_evaluate_forward_paths` calls single `enumerate_cluster` + `maybe_enqueue_f2(candidates=...)`.
- **Required:** new `async def resolve_f2_cashtag_alert(...)` (in `forward_paths.py` or `f2_forward_path.py`) implementing §8 loop. Replace F2 block in `_evaluate_forward_paths` with call to this orchestrator.
- **Dex fetch:** for each cascade-eligible stem (up to `forward_f2_max_cascade_stems`), call `enumerate_cluster` + `filter_cluster_members_by_mint_suffix`. Accumulate into `dex_by_stem`. **Do not early-return** when first stem has pairs.
- **Logging:** per stem, emit `f2_cascade_attempt` with fields `stem`, `skipped`, `skip_reason` (e.g. `stem_cascade_ineligible`), `dex_pair_count`.
- **Spike reference:** `replay_engine.replay_strategy_c` L308–312; eligibility skip shape from `replay_strategy_b` L207–227.

### Change 3: `pair_resolution` + `ForwardPathResult` type contract

**`RankedPairCandidate`** — port frozen dataclass to `pair_resolution.py` matching spike fields (`mint`, `symbol`, `name`, `stem`, `stem_source`, `stem_score`, `pair_score`, `liquidity_usd`, `market_cap_usd`, `pair_created_at`, `reason_codes`, `meta_slug`).

**Extend `ForwardPathResult`** (`forward_paths.py` L25–32) with backward-compatible defaults:

| Field | Type | Default | F1/F3 |
| --- | --- | --- | --- |
| `primary_stem` | `str \| None` | `None` | unused |
| `pair_candidates` | `tuple[RankedPairCandidate, ...]` | `()` | empty |
| `anchor_text` | `str \| None` | `None` | unused |
| `quoted_text` | `str \| None` | `None` | unused |

- `selected_token_address` remains rank-1 mint for F2 (`pair_candidates[0].mint` when non-empty).
- `alert_eligible` = `bool(pair_candidates)`.
- **Call sites to update:** `evaluate_f1_ca_exact`, `evaluate_f2_cashtag_live_pair`, `maybe_enqueue_f2`, all `ForwardPathResult(...)` constructors in tests.
- **Launchpad gate:** use `filter_cluster_members_by_mint_suffix` — not spike `_is_launchpad_mint` verbatim.

**`evaluate_f2_cashtag_live_pair` backward compat:**

- Keep function for existing unit tests in `tests/test_social_forward_paths.py`.
- Add optional `stem: str | None = None` — when provided, use it instead of `tweet.name_stems[0]`.
- Production hot path uses `resolve_f2_cashtag_alert()` only; does not call legacy single-stem path.

### Change 4: Enqueue wiring + nested payload contract

**Data flow:** `resolve_f2_cashtag_alert` → `maybe_enqueue_f2(result: ForwardPathResult, row)` → `_enqueue_social_alert(...)`.

**Update `_enqueue_social_alert` signature** to accept F2 fields — either extend kwargs or introduce `SocialSubstrateAlertEnqueue` frozen dataclass passed from `maybe_enqueue_f2`. Minimum new parameters:

- `primary_stem: str`
- `pair_candidates: tuple[RankedPairCandidate, ...]`
- `anchor_text: str | None`
- `quoted_text: str | None`

**Nested payload layout** (all new F2 keys live inside `social_substrate_alert`, which is what `alert_router` passes to `format_social_substrate_message`):

```text
EventPayload
├── mint                    # == pair_candidates[0].mint (buy keyboard)
├── stem                    # == primary_stem (outer payload, backward compat)
└── payload
    ├── trigger             # SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT
    ├── route_platform      # scopedex
    ├── route_family        # social_substrate
    ├── chain_id
    ├── stem                # primary_stem
    ├── source_received_at
    └── social_substrate_alert    # ← format_social_substrate_message reads THIS dict
        ├── trigger
        ├── header
        ├── stem            # == primary_stem
        ├── primary_stem
        ├── chain_id
        ├── token_address   # rank-1 mint
        ├── pair_candidates # list[{rank,mint,symbol,name,stem,pair_score,reason_codes}]
        ├── anchor_text
        ├── quoted_text     # null when absent
        └── matching_tweets
```

**Invariants:**

- `EventPayload.mint == social_substrate_alert.token_address == pair_candidates[0].mint`
- `social_substrate_alert.stem == social_substrate_alert.primary_stem == outer payload.stem`
- `maybe_enqueue_f2` must pass `primary_stem=result.primary_stem`, not `row.name_stems[0]` (L694 fix)

### Change 5: Formatter top-3 alert layout

- **Input:** `format_social_substrate_message(social_payload)` where `social_payload` is the **`social_substrate_alert` inner dict** (unchanged router call pattern L906–908).
- **Required when `pair_candidates` non-empty and trigger is `SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT`:**
  - Numbered list 1–N with `$SYMBOL` (+ name when distinct)
  - Copyable mint per line (`escape_markdown_v2_inline_code`)
  - Matching Known Tweets bullets (existing)
  - `anchor_text` in quotes (~280 chars); `Quoted:` line when `quoted_text` set
  - Dexscreener link for rank #1 only
- **Backward compat:** F1 / armed watch / reverse-stem without `pair_candidates` keep single-CA layout.
- **Spike reference:** `alert_preview_format.format_multi_candidate_alert` L17–65.

### Change 6: Buy-button wiring (router)

- **No `alert_router.py` changes required** if enqueue invariants hold — keyboard uses top-level `mint` from `EventPayload` (L919), not fields inside `social_substrate_alert`.
- **Required test:** F2 enqueue → `process_alert_queued_event` → keyboard mint equals rank-1.
- **Formatter keys** (`pair_candidates`, `anchor_text`, `quoted_text`) must be in **`social_substrate_alert`**, not only outer payload.

### Change 7: Meta vocabulary loader + deploy bundle

**Runtime files** (copy into repo as part of this task — git-tracked under `config/`):

| File | Required at runtime | Source |
| --- | --- | --- |
| `config/f2_market_context/meta_stem_index.json` | **yes** | `playground/out/f2_hardening/market_context/meta_stem_index.json` |
| `config/f2_market_context/macro_disclaimer_stems.json` | **yes** | `playground/out/f2_hardening/market_context/macro_disclaimer_stems.json` |

**Build-only** (stay in `playground/out/`, not copied): `prior_build_report.json`, `prior_replay_report.json`, `groq_meta_digest.json`, `meta_vocabulary.json` (full bundle — optional for operator audits only).

- Loader at `SocialSubstrateService.start()`: load once; log `f2_meta_vocabulary_loaded` or `f2_meta_vocabulary_missing` (warn-only if files absent — F2 ranking degrades without meta boost, must not crash startup).
- **Third-party note:** bundle contains DexScreener-derived token identity (mint/symbol/name); operator-maintained; rebuild via offline spikes, not live hot-path fetch.
- **Never denylist** by meta slug.

### Change 8: Config keys

Add fields to `SocialSubstrateConfig` class **and** `config/config.yaml` under `twitterfetcher.social_substrate` (L33–48). Unknown YAML keys under `social_substrate` are not validated unless added to the model — do not rely on silent YAML passthrough.

| Key | Type | Default | Validation |
| --- | --- | --- | --- |
| `forward_f2_max_cascade_stems` | `int` | `5` | `Field(ge=1, le=10)` |
| `forward_f2_max_pair_candidates` | `int` | `3` | `Field(ge=1, le=5)` |
| `forward_f2_max_market_cap_usd` | `float` | `50000000` | `Field(gt=0)` |
| `forward_f2_meta_bundle_dir` | `str` | `config/f2_market_context` | directory path relative to repo root |
| `forward_f2_groq_shadow_enabled` | `bool` | `false` | — |

Resolve `meta_stem_index.json` and `macro_disclaimer_stems.json` under `forward_f2_meta_bundle_dir` at loader init.

### Change 9 (optional): Groq shadow module

- **Gate:** `forward_f2_groq_shadow_enabled: true`
- Async shadow compare only; log `groq_shadow_disagreement`; never blocks F2.
- Model: `llama-3.1-8b-instant`. Default: **false**.

---

## 11) Implementation Rules

- Use `degenscope_v2` absolute imports only; strict mypy on all new public contracts.
- Reuse lifecycle-owned `httpx.AsyncClient` and `TweetSyndicationClient` on `SocialSubstrateService`.
- Dex cascade sequential; no SQLite write lock during network I/O.
- Preserve `admit_social_launchpad_mint` and `filter_cluster_members_by_mint_suffix` on every candidate mint.
- `common_word_stem_blocklist` is for **armed watch only** — not F2 ranking.
- Post-impl: update spike replays to import production modules where applicable.

### Structured logging: event names vs reason codes

| structlog `event=` | When | Structured fields (examples) |
| --- | --- | --- |
| `f2_stem_rank_abstain` | `rank_stem_candidates` returned `abstain=True` | `tweet_id`, `abstain_reason_codes` (e.g. `news_headline_no_launch_signal`, `macro_context_no_launch_intent`) |
| `f2_ranking_payload_degraded` | anchor/quote re-fetch failed or truncated text used | `tweet_id`, `text_complete` |
| `f2_cascade_attempt` | each stem in Dex loop | `stem`, `skipped`, `skip_reason` (e.g. `stem_cascade_ineligible`), `dex_pair_count` |
| `f2_no_ranked_pairs` | `rank_pairs_for_stems` returned empty | `tweet_id`, `stems_attempted` |
| `f2_pair_ranked` | successful rank | `tweet_id`, `primary_stem`, `candidate_count`, `top_mint` (single field ok for ops) |
| `f2_meta_vocabulary_loaded` | startup loader success | `stem_count`, `bundle_dir` |
| `f2_meta_vocabulary_missing` | bundle files absent | `bundle_dir` |

`reason_codes` inside results follow spike vocabulary (`query_strategy_report.json`, `replay_engine`); do not use them as structlog event names.

---

## 12) Verification Plan

### Unit / integration tests

```bash
poetry run pytest tests/test_social_forward_paths.py tests/test_social_matching_tweets_formatter.py -q
poetry run pytest tests/test_f2_signal_ranking.py tests/test_f2_pair_resolution.py tests/test_f2_ranking_payload.py -q
```

**`tests/test_f2_ranking_payload.py` minimum cases:**

| Case | Assert |
| --- | --- |
| Anchor with cashtags | `entities.symbols` reconstructed; ranking sees cashtag stems |
| Anchor without cashtag | ticker regex still extracts ALL-CAPS stems from `text` |
| Quoted body present | `repository.get_row(quoted_id)` joined; `quoted_text` populated |
| Quoted body absent | `quoted_text is None`; ranking proceeds without quoted candidates |
| Truncated anchor (`text_complete=False`) | syndication re-fetch attempted or `f2_ranking_payload_degraded` path |

**Other required coverage:**

| Area | Minimum assertions |
| --- | --- |
| F2-FAIL-01, 02, 05, 06 | abstain or quote-first per failure table |
| F2-FAIL-03 | `memerush` phrase outranks `b20` when not abstaining |
| F2-FAIL-04 | directional only — do not fail if news-headline gate abstains |
| Multi-stem Dex | two eligible stems both queried; global rank can pick lower stem's pair |
| Pair rank | meta boost; MC ceiling penalty; production launchpad gate |
| Formatter | top-3 layout; keys read from `social_substrate_alert` dict |
| Buy button | `EventPayload.mint` == rank-1; `maybe_enqueue_f2` uses `primary_stem` |
| Argus budget | `_enqueue_social_alert` budget gate still applies |
| Replay acceptance | `legitimate_stem_abstained` count ≥ 5 acceptable; `noise_suppressed` ≥ 4 |

### Post-implementation spike replay

```bash
poetry run python playground/tests/f2_hardening/alert_replay_spike.py
poetry run python playground/tests/f2_hardening/pair_resolution_replay_spike.py
```

Compare to §3 baselines (separate denominators). Update spike imports to production modules. Document `gpt` edge if still firing.

### Mandatory source gates

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

---

## 13) Acceptance Evidence Contract

Deliver per [`AGENTS.md`](../../../AGENTS.md) Task completion verification gate:

1. Requirement traceability table (§14 template).
2. Forensic artifact bundle in **task completion chat only** — not markdown under `playground/out/`.
3. Style-guide compliance reviewed against files changed.
4. Mandatory Python gates passed or each skip reported with cause.
5. Post-implementation replay summary vs §3 baselines.

---

## 14) Requirement Traceability (complete at task end)

| Requirement | Implemented | Verified | Gaps / follow-up |
| --- | --- | --- | --- |
| Ranking payload builder (1b) | | | |
| `resolve_f2_cashtag_alert` orchestrator | | | |
| Strategy B abstain + eligibility gates | | | |
| Strategy C multi-stem fetch + global pair rank | | | |
| `ForwardPathResult` typed extension | | | |
| Enqueue signature + nested payload wiring | | | |
| Formatter top-3 from `social_substrate_alert` | | | |
| Buy button = rank #1 mint | | | |
| `config/f2_market_context/` bundle shipped | | | |
| Config keys + validators | | | |
| Replay: noise suppressed + legitimate abstain acceptable | | | |
| Optional Groq shadow | | | |
| Prompt 15 catalyst non-regression | | | |

---

## 15) Explicit Deferrals

- Groq on production hot path (shadow only)
- GLiNER / spaCy NER production integration
- Vision / OCR on hot path
- Per-tweet live DexScreener metas HTTP
- Meta vocabulary as denylist
- Catalyst cluster fire / corroboration logic changes
- OG/ATH pair policy
- Over-fitting `gpt` edge (`F2-EDGE-01`)
- **`F2-DEDUPE-01` — per-tweet F2 idempotency / cooldown:** historical symptom: same mint fired from multiple macro tweets (e.g. stem `and`). Existing `check_duplicate_alert` (`alert_router.py` L666+) dedupes by **mint + trigger** in a short window (default 5m), not per `tweet_id` — it may suppress legitimate different-tweet fires on the same mint. Per-tweet `(tweet_id, stem, mint)` dedupe requires a product decision and separate prompt; **do not implement in this task**.

---

## 16) Mandatory Claim Verification Gate

**Before any `src/` edit:**

1. Re-read this prompt and cited artifacts **same-day** (stale spike JSON does not override live code).
2. Grep-verify every module name, function signature, config key, payload field, and line anchor in §§6–7 against the live branch.
3. Read the **full** hot-path files: `substrate_service.py`, `forward_paths.py`, `message_formatter.py`, `alert_router.py`, `models.py`, `social_working_set_repository.py`, `f2_ranking_payload.py` (once created).
4. Confirm `playground/out/f2_hardening/` artifacts exist locally; re-run spikes if bundle or failure fixtures are missing.
5. Flag any discrepancy between this prompt and live code in task completion chat **before** implementing.
6. **Never** `import playground.tests` from production code.

If production modules already partially exist from a prior attempt, update the evidence table and extend rather than duplicating parallel ranking/pair paths.
