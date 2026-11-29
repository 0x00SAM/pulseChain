# Gordo Catalyst Cluster Detection, Social Loop Closure, and Latency Contract

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `production_integrity_remediation_15`
- **Priority:** P0
- **Incident reference:** Gordo catalyst wave (2026-07-07 UTC); audit `Resources/audits/gordo.md`; plan `.cursor/plans/gordo_catalyst_detection_ebc44a52.plan.md`
- **Finding coverage:** GORDO-MISS-01 through GORDO-MISS-07, GORDO-LAT-01 through GORDO-LAT-03, GORDO-SEARCH-01 through GORDO-SEARCH-02, GORDO-TW-01 through GORDO-TW-06, GORDO-ARCH-01 (Investigation Findings Matrix below)
- **Depends on:** `08a`, `08b`, `08d`, `03a`, `03_scopesocial_search_and_scopewallet_internal_evidence.md`; consumes spike artifacts under `playground/out/gordo_incident/` and prior social audit `Resources/audits/Tweet-event checks.md`
- **Primary output:** end-to-end catalyst-wave surfacing — OG/reactivated-old-token lane reachable, cross-source cluster detection (ScopeDex + GeckoTerminal aux + public search), event-gated Twitter corroboration with engagement surfaced in alerts, sub-60s fast-path instrumentation, and closed social evidence loop (producer → consumer → alert)
- **Allowed production change:** bounded `scopedex/`, `social/`, `geckoterminal/`, `alerting/`, `persistence/`, `core/config.py`, `config/config.yaml`, focused tests under `tests/`, optional bounded spike helpers promoted from `playground/tests/catalyst_*.py` into `src/` only when the spike contract is accepted
- **Explicit sequencing:** Part A spikes are complete; this prompt is Part B production implementation. Do not re-run full incident quantification unless a contract assumption fails verification.

## Investigation Findings Matrix

All rows below are repo-verified from read-only spikes executed before this prompt unless marked otherwise. JSON artifacts live under `playground/out/gordo_incident/`.

