# Social Substrate Tweet Working-Set, Armed Watch, and Local-First Search Contract

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_16`
- **Priority:** P0
- **Audit reference:** [`Resources/audits/general-social-substrate.md`](Resources/audits/general-social-substrate.md)
- **Sibling prompt:** [`Resources/prompts/production_integrity_remediation/15_gordo_catalyst_cluster_detection_social_loop_and_latency_contract.md`](Resources/prompts/production_integrity_remediation/15_gordo_catalyst_cluster_detection_social_loop_and_latency_contract.md) — Part B catalyst-cluster work; **must not regress**
- **Finding coverage:** SUBSTRATE-RET-01 through SUBSTRATE-RET-03, SUBSTRATE-ING-01 through SUBSTRATE-ING-03, SUBSTRATE-DEDUPE-01, SUBSTRATE-LOOP-01 through SUBSTRATE-LOOP-05, SUBSTRATE-STEM-01, SUBSTRATE-SUBJ-01, SUBSTRATE-CORR-01 through SUBSTRATE-CORR-03, SUBSTRATE-FWD-01 through SUBSTRATE-FWD-05, SUBSTRATE-TOOL-01 through SUBSTRATE-TOOL-04, SUBSTRATE-ENRICH-01, SUBSTRATE-REDIS-01, SUBSTRATE-BUG-01, SUBSTRATE-P15-01 (Investigation Findings Matrix below)
- **Depends on:** Prompt 15 catalyst-cluster modules where they already exist (`catalyst/cluster_evaluator.py`, `catalyst/social_evidence_consumer.py`, `social/tweet_syndication_client.py`, `catalyst/cluster_enumerator.py`); audit consensus [`Resources/audits/general-social-substrate.md`](Resources/audits/general-social-substrate.md); v1 bakeoff artifacts recoverable from git `dcb3faa` under `playground/out/deterministic_analysis_bakeoff/` (may be absent locally)
- **Spike prerequisite (repo-verified gap):** `playground/tests/social_substrate_bakeoff_v2/` and `playground/out/social_substrate_bakeoff_v2/` are **not present in this checkout or git history**. Before promoting armed-watch / reverse / enrichment thresholds, the implementer must either (a) create and run the v2 spike per the Spike Reference Matrix below and commit sanitized JSON fixtures, or (b) document equivalent replay proof in task completion chat using `gordo_incident/` probes + `catalyst_search_lib.py` fixtures. Do not treat missing v2 JSON as production truth.
- **Explicit sequencing:** This prompt is production implementation **after** v2 spike acceptance. Do not re-run full incident quantification unless a contract assumption fails verification.
- **Primary output:** production social tweet working-set (SQLite authority + Redis 1h read-through), stem/CA indexing, F1/F2/F3 forward early-entry paths, movement-anchored reverse lookup, local-first search before TwitterFetcher outbound, **Matching Known Tweets** alert enrichment, retention cleanup for write-only social/audit tables
- **Allowed production change:** bounded `social/`, `persistence/` (schema + `PersistenceStore` methods), `web/routes/twitterfetcher.py`, `web/main.py` (lifecycle-owned syndication client injection for substrate ingest — see Blocking Conditions), `trading/webhook_handler.py` (`extend_ttl` fix only), `catalyst/` (consumer wiring only — do not rewrite cluster fire logic), `alerting/message_formatter.py`, `alerting/alert_router.py`, `alerting/argus_delivery.py`, `core/config.py`, `config/config.yaml`, `scopedex/worker.py`, `pumpfun/worker.py`, and `pumpfun/listener.py` for mint/movement hooks and local-first search enqueue sites, focused tests under `tests/`

## Investigation Findings Matrix

All rows below are from read-only codebase investigation unless marked `live-db-soak` (single ~53 min window; treat as directional, not production proof) or `spike-target` (v2 bakeoff to be created — not in repo today).

| Finding id | Finding | Evidence | Spike / artifact | Implication for production |
|---|---|---|---|---|
| SUBSTRATE-RET-01 | Inbound tweets persist as 2–3 `evidence_records` per tweet with no runtime reader on most types | `twitterfetcher_adapter.py` `_build_evidence_records` writes `social_event` + `parsed_social_signal` always, optional `launchpad_social_observation` when `provider_crypto` present; grep shows no consumer for `parsed_social_signal` except indirect catalyst path | `general-social-substrate.md` PART A | Replace heavy forever shape with one minimal TTL'd working-set row per tweet; every field must have a named consumer |
| SUBSTRATE-RET-02 | Write-only tables dominate DB growth | `live-db-soak`: ~321 MB in ~53 min; `source_decision_traces` ~73 MB / 30k rows; `social_search_runs` ~23 MB; only `token_events` (7d), `market_snapshots` (14d), `copycat_meta_runners` (24h) have pruning today | `general-social-substrate.md` PART A | Add bounded retention for audit/search tables or stop writing redundant rows; follow `copycat_meta_runners` `expires_at` + purge pattern |
| SUBSTRATE-RET-03 | No TTL working-set for tweets | No `social_working_set` table or equivalent in `src/` grep | spike v2 architecture | New durable table + Redis mirror with 1h TTL |
| SUBSTRATE-ING-01 | Quoted tweet text dropped at ingest | `twitterfetcher_adapter.py` captures `quote_tweet_id` on `SocialEvent` but does not hydrate quoted body; `_TICKER_RE` misses mixed-case names like plain "Gordo" in quotes | Gordo syndication fetch; `gordo_syndication_redacted.json` | Extend ingest with syndication merge for quoted text and `entities.symbols` |
| SUBSTRATE-ING-02 | Stem normalizer exists but ingest does not emit `name_stems` | `cluster_enumerator.normalize_stem` is casefold + strip `$`; not used by adapter today | `stem_extract.py` spike | Reuse `normalize_stem` for all stem keys; minimum stem length 4; quoted stopword filter per spike |
| SUBSTRATE-ING-03 | `author_history` from webhook meta is unused | TwitterFetcher webhook carries `meta.crypto.author_history` per API doc and prompt 15 GORDO-TW-01 context | `general-social-substrate.md` | Consume as ranking signal; do not rebuild author reputation from scratch |
| SUBSTRATE-DEDUPE-01 | Cross-lane dedupe drops the loser entirely today | `USER_TWEET_CROSS_LANE_EVENTS` (`new_tweet`, `tweet_detected`) use Redis `claim_once` (~23h) on `(monitored_id, tweet_id)` before processing; loser returns `Duplicate tweet` with no upsert; `tweet_detected` may carry `truncated=True` and shorter `full_text` | `web/routes/twitterfetcher.py` `_claim_user_tweet_lane` | **Split dedupe:** keep claim for once-only trading/alert side effects; substrate uses monotonic merge-by-`tweet_id` on every event including duplicate-return path (see Dedupe interaction below) |
| SUBSTRATE-LOOP-01 | `launchpad_correlation.py` unwired | `correlate_launchpad_social_signal` only called from `catalyst/social_evidence_consumer.correlate_signal_to_candidates`; no `src/` caller for `correlate_signal_to_candidates` | codebase grep | Wire one consumer path or supersede — do not leave duplicate correlation modules |
| SUBSTRATE-LOOP-02 | Outbound search nearly always empty | `live-db-soak`: 3,146 search runs → 3,139 returned 0 | `general-social-substrate.md` PART A | Local-first store lookup before `upsert_social_search_request` |
| SUBSTRATE-LOOP-03 | Catalyst `_collect_tweets` lacks anchor + local store | `cluster_evaluator._collect_tweets` reads syndication anchor only when `state.anchor_tweet_id` set; `scopedex/worker.py` `register_observation` omits `anchor_tweet_id`; webhook logs `allowlist_webhook_not_eligible` and does not enqueue search; persistence gated on `scopesocial_enabled` | codebase survey | Feed local store hits into `_collect_tweets` before outbound; optionally set `anchor_tweet_id` via `cluster_registry` when store hit qualifies |
| SUBSTRATE-LOOP-04 | Search-derived tweets drop quote context | `tweet_evidence_from_search_summary` hardcodes `quoted_text=None` / `quoted_author=None` | `catalyst/social_evidence_consumer.py` | Prefer working-set rows with syndication-merged quote fields |
| SUBSTRATE-LOOP-05 | `tweet_detected` fast lane does not persist | `web/routes/twitterfetcher.py` returns early for `tweet_detected` without `record_provider_event` or working-set upsert | codebase survey | When substrate enabled, upsert working-set for `tweet_detected` (and `new_launchpad_tweet`) — not only `new_tweet` |
| SUBSTRATE-STEM-01 | Cluster registry keys normalize stems; observation callers pass raw symbol/name | `build_cluster_key` applies `normalize_stem`; `scopedex/worker.py` passes unstripped `symbol`/`name` to `register_observation`; `CatalystClusterState.stem` stores the raw value | `cluster_registry.build_cluster_key`, `cluster_enumerator.normalize_stem` | Working-set index and all lookups must use `normalize_stem`; movement and mint hooks must canonicalize before stem join |
| SUBSTRATE-SUBJ-01 | Evidence subject keys differ from catalyst search subject keys | Inbound evidence uses `SubjectRef(subject_kind="social_post", normalized_external_key="x_tweet:{id}")`; catalyst `_collect_tweets` reads `social_search_result` evidence via `TwitterSearchSubject.subject_ref` built from cluster stem/mint | `twitterfetcher_adapter.py`, `cluster_evaluator._build_search_subject` | Working-set is tweet-id-centric (not `SubjectRef`-keyed) to avoid subject mismatch; map into `TweetEvidence` at consumer boundary |
| SUBSTRATE-CORR-01 | CA-exact inbound↔cluster overlap near-zero in soak | `live-db-soak`: 0 CA overlap between inbound launchpad CAs and catalyst cluster mints | corroboration spike (Part A) | Do not rely on CA-exact alone for social↔cluster join; stem-match is primary |
| SUBSTRATE-CORR-02 | Reverse stem-match works for Gordo | Movement stem `gordo` → tweet `2074584901739761794`, engagement 85, passes floor 77 (`spike-target`) | `reverse_lookup_report.json` (to be produced) | Production reverse path uses exact stem only (no RapidFuzz on hot path) |
| SUBSTRATE-CORR-03 | Common-word collision abstains correctly | Movement on `gordo` does not match stored `btc` tweet (`spike-target`) | `reverse_lookup_report.json` (to be produced) | Exact stem lookup only; no fuzzy match on reverse hot path |
| SUBSTRATE-FWD-01 | F1 CA-in-tweet is immediate deterministic early entry | `forward-ca-in-tweet` passes (`spike-target`) | `forward_proof_report.json` (to be produced) | Alert on validated CA without waiting for movement |
| SUBSTRATE-FWD-02 | F2 $cashtag disambiguates by liquidity/recency | Fresh PEPE mint picked over decoy (`spike-target`) | `forward_proof_report.json` (to be produced) | Use public search / pair snapshot disambiguation; not NLP prediction |
| SUBSTRATE-FWD-03 | F3 armed watch fires on first mint tick with tweet enrichment | Gordo ingest arms stems `gordo` and `cupsey`; mint on `gordo` fires with Spyux tweet URL; lead vs 5m lane modeled at 300s (v2 spike target — not yet in repo) | `forward_proof_report.json` (to be produced), `sample_gordo_alert_enrichment.json` (to be produced) | Implement armed-watch registry TTL 1h; fire on mint/movement tick for matching stem only |
| SUBSTRATE-FWD-04 | BTC decoy does not false-fire | Low-engagement BTC tweet does not arm; Gordo mint silent on btc (`spike-target`) | `forward_proof_report.json` (to be produced) | Arm gate: engagement ≥ 77 OR blue-verified author per spike |
| SUBSTRATE-FWD-05 | Pure narrative abstains | No stem/CA → no arm, no alert on mint (`spike-target`) | `forward_proof_report.json` (to be produced) | Only open-ended narrative prediction abstains — not F1/F2/F3 |
| SUBSTRATE-TOOL-01 | `pyahocorasick` wins stem index benchmark | ~1.05–1.16× faster than dict scan at 500/5k tweets (`spike-target`; v1 bakeoff directionally supports) | `stem_index_report.json` (to be produced) | Use pyahocorasick for in-process index; Redis holds stem→tweet_id sets; promote dep from `analysis-spike` group |
| SUBSTRATE-TOOL-02 | Quote enrichment: syndication merge only | Gordo stems `{cupsey,gordo}`; spaCy adds zero delta (`spike-target`; audit PART B + syndication replay) | `quote_enrichment_report.json` (to be produced) | No spaCy on hot path |
| SUBSTRATE-TOOL-03 | RapidFuzz is forward shadow only | v1 bakeoff lexical winner; v2 explicit: not on reverse/armed-watch | `production_stack_decision.json`, `lexical_tier_report.json` | Optional: replace `SequenceMatcher` in `launchpad_correlation._lexical_score` only for dormant forward correlate path |
| SUBSTRATE-TOOL-04 | TF-IDF / embeddings / sklearn classifier deferred | v1 + v2 stack decisions | `production_stack_decision.json` | Do not import on hot path |
| SUBSTRATE-ENRICH-01 | Alerts must render **Matching Known Tweets:** with x.com status URLs | Spike markdown sample uses bold header + bullet URLs (`spike-target`) | `sample_gordo_alert_enrichment.json` (to be produced) | Extend formatter(s) for armed-watch and social-linked alerts |
| SUBSTRATE-REDIS-01 | `RedisCache` lacks stem-index primitives | Has `claim_once`, `hset`/`hgetall`, list queue ops; no `GET`/`SETEX`, no `SADD`/`SMEMBERS` for stem→tweet sets | `redis_cache.py` survey | Add minimal TTL KV or set primitives for stem/CA index; fail-open reads |
| SUBSTRATE-BUG-01 | `extend_ttl` called but undefined | `trading/webhook_handler.py` calls `store.redis.extend_ttl` when `ingress_dedupe_claimed=False`; method missing on `RedisCache`; main route passes `ingress_dedupe_claimed=True` so branch is dead today | codebase survey | Fix or remove call; do not copy broken pattern for tweet TTL |
| SUBSTRATE-P15-01 | Catalyst corroboration gate must remain | `CatalystClusterConfig.min_anchor_engagement` default 77; `passes_corroboration_gate` in `catalyst/social_evidence_consumer.py` | prompt 15 | Substrate is **additive** evidence source for `_collect_tweets`; do not weaken gate defaults |

## Objective and Business Context

DegenScope ingests rich TwitterFetcher webhooks but stores social evidence in a write-heavy, read-never shape. Outbound Twitter search is expensive and returned zero rows in a recent soak. The product need is a **general social substrate**: a 1-hour TTL working-set of recent tweets indexed by normalized stem, CA, and author — consumed by (1) local-first lookup before outbound search, (2) **F3 armed watch** for pre-mint early entry when a notable tweet names a stem before the token exists, (3) **movement-anchored reverse lookup** when a token moves, and (4) **Matching Known Tweets** enrichment on alerts.

Gordo (`2074584901739761794`) is the acceptance fixture: anchor carries `$Cupsey`/`$Gordo`, quoted `@bonk_inu` text has plain "Gordo", no CA at tweet time — F3 armed watch + reverse stem-match, not forward NLP prediction.

This prompt implements the substrate **alongside** Prompt 15 catalyst-cluster work. Prompt 15 closes the corroboration loop for cluster alerts; this prompt builds the durable working-set and early-entry lanes that feed it.

## Prompt 15 Baseline Already in Production (do not rebuild)

Repo-verified modules from Prompt 15 already exist and must be **extended**, not replaced:

- `catalyst/cluster_evaluator.py` — `CatalystClusterEvaluator`, `_collect_tweets`, `_enqueue_alert`, corroboration recheck loop
- `catalyst/social_evidence_consumer.py` — `load_search_evidence_tweets`, `rank_tweet_evidence`, `passes_corroboration_gate`
- `catalyst/cluster_enumerator.py` — production `enumerate_cluster`, `normalize_stem`, `dedupe_by_mint`
- `catalyst/cluster_registry.py` — `anchor_tweet_id` on cluster state
- `social/tweet_syndication_client.py` — `TweetSyndicationClient`, `parse_syndication_payload` (**today** lifecycle-constructed only when `scopedex.catalyst_cluster.enabled` in `web/main.py` — substrate ingest must not depend on catalyst being enabled)
- `social/catalyst_search_plans.py` — `build_catalyst_search_plans` with snowflake recency
- `alerting/message_formatter.py` — `format_catalyst_cluster_message` with `Top tweets` section
- `alerting/alert_router.py` — `SCOPE_CATALYST_CLUSTER_ALERT` / `_ANALYZER` routing
- `persistence/migrations/027_catalyst_cluster.sql` — catalyst cluster durable state

`CatalystClusterConfig.enabled` defaults to **false**; social substrate ingest/indexing should be operable independently of catalyst-cluster alert firing.

## Codebase Anchors

Read before design or implementation:

- [`Resources/audits/general-social-substrate.md`](Resources/audits/general-social-substrate.md) — owner consensus and architecture reframing
- [`playground/out/social_substrate_bakeoff_v2/production_stack_decision.json`](playground/out/social_substrate_bakeoff_v2/production_stack_decision.json) — locked tool/stack decisions (**create via v2 spike — not in repo today**)
- [`playground/out/social_substrate_bakeoff_v2/social_substrate_tool_matrix.json`](playground/out/social_substrate_bakeoff_v2/social_substrate_tool_matrix.json) — per-need tool mapping (**create via v2 spike**)
- [`playground/out/social_substrate_bakeoff_v2/forward_proof_report.json`](playground/out/social_substrate_bakeoff_v2/forward_proof_report.json) (**create via v2 spike**)
- [`playground/out/social_substrate_bakeoff_v2/reverse_lookup_report.json`](playground/out/social_substrate_bakeoff_v2/reverse_lookup_report.json) (**create via v2 spike**)
- [`playground/out/social_substrate_bakeoff_v2/fixtures/gordo_syndication_redacted.json`](playground/out/social_substrate_bakeoff_v2/fixtures/gordo_syndication_redacted.json) — acceptance payload (may exist under [`playground/out/gordo_incident/`](playground/out/gordo_incident/) from prior probes; copy/sanitize if v2 fixture absent)
- [`playground/tests/social_substrate_bakeoff_v2/`](playground/tests/social_substrate_bakeoff_v2/) — spike modules to promote logic from (**create before production promotion — not in repo today**)
- [`src/degenscope_v2/web/routes/twitterfetcher.py`](src/degenscope_v2/web/routes/twitterfetcher.py) — ingest route
- [`src/degenscope_v2/social/twitterfetcher_adapter.py`](src/degenscope_v2/social/twitterfetcher_adapter.py) — parser gap
- [`src/degenscope_v2/social/tweet_syndication_client.py`](src/degenscope_v2/social/tweet_syndication_client.py) — existing syndication client (reuse, extend if needed for ingest-time merge)
- [`src/degenscope_v2/social/launchpad_correlation.py`](src/degenscope_v2/social/launchpad_correlation.py) — correlation tiers
- [`src/degenscope_v2/catalyst/social_evidence_consumer.py`](src/degenscope_v2/catalyst/social_evidence_consumer.py) — `load_search_evidence_tweets`, `rank_tweet_evidence`, `passes_corroboration_gate`, `correlate_signal_to_candidates` (unwired)
- [`src/degenscope_v2/catalyst/cluster_evaluator.py`](src/degenscope_v2/catalyst/cluster_evaluator.py) — `_collect_tweets`, corroboration gate integration point
- [`src/degenscope_v2/catalyst/cluster_enumerator.py`](src/degenscope_v2/catalyst/cluster_enumerator.py) — production `enumerate_cluster`, `normalize_stem`
- [`src/degenscope_v2/catalyst/cluster_registry.py`](src/degenscope_v2/catalyst/cluster_registry.py) — cluster state including `anchor_tweet_id`
- [`src/degenscope_v2/catalyst/observation_hooks.py`](src/degenscope_v2/catalyst/observation_hooks.py) — Gecko registration hook
- [`src/degenscope_v2/social/catalyst_search_plans.py`](src/degenscope_v2/social/catalyst_search_plans.py) — catalyst outbound query bundle
- [`src/degenscope_v2/trading/webhook_handler.py`](src/degenscope_v2/trading/webhook_handler.py) — legacy `process_webhook` mint-match path for `new_tweet` only
- [`src/degenscope_v2/web/main.py`](src/degenscope_v2/web/main.py) — `TweetSyndicationClient` lifecycle construction
- [`src/degenscope_v2/pumpfun/listener.py`](src/degenscope_v2/pumpfun/listener.py) — pump mint ingest (candidate F3 mint hook)
- [`src/degenscope_v2/persistence/store.py`](src/degenscope_v2/persistence/store.py) — `record_provider_event`, pruning methods
- [`src/degenscope_v2/persistence/redis_cache.py`](src/degenscope_v2/persistence/redis_cache.py) — Redis wrapper gaps
- [`src/degenscope_v2/persistence/copycat_meta_repository.py`](src/degenscope_v2/persistence/copycat_meta_repository.py) — `expires_at` + purge pattern
- [`src/degenscope_v2/alerting/message_formatter.py`](src/degenscope_v2/alerting/message_formatter.py) — `format_catalyst_cluster_message` insertion point
- [`src/degenscope_v2/alerting/alert_router.py`](src/degenscope_v2/alerting/alert_router.py) — trigger routing
- [`src/degenscope_v2/core/config.py`](src/degenscope_v2/core/config.py) — `CatalystClusterConfig`, `scopesocial_*` flags
- [`config/config.yaml`](config/config.yaml) — runtime defaults
- [`AGENTS.md`](AGENTS.md) / [`CLAUDE.md`](CLAUDE.md) — spikes-first, `PersistenceStore` ownership, verification gate

## Scope Contract

### In Scope

- Minimal TTL'd tweet working-set schema and `PersistenceStore` CRUD + purge
- Redis 1h read-through index for stem and CA lookups (fail-open)
- Ingest extension: `entities.symbols`, syndication merge for quoted names, `name_stems[]` emission
- Armed-watch registry (F3): arm on ingest when stem present and no live CA; fire on mint/first-movement tick
- F1 immediate alert path when CA present in tweet (config-gated)
- F2 cashtag + live-pair disambiguation path (reuse production `catalyst/cluster_enumerator.enumerate_cluster` — already promoted from prompt 15 spike lib)
- Reverse movement-anchored exact-stem lookup with engagement gate 77 (configurable; align with `CatalystClusterConfig.min_anchor_engagement`)
- Local-first social lookup before `upsert_social_search_request` in catalyst and scopedex enqueue paths
- **Matching Known Tweets** Telegram section (bold header, bullet `https://x.com/{handle}/status/{id}` URLs)
- Retention/pruning for write-only social audit tables (bounded, config-gated)
- Wire working-set into `cluster_evaluator._collect_tweets` as additive evidence (prompt 15 compatibility)
- Typed config under `SocialSubstrateConfig` or equivalent in `core/config.py`
- Focused tests mapped to spike fixtures; requirement traceability per `AGENTS.md`

