# 05 — ScopeDex Pipeline (Critical Hot Path)

## Models — `scopedex/models.py`

```python
ScopeDexTransportClass: browser_ws | browser_http | fixture
ScopeDexObservationState: ok | no_payload | blocked | error
ScopeDexCandidateKind: mint | pair | pool | search
ScopeDexLane: hot | cold

class ScopeDexDiscoveryObservation(BaseModel extra=forbid):
  preset_id, role, chain_id, source_route, ws_url: str
  observed_at, received_at: datetime tz-aware
  transport_class: ScopeDexTransportClass = browser_ws
  browser_cookie_names, candidate_keys: list[str] dedup preserve order
  state, capability_state: ok/available_observed, data_quality_state complete
  adapter_version scopedex_client@v1, payload dict candidate_launchpad_ids dict, candidate_pair_addresses dict
  source_event_id: str|None
  @property observation_id: stable-24 hash of preset/role/chain/route/observed_at/keys/transport/source_event/adapter
  @property subject_ref: provider_route chain_id|preset|route
  def to_provider_records() -> (RawProviderEvent, NormalizedEvent, EvidenceRecord)

class DexScreenerWsObservation(BaseModel):
  stream_kind boost|profile, chain_id, token_address, ...

class ScopeDexEnrichTarget:
  candidate_kind, lane hot|cold, priority int, route_family, enrich_context_json, ws_baseline_seed, dedupe_key stable hash chain+key+kind+route_family+source_observation_id when dexscreener_ws
```

## Presets — `scopedex/presets.py`

```python
class ScopeDexPreset:
  preset_id, role argus_gainers|launchpad_discovery|trending, chain, refresh_s, enrich_kind token|pair|search, http_route_family, ws_url wss://, ws_page_depth 1..3 requires /pairs/{window}/{page}, lineage_gate none|launchpad_member

ScopeDexPresetRegistry.from_file(path=config/scopedex/presets.yaml): loads YAML, enabled_presets() sorted
parse_scopedex_ws_url_filters(ws_url) -> filters[launchpadIds], minLaunchpadProgress etc
collect_scopedex_ws_filter_values() flattens lists/dicts casefolded
```

The Robinhood presets are pair-enrichment lanes filtered to
`chainIds=robinhood` and `dexIds=uniswap`. The worker re-applies those filters
to each received WS payload before enqueue, then resolves alert delivery to
`route_platform=uniswap` and `route_family=robinhood_uniswap`; this does not
alter Pons events.

## Queue — `scopedex/queue.py`

```python
class ScopeDexCandidateQueue:
  maxsize 512, TTLCache dedupe dedupe_ttl_seconds 60s maxsize*4
  hot, cold PriorityQueue ordered priority+enqueued_at
  put(target) -> bool false duplicate/QueueFull metrics scopedex_queue_enqueue_total, drop_total, depth
  qsize(lane) , join(), get()
```

## Worker — `scopedex/worker.py`

Owns `PersistenceStore`, `ScopeDexConfig`, `ProviderCapabilityRegistry`, `ScopeDexPresetRegistry`, `ScopeDexClient` (HTTP+Browser transport `ScopeDexBrowserTransportBlocked/Unavailable`, `HttpForbiddenError` 403, `RateLimited`, proxy via WARP sidecar `resolved_*_proxy_url()` strip placeholders), `CandidateQueue`, `ForensicSink`, `LaunchpadRegistry` from `config/launchpads`, `RequalificationPolicy`.

### Startup gate `_validate_startup_gate()`

- `config.enabled`
- at least one enabled preset
- `browser_required` must be true for all enabled or `browser_required_disabled:...`
- `provider_registry.route_policy("scopedex", route_family, "deployment")` for `scopedex_ws` + each preset `http_route_family`
- Prefetch browser session `client.prefetch_browser_session_async()` blocks on `BrowserTransportBlocked/Unavailable` → `browser_transport_unavailable:{Type}`.

### Tasks

- Hot lane `hot_lane_worker_count` + cold `cold_lane_worker_count` `_enrich_loop(lane)`
- One `_discover_loop(preset)` per enabled preset.

### Discovery loop per preset

