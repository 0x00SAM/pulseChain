# 08 — Alerting and Catalyst / Copycat Meta

## Alerting — `alerting/` module list

```
alert_family_counters.py, alert_router.py, analyzer_materiality.py, argus_delivery.py,
exit_guidance.py, forensics.py, known_entity_enrichment.py, message_formatter.py,
operator_format.py, product_labels.py, pump_alert_models.py, scope_models.py,
telegram_client.py, venue_links.py, worker.py
```

## Product labels — `alerting/product_labels.py`

Closed taxonomy, no new free-form:

```
young_launchpad, scopedex_gainer, scopedex_update, pump_attention,
pump_direct_launch, true_copycat, og_runner_related, neutral
```

`resolve_product_label(rank_label, source_family, reason_codes)`:
- copycat requires `rank_label == copycat` OR `true_copycat_eligible` in reason_codes — age alone never qualifies.
- `runner_related` requires `og_runner_related` evidence.
- pump cases from `SourceFamily.PUMP_PLATFORM_API | PUMP_DIRECT`.
- `scopedex_update` for requalification `is_operator_telegram_requal()` boost|market.
- else `scopedex_gainer` vs `young_launchpad` based on `og_age_too_young`.

`GainerExitAlertViewModel` take_profit|stop_loss, `CopycatMetaClusterAlertViewModel`, etc.

## Scope models — `alerting/scope_models.py`

```python
ScopeAlertViewModel: mint, chain_id, symbol/name, headline, summary, product_label, report_ref short hash sar1, trigger, relation_class, evidence_ids, freshness, support known_entities (links, market data), evidence_lines, actions
ScopeAnalyzerReport: heavy update with NarrativeClusterPresentation, competing clusters, extended evidence, wallet intel, risk summary
```

## Argus delivery — `alerting/argus_delivery.py`

```python
ArgusBudgetKey: platform|chain|route_family|trigger, bucket_key string
def resolve_argus_budget(store, budget_config, platform, chain_id, route_family, trigger, legacy_cap, route_platform): ProviderBudgetDecision
def log_argus_enqueue_suppressed(platform, chain_id, reason budget_exhausted, trigger, route_family, queued_in_window, cap, window)
```

Most specific rule wins (non-* count), counts `count_alert_queued_since()` per LOWER filter within window, `allowed bool + suppressed_reason`.

`analyzer_materiality.py::analyzer_adds_material_sections()` diff gate before analyzer delivery — section keys headline_summary, product_label, market_score, market_evidence, analysis_findings, rendered_lines, competing_clusters, extended_evidence, social_evidence, wallet_intel, risk_summary. Prevents duplicate analyzer when primary already covers.

## Event Intelligence social alerts (sole product owner)

After prompts 20/21 cutover, product Telegram social alerts enqueue only through
`IntelligenceAlertEnqueue` with `alert_family_modes` all `live`:

| Family | Header |
| --- | --- |
| `SOCIAL_CATALYST_EARLY` | Early social catalyst |
| `SOCIAL_MOVE_CONFIRMED` | Move confirmed |
| `NARRATIVE_EMERGENCE` | Narrative heating up |
| `HIGH_ALPHA_AUTHOR_SIGNAL` | High-alpha author call |
| `SOCIAL_RISK_WARNING` | Token risk warning |

Route family: `event_intelligence`. Movement product path: ScopeDex/Pump →
`MarketBridgeService` (not substrate F3/reverse). No production
`evaluation_mode` / dual-delivery comparison gate.

**Historical only:** `SCOPE_SOCIAL_CA_EXACT_ALERT`,
`SCOPE_SOCIAL_CASHTAG_LIVE_PAIR_ALERT`, `SCOPE_SOCIAL_ARMED_WATCH_ALERT`,
`SCOPE_SOCIAL_REVERSE_STEM_ALERT` formatters/router branches remain for old
`social_substrate_alert` queue/DB payloads — producers deleted.

## Social Groq gates — EI InterpretationPipeline

Role A and Role B remain live for EI (`groq_role_gates.py`):