| Finding id | Finding | Evidence | Spike / artifact | Implication for production |
|---|---|---|---|---|
| GORDO-MISS-01 | OG Gordo pair seen then hard-dropped before OG materiality | `source_decision_traces`: OG pair `2gmeRjs5tUKruuU13ys2NcGWYeEY88S7RQRaVwtj1E2J` NO_OP at `2026-07-07T20:04:54Z`, reason `missing_pair_details_launchpad_origin`; zero `alerts_sent` for OG mint `GCHR3KpJKhRx2SFPn5PmhRf8Lc4G67L1DwMZQZqEbonk` | `catalyst_incident_replay.py` → `incident_replay.json`; `Resources/audits/gordo.md` PART 1 | Route origin-missing `argus_gainers` candidates to `og_pump_gate` / Argus OG path instead of terminal NO_OP when reversible config allows |
| GORDO-MISS-02 | Systemic ScopeDex drop volume, not one-off | Incident-day histogram: **2,077** `missing_pair_details_launchpad_origin`, **2,784** `blocked_dex_label` (separate venue gate — out of scope here), only **2** `trigger_og_pump`, **5** `trigger_primary_alert` | `incident_replay.json` → `db_reason_histogram` | OG-lane fix must be config-gated and measurable; do not silently widen launchpad_discovery strictness; `blocked_dex_label` is a sibling follow-up, not solved by origin-route alone |
| GORDO-MISS-03 | New Gordo copycat (`8BUfajj…bonk`) also dropped at origin gate; Gecko aux observe-only | ScopeDex NO_OP for pair `BwTGyteK…` at ~20:17; GeckoTerminal aux traces only; no `tokens` / `alerts_sent` | `Resources/audits/gordo.md` PART 2; `incident_replay.json` | Cross-source cluster must promote Gecko aux + public search corroboration into alert path, not remain observe-only |
| GORDO-MISS-04 | Cluster signal is near-instant once enumerated | **13** distinct same-ticker launches within 5 min of catalyst tweet; **≥2 launches** threshold met at **1.2 min** after tweet | `incident_replay.json` → `cluster.windows`, `cluster.time_to_threshold` (duplicate counts in `threshold_calibration.json` → `windows_after_tweet`, `time_to_threshold`) | Primary early trigger = **cluster count** (≥2 new similar-ticker launchpad tokens in rolling 5 min), not slow meta tiers alone |
| GORDO-MISS-05 | Gain-only gates exclude the top winner at detection time | Eventual ~10x+ winner `8BUfajj` showed only **+48.9%** in first 5 min; ≥100%/5m would exclude it | `threshold_calibration.json` → `member_early_gains` (ignore stale `recommendation.gain_filter` ≥100% text — spike `threshold_decision` and this prompt’s behavior contract supersede) | Do **not** use ≥100%/5m as sole member gate; use ~+40% optional member gate or OG ≥20% m5; keep ≥5 tokens / longer-horizon gain as CONFIRMED escalation tier per `08d` pattern |
| GORDO-MISS-06 | Returns decay makes latency a first-class product metric | New Gordo peak multiple from detect: ~14x at T+0 → ~2.4x by T+30m; OG ~5.1x → ~2.8x by T+10m late entry | `incident_replay.json` → top-level `returns` (+ per-row `returns_decay`); `latency_audit.json` → `returns_lost_model_new_gordo` | Target discovery → Telegram **< 60s** for catalyst-class alerts; instrument end-to-end latency |
| GORDO-LAT-01 | Telegram delivery (enqueue→send) is already fast | `latency_samples` manual_alert_delivery: p50 **5.9s**, 98.9% under 60s | `latency_audit.json` → `instrumented_enqueue_to_deliver_s` | Bottleneck is **upstream of enqueue**, not alert_router delivery |
| GORDO-LAT-02 | Discovery→delivery is slow and mostly uninstrumented | Proxy `tokens.detected_at` → `alerts_sent.sent_at`: only **41.1%** under 60s all-triggers (`discovery_to_delivery_proxy_s.all`); `PUMP_ATTENTION` p50 **210s**, p90 **974s**; `PUMP_ATTENTION_ANALYZER` p90 **6553s**; `SCOPE_OG_ALERT` p50 **3.9s** (n=2 incident day, max **9.2s**) | `latency_audit.json` → `discovery_to_delivery_proxy_s` | Add discovery-anchored `latency_samples`; populate missing subject keys on hot-path traces |
| GORDO-LAT-03 | No discovery-anchored latency sample today | `latency_samples.source_received_at` NULL for incident day; only `workflow_kind=manual_alert_delivery` populated | `latency_audit.json` → `instrumentation_gap` | Implement `source_received_at` → `alert_delivered_at` for catalyst/ScopeDex/Pump alert workflows |
| GORDO-SEARCH-01 | Public name/ticker search works without Cloudflare | DexScreener `GET /latest/dex/search/?q=` and GeckoTerminal `GET /api/v2/search/pools?query=` return full same-ticker cluster in sub-second latency; **46** deduped members for Gordo | `catalyst_search_lib.py`; `incident_replay.json` → `search_latency_ms`, `cluster_size_deduped`; `Resources/audits/gordo.md` PART 3 | Promote spike lib patterns into production cluster enumerator; do not use DexScreener internal REST chart endpoints (403) |
| GORDO-SEARCH-02 | OG identification is not “oldest token ever” | Oldest same-ticker token in search results can be stale months-old dead pair; reactivated OG = **oldest among tokens moving now** (age + live m5/h1 at catalyst time) | Spike OG-picker false positive in `catalyst_alert_format_spike.py` retrospective run | OG scorer must combine age with current movement fields from ScopeDex snapshot or search API `priceChange` |
| GORDO-TW-01 | Catalyst tweet exists but was outside inbound monitor coverage | Tweet `2074584901739761794` at `2026-07-07T20:02:39Z` by verified `@SpyuxJonefas`, text references `$Gordo`, quotes `@bonk_inu`; **77** engagement (28 fav + 49 conversation via syndication) | `incident_replay.json` → `catalyst_tweet`; `twitter_probe.json` | Inbound pump_fun monitors cannot cover bonk.fun copycats; outbound + public search must close the gap |
| GORDO-TW-02 | Outbound search was paused; open social loop | Incident-day `social_search_runs` **0** at spike time (`twitter_probe.json` → `coverage_gap.social_search_runs_total`); inbound `twitter_provider_events` **1085** same day; `social_search_result` / `launchpad_social_observation` evidence produced historically but **no consumer** reads it back into scoring or alerts (`Resources/audits/Tweet-event checks.md` PART B) | `twitter_probe.json` → `coverage_gap`; codebase grep confirms `launchpad_correlation.py` has no `src/` caller | Catalyst feature must **close the loop** as consumer, not add more write-only plumbing |
| GORDO-TW-03 | TwitterFetcher search is functional when queue healthy | Live authenticated probe during Part A: `GET /twitter/search` status 200, 20 tweets, full engagement fields | **Not** in `twitter_probe.json` (manual probe only); `Resources-tracked/TwitterFetcher_API_Documentation.md` | Re-enable search only under **event allowlist** with precise queries — not “search everything”; implementer must re-run CA-exact probe in staging before enable |
| GORDO-TW-04 | Bare ticker queries are noisy | `$Gordo OR Gordo` returns Spanish “gordo=fat” noise; `"<CA>"` exact and `$Gordo min_faves:N` return relevant trading discourse including OG-vs-copycat disambiguation | Live probe during investigation | Fix `ticker_cashtag` planner: drop bare-word OR for common names; add engagement floor; prefer CA-exact |
| GORDO-TW-05 | Syndication is auth-free, distinct shape | `GET https://cdn.syndication.twimg.com/tweet-result?id={id}&token=0` returns text, author, verified, favorite_count, conversation_count, quoted tweet; **different** from TwitterFetcher `SocialDataTweet` | `catalyst_search_lib.py` → `fetch_tweet_syndication`; `twitter_probe.json` | Add syndication client for tweet-id enrichment and velocity re-polls; do not treat as primary discovery |
| GORDO-TW-06 | Launchpad monitor expansion not available | TwitterFetcher supports multiple launchpad monitor routes; DegenScope only uses `pump_fun`; bonk.fun/launchlab copycats invisible inbound | `Resources-tracked/TwitterFetcher_API_Documentation.md`; owner directive | Cross-venue discovery must use **public DexScreener/Gecko search**, not new monitors |
| GORDO-ARCH-01 | Prior social architecture partially broken by design pause | Prior review: 1,220 search runs → 0 results under queue pressure; untiered 5–7 query families per webhook; redundant search after launchpad webhook | `Resources/audits/Tweet-event checks.md` | Implement tiered allowlist + coalesced cluster search; skip raw webhook fan-out |
| GORDO-MISS-07 | Origin-route alone is insufficient on `launchpad_member` presets | `_maybe_queue_og_pump` exists today but only after enrich completes and `primary_gate_stale_pair`; origin-missing candidates never reach it. Even after origin bypass, `solana_launchpad_gainers_m5` (`lineage_gate: launchpad_member`) can still NO_OP Raydium/graduated OG at `_apply_lineage_gate` (`non_launchpad_lineage`) | `scopedex/worker.py` `_record_enrichment` (~L761), `_apply_lineage_gate` (~L2455); `config/scopedex/presets.yaml` `solana_launchpad_gainers_m5` | OG-route flag must bypass or relax `launchpad_member` gate for origin-routed OG candidates only; invoke OG materiality directly (not only via `primary_gate_stale_pair`) |

## Objective and Business Context

On 2026-07-07 a catalyst tweet reactivated an old Gordo token and spawned a bonk.fun/launchlab copycat wave within minutes. DegenScope **saw** ScopeDex gainers hits and GeckoTerminal aux observations but surfaced **zero** operator alerts for the tradeable OG and leading copycat. This is a core product miss for the Argus/RAVN thesis: detect event-driven spikes, correlate social catalysts, and deliver actionable Telegram alerts fast enough to capture decaying upside.