1. `client.discover_preset(preset, browser_session, mint_suffix_filter)` → `ScopeDexDiscoveryObservation`
2. `_record_discovery()` → `to_provider_records()` + forensic_sink `scopedex_discovery` fallback direct persist on backpressure
3. `_enqueue_observation()`:
   - admission limit hot vs cold `hot_lane_admission_limit_per_observation` vs `cold_lane_admission_limit_per_observation`, trim + metric `scopedex_discovery_drop_total reason=admission_cap`
   - priority 0 argus_gainers 1 launchpad_discovery else 2
   - classify each candidate `classify_scopedex_candidate_key(chain, key, preset_enrich_kind)`
   - if mint and suffix filter enabled: `evaluate_mint_suffix_ingress()` with expected launchpad from WS URL; if reject → `scopedex_candidate_skipped reason mint_suffix_mismatch|unrecognized` + `candidate_launchpad_ids` hint map for inferred suffix
   - pair hint: if `candidate_pair_addresses` map entry for mint → kind pair key=pair address route_family `scopedex_http_pair` else kind as classified key same route preset.http
   - build `ScopeDexEnrichTarget` lane from `_preset_lane()` hot if `role in {argus_gainers,launchpad_discovery}` else cold → `queue.put()`
4. Metric `scopedex_discovery_total preset|chain|state|lane`.

### `_handle_enrich_target()` full gate order

**Pre-enrich:**

1. Queue lag `scopedex_enrich_queue_lag_ms` observe
2. `evaluate_scopedex_enrich_candidate(target)` (fail-closed):
   - `wildcard_chain` if `*`
   - `pool_key_not_mint` if kind pool or `is_raydium_pool_address(key)` mint or resolved alert mint
   - `unsupported_chain` / `invalid_address` via `TokenIdentity.from_address`
   - `liquidity_or_quote_token` via `is_liquidity_token(chain, normalized_address)`
3. Mint suffix pre-enrich `mint_suffix_skip_reason_for_target()` lane `scopedex_enrich`, expected launchpad from preset WS → `mint_suffix_mismatch|unrecognized|rejected`

**Cache path:**

4. `_load_cached_snapshot()` → `get_latest_market_snapshot_for_candidate`, freshness `request_reuse_ttl_seconds` → hit metric `scopedex_snapshot_cache_hit_total`
5. If a snapshot is available, the config-driven
   `fresh_high_market_cap_exclusion` skips Argus/RAVN roles when pair age is
   `<= max_pair_age_minutes` and market cap is `> min_market_cap_usd`; unknown
   age or market cap remains on the existing gate path.
6. Force refresh if `dexscreener_events.deprecate_profile_orders_polling==False` and prior entry alert report exists via `get_latest_scope_report_for_subject`
7. If hit and not force_refresh:
   - Pair-details origin proof `_ensure_pair_details_launchpad_origin()` when `_preset_requires_pair_details_launchpad_proof()` = `lineage_origin.require_pair_details_when_unscoped && lineage_gate==launchpad_member && WS lacks launchpadIds`
     - If snapshot already has `pair_details_launchpad_ids()` → proceed
     - Else `client.enrich_snapshot_pair_details_origin(snapshot, browser_session)` fetch `io.dexscreener.com` pair-details
     - If still missing and `block_when_pair_details_launchpad_missing`: if `route_missing_origin_to_og_lane && role argus_gainers` → sentinel `ORIGIN_ROUTED_TO_OG_LANE`, mark `_origin_routed_candidate_keys` else skip `missing_pair_details_launchpad_origin` + metric + decision trace `_record_invalid_candidate_skip()`
   - `_classify_lineage()` (see lineage)
   - Mint suffix snapshot `mint_suffix_reject_reason_for_snapshot()` resolved base mint
   - `_apply_venue_gate()` / `_apply_lineage_gate()`
   - If origin_routed: `_maybe_queue_og_pump()` direct
   - If role in launchpad_discovery|argus_gainers|trending|community_takeover:
     `_record_enrichment()`

**Budget/HTTP path:**