### Out of Scope

- Expanding TwitterFetcher launchpad monitors beyond `pump_fun` (prompt 15 GORDO-TW-06)
- Open-ended narrative prediction without stem/CA/market tick (SUBSTRATE-FWD-05 abstain)
- spaCy / TF-IDF / embeddings / sklearn classifier on hot path
- RapidFuzz on reverse lookup or armed-watch stem match hot paths
- Rewriting Prompt 15 cluster fire thresholds, OG-route, or origin-gate behavior
- Internal trade execution
- Markdown forensic bundles under `playground/out/` (narrative in task completion chat)
- Durable cross-day account-reputation aggregate tables (audit Part A tier 2 — defer; consume `author_history` on working-set rows in v1)

### Non-Goals

- Do not assert tweet→pump causality from name overlap alone without market tick (F3) or movement anchor (reverse)
- Do not re-enable untiered outbound search on every webhook
- Do not create a second SQLite connection owner outside `PersistenceStore`
- Do not leave `correlate_signal_to_candidates` and a new parallel correlate path both uncalled

## Spike Reference Matrix (reuse before reinventing)

| Production deliverable | Primary spike module | Machine-readable artifact | Reusable spike blocks / functions |
|---|---|---|---|
| Stem extraction (ingest) | `playground/tests/social_substrate_bakeoff_v2/stem_extract.py` | `quote_enrichment_report.json` | `extract_stems_merge_only`, stopword set, `Featuring` pattern |
| Stem index benchmark | `playground/tests/social_substrate_bakeoff_v2/stem_index.py` | `stem_index_report.json` | `AhoTweetIndex`, `DictTweetIndex`, `benchmark_index` |
| Reverse lookup | `playground/tests/social_substrate_bakeoff_v2/reverse_lookup.py` | `reverse_lookup_report.json` | `reverse_lookup`, `MIN_ANCHOR_ENGAGEMENT=77`, `evaluate_reverse_case` |
| Armed watch F3 | `playground/tests/social_substrate_bakeoff_v2/armed_watch.py` | `forward_proof_report.json` | `ArmedWatchRegistry`, `fire_armed_watch_on_mint`, `WATCH_TTL_SECONDS=3600` |
| Forward F1/F2/F3 proof | `playground/tests/social_substrate_bakeoff_v2/forward_paths.py` | `forward_proof_report.json` | `evaluate_f1_ca_exact`, `evaluate_f2_cashtag_live_pair`, `evaluate_f3_armed_watch` |
| Alert enrichment | `playground/tests/social_substrate_bakeoff_v2/alert_enrichment.py` | `sample_gordo_alert_enrichment.json` | `render_matching_known_tweets_section`, `MatchingTweetRef.url` |
| Tool/stack policy | `playground/tests/social_substrate_bakeoff_v2/run_v2_bakeoff.py` | `production_stack_decision.json`, `social_substrate_tool_matrix.json` | decisions map |
| v1 library policy (lexical shadow) | `playground/tests/deterministic_analysis_bakeoff/` (git `dcb3faa` if absent locally) | `production_stack_decision.json` | RapidFuzz lexical tier only |
| Gordo syndication fixture | `playground/out/social_substrate_bakeoff_v2/fixtures/` | `gordo_syndication_redacted.json` | acceptance payload |
| Public pair disambiguation (F2) | `src/degenscope_v2/catalyst/cluster_enumerator.py` (production) | `forward_proof_report.json` | `enumerate_cluster`, `ClusterMember` liquidity fields; spike lib `playground/tests/catalyst_search_lib.py` for replay fixtures only |