Part A spikes quantified the miss, validated data lanes, calibrated thresholds, and drafted alert shape. This prompt implements Part B: production code that closes the structural gaps **holistically** — fixing the OG lane, building cross-source catalyst-cluster surfacing, closing the social evidence loop, gating outbound search, and instrumenting latency — without bolting onto the paused “search everything” architecture condemned in `Tweet-event checks.md`.

## Codebase Anchors

Read these before design or implementation:

- `.cursor/plans/gordo_catalyst_detection_ebc44a52.plan.md` — owner-approved investigation plan and Part B scope
- `Resources/audits/gordo.md` — incident audit; PART 3 documents public search endpoints
- `Resources/audits/Tweet-event checks.md` — social loop gaps and prior architecture review
- `Resources-tracked/TwitterFetcher_API_Documentation.md` — `/twitter/search`, launchpad monitors, rate limits
- `playground/out/gordo_incident/incident_replay.json` — DB histogram, `cluster.windows` / `time_to_threshold`, `returns` decay, catalyst tweet (`db_wave_traces` may be empty in export; pair-level traces are in `Resources/audits/gordo.md` PART 1–2)
- `playground/out/gordo_incident/latency_audit.json` — enqueue vs discovery latency, instrumentation gap
- `playground/out/gordo_incident/threshold_calibration.json` — count vs gain threshold recommendations
- `playground/out/gordo_incident/twitter_probe.json` — outbound query plans, coverage gap
- `playground/out/gordo_incident/alert_sample.json` — rendered catalyst-cluster alert sample
- `playground/tests/catalyst_search_lib.py` — reusable public search + syndication spike library
- `playground/tests/catalyst_incident_replay.py` — forensic replay spike (reference only unless promoted)
- `playground/tests/catalyst_latency_audit.py` — latency spike (reference only unless promoted)
- `playground/tests/catalyst_twitter_probe.py` — Twitter probe spike
- `playground/tests/catalyst_threshold_calibration.py` — threshold spike
- `playground/tests/catalyst_alert_format_spike.py` — alert format spike
- `src/degenscope_v2/geckoterminal/client.py` — public API client (live OHLCV if evaluator needs provider fetch; no `production_soak_dex_transport_lib.py` on branch — use spike replay helpers for historical backfill only)
- `src/degenscope_v2/scopedex/worker.py` — `_ensure_pair_details_launchpad_origin`, enrich pipeline, Argus planning, OG gate hooks
- `src/degenscope_v2/scopedex/client.py` — WS `priceChange` decode (live spike reconstruction lane)
- `src/degenscope_v2/social/argus_ravn_response.py` — `plan_argus_ravn_social_market_response`, `evaluate_og_pump_gate`, light/heavy alert planning
- `src/degenscope_v2/social/twitter_search.py` — query plan construction (`build_twitter_search_query_plans`)
- `src/degenscope_v2/social/twitter_search_worker.py` — durable search execution and evidence persistence
- `src/degenscope_v2/social/twitterfetcher_client.py` — `search_tweets` HTTP client
- `src/degenscope_v2/social/twitterfetcher_adapter.py` — inbound webhook normalization and engagement extraction
- `src/degenscope_v2/social/launchpad_correlation.py` — correlation helper (verify live callers before reuse)
- `src/degenscope_v2/web/routes/twitterfetcher.py` — webhook enqueue paths and search gating flags
- `src/degenscope_v2/geckoterminal/runtime.py` — aux observe-only path to extend
- `src/degenscope_v2/scopedex/copycat_meta_worker.py`, `copycat_meta_cluster.py` — meta-cluster pattern for budgets and clustering
- `src/degenscope_v2/alerting/message_formatter.py`, `alert_router.py` — Telegram delivery and latency sample writes
- `src/degenscope_v2/persistence/store.py`, `persistence/models.py` — `latency_samples`, social search tables, evidence records
- `src/degenscope_v2/core/config.py`, `config/config.yaml` — `scopedex.lineage_origin`, `og_pump_gate`, `twitterfetcher.*`, `copycat_meta`
- `config/scopedex/presets.yaml` — `solana_launchpad_gainers_m5` and lineage_gate presets
- `Resources/prompts/production_integrity_remediation/08d_copycat_meta_cluster_alert_exit_signal_and_outcome_tracking_contract.md` — meta-cluster budgets and CONFIRM tier pattern
- `Resources/prompts/production_integrity_remediation/03a_argus_ravn_social_market_response_and_alert_latency.md` — Argus/RAVN loop owner
- `Resources/prompts/production_integrity_remediation/11_alert_decoupling_and_true_copycat_overview.md` and `11a`–`11i` — superseded age-only copycat suppress rules (do not reintroduce); catalyst-cluster is a **sibling** alert class to `11f`/`11g` meta registration
- `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` — canonical discrepancy-log destination per `10h`
- `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/` — syndication handling reference (read-only; do not import as runtime dependency)
- `External_Projects_to_Reference/dexscraper-vincentkoc/dexscraper/curl_cffi_transport.py` — WS Dex lane reference only (already in ScopeDex client)

## Scope Contract

### In Scope

- Reversible config flag routing origin-missing `argus_gainers` candidates into OG materiality instead of terminal NO_OP
- Broadened OG definition: old token moving on catalyst (no prior-runner precondition required for OG classification in catalyst context)
- Cross-source catalyst-cluster detection integrating ScopeDex movement, GeckoTerminal aux observations, and public DexScreener/Gecko search enumeration
- New catalyst-cluster alert trigger and Telegram message shape surfacing tweet bullets, total engagement, OG vs new roster with links
- Event-gated outbound TwitterFetcher search allowlist with query-precision fixes
- Syndication client for tweet-id enrichment and optional velocity re-poll (`conversation_count` growth)
- Social evidence consumer closing the open loop (`social_search_result`, inbound webhook evidence, syndication enrichment → alert scoring)
- Discovery-anchored latency instrumentation and hot-path stage timing for catalyst-class workflows
- Config knobs for cluster thresholds, search allowlist, engagement floors, Twitter corroboration floors, and fast-path behavior
- Focused tests and requirement-traceability summary per `AGENTS.md`
- Discrepancy-log entry in `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` for `missing_pair_details_launchpad_origin` behavioral change