8. `ProviderBudgetRequest` `scopedex / route_family / deployment / weight 1 / priority interactive if pair else enrichment / reason scopedex_http_enrich` → `provider_registry.admit(req, redis_cache, now)` forensic sink budget evidence
9. If `admission_result != allow` → suppressed reason `rate_limited|cooldown|budget_exhausted`
10. `client.fetch_market_snapshot(target, browser_session)`: `HttpRateLimitedError` → `record_rate_limited()` budget cooldown evidence metric 429 `cooldown`, `HttpForbiddenError` metric 403 warning `forbidden`, generic → error
11. Apply `fresh_high_market_cap_exclusion` immediately after the HTTP snapshot; otherwise repeat origin proof, lineage, suffix, venue, lineage identical to cache path
12. Merge enrich context `_merge_enrich_target_context()` adds `scopedex_ws_enrich_context` + `ws_baseline_seed` to raw_json
13. `_record_enrichment()`

### `_record_enrichment()` alert branches

- **Graduated** `role==launchpad_discovery`: `evaluate_graduated_discovery_alert_gate()` = `is_graduated_discovery_context()` true if lineage `verified_graduated` or preset_id ends `_graduated` or WS `minLaunchpadProgress==100` → requires `pairCreatedAt` present else `graduated_discovery_missing_pair_age`, age ≤ `max_post_graduation_age_minutes` else `graduated_discovery_stale_pool`. Allowed → `_queue_argus_ravn_response(trigger primary_alert, SCOPEDEX_FRESH_CANDIDATES)` else `scopedex_graduated_discovery_gated`.
- **Primary** `argus_gainers|trending`: `evaluate_primary_alert_materiality_gate(snapshot, min_price_change_m5, max_pair_age_hours, multi-TF flags)` → `snapshot_price_change_m5()` structured field or raw_json `priceChange.m5` paths + Dex pair payload: missing → `primary_gate_missing_m5` < min → `primary_gate_flat_m5`; `snapshot_pair_created_at()` ms epoch or ISO: missing → `primary_gate_missing_pair_age`, age > max → `primary_gate_stale_pair` → triggers OG attempt. After m5/age pass, `evaluate_multi_timeframe_momentum_gates(..., reason_prefix="primary_gate")` (same contract as OG/Graduated Moving): present negative `price_change_h1|h6|h24` → `primary_gate_negative_h*`; present `volume_buy_h24` ≤ `volume_sell_h24` → `primary_gate_sell_volume_h24`; **absent HTF / buy-sell h24 fields are skipped** (enrich degradation), not fail-closed.
- **OG pump:** `evaluate_og_pump_gate()` stricter: m5 present else `og_gate_missing_m5` > max_sane → `insane_m5` < min → flat, pair age missing `missing_pair_age` ≤ min → `too_young`, liquidity missing/low; when `volume_buy_m5` present apply buy-USD floor + optional `min_buy_share` (reasons `og_gate_low_volume_buy_m5` / `og_gate_low_buy_share`); when buy USD absent keep aggregate `volume_m5` + txns buys; cooldown per mint dict + `og_pump_gate.cooldown_seconds`. Buy USD arrives from pairs-search enrich beside holders (`scopedex/pairs_search.py`).
- **Catalyst registration:** `_maybe_register_catalyst_cluster()` role argus_gainers && catalyst enabled: symbol/name from raw_json baseToken → `normalize_stem()` → `catalyst_evaluator.register_observation()` + substrate `handle_movement_tick(MovementAnchor)`. ScopeDex does not enqueue outbound Twitter searches; catalyst social corroboration reads the local working set and may hydrate a known CDN anchor.
- **Persistence forensic sink:** enqueue `scopedex_enrichment` work: lineage evidence + `record_provider_event(raw, normalized, evidence)` + `upsert_market_snapshot` + `_record_requalification()` + `_maybe_prune_snapshots()` every 5min retention.

## Origin — `scopedex/launchpad_origin.py`