Promotion rule: adapt spike logic into `src/degenscope_v2/` with structlog, strict typing, `PersistenceStore` boundaries, lifecycle-owned HTTP clients. **Do not import `playground/tests` from production code.**

## Behavior Contract

Implement in dependency order. Each item requires live code verification before coding.

### 1. Retention and write-shape reduction (`impl-retention`)

**Current Behavior:** `record_provider_event` writes multiple `evidence_records` per tweet forever; `source_decision_traces` and `social_search_runs` grow without pruning; no TTL table for tweet working-set.

**Required Behavior:** Introduce bounded retention consistent with spike design: working-set rows expire at 1h (`expires_at`); scheduled purge method on `PersistenceStore` callable from an existing worker lifecycle (mirror `copycat_meta_repository.purge_expired_runners` invocation pattern in `scopedex/copycat_meta_worker.py`). Add config-gated pruning for `source_decision_traces` and `social_search_runs` (retention days configurable; default conservative). Continue writing minimal provider audit if required for replay, but **stop relying on multi-row evidence reads** for runtime social lookup — the working-set row is the runtime authority.

**Input/Output Contract:** Input is tweet ingest or periodic purge tick; output is row upsert with `expires_at`, or delete count from purge.

**Integration points:** `persistence/store.py`, new migration `028_*` under `persistence/migrations/` (after `027_catalyst_cluster.sql`), worker startup or scopedex maintenance cycle for purge invocation.