### Out of Scope

- Expanding TwitterFetcher launchpad monitors beyond current `pump_fun` capability
- DexScreener internal REST OHLC chart endpoints (proven blocked; use WS `priceChange` + GeckoTerminal OHLCV)
- Re-enabling untiered “search on every webhook + every market signal” architecture
- Internal trade execution or hidden execution paths
- Rewriting `08d` copycat-meta Confirm/Exit mechanics (reuse budgets; catalyst-cluster is a **sibling** alert class)
- `blocked_dex_label` venue-gate volume (incident-day **2,784** drops) — sibling remediation; origin-route does not address Meteora DYN2 label blocks
- Full `narrative_clusters` pipeline coupling without explicit reuse verification gate (`build_narrative_clusters` has no production `src/` caller today)
- Markdown forensic bundles under `playground/out/` (narrative belongs in task completion chat per `AGENTS.md`)

### Non-Goals

- Do not assert tweet→pump causality from name overlap alone; correlate with explicit evidence tiers
- Do not auto-enable outbound search globally when flipping `scopesocial_search_enabled`
- Do not weaken `launchpad_discovery` strict origin requirements for new launchpad candidates
- Do not copy TwitterFetcher package layout or `src.*` import namespace from external reference repos

## Spike Reference Matrix (reuse before reinventing)

| Production deliverable | Primary spike module | Machine-readable artifact | Reusable spike blocks / functions |
|---|---|---|---|
| Public cluster enumeration | `playground/tests/catalyst_search_lib.py` | `incident_replay.json` | `enumerate_cluster`, `dedupe_by_mint`, `ClusterMember`, `ClusterRoster`, endpoint constants `DEX_SEARCH_URL`, `GECKO_SEARCH_URL` |
| Syndication enrichment | `playground/tests/catalyst_search_lib.py` | `twitter_probe.json`, `incident_replay.json` | `fetch_tweet_syndication`, `TweetEvidence`, `SYNDICATION_URL` |
| Forensic thresholds / returns | `playground/tests/catalyst_incident_replay.py` | `incident_replay.json`, `threshold_calibration.json` | `cluster_timeline`, `returns_decay`, incident constants block at module top |
| Latency model | `playground/tests/catalyst_latency_audit.py` | `latency_audit.json` | `discovery_to_delivery_proxy`, `returns_lost_model`, `enqueue_to_deliver` |
| Outbound query shapes | `playground/tests/catalyst_twitter_probe.py` | `twitter_probe.json` | `render_outbound_plans` (uses production `build_twitter_search_query_plans`) |
| Alert shape | `playground/tests/catalyst_alert_format_spike.py` | `alert_sample.json` | `CatalystClusterAlert`, `render_telegram` field contract |
| Gecko historical OHLC (backfill only) | `playground/tests/catalyst_incident_replay.py` | `incident_replay.json` → `returns` | spike constants + replay helpers; live path uses ScopeDex WS `priceChange` + `geckoterminal/client.py` |

Promotion rule: copy spike logic into `src/degenscope_v2/` only after adapting to production config, lifecycle ownership, structlog, strict typing, and `PersistenceStore` boundaries per `AGENTS.md`. Do not import `playground/tests` from production code.

## Behavior Contract

Implement in dependency order below. Each item must cite live code paths during verification before coding.

### 1. OG / reactivated-old-token lane reachability (`impl-og-lane`)

**Current Behavior:** `_ensure_pair_details_launchpad_origin` in `scopedex/worker.py` fail-closes unscoped launchpad-gainers presets (e.g. `solana_launchpad_gainers_m5`) with `missing_pair_details_launchpad_origin` when pair-details enrichment lacks launchpadIds proof. Both **cache-hit** and **HTTP enrich** paths return `origin_skip` terminal skip **before** lineage, venue gate, and `_record_enrichment`. Incident day: **2,077** such drops.

**Existing OG path (not the fix by itself):** `_maybe_queue_og_pump` → `evaluate_og_pump_gate` → `trigger_og_pump` / `SCOPE_OG_ALERT` **already exists**, but only runs from `_record_enrichment` when `primary_alert_gate` fails with reason **`primary_gate_stale_pair`** (pair older than `max_pair_age_hours`). Origin-missing candidates never reach this branch. Gordo OG and leading copycat both died at origin gate (`Resources/audits/gordo.md` PART 1–2).

**Second blocker after origin bypass:** `solana_launchpad_gainers_m5` uses `lineage_gate: launchpad_member`. Reactivated Raydium/graduated OG pairs can still NO_OP at `_apply_lineage_gate` with `non_launchpad_lineage` even when origin proof is absent (GORDO-MISS-07).

**Required Behavior:** When `lineage_origin.block_when_pair_details_launchpad_missing` would NO_OP an `argus_gainers`-role candidate, optionally continue into OG/traditional-venue materiality if a new reversible flag (for example `lineage_origin.route_missing_origin_to_og_lane`) is true:

1. Do **not** return terminal `origin_skip`; record trace reason `origin_routed_to_og_lane` (or equivalent).
2. For origin-routed candidates on `launchpad_member` presets, **bypass or relax** `launchpad_member` lineage gate (OG/traditional-venue path only).
3. Invoke `_maybe_queue_og_pump` (or equivalent) when OG materiality passes — **not** only via `primary_gate_stale_pair` indirection.
4. OG candidates must still pass `og_pump_gate` thresholds in `config/config.yaml` and `evaluate_og_pump_gate` in `argus_ravn_response.py`.
5. Keep strict origin blocking unchanged for `launchpad_discovery` role.
6. Record explicit decision traces distinguishing origin-skip vs OG-route vs lineage-bypass vs OG-gate-fail.