- Alias map: `pumpfun←pump.fun/pump fun/pumpfun`, `bags←bags.fm/bags`, `fourmeme←four.meme/four`, `launchlab, printr, uranus, moonshot`.
- `_consume_launchpad_value()` walks str/list/dict extracting `id|launchpadId|slug|name|label` + nested `launchpadIds`.
- `extract_launchpad_origin_from_pair_record(pair, registry, source_route)` reads `launchpadIds|launchpad_id|launchpad obj` + progress `launchpadProgress|progress`.
- `_walk_pair_details_for_launchpad(payload)` recursive walker max 24 depth/breadth collecting any `launchpadIds|launchpad_id` + `launchpadProgress` + via/origin/source string + launchpad dict.
- `extract_launchpad_origin_from_pair_details()` source_route `pair_details_v4`.
- `extract_launchpad_origin_from_snapshot_raw_json()` merges: `launchpad_origin` dict, `pair_details`, `response.pairs[:3]` http pairs → deduped ids last progress wins source_route `merged` if >1.
- `pair_details_launchpad_ids()` helper reads snapshot raw.
- `merge_launchpad_origin_facts()` additive.

`LaunchpadOriginFacts`: `launchpad_ids, launchpad_progress, source_route http_pair|pair_details_v4|ws_profile|merged|unavailable, field_paths, available bool`.

## Lineage — `scopedex/lineage.py`

- Registry `LaunchpadRegistry.from_directory("config/launchpads")` YAML entries `launchpad_id, chain_id, enabled, verified_at, evidence_source, discovery_preset_ids, on_curve_dex_ids, graduated_dex_ids, migration_venues`.
- `TRADITIONAL_VENUES` set: aerodrome, dedust, meteora, orca, pancakeswap, pumpswap, raydium, stonfi, uniswap.
- `LineageStatus`: `verified_on_curve|verified_graduated|verified_origin_lineage|insufficient_evidence|traditional_venue_only|contradictory_evidence`, eligible `frozenset{on_curve, graduated, origin_lineage}`.
- `LineageFacts`: discovery evidence id/preset/role/chain/route/transport/cookie/state/capability + context, http snapshot dex/liquidity/labels/mint/pair + http_launchpad_ids/progress origin source, extractor metadata, previous lineage, direct solana proof.
- `_extract_discovery_launchpad_ids()` per-candidate: `discovery_context_json.launchpadIds|launchpad_ids`, `filters.launchpadIds`, `candidate_launchpad_ids[candidate_key]`, fallback registry discovery ids when role launchpad_discovery.
- Classification `classify_lineage()`:
  - discovery+registry+on_curve + positive liquidity → contradictory `on_curve_liquidity_expected_missing`
  - discovery+registry+on_curve + no liquidity → `verified_on_curve` http_origin
  - discovery+extractor positive → if traditional & not graduated → contradictory else `verified_graduated` extractor_metadata
  - discovery+registry+graduated: requires live proof filtered by allowed launchpads, none → `traditional_venue_only` reason `missing_live_launchpad_origin_proof`, live but liquidity not positive → contradictory `graduated_liquidity_expected_positive`, else `verified_graduated` http_origin + `live_launchpad_origin_proof`
  - traditional only → `traditional_venue_only`
  - registry+traditional+discovery → contradictory
  - discovery only / registry without discovery → `insufficient_evidence` `discovery_context_missing`
  - labels only → insufficient `labels_only`
- Helpers: `primary_matched_launchpad_id()` prefers on_curve dex match then graduated/migration then first; `passes_launchpad_member_gate()` if chain has no registry entries passes unless traditional/contradictory else requires eligible status + matched ids non-empty; `extract_labels_from_snapshot()` first 2 pairs; `build_lineage_facts_from_snapshot()`.
- Display `LAUNCHPAD_ON_CURVE_EMOJI` 🍀💊🧪💰🖨🪐 etc `LAUNCHPAD_DISPLAY_LABELS`.

**Lineage gate in worker `_apply_lineage_gate()`:** origin_routed bypass metric `lineage_bypassed_for_og_route`; preset `lineage_gate!=launchpad_member` pass; else `passes_launchpad_member_gate()` else skip `non_launchpad_lineage` + metric + log.

## Venue gate — `scopedex/venue_gate.py` + `launchpad_proof.py`