**Pattern reference:** `copycat_meta_runners` schema (`expires_at`, index, purge); `prune_market_snapshots`, `prune_old_events` caller-owned scheduling.

**Spike evidence:** SUBSTRATE-RET-01, SUBSTRATE-RET-02, SUBSTRATE-RET-03.

---

### 2. Minimal tweet working-set row + schema (`impl-working-set-schema`)

**Current Behavior:** No first-class tweet store for stem/CA lookup.

**Required Behavior:** Durable row shape (SQLite authority) containing at minimum: `tweet_id`, `author_handle`, `created_at`, `text_trunc`, engagement fields (`favorite_count`, `conversation_count`, optional reply/retweet/quote when available), `cashtags[]`, `cas[]`, `name_stems[]`, `source_monitor_type`, `is_blue_verified`, `expires_at`, optional `quoted_tweet_id`, optional serialized `author_history` summary from webhook meta, plus merge metadata: `text_complete` (bool; `truncated=False` and full text present), `last_source_event` (webhook event type). Index stems and CAs for lookup. Use `normalize_stem` from `cluster_enumerator` for all stem keys. Upsert must support monotonic merge per item 4 **Dedupe interaction**.

**Input/Output Contract:** Upsert on ingest; lookup by stem or CA returns ordered tweet refs (recency, then engagement); expired rows invisible.