**Input/Output Contract:** Input is `ScopeDexEnrichTarget` with role `argus_gainers`, `MarketSnapshot` after pair-details attempt; output is proceed to OG materiality path with reason codes, or preserved NO_OP when flag false or OG gate fails.

**Integration points:** `scopedex/worker.py` enrich cache-hit (~L2643) and HTTP enrich (~L2787) paths where `origin_skip` returns today; `_apply_lineage_gate`; `_maybe_queue_og_pump`; `evaluate_og_pump_gate`; `plan_argus_ravn_social_market_response`; `upsert_alert_tracking_token`; `alert_router` `SCOPE_OG_*` triggers; optional parallel `register_copycat_for_cluster_tracking` per `11g` (must not suppress OG alert).

**Pattern reference:** `08a` explicit skip vs proceed decision traces; incident-day `trigger_og_pump` (2 fires); `03a` OG/copycat ranking in Argus planner; `10e` primary vs OG gate split.

**Spike evidence:** GORDO-MISS-01, GORDO-MISS-02, GORDO-MISS-07; `incident_replay.json`; `Resources/audits/gordo.md` PART 1 (OG would have passed configured `og_pump_gate` m5/age thresholds).

---

### 2. Cross-source catalyst-cluster detection (`impl-catalyst-cluster-alert` detection half)

**Current Behavior:** ScopeDex and GeckoTerminal aux operate independently. Gecko aux writes `geckoterminal_observed` traces only. Public search capability exists only in playground spikes. No rolling cluster registry connects same-ticker launches within a 5-minute window across sources.

**Required Behavior:** Introduce a production cluster evaluator that registers cluster members from: (a) ScopeDex gainers/OG hits, (b) GeckoTerminal aux new-pool observations with matching normalized ticker/name stem, (c) public DexScreener + GeckoTerminal search enumeration triggered on cluster suspicion (not on every candidate tick). Normalize ticker/name stems case-insensitively; dedupe by mint with earliest `pair_created_at` per mint. Maintain rolling 5-minute window counters per stem.

**Primary early fire condition (spike-calibrated):** ≥ **2** distinct new launchpad-origin tokens (launchlab/raydium/meteora/pumpswap as applicable on Solana) with matching stem within rolling 5 minutes. Optional corroboration: at least one member shows ≥ **~40%** intra-5m move OR OG member passes `og_pump_gate` m5 threshold — do **not** require ≥100%/5m as primary gate.

**CONFIRM escalation tier:** ≥ **5** tokens in window and/or stronger longer-horizon gain — align with `08d` meta Confirm philosophy without replacing `08d` runner-linked contract; catalyst-cluster Confirm is a **sibling** alert class with its own trigger name and budgets.

**OG selection within cluster:** Among same-stem tokens, OG = oldest token that is **also moving now** (pair age plus live m5/h1 from ScopeDex snapshot or search API priceChange), not merely oldest created_at in search results (spike GORDO-SEARCH-02).

**Input/Output Contract:** Input is normalized observation events with mint, pair, symbol, name, dex_id, created_at, m5/h1, source_family; output is cluster state machine transitions (`forming`, `early_fired`, `confirm_fired`, `cooldown`) with stable cluster_key and member roster.

**Integration points:** `geckoterminal/runtime.py` post-observe hook; ScopeDex worker post-materiality hook; new bounded persistence or in-memory store with TTL aligned to cluster window (prefer explicit `PersistenceStore` methods / new tables over ad hoc SQLite connections); reuse `copycat_meta` budget caps pattern where volume must be bounded; optional `register_copycat_for_cluster_tracking` on cluster fire (parallel to alert, per `11g`).

**Pattern reference:** `copycat_meta_worker.py` / `copycat_meta_cluster.py` cluster registry and budgets; `narrative/clusterer.py` stem normalization (verify before reuse — may need production caller wiring, not silent import).

**Spike evidence:** GORDO-MISS-03, GORDO-MISS-04, GORDO-MISS-05, GORDO-SEARCH-01, GORDO-SEARCH-02; `catalyst_search_lib.py`; `threshold_calibration.json`.

---

### 3. Catalyst-cluster Telegram alert (`impl-catalyst-cluster-alert` delivery half)

**Current Behavior:** No Telegram alert type combines cluster roster + social catalyst evidence. Argus light alerts may mention “Social correlation attached” without tweet bullets or engagement totals.

**Required Behavior:** When cluster early fire condition passes **and** Twitter corroboration gate passes (see items 4–5), enqueue a distinct alert trigger (new constant e.g. `SCOPE_CATALYST_CLUSTER_ALERT` / sibling analyzer trigger — **not** reuse of generic `SCOPE_ALERT` without differentiation) delivering a trader-readable message containing at minimum: ticker stem; minutes since catalyst anchor; cluster launch count in 5m window; **total engagement** score; up to N bullet lines for top tweets (author handle, verified badge, favorite/reply or conversation counts, truncated text); quoted-tweet author/text when present; OG line (age, mcap, m5, link); up to M new copycat lines (symbol, dex, launch time, mcap, DexScreener link); explicit speed note that upside decays rapidly (optional one-line context, not f-string log noise).

**Twitter corroboration gate (configurable):** Pass when **any** of: (a) known catalyst tweet id enriched via syndication or inbound webhook with engagement ≥ `catalyst_cluster.min_anchor_engagement` (spike default **77** total for Gordo anchor); (b) allowlisted outbound search returns ≥ **1** tweet with composite engagement ≥ floor; (c) ≥ **K** distinct tweets in rolling window (spike investigate K=2). Market cluster materiality must pass **before** corroboration is evaluated. Syndication-only anchor is sufficient when tweet id is known from inbound evidence or operator-configured watchlist — inbound monitor coverage of catalyst author is **not** required (GORDO-TW-01).

**Degraded mode:** If market cluster fires but Twitter corroboration fails (search disabled, upstream outage), emit structured `catalyst_cluster_corroboration_missing` trace and **do not** enqueue Telegram under default config; optional `catalyst_cluster.allow_market_only_fire` flag for staging only.