- `normalize_dex_id()` casefold, `resolve_snapshot_dex_id()` from `snapshot.dex_id` or first pair `dexId` via `_first_pair_dex_id()` raw_json.response.pairs[0] or raw_json.pairs
- `evaluate_scopedex_venue_gate(snapshot, blocked_dex_ids frozenset, blocked_label_rules, exempt_launchpad_ids/proof_backed)` → `(bool, reason|None)`: missing dex_id→False `missing_dex_id`, `blocked_dex_id` set → `blocked_dex_id`, blocked label rule: `(dex_id+labels set)` if dex matches and label intersection → fail unless `proof_backed`/`exempt` present → pass. Reason `blocked_dex_label`. meteora special `dex_id==meteora && not backed` → `meteora_missing_launchpad_proof`.
- `proof_backed_launchpad_ids(lineage, snapshot)` in `launchpad_proof.py`: `_launchpad_ids_from_snapshot()` reads `pairs[0].launchpadIds`, suffix venue proof `_suffix_launchpad_proof_for_venue()` only counts when inferred suffix aligns to dex per `_SUFFIX_VENUE_ALIGNED_DEX_IDS`: bags/printr→meteora, launchlab→raydium, pumpfun→pumpfun/pumpswap, fourmeme→fourmeme/pancakeswap prevents bonk suffix on meteora+dyn2 misinheritance. lineage: if `live_launchpad_origin_proof` in reason_codes → all matched ids backed, if `verified` status + primary present → backed, adds http ids candidate map filters.

## Mint suffix filter — ingress

- Patterns per `contracts/launchpad_mint_shape.py`: solana base58 32-44 + pump$, bags$, brrr$, bonk$, BSC `0x[a-f0-9]{36}4444$` fourmeme.
- `infer_launchpad_from_mint_suffix(chain,mint)`, `expected_launchpad_id_from_preset_ws(ws_url)` first filter value, `mint_suffix_gate_reason()` strict scoped check → `mint_suffix_mismatch` if not match.
- `evaluate_mint_suffix_ingress(chain,mint,ingress_lane,config,preset_launchpad_id)` ingress lanes `scopedex_enqueue, scopedex_enrich, scopedex_snapshot, scopedex_alert_enqueue, geckoterminal, tiktok, ...`: if disabled admit, exempt lanes list + config exempt skip, empty chain not solana/bsc admit, strict scoped mismatch reject, `require_recognized_suffix_for_auxiliary` && infer None → `mint_suffix_unrecognized`, else admit with inferred id.
- `mint_suffix_reject_reason()` wrapper returns reason or None. Ingress points: discovery candidate, enrich queued target, snapshot after enrich pair may resolve base mint, alert enqueue + catalyst lanes, cluster member filtering `filter_cluster_members_by_mint_suffix()`.

## Skip reasons (closed sets observed)

- Pre-enrich: `wildcard_chain, pool_key_not_mint, unsupported_chain, invalid_address, liquidity_or_quote_token, mint_suffix_mismatch, mint_suffix_unrecognized, mint_suffix_rejected, fresh_high_market_cap`
- Origin: `missing_pair_details_launchpad_origin` + routed sentinel `origin_routed_to_og_lane` → triggers OG queue
- Venue: `missing_dex_id, blocked_dex_id, blocked_dex_label, meteora_missing_launchpad_proof, blocked_venue`
- Lineage: `non_launchpad_lineage`
- Materiality: `primary_gate_missing_m5, primary_gate_flat_m5, primary_gate_missing_pair_age, primary_gate_stale_pair` → triggers OG attempt, `graduated_discovery_missing_pair_age, graduated_discovery_stale_pool`, OG `og_gate_missing_m5|insane_m5|flat_m5|missing_pair_age|too_young|missing_liquidity|low_liquidity|missing_volume_m5|low_volume_m5|low_volume_buy_m5|low_buy_share|missing_buys|low_buys|cooldown`
- Budget: admission `rate_limited|cooldown|budget_exhausted`

All via `_record_invalid_candidate_skip()` → log + metric `scopedex_invalid_candidate_total preset|chain|reason` + `SourceDecisionTrace` `SCOPEDEX_FRESH_CANDIDATES NO_OP` context `preset_id, candidate_kind, validation_boundary pre_enrich|pre_argus, dex_id?`.

## Recent changes (last 4 commits)

- `0d51c89` social substrate content exclusion; `3eacedc/9be2d80` mint suffix filtering ingress; `0310819` WARP sidecar `resolved_prefetch_proxy_url()/io_proxy_url()`; `04e737e` token symbol handling worker.