- **Role A** pre-pair tweet gate (fail-closed before provider lookup when enabled).
- **Role B** movement homonym disambiguation (`include_evidence_fields=False`).

Both use `groq_role_model` / EI stage budgets and persist compact Role A/B rows
in `groq_evaluations`. The v1 market-intelligence classifier, shadow evaluator,
leading-indicator lane, Role C1, and legacy F1–F4 Telegram producers are deleted.

Chain identity remains present on movement anchors and alert payloads. Argus
budgets are keyed by `platform|chain_id|route_family|trigger|window`, with the
most-specific rule winning.

## Alert router — `alerting/alert_router.py`

```python
async def process_alert_queued_event(event) -> AlertResult

def _ensure_scope_alert_identity(payload) -> (chain_id, mint TokenIdentity)
  # parses nested paths chain_id, mint, strips accidental v1|chain|... keys, upserts alert_tracking_token

def compute_message_hash(mint|trigger|normalized_text) SHA256 idempotency

def check_duplicate_alert(trigger composite TRADE_DECISION:BUY/SELL, mint, window 15m scope_duplicate_window_minutes>=1)

async def _send_to_destinations(destinations, formatted)  # concurrent gather per-destination delay, retry 3 backoff 2 TokenBucketLimiter
async def _persist_alert_result() inserts AlertSent
```

Branches:
- SCOPE_ALERT vs ANALYZER: loads `ScopeAlertViewModel`/`ScopeAnalyzerReport`, merges lineage context, message `format_scope_alert_message()` etc, keyboard `create_scope_alert_keyboard()` trade action buttons, latency sample `manual_alert_delivery` coverage healthy/degraded/unknown, appends `alert_sent` or `alert_failed` event, `scope_report_delivery`.
- EI social families (`SOCIAL_CATALYST_EARLY` / `SOCIAL_MOVE_CONFIRMED` /
  `NARRATIVE_EMERGENCE` / `HIGH_ALPHA_AUTHOR_SIGNAL` / `SOCIAL_RISK_WARNING`)
  via `IntelligenceAlertEnqueue`.
- Gainer exit, historical `social_substrate_alert` / `SCOPE_SOCIAL_*` formatters,
  catalyst cluster (`SCOPE_CATALYST_CLUSTER_ALERT`), copycat meta cluster, pump
  attention, fee claim.
- Bags **`SOCIAL_LEAD_SIGNAL`** (formatter “Social Lead”): produced by
  `ScoringResolver` after Twitter **profile** enrichment — not an EI tweet
  family and not outbound search. Preserve this branch when editing
  social/TwitterFetcher surfaces; see `09-bags-pumpfun-geckoterminal.md`.
- Skip via `_skipped_result()` metric `alert_worker_events_delegated_total`.

## Alert worker — `alerting/worker.py`

Polls 4 consumers: `alert_queued` normal, execution critical `TRADE_DECISION`, `fee_claimed`, `trade_failed`. Two cursors for `alert_queued` — priority lane advances past critical triggers delegated.

```python
async def run()
  batch limit 10, claim_event() exclusive, router.process_alert_queued_event(), complete/fail retry 3 dead letter
  metrics: pending count, oldest_unprocessed_event_age_seconds, cursor_lag_seconds, backlog health log timer
```

## Catalyst clusters — `catalyst/`

### Enumerator `catalyst/cluster_enumerator.py`

```python
def enumerate_cluster(client, query, network=solana) -> list[ClusterMember]
  # DexScreener GET /latest/dex/search/?q={q} + optional GeckoTerminal /api/v2/search/pools
  # parse ClusterMember mint,symbol,name,chain,dex,pair_address,created_at,mcap,liquidity,price_change_m5/h1,volume_m5_usd (+ h1/h6/h24), txns buys/sells; volume_buy/sell_* after pairs-search enrich

def dedupe_by_mint() keeps earliest creation

ClusterMember: mint,symbol,name,chain_id,dex_id,pair_address,created_at,market_cap_usd,liquidity_usd,price_change_m5/h1,volume_*_usd, volume_buy/sell_*_usd (pairs-search), txns buys/sells, buyers/sellers makers when enriched
```