**Input/Output Contract:** Input is cluster roster + ranked tweet evidence list + timing metadata; output is `alert_queued` row and formatted Telegram payload via existing formatter/router seams.

**Integration points:** `alerting/message_formatter.py`; `alert_router.py`; `argus_ravn_response.py` only if extending view models is cleaner than parallel formatter — verify which path `08b` uses for SCOPE_OG_ALERT and follow that pattern.

**Pattern reference:** `08b` Scope alert delivery; `08d` meta-cluster Telegram formatter richness (copyable CAs, external links); spike `alert_sample.json` field list.

**Spike evidence:** GORDO-MISS-06; `catalyst_alert_format_spike.py` → `alert_sample.json`.

---

### 4. Close the social evidence loop (`impl-close-social-loop`)

**Current Behavior:** Inbound webhook evidence and outbound `social_search_result` rows are persisted; `launchpad_correlation.py` is not called from production `src/`; Argus planner does not read search results back into alert scoring; engagement metrics stored in adapter are not used for priority.

**Required Behavior:** Implement a bounded **consumer** that, for catalyst-cluster candidates, assembles social evidence from: persisted inbound `new_launchpad_tweet` / normalized ScopeSocial evidence when ticker/CA overlaps cluster stem; outbound `social_search_result` evidence when allowlisted searches complete; syndication enrichment for known tweet ids. Score tweets by composite engagement (prefer TwitterFetcher search fields: favorite, reply, retweet, quote, views when available; syndication favorite + conversation when only id known). Attach ranked evidence to cluster alert payload and decision traces. Do not assert causality solely from lexical overlap — require cluster market materiality gate to have already passed.

**Syndication client:** Add production client for `cdn.syndication.twimg.com/tweet-result?id={id}&token=0` with typed boundary model distinct from TwitterFetcher `SocialDataTweet`. Support optional re-poll for velocity (conversation_count delta over short interval) for tweets already surfaced — rate-limit locally.

**Input/Output Contract:** Input is cluster_key, optional anchor tweet id, search evidence ids; output is ranked `TweetEvidence`-like domain objects consumed by alert formatter and trace writer.

**Integration points:** `persistence/store.py` evidence reads; new or extended service under `social/`; wire into cluster evaluator before alert enqueue.

**Pattern reference:** `twitterfetcher_adapter.py` engagement extraction; `03a` enrichment display requirements; `Tweet-event checks.md` closed-loop diagram (market → search → scoring → alert). Prefer **one** consumer service — wire or supersede `launchpad_correlation.py`; do not leave both uncalled.

**Spike evidence:** GORDO-TW-01, GORDO-TW-02, GORDO-TW-05; `fetch_tweet_syndication`; `External_Projects_to_Reference/Twitter-Fetcher/python-Data_layer/` syndication docs/scripts (read-only).

---

### 5. Event-gated outbound search (`impl-outbound-search-gating`)

**Current Behavior:** When `scopesocial_search_enabled` and `twitterfetcher.search.enabled` are true, webhooks and market workers enqueue multiple query families per subject; worker concurrency is low; prior soak showed queue backlog and zero-result noise. Config currently has search disabled after review.

**Required Behavior:** Introduce explicit **outbound search allowlist** by trigger class. Only enqueue TwitterFetcher search when: (1) ScopeDex `trigger_og_pump` or `trigger_primary_alert` fires for a confirmed mover; (2) catalyst-cluster evaluator reaches early-fire state (one coalesced search per cluster_key, not per member). Do **not** enqueue on: raw launchpad webhook receipt alone; every ScopeDex material tick; every pump attention candidate.

**Query precision fixes in `twitter_search.py`:** For `ticker_cashtag` family, stop emitting noisy bare-word OR for common-language tickers; emit `$SYMBOL min_faves:{N}` (configurable N, spike default investigate 5) plus keep CA `exact_address` plan. Verify `$` prefix remains in alias bundles where appropriate. Coalesce duplicate query plans per cluster.

**Dual gate preservation:** Respect both `scopesocial_search_enabled` and `twitterfetcher.search.enabled` in `web/main.py` worker startup; allowlist logic applies at enqueue sites in `scopedex/worker.py`, `pumpfun/worker.py`, and `web/routes/twitterfetcher.py` — verify each enqueue path live before editing.

**Input/Output Contract:** Input is trigger class + subject + time window; output is zero or one durable `social_search_requests` row with bounded query plan set.

**Pattern reference:** `twitter_search_worker.py` durable request lifecycle; `ProviderBudget` / search worker rate-limit deferral; `Tweet-event checks.md` tiering recommendation.

**Spike evidence:** GORDO-TW-03, GORDO-TW-04, GORDO-ARCH-01; live search probe; `twitter_probe.json` outbound plan listing.

---

### 6. Sub-60s fast-path and latency instrumentation (`impl-cross-source-fastpath`)

**Current Behavior:** Hot paths await pair-details enrichment, lineage classification, and analyzer scheduling; pump attention alerts average minutes to Telegram; discovery-anchored latency not recorded; `pump_direct` decision traces may lack subject keys (verify live).

**Required Behavior:** For catalyst-cluster and OG-route alerts, define a **fast path** that enqueues Telegram-bound alert payload once minimum safe fields are available (identity, mcap/m5, cluster roster summary, top tweet bullets) without waiting for heavy analyzer completion unless configured. Parallelize or defer non-blocking enrich steps that do not affect catalyst alert eligibility.

**Latency instrumentation:** Extend `latency_samples` writes so catalyst-class and OG-route workflows populate `source_received_at` (discovery or first material trace timestamp) through `alert_enqueued_at` and `alert_delivered_at`. Use existing `alert_router.py` delivery hook and ScopeDex/Pump discovery timestamps (`tokens.detected_at` or first `source_decision_traces.observed_at` — verify best anchor per route). Emit structured stage timings consistent with existing `_observe_stage_latency` in `scopedex/worker.py`.