**Integration points:** New `PersistenceStore` methods; migration; optional repository module under `persistence/` following existing repository patterns.

**Pattern reference:** `copycat_meta_runners` TTL row pattern; `SubjectRef` / evidence identity patterns in `persistence/models.py`.

**Spike evidence:** SUBSTRATE-RET-03; `fixtures.py` `StoredTweet` dataclass in spike (reference shape only).

---

### 3. Redis read-through index (`impl-redis-index`)

**Current Behavior:** `RedisCache` has `claim_once`, `hset`/`hgetall`, list queue ops; no `GET`/`SETEX` or set-index primitives for stem→tweet_id membership.

**Required Behavior:** On working-set upsert, mirror to Redis with 3600s TTL: keys for `tweet:{id}` hash payload (minimal), `idx:stem:{stem}` and `idx:ca:{chain}:{ca}` pointing to tweet ids (set or list semantics). Reads try Redis first; on miss or unavailable, fall back to SQLite. Redis outage must not block ingest (fail-open reads; SQLite authoritative).

**Input/Output Contract:** `upsert_tweet_index(tweet_row)`; `lookup_by_stem(stem) -> list[tweet_id]`; `lookup_by_ca(chain, ca) -> list[tweet_id]`.

**Integration points:** `persistence/redis_cache.py` new primitives; social substrate service owner.

**Pattern reference:** `RedisCache.claim_once` fail-open semantics; `tweet_dedupe_key` namespacing style.

**Spike evidence:** SUBSTRATE-TOOL-01, SUBSTRATE-REDIS-01; `stem_index_report.json`.

**Note:** In-process `pyahocorasick` may supplement bulk matching in the service layer; Redis remains the cross-process cache. Spike benchmark justifies pyahocorasick for in-process index builds.

---

### 4. Ingest parse extension + syndication merge (`impl-ingest-parse`)

**Current Behavior:** `extract_deterministic_social_signal` parses CAs, cashtags, ALL-CAPS tickers; drops quoted text and `entities.symbols`.

**Required Behavior:** On all supported webhook events (`new_tweet`, `new_launchpad_tweet`, `tweet_detected`) when substrate `ingest_enabled`: (1) parse `entities.symbols` into cashtags/stems; (2) when `quote_tweet_id` present and quoted text absent, fetch syndication via lifecycle-owned `TweetSyndicationClient` (see Blocking Conditions — not available today unless catalyst enabled or substrate wires its own client) and merge quoted text; (3) extract quoted name stems using spike `syndication_merge_only` rules (`Featuring` pattern, title-case words, stopword filter, min length 4); (4) upsert working-set row; (5) arm watch terms for each stem when tweet has no CA (F3). **Today** only `new_tweet`/`new_launchpad_tweet` reach `normalize_twitterfetcher_webhook` + `record_provider_event` when `scopesocial_enabled`; `new_launchpad_tweet` is additionally gated by `scopesocial_launchpad_webhook_enabled`; `tweet_detected` returns without persistence — substrate must close those gaps under `ingest_enabled`, without requiring legacy `scopesocial_enabled` for the working-set row. Do **not** block webhook response on syndication failure — log structured failure and persist partial row. Ingest must cover both `search_pump_fun` launchpad monitors and `user_tweets` KOL monitors.

**Input/Output Contract:** `TwitterFetcherAdapterResult` or parallel working-set upsert side effect; stems set superset of Gordo fixture `{cupsey, gordo}`.

**Integration points:** `twitterfetcher_adapter.py`, `web/routes/twitterfetcher.py` after `normalize_twitterfetcher_webhook`, lifecycle-owned syndication client injection if ingest-time fetch added.

**Pattern reference:** `tweet_syndication_client.parse_syndication_payload` quoted fields; `extract_deterministic_social_signal` structure.

**Spike evidence:** SUBSTRATE-ING-01, SUBSTRATE-ING-02, SUBSTRATE-TOOL-02; `quote_enrichment_report.json`, `gordo-anchor-quoted-name` case.

**Dedupe interaction (cross-lane merge policy):** `new_tweet` and `tweet_detected` for the same `(monitored_id, tweet_id)` compete via `_claim_user_tweet_lane` **before** event handlers run. The winner alone reaches `process_webhook` / fast-lane return today; the loser is dropped. **Do not replicate that drop for substrate ingest.**

Recommended approach — **split dedupe**:

1. **Once-only (keep Redis claim):** trading `process_webhook` on `new_tweet`, per-tweet alert dedupe keys, any other side effect that must fire at most once per lane race.
2. **Monotonic merge (substrate, every event):** when `ingest_enabled`, upsert working-set keyed by **`tweet_id`** on the winning path **and** on the duplicate-return path (`claimed=False`). Never create a second row per tweet.

Implement `merge_working_set_row(existing, incoming, *, incoming_event)` (or equivalent) with explicit richness rules:

| Field / decision | Rule |
|---|---|
| Text body | Prefer `truncated=False` over `True`. Prefer longer `full_text` when incoming extends existing (prefix/superset) or when `incoming_event=="new_tweet"` and lengths differ. If texts diverge without prefix relation, keep richer row and log `substrate_merge_text_conflict` with both lengths — do not silently shrink. |
| Entities | Union `cashtags`, `cas`, `name_stems`; re-index only **added** stems/CAs. Prefer incoming `entities.symbols` / `quote_tweet_id` when existing lacked them. |
| Engagement | Per-field `max()` (`favorite_count`, `conversation_count`, reply/retweet/quote when present). |
| Quote / syndication | If merge adds `quote_tweet_id` or quoted text was empty, run syndication merge on the **merged** row (bounded; non-blocking). |
| F3 armed watch | Evaluate arm gate on merged row. Arm idempotently per `(stem, tweet_id)`; add arms only for **new** stems after merge — never disarm because a later payload is poorer. |
| Source metadata | Store `last_source_event` (`tweet_detected` / `new_tweet` / `new_launchpad_tweet`) and `text_complete` bool for observability. |

**Why not “winner takes all”:** `tweet_detected` is the low-latency lane but may omit tail cashtags, quote context, and CAs that `new_tweet` carries seconds later. F3 early entry needs the fast lane; stem accuracy needs the full lane. Merge gives both without double-trading or double-alerting.

**Tests (required):** (a) `tweet_detected` truncated first → `new_tweet` duplicate path merges to full text and unions stems; (b) `new_tweet` first → `tweet_detected` duplicate path does not shrink row; (c) identical replay is a no-op.

---

### 5. Armed-watch registry F3 (`impl-armed-watch`)

**Current Behavior:** No pre-mint watch terms.