Models `catalyst/models.py`: `CatalystClusterTier forming|early_fired|confirm_fired|cooldown`, `ClusterRoster`, `TweetEvidence`, `CatalystClusterState`, view models Telegram.

Buy USD primary path: `scopedex/pairs_search.py` (v8 pairs-search). See
`Resources/prompts/modern_degenscope_prompt_pack/volumeBuy_path_spike_artifact_reference.md`.
Txn-share estimate is fail-open degradation only.
### Evaluator `catalyst/cluster_evaluator.py`

```python
class CatalystClusterEvaluator:
  registry CatalystClusterRegistry(window_minutes 5m)
  register_observation(chain, stem, mint, observed_at, anchor_tweet_id) tracks member_mints set
    early when >=early_min (2) confirm when >=confirm_min (5) — sibling to 08d not replacement
```

Flow:
1. Enumerate cluster via DexScreener+Gecko
2. Filter mint suffix `filter_cluster_members_by_mint_suffix()` (recent) — critical after `3eacedc`, required before corroboration for BSC fourmeme `0x..4444$`
3. Collect tweets from `load_working_set_evidence()` plus optional syndication
   hydration of a known anchor tweet.
4. `passes_corroboration_gate()` uses
   `min_corroboration_tweet_engagement` and the configured minimum tweet count.
5. If evidence is insufficient and market-only fire is disallowed, pend until
   `corroboration_pending_ttl_seconds`; periodic rechecks read the same local
   evidence sources.
6. Finalize: `select_og_member(min_movement)` — OG = oldest among tokens
   **moving now** (age + m5/h1), not same-ticker oldest.
7. Build `CatalystClusterAlertViewModel`.
8. Budget check `resolve_argus_budget()` + suffix
   `mint_suffix_reject_reason()` + `alert_queued`
   `SCOPE_CATALYST_CLUSTER_ALERT` → trace + latency sample.

Public endpoints (no Cloudflare prefetch per Gordo): DexScreener `api.dexscreener.com/latest/dex/search/?q=`, GeckoTerminal `api.geckoterminal.com/api/v2/search/pools?query=&network=`, syndication CDN auth-free.

Threshold calibration discipline (Gordo): early ≥2 similar-ticker in rolling 5m (~1.2m after catalyst tweet), optional gain ~40% intra-5m or OG ≥20% m5 (not ≥100%), CONFIRM ≥5 stronger horizon.

**Catalyst + social interaction:** Catalyst provides market structure. Local
working-set evidence and an optional known CDN anchor provide corroboration; no
outbound search or AI Role C1 participates.

## Copycat meta — `scopedex/copycat_meta_cluster.py`

Theme normalization via narrative term, noise list chain/route tokens, suffix strip `inu|coin|token|ai...`.
`derive_meta_theme_guess()` prefers meta_terms non-noise then symbol then name.
`theme_terms_for_token()` collects stems + raw slugs. `themes_are_related()` shared stem, containment, ≥4 char prefix.
Market quality gate `passes_copycat_market_quality_gate()`: blocked dex `meteoradbc, dbc, moonshot, moonit, boop, believe, launchlab, raydium-launchlab`, mcap floor $500 ceiling $50M, liq floor $1k, ratio mcap/liq ≤500. Runner stricter min mcap $50k liq $10k ratio ≤15.
Early `detect_early_cluster()`: window members within `cluster_window_seconds` 900s, quality filter, group by relatedness union-find `partition_related_members()`, eligible mcap_change ≥ early_member_pct 10% median ≥12% min 4 members.
Confirm `detect_confirm_cluster()` adds runner linkage `evaluate_true_copycat_eligibility()` at least confirm_min 5 pass quality runner key either as member meeting `member_meets_runner_persist_criteria()` change ≥runner_min 500% + runner quality or existing runner snapshot theme related non-expired. Reasons closed `related_below_min|runner_missing|true_copycat_eligible`. Age never qualifies — fix for Gordo prompt 11b true_copycat runner related parallel meta registration 11g.
Exit evaluation `evaluate_exit()`: trailing drawdown 15% time_cap 1800 TP 25% stall 180 breakeven down.