**Input/Output Contract:** Input is workflow_instance_key, subject_ref, stage timestamps; output is durable `latency_samples` row queryable for p50/p90 under-60s percentage by trigger.

**Pattern reference:** `analysis/coverage_latency_benchmark.py` latency_samples query shape; `alert_router.py` existing `alert_delivered_at` write; scopedex stage latency metrics.

**Spike evidence:** GORDO-LAT-01, GORDO-LAT-02, GORDO-LAT-03, GORDO-MISS-06; `latency_audit.json`.

---

### 7. Configuration, safety, and discrepancy logging (`impl-verify` config slice)

**Required Behavior:** Add typed config under `core/config.py` and `config/config.yaml` for: `route_missing_origin_to_og_lane`; catalyst-cluster thresholds (window minutes, min count, optional gain floor, confirm tier counts); search allowlist enablement; `min_faves` default for cashtag queries; syndication re-poll cooldown; fast-path toggles; Twitter corroboration floors (`min_anchor_engagement`, `min_search_tweet_engagement`, `min_tweets_in_window`, `allow_market_only_fire` default false). Defaults must reflect spike-calibrated values documented in Investigation Findings Matrix unless verification proves different live preset behavior.

**Delivery budgets:** Add `argus_delivery.budgets` rows for the new catalyst-cluster trigger (and analyzer sibling if used), following existing `SCOPE_OG_ALERT` / `SCOPE_ALERT` pattern in `config/config.yaml` — catalyst-cluster must not inherit unbounded fan-out.

**Discrepancy log:** Add entry to `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` explaining `missing_pair_details_launchpad_origin` NO_OP vs OG-route behavior change, config flag, lineage-bypass scope, and rollback path.

**Pattern reference:** Existing `scopedex.lineage_origin` and `og_pump_gate` blocks in `config/config.yaml`; Pydantic v2 config patterns in `core/config.py`.

---

## Acceptance Criteria

- With `route_missing_origin_to_og_lane: true`, a synthetic or replayed origin-missing Raydium OG candidate matching `og_pump_gate` reaches `trigger_og_pump` decision trace and SCOPE_OG alert enqueue path in focused tests (no silent NO_OP at origin gate **or** `non_launchpad_lineage` gate)
- Catalyst-cluster evaluator fires early tier on fixture derived from `incident_replay.json` cluster timeline (≥2 launches within 5m) without requiring ≥100%/5m on the eventual top winner alone
- Public search enumerator returns deduped cluster roster using production service/module (not playground import), with sub-second typical latency on Solana ticker query in bounded test or recorded spike replay
- Outbound search enqueue respects allowlist: OG/primary and cluster early-fire enqueue; raw webhook and bulk material ticks do not enqueue under default config
- `ticker_cashtag` plans no longer emit bare `$TICKER OR TICKER` without engagement floor for configured common-language tickers (verify against Gordo probe case)
- Catalyst-cluster Telegram formatter output matches required fields in `alert_sample.json` contract (snapshot test); spike OG mint in `alert_sample.json` is a **known false positive** — production OG scorer must match GORDO-SEARCH-02 movement filter
- Twitter corroboration gate: fixture with syndication anchor engagement ≥ floor enqueues alert; fixture with cluster fire but zero corroboration does **not** enqueue under default config
- Social evidence consumer reads at least one persisted evidence type and affects tweet ranking in alert payload (focused test with fixture evidence rows)
- Discovery-anchored latency sample row written for catalyst/OG test workflow with non-null `source_received_at` and `alert_delivered_at`
- No regression: `launchpad_discovery` strict origin blocking unchanged in tests
- Source gates: `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/` pass
- Requirement traceability checklist and final verification summary in task completion chat per `AGENTS.md`

## Verification Plan

- Focused pytest modules for: OG origin-route, cluster window counting, OG scorer movement filter, search allowlist enqueue, query plan rendering, syndication client parse, formatter snapshot, latency sample write, social evidence ranking
- Optional replay harness in `playground/tests/` may wrap production modules but must not be imported by `src/`
- Re-run `playground/tests/catalyst_incident_replay.py` only to compare post-implementation decision trace counters in dev/staging DB — not mandatory for unit sign-off
- Mandatory gates: `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`
- Targeted tests first; full suite not required unless changes touch shared contracts

Forensic narrative sections (failure taxonomy, policy decisions, operator message samples, latency under-60s report) belong in **task completion chat**, not markdown under `playground/out/`. Optional machine-readable JSON fixtures under `playground/out/gordo_catalyst_implementation/` only if automation requires files.

## Deliverables

- Production modules/services for cluster detection, social evidence consumption, syndication client, search allowlist, OG-route wiring, formatter trigger, latency instrumentation
- Config schema + `config/config.yaml` defaults documented in `03_discrepancy_log.md` entry
- Focused tests under `tests/`
- Discrepancy-log entry in `Resources/prompts/modern_degenscope_prompt_pack/03_discrepancy_log.md` for origin-gate behavior change
- Requirement traceability table mapping each GORDO-* finding id to implementation and test proof
- Sibling scan note for downstream prompts: bonk.fun pump listener gap remains out of scope here (Gecko + search lane is the chosen compensating design)

## Blocking Conditions

- Cannot verify `scopedex/worker.py` enrich return paths for both cache-hit and HTTP enrich before implementing OG-route — must read whole enrich flow
- Cannot implement origin-route without explicit `launchpad_member` bypass design for GORDO-MISS-07 — both gates must be addressed in same change set
- Cannot verify dual search enable gates in `web/main.py` vs enqueue sites — must document exact flag matrix before enabling search in config
- If production wiring requires reusing `narrative_clusters` tables, spike reuse gate must pass or use new bounded tables (`08d` precedent)
- If TwitterFetcher search returns zero for CA-exact probe in implementer environment, stop and report upstream outage before enabling allowlist in production config
- Do not enable trading execution paths; Tier-2 external-action only

## Traceability Map