**Required Behavior:** When ingest produces stems and no CA on tweet: register TTL'd armed term per stem (1h) with source tweet ids, engagement score, blue-verified flag. Arm gate: engagement ≥ `min_anchor_engagement` (default 77, align `CatalystClusterConfig`) OR `is_blue_verified` per spike `armed_watch.py`. On mint/first-movement detection for a stem (from `pumpfun` listener `create` events, `scopedex/worker` materiality, or cluster evaluator member registration): fire armed-watch alert if term exists and not expired. **F3 must not be gated on `catalyst_cluster.enabled`** — armed watch is a substrate lane independent of cluster alert firing. BTC decoy case must not arm at engagement 3. Do not fire on mint alone without armed term (narrative abstain).

**Input/Output Contract:** `arm(stem, tweet_id, metadata)`; `fire_on_mint(stem, token_address, detected_at) -> ArmedWatchFireResult` with matching tweet ids.

**Integration points:** Mint detection hooks in `pumpfun/listener.py` and/or `scopedex/worker.py` (verify least invasive hook); new alert trigger constant (e.g. `SCOPE_SOCIAL_ARMED_WATCH_ALERT` — verify no collision); `argus_delivery.budgets` row required before enqueue.

**Pattern reference:** `ArmedWatchRegistry` spike; `CatalystClusterEvaluator._enqueue_alert` payload pattern; `evaluate_og_pump_gate` engagement-threshold style from `argus_ravn_response.py`.

**Spike evidence:** SUBSTRATE-FWD-03, SUBSTRATE-FWD-04, SUBSTRATE-FWD-05; `forward_proof_report.json` cases `gordo-armed-watch-then-mint`, `armed-watch-btc-decoy-silent`.

---

### 6. Forward F1 and F2 early-entry paths (`impl-forward-f1-f2`)

**Current Behavior:** CA in tweet persists as evidence but no immediate social early-entry alert lane.

**Required Behavior:** **F1:** When working-set ingest contains validated CA, optionally enqueue immediate alert (config flag) with **Matching Known Tweets** section — use trigger `SCOPE_SOCIAL_CA_EXACT_ALERT` (or equivalent; verify no collision). **F2:** When cashtag stem present and live pair exists, disambiguate candidates by liquidity and recency using production `enumerate_cluster` before alert — use trigger `SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT` (or equivalent). Both paths attach tweet URLs from working-set. These are **separate** from F3's `SCOPE_SOCIAL_ARMED_WATCH_ALERT`. None of these triggers exist yet — add each trigger + `argus_delivery.budgets` row before enqueue.

**Input/Output Contract:** F1 input is CA extraction; F2 input is cashtag stem + candidate pair list; output is alert enqueue or abstain with reason codes.

**Integration points:** Alert router (`SCOPE_ALERT_TRIGGERS` registration) + formatter; config gating separate from F3.

**Pattern reference:** `forward_paths.evaluate_f1_ca_exact`, `evaluate_f2_cashtag_live_pair`; `cluster_enumerator.enumerate_cluster` for F2 pair universe.

**Spike evidence:** SUBSTRATE-FWD-01, SUBSTRATE-FWD-02.

---

### 7. Reverse movement-anchored lookup (`impl-reverse-lookup`)

**Current Behavior:** No movement→tweet join in production.

**Required Behavior:** On token movement event (symbol/name known): `normalize_stem(symbol)` → exact lookup in working-set → engagement gate (≥ 77 unless exact CA match bypass per spike) → produce ranked tweet refs for alert enrichment. No RapidFuzz. Common-word collision must abstain (btc vs gordo).

**Input/Output Contract:** Input `MovementAnchor`-like fields (chain, symbol, name, optional token_address); output tweet hits or abstain.

**Integration points:** `scopedex/worker.py` post-materiality; may share mint hook with F3 fire; feeds alert enrichment and catalyst anchor suggestion. If reverse path emits a standalone Telegram alert (not only enrichment on existing scopedex/catalyst messages), add trigger `SCOPE_SOCIAL_REVERSE_STEM_ALERT` (or equivalent) + budget row — verify against product intent during spike replay.

**Pattern reference:** `reverse_lookup.py` spike; `passes_corroboration_gate` engagement semantics.

**Spike evidence:** SUBSTRATE-CORR-02, SUBSTRATE-CORR-03; `reverse_lookup_report.json`.

---

### 8. Local-first search before TwitterFetcher (`impl-local-first-search`)

**Current Behavior:** `cluster_evaluator._collect_tweets` calls `load_search_evidence_tweets` then outbound search; webhook does not enqueue search.

**Required Behavior:** Before `upsert_social_search_request` in `cluster_evaluator._enqueue_search` (when `search_on_suspicion`), `scopedex/worker.py`, and `pumpfun/worker.py` allowlisted paths: query working-set by cluster stem and member CAs; if hits meet minimum evidence thresholds, skip or reduce outbound search plans. Pass local hits into `_collect_tweets` ranking alongside syndication and search results.

**Input/Output Contract:** Input cluster stem + optional CA list; output ranked `TweetEvidence` list compatible with `rank_tweet_evidence`.

**Integration points:** `catalyst/social_evidence_consumer.py` (extend or add `load_working_set_tweets`); `cluster_evaluator._collect_tweets`; allowlisted enqueue sites in `scopedex/worker.py` and `pumpfun/worker.py` (verify live call paths before editing).

**Pattern reference:** `load_search_evidence_tweets`; prompt 15 event-gated search allowlist (do not bypass allowlist — local-first is **before** outbound).

**Spike evidence:** SUBSTRATE-LOOP-02, SUBSTRATE-LOOP-03; `pump-launchpad-ca-exact` case.

---

### 9. Matching Known Tweets alert enrichment (`impl-alert-enrichment`)

**Current Behavior:** `format_catalyst_cluster_message` renders `Top tweets` bullets (handle, fav/conv counts, truncated text) but not a dedicated **Matching Known Tweets** URL section; `CatalystClusterTweetBullet` carries `quoted_author`/`quoted_text` but formatter does not render them.

**Required Behavior:** Add formatter helper rendering section exactly as spike: bold label **Matching Known Tweets:** followed by bullet lines of canonical URLs `https://x.com/{handle}/status/{tweet_id}`. Use for: armed-watch alerts, F1/F2 social early-entry alerts, reverse lookup alerts, and optionally catalyst-cluster alerts when tweets sourced from working-set (additive — do not remove existing Top tweets section without config flag).

**Input/Output Contract:** Input list of tweet refs with handles; output Telegram markdown fragment appended to message body within 4000 char limit.

**Integration points:** `alerting/message_formatter.py`; view models in `catalyst/models.py` or new `social/models.py` if cleaner.

**Pattern reference:** `alert_enrichment.render_matching_known_tweets_section`; `format_catalyst_cluster_message` structure.

**Spike evidence:** SUBSTRATE-ENRICH-01; `sample_gordo_alert_enrichment.json`.

---

### 10. Catalyst loop integration without regression (`impl-catalyst-integration`)

**Current Behavior:** Prompt 15 consumer exists; anchor tweet often unset; corroboration depends on search or `allow_market_only_fire`.

**Required Behavior:** Extend `_collect_tweets` to merge working-set hits (stems + CAs) with existing syndication anchor and search evidence. Optionally set `anchor_tweet_id` on cluster state when working-set provides high-engagement stem match before fire. **Do not** change `passes_corroboration_gate` default thresholds or disable corroboration. **Do not** set `allow_market_only_fire` true in production defaults. Wire `correlate_launchpad_social_signal` only if needed for forward candidate-backed path — prefer working-set exact stem for reverse.