Durable ledger `copycat_meta_alert_clusters`/ `pending_candidates` unique `(candidate_key,chain,route,surfaced_at)` / `signal_outcomes` baseline/peak/last mcap scheduled_horizons [300,900,1800,3600] calibration_interval 3600 horizon replay replay_row_to_member.

Worker `scopedex/copycat_meta_worker.py`: polls `pending` due early/confirm, detects early→confirm→exit, budgets, Telegram via alert router, metrics `copycat_meta_*`.

**Social Market Intelligence linkage:** `narrative_seed` tweets (Virtuals trend, new meta) often precede copycat deployment waves. `market_signal_type=narrative_seed` + `attention_driver=narrative` from social-market-intel gate can seed meta theme before on-chain cluster fires. `copycat` signal type directly informs this lane.

## Requalification — `scopedex/requalification.py`

Policy `RequalificationPolicy` debounce 60s cooldown 180 boost delta 25% rank_move 10 top_bucket 20 require_prior_entry etc.
Signals `_extract_signals()`: profile fingerprint hash excluding volatile keys, boost `extract_boost_counts()`, trend rank nested scan, dex_id `resolve_snapshot_dex_id()`, lineage_status, transport_class, observation_state. Non-evidence texts 403/429.
Material: profile verified/fingerprint, boost active increase or total ≥%, market dex/pair/lineage graduated, trend rank movement ≥threshold or bucket flip. Outcome `material|suppressed|insufficient_evidence|non_evidence|stale`, alert_emit `emit|suppress|cooldown|defer`, signal_kind `profile|boost|trend|market|mixed|none`, score_delta Decimal.

## Lifecycle — `scopedex/candidate_lifecycle.py`

```python
ScopeMemorySnapshot.from_requalification()  # aggregates evidence ids first/last seen/observed monotonic max never backwards, relation_summary, confidence 1 material else 0.75 else 0.25 non-evidence, decay days, capability_state
ScopeLifecycleSnapshot.from_requalification()  # profile→watched, market→quality_escalated, boost→socially_correlated, trend/mixed quality_escalated if delta≥0 else risk_escalated
ScopeReviewDecision.from_requalification()  # alerted|suppressed|shadow|follow_up|updated, delivery_mode edit|reply|none based operator eligibility is_operator_telegram_requal() boost|market, target_report_ref existence, tenure min_minutes_since_entry, ws_baseline_seed suppress
evaluate_scope_boundary() -> (memory,lifecycle,transition,review) one pass
```

## Boost & holders

- `boost_evidence.py`: `build_scopedex_boost_evidence(raw_json)` pair.boosts.active, orders_v1.boosts list max, token_boosts_feed amount/totalAmount. `apply_sticky_boost_evidence()` preserves prior boost when enrich misses.
- `holders.py`: `effective_holder_concentration()`, `parse_pair_details_holders()` DexScreener holders block.

## Known-entity enrichment

`alerting/known_entity_enrichment.py`: enrich alert with wallet labels, twitter profiles, creator identities, prior launches from `persistence` repositories.

`alerting/venue_links.py`: dex links per chain dex_id → url, `product_labels` rendering context.

`alerting/forensics.py`: forensic sink for alert decisions, backlog health.

## Chain scope (live)

Active: all 33 defined ScopeDex presets across Solana, Base, BSC, Ethereum, TON, wildcard, generic h6/h24, and launchpad discovery families. BSC fourmeme suffix `0x..4444$` via `contracts/launchpad_mint_shape.py` `infer_launchpad_from_mint_suffix()` + `filter_cluster_members_by_mint_suffix()`. Wallet intel `eligible_chain_ids: base,bsc,ethereum` deferred `ton`. GeckoTerminal 5 networks `solana,base,bsc,eth,ton`.