| Finding id | Stop condition |
|---|---|
| GORDO-MISS-01 | OG-route test: origin-missing OG candidate reaches OG alert enqueue |
| GORDO-MISS-07 | Lineage-bypass test: `launchpad_member` preset does not NO_OP origin-routed Raydium OG |
| GORDO-MISS-02 | Metrics/trace reason code distinguishes OG-route from NO_OP; config flag defaults false for safe rollout |
| GORDO-MISS-03 | Cluster evaluator ingests Gecko aux + search members; alert roster lists cross-source copycats |
| GORDO-MISS-04 | Early fire at ≥2/5m on replay fixture (~1.2m equivalent) |
| GORDO-MISS-05 | Top winner path not blocked by ≥100%/5m-only gate in tests |
| GORDO-MISS-06 | Formatter includes speed/decay context; latency sample supports under-60s measurement |
| GORDO-LAT-01 | No duplicate work on alert_router delivery path |
| GORDO-LAT-02 | Fast-path test shows reduced analyzer blocking for catalyst alert |
| GORDO-LAT-03 | `latency_samples.source_received_at` populated in test |
| GORDO-SEARCH-01 | Production enumerator uses public endpoints documented in `gordo.md` PART 3 |
| GORDO-SEARCH-02 | OG scorer excludes stale non-moving oldest token in fixture |
| GORDO-TW-01 | Alert surfaces tweet bullets + engagement without requiring monitored author |
| GORDO-TW-02 | Consumer reads persisted social evidence into alert ranking |
| GORDO-TW-03 | Allowlisted search enqueue returns hits for CA-exact probe in staging |
| GORDO-TW-04 | Cashtag query plan includes min_faves; Spanish noise case documented |
| GORDO-TW-05 | Syndication client typed separately from TwitterFetcher models |
| GORDO-TW-06 | Cross-venue discovery documented as search-lane compensating design |
| GORDO-ARCH-01 | Webhook path does not fan-out search under default config |

## Recommended Implementation Order

1. Config flags + OG-route wiring + decision traces (unblocks OG miss immediately)
2. Public cluster enumerator service promoted from spike lib (foundation for detection)
3. Cluster evaluator + persistence + budgets (detection without Twitter)
4. Social evidence consumer + syndication client (corroboration)
5. Search allowlist + query precision fixes (enable only after consumer exists)
6. Catalyst-cluster alert formatter + router trigger
7. Fast-path + latency instrumentation
8. Tests, discrepancy log, gates, traceability summary

Do not enable `scopesocial_search_enabled` / `search.enabled` in production config until items 4–5 are complete and staging probe confirms CA-exact hits.

## Mandatory Claim Verification Gate

**Before writing production code, the implementer must independently verify every architectural claim in this prompt against the live codebase and spike artifacts.** Do not trust this document blindly.

Required verification checklist:

1. Read `scopedex/worker.py` enrich paths (cache-hit ~L2628 and HTTP ~L2787) and confirm where `origin_skip` returns terminal skip today; confirm `target.role` for `solana_launchpad_gainers_m5` is `argus_gainers`; confirm `_maybe_queue_og_pump` is only reached from `_record_enrichment` on `primary_gate_stale_pair` today; confirm `_apply_lineage_gate` can block after origin bypass (GORDO-MISS-07).
2. Read `config/config.yaml` and `core/config.py` for exact `lineage_origin` and `og_pump_gate` field names; confirm no pre-existing `route_missing_origin_to_og_lane` or catalyst-cluster config unless already merged on branch.
3. Read `argus_ravn_response.py` OG evaluation and light alert construction; confirm whether tweet evidence ids can be attached to view models or formatter must be extended separately.
4. Read `twitter_search.py` and enumerate current query families emitted for a Gordo-like subject; confirm bare `$TICKER OR TICKER` behavior matches GORDO-TW-04 before changing.
5. Read `web/main.py`, `web/routes/twitterfetcher.py`, `scopedex/worker.py`, and `pumpfun/worker.py` for every `upsert_social_search_request` / `_enqueue_search_from_bundle` call site; document which will remain after allowlist implementation.
6. Read `geckoterminal/runtime.py` and confirm observation hook point for cluster registration without breaking observe-only aux contract for non-cluster tokens.
7. Read `copycat_meta_worker.py` budget and cooldown patterns before adding catalyst-cluster caps.
8. Read `alert_router.py` and `persistence/models.py` for `latency_samples` write API; confirm fields available and whether `pump_direct` traces lack subject keys (grep live).
9. Read `launchpad_correlation.py` and confirm whether to wire it or supersede with new consumer — do not leave duplicate correlation paths.
10. Read `Resources/prompts/production_integrity_remediation/11_alert_decoupling_and_true_copycat_overview.md` and related `11*` prompts; do not reintroduce age-only Telegram suppress gates superseded by owner rules.
11. Load `playground/out/gordo_incident/*.json` and confirm spike numbers still match expectations on the implementer checkout (DB paths may differ; constants in replay scripts are authoritative for Gordo incident).
12. Run one staging CA-exact TwitterFetcher search probe before enabling allowlist in config; if zero hits, flag as upstream blocker rather than shipping noisy cashtag-only search.
13. Read `config/config.yaml` `argus_delivery.budgets` and plan new catalyst-cluster trigger budget rows before adding enqueue sites.
14. Confirm `threshold_calibration.json` `recommendation.gain_filter` (≥100%) is stale vs `member_early_gains` and this prompt’s ~40% optional gate.

**If any module name, function signature, config key, table name, trigger constant, or behavioral relationship in this prompt does not match live code, stop and report the discrepancy to the owner before proceeding.** Prefer recording discrepancies in `03_discrepancy_log.md` and the task completion traceability summary over silent “best guess” implementation.

**Style and safety:** Follow `AGENTS.md` / `CLAUDE.md` — package imports `degenscope_v2.*`, strict mypy, structlog event names, `PersistenceStore` ownership, no secrets in logs, no second SQLite connection owners, optional Redis fail-open only where documented.