**Integration points:** `cluster_evaluator.py`, `catalyst/social_evidence_consumer.py`, `cluster_registry.py` for optional `anchor_tweet_id` assignment from high-engagement store hits.

**Pattern reference:** Prompt 15 item 4 (`impl-close-social-loop`); GORDO-TW-02 additive consumer rule.

**Spike evidence:** SUBSTRATE-P15-01, SUBSTRATE-LOOP-03, SUBSTRATE-CORR-01.

---

### 11. Configuration and safety (`impl-config`)

**Required Behavior:** Add typed `SocialSubstrateConfig` (name per live convention) with: `enabled`; `ingest_enabled` (may be true while alert lanes remain off); `working_set_ttl_seconds` (default 3600); `min_anchor_engagement` (default 77 — prefer single shared source with `CatalystClusterConfig.min_anchor_engagement` or document why duplicated); `armed_watch_enabled`; `forward_f1_immediate_alert_enabled`; `forward_f2_enabled`; `reverse_lookup_enabled`; `local_first_search_enabled`; retention days for `source_decision_traces` and `social_search_runs`; `common_word_stem_blocklist` (investigation-only for arm precision). Defaults **disabled** for alert paths until tests pass; working-set ingest may be enabled independently.

**Delivery budgets:** Add `argus_delivery.budgets` rows for any new triggers before enqueue sites.

**Pattern reference:** `CatalystClusterConfig` in `core/config.py`; existing `scopesocial_*` flags.

**Spike evidence:** all SUBSTRATE-FWD-* and SUBSTRATE-CORR-* thresholds.

---

### 12. Latent bug fix (`impl-redis-extend-ttl`)

**Current Behavior:** `trading/webhook_handler.py` calls `store.redis.extend_ttl` which does not exist on `RedisCache`.

**Required Behavior:** Either implement `extend_ttl` with correct EXPIRE semantics on `RedisCache`, or remove/replace the call with an existing primitive. Do not leave silent `AttributeError` swallow if the path becomes live.

**Pattern reference:** `RedisCache.claim_once` TTL handling.

**Spike evidence:** SUBSTRATE-BUG-01.

---

### 13. Ingest coverage for all webhook event types (`impl-ingest-events`)

**Current Behavior:** `new_tweet` alone calls `trading/webhook_handler.process_webhook` for legacy mint-match; `tweet_detected` returns without `record_provider_event`; `new_launchpad_tweet` persists only when `scopesocial_enabled` and does not call `process_webhook`.

**Required Behavior:** Substrate upsert must run for all three supported events when `ingest_enabled`, independent of whether legacy trading `process_webhook` runs. Launchpad events carry `meta.crypto` with provider token addresses — feed F1 exact-CA path when present.

**Dedupe interaction:** For `new_tweet` / `tweet_detected`, the Redis cross-lane claim must **not** prevent substrate persistence on the loser path. When `claimed=False`, still call merge upsert (see item 4 **Dedupe interaction**). Only skip substrate when `ingest_enabled` is false or payload fails validation. `new_launchpad_tweet` is not in `USER_TWEET_CROSS_LANE_EVENTS` — normal upsert only.

**Pattern reference:** `web/routes/twitterfetcher.py` event branching; `scopesocial_enabled` / `scopesocial_launchpad_webhook_enabled` gates; `_claim_user_tweet_lane` must be split from substrate merge hook.

**Spike evidence:** SUBSTRATE-LOOP-05, SUBSTRATE-DEDUPE-01; `pump-launchpad-ca-exact` case.

---

## Acceptance Criteria

- Gordo fixture stems `{cupsey, gordo}` extracted on ingest test using `gordo_syndication_redacted.json`
- Reverse lookup test: movement stem `gordo` returns tweet `2074584901739761794` with engagement ≥ 77
- Armed-watch test: pre-mint Gordo tweet arms; mint tick fires with Matching Known Tweets URL for Spyux status
- BTC decoy test: low-engagement btc tweet does not arm; gordo mint does not surface btc
- F1 test: CA in tweet produces immediate alert eligibility when flag enabled
- F2 test: $PEPE tweet selects higher-liquidity pair over decoy
- Narrative-only tweet does not arm or alert on mint
- `tweet_detected` and `new_launchpad_tweet` upsert working-set when substrate ingest enabled (not only `new_tweet`)
- Cross-lane merge: truncated `tweet_detected` first + `new_tweet` second enriches same `tweet_id` row (stems union, text not shrunk); reverse order does not downgrade
- `normalize_stem` used at index boundary; raw symbol/name from movement events canonicalized before lookup
- Local-first test: working-set hit prevents or reduces outbound search enqueue in catalyst evaluator test double
- Catalyst corroboration gate unchanged: cluster with zero evidence still blocked when `allow_market_only_fire` false
- Formatter snapshot includes **Matching Known Tweets:** section with x.com URLs
- Retention purge deletes expired working-set rows in focused test
- Redis miss falls back to SQLite in test with Redis unavailable
- `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` pass
- Requirement traceability checklist and final verification summary in task completion chat per `AGENTS.md`

## Verification Plan

- Focused pytest: ingest stems, working-set CRUD, redis fallback, armed watch, reverse lookup, formatter enrichment, local-first gating, retention purge
- Replay spike fixtures from `playground/out/social_substrate_bakeoff_v2/fixtures/` as test JSON inputs (do not import spike package)
- Optional dev replay comparing outbound search enqueue count before/after local-first — narrative in chat, not markdown on disk
- Mandatory source gates per `AGENTS.md`

## Deliverables

- Production modules under `src/degenscope_v2/social/` (and persistence/schema as needed)
- Migration(s) for working-set table and indexes
- Config schema + `config/config.yaml` defaults (flags default safe/off for alerts)
- Formatter + router support for new trigger(s)
- Focused tests under `tests/`
- Requirement traceability table mapping SUBSTRATE-* findings to code and tests
- Forensic summary in task completion chat: retention impact estimate, Gordo acceptance proof, explicit note of what remains deferred (TF-IDF, spaCy hot path, narrative prediction)

## Blocking Conditions

- **v2 spike artifacts missing:** If `playground/out/social_substrate_bakeoff_v2/` is absent, run or author the v2 spike (or equivalent Gordo replay) before locking production thresholds for armed watch, reverse lookup, and formatter samples.
- **Syndication client lifecycle:** `TweetSyndicationClient` is constructed in `web/main.py` only when `scopedex.catalyst_cluster.enabled`. Substrate ingest with catalyst disabled requires a separate lifecycle-owned client (shared `httpx.AsyncClient`) injected into the webhook route or substrate service — do not create per-request clients.
- Cannot add Redis TTL primitives without reading full `RedisCache` and lifecycle ownership in `web/main.py`
- Cannot enable armed-watch or F1 alerts in production config until budgets exist for new triggers
- Cannot weaken Prompt 15 corroboration gate or enable global outbound search
- If `TweetSyndicationClient` is not injectable at ingest site without lifecycle refactor, document boundary and use async fire-and-forget upsert with bounded concurrency — do not create per-request `httpx` clients
- If movement hook point unclear between pumpfun and scopedex, read both workers' materiality paths and pick one canonical hook — do not duplicate fires

## Traceability Map

| Finding id | Stop condition |
|---|---|
| SUBSTRATE-RET-01 | Working-set replaces multi-row runtime reads; evidence writes reduced or documented |
| SUBSTRATE-RET-02 | Prune method exists + test; config retention days documented |
| SUBSTRATE-RET-03 | TTL table + purge |
| SUBSTRATE-ING-01 | Quoted Gordo stem in ingest test |
| SUBSTRATE-ING-02 | `normalize_stem` used consistently |
| SUBSTRATE-ING-03 | `author_history` consumed in ranking or stored for consumer |
| SUBSTRATE-DEDUPE-01 | Loser lane merge upsert + cross-lane merge tests pass |
| SUBSTRATE-LOOP-01 | Single correlation consumer wired |
| SUBSTRATE-LOOP-02 | Local-first test shows search skip/reduction |
| SUBSTRATE-LOOP-03 | `_collect_tweets` receives working-set hits |
| SUBSTRATE-LOOP-04 | Quote fields populated from working-set |
| SUBSTRATE-LOOP-05 | `tweet_detected` persists to working-set when enabled |
| SUBSTRATE-STEM-01 | All index keys use `normalize_stem` |
| SUBSTRATE-SUBJ-01 | Working-set lookup is tweet-id-centric; maps to `TweetEvidence` at consumer |
| SUBSTRATE-CORR-01 | Documented: stem primary, CA bonus |
| SUBSTRATE-CORR-02 | Gordo reverse test passes |
| SUBSTRATE-CORR-03 | btc collision test passes |
| SUBSTRATE-FWD-01 | F1 test passes |
| SUBSTRATE-FWD-02 | F2 test passes |
| SUBSTRATE-FWD-03 | F3 Gordo test + enrichment URL |
| SUBSTRATE-FWD-04 | BTC decoy test passes |
| SUBSTRATE-FWD-05 | Narrative abstain test passes |
| SUBSTRATE-TOOL-01 | pyahocorasick in service layer or documented deferral with dict fallback |
| SUBSTRATE-TOOL-02 | No spaCy import on ingest hot path |
| SUBSTRATE-TOOL-03 | No RapidFuzz on reverse/armed hot path |
| SUBSTRATE-ENRICH-01 | Formatter snapshot |
| SUBSTRATE-REDIS-01 | TTL primitives + fail-open test |
| SUBSTRATE-BUG-01 | extend_ttl fixed or call removed |
| SUBSTRATE-P15-01 | Catalyst gate regression test |

## Recommended Implementation Order

0. **(If absent)** Create and run `social_substrate_bakeoff_v2` spike; commit sanitized JSON under `playground/out/social_substrate_bakeoff_v2/`; Gordo acceptance fixture from `playground/out/gordo_incident/` or syndication CDN replay
1. Config schema + migration + `PersistenceStore` working-set CRUD + purge
2. Redis TTL primitives + read-through index
3. Ingest parse extension + working-set upsert for all webhook events (`impl-ingest-parse`, `impl-ingest-events`; no alerts yet)
4. Local-first lookup service + catalyst `_collect_tweets` integration
5. Armed-watch registry + mint/movement hook
6. Reverse lookup enrichment path
7. F1/F2 alert paths (config-gated)
8. Matching Known Tweets formatter + router triggers + budgets
9. Retention pruning for audit tables
10. `extend_ttl` fix
11. Tests, gates, traceability summary

Do not enable armed-watch or F1/F2 production alert flags until steps 1–8 and acceptance tests pass.

## Relationship to Prompt 15

- Prompt 15 owns catalyst-cluster fire, corroboration gate, OG-route, and event-gated outbound search allowlist.
- This prompt owns the **tweet working-set substrate** that feeds those features and adds **early-entry lanes** (F1/F2/F3) plus reverse enrichment.
- Integration is **additive**: working-set evidence merges into `_collect_tweets`; corroboration gate logic stays.
- Do not register new TwitterFetcher launchpad monitors; cross-venue remains public search per GORDO-TW-06.

## Mandatory Claim Verification Gate

**Before writing production code, the implementer must independently verify every architectural claim in this prompt against the live codebase and spike artifacts.** Do not trust this document blindly.

Required verification checklist:

1. Read `twitterfetcher_adapter.py` and confirm current parser outputs, quote field handling, and evidence record types match this prompt's gaps.
2. Read `web/routes/twitterfetcher.py` and confirm which events persist, search skip reasons, dedupe flow, and where to hook merge upsert on `claimed=False`.
3. Read `persistence/store.py` `record_provider_event` and list all evidence types written for social ingest — confirm retention gap.
4. Read `redis_cache.py` full public API — confirm missing primitives before adding tweet index.
5. Read `cluster_evaluator._collect_tweets`, `passes_corroboration_gate`, and `CatalystClusterConfig` field names — confirm integration points and defaults.
6. Read `scopedex/worker.py` `register_observation` call site — confirm `anchor_tweet_id` is not passed today.
7. Read `catalyst/social_evidence_consumer.py` — confirm `correlate_signal_to_candidates` has no callers; decide wire vs supersede.
8. Read `tweet_syndication_client.py` and `web/main.py` — confirm lifecycle injection path for ingest-time syndication merge (do not create per-request `httpx` clients).
9. Read `alerting/message_formatter.py` `format_catalyst_cluster_message` — confirm insertion point for Matching Known Tweets URL section vs existing `Top tweets` block.
10. Read `argus_delivery.py` and `config/config.yaml` budgets — confirm `SCOPE_SOCIAL_ARMED_WATCH_ALERT`, `SCOPE_SOCIAL_CA_EXACT_ALERT`, and `SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT` (or chosen names) are absent and plan new trigger rows before enqueue.
11. Read `pumpfun/listener.py`, `pumpfun/worker.py`, and `scopedex/worker.py` for canonical mint/movement hook (avoid duplicate armed-watch fires).
12. Read `web/routes/twitterfetcher.py` full event matrix — confirm `tweet_detected` non-persistence gap and which flags gate `record_provider_event`.
13. If `playground/out/social_substrate_bakeoff_v2/*.json` absent, run v2 spike first; otherwise load artifacts and confirm case ids and thresholds match promotion code.
14. Read `trading/webhook_handler.py` `extend_ttl` call — confirm `ingress_dedupe_claimed` gate and fix scope.
15. Read Prompt 15 prompt file and confirm no scope overlap that would regress OG-route or corroboration defaults.
16. Confirm latest migration number under `persistence/migrations/` (currently `027_catalyst_cluster.sql`) before adding `028_*` social working-set schema.
17. Confirm `pyahocorasick` is in `poetry` `analysis-spike` group only — **promote to main `[tool.poetry.dependencies]`** if in-process index is required on the hot path; document choice.

**If any module name, function signature, config key, table name, trigger constant, or behavioral relationship in this prompt does not match live code, stop and report the discrepancy to the owner before proceeding.** Prefer recording discrepancies in task completion traceability summary over silent implementation.

**Style and safety:** Follow `AGENTS.md` / `CLAUDE.md` — `degenscope_v2.*` imports, strict mypy, structlog event names, `PersistenceStore` ownership, no secrets in logs, optional Redis fail-open only where documented, spikes stay in `playground/`.
