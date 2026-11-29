# 09 — Bags Scanner, PumpFun Shadow, GeckoTerminal

## Bags — `bags/` + `monitoring/bags_*`

### API client `bags/api_client.py`

```python
class BagsApiClient:
  base_url https://api2.bags.fm
  endpoint /api/v1/token-launch/creator/v3?tokenMint={mint}
  auth: guest fallback; bearer auth disabled by `config/config.yaml`
  Resilience: _classify_error before raise_for_status
    429 → RateLimitError, 500/502/503/504 → RetryableServerError, 400/401/403/404 → NonRetryableApiError
    tenacity 3x Timeout, ConnectError, RetryableServerError exponential
    indexing retry budget 60s: treats 404 or 400 Invalid mint as retryable backoff 2^(attempt-1) capped 10s
  Returns: list[recipient dict] | None, logs truncated mint
```

### Identity resolver `bags/identity_resolver.py`

- `SUPPORTED_PROVIDERS` tuple `twitter, google, github, kick, email, ...`
- `normalize_recipients(mint, api_response)`: maps `wallet`, `isCreator→role creator|fee_recipient`, `providerUsername/twitterUsername`, `royaltyBps`, `bagsUsername/username`, `pfp`, validates wallet len≥32, dedupes `(mint,wallet,role)` first-wins stores raw JSON.
- `resolve_for_mint()`: fetch→normalize→`upsert_token_recipients()`→append `identity_resolved` event→Jupiter backfill `https://datapi.jup.ag/v1/assets/search?query={mint}` for missing name/symbol. Fail-open on errors, raises `IndexingTimeoutError` only on budget exhausted.
- Auth contract `bags/auth_contract.py`: env `BAGS_BEARER_TOKENS`, classifier 401/403 or message `invalid token/unauthorized` operator note.

### Social Lead alerts (Twitter profile enrichment — not EI tweet families)

Bags Social Lead is independent of Event Intelligence social families and of the
inbound working-set evidence plane. Cleanup of legacy substrate producers
**must not** break this path.

| Step | Owner | Contract |
|------|-------|----------|
| Recipients with Twitter usernames | `bags/identity_resolver` → `token_recipients` | `provider=twitter`, `provider_username` |
| Missing profile fetch | `scoring/scoring_resolver.py` → `social/enrichment_resolver.py` | `TwitterFetcherClient.get_user_by_username()` (parallel for multi) |
| Persist | `PersistenceStore.upsert_twitter_profile` | `twitter_profiles` durable |
| Score + pick lead | `ScoringResolver` + `score_computer` | max followers among Twitter participants → social lead |
| Gate + alert | `gating_followers_min` | `token_scored` + optional `alert_queued` trigger `SOCIAL_LEAD_SIGNAL` |
| Downstream | `AlertWorker` / trading coordinator | formatter “Social Lead”; optional monitor by `social_lead_twitter_id` |

Startup wiring: `web/main.py` builds shared `TwitterFetcherClient` and injects it
into `ScoringResolver` alongside substrate/EI services. Profile lookup is not
outbound tweet search; `get_users_batch` remains available on the client but the
Bags Social Lead hot path uses username lookup. `SOCIAL_LEAD_SIGNAL` remains a
Bags product alert (alongside catalyst `SCOPE_CATALYST_CLUSTER_ALERT`), separate
from EI `alert_family_modes`.

### On-chain parser `bags/onchain_parser.py`

- DBC discriminators: SPL init `[140,85,215...]` Token2022 init `[169,118,51...]` swap discriminator etc. Anchor string decode u32 LE len + utf8.
- `_extract_ticker_from_ix_data()` after 8-byte disc → name, symbol.
- `BagsIDLParser` loads `src/degenscope_v2/idl/bags_dbc_idl.json`, discriminator→instruction map, `decode_instruction()` account indices to names.
- `extract_dbc_init_from_tx()`: base64 decode `VersionedTransaction.from_bytes`, finds DBC init ix returns data+accounts+signers+name/symbol.
- `parse_bags_launch()`: resolves creator `resolve_onchain_creator()` handling systemic PDA `shared/constants.py SYSTEMIC_ADDRESSES` (System Program 111..., Token programs, SysvarRent, ComputeBudget, BAGS authority, DBC program, Pool Authority PDA). Builds `BagsLaunchResult`.
- `extract_pool_from_init_tx()`, `extract_buy_from_tx()` payer idx 9, `extract_amount_from_meta()` `preTokenBalances/postTokenBalances` diff + ATA derivation fallback `Pubkey.find_program_address([owner, token_program, mint])`, `extract_transfer_from_tx()` SPL disc 3 ATA→owner mapping via post balances authority fallback tracked wallets set.
- `TokenAmountResult` `is_buy/is_sell`.

### Listener + bridge `monitoring/bags_onchain_listener.py`

- WSS `logsSubscribe` mentions DBC program `dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN` commitment `processed`.
- Bounded signature LRU cache `set+deque` maxlen 1000.
- `BagsCanonicalBridge` queue max entries `asyncio.Queue` single worker concurrency 1, `enqueue_launch()` `put_nowait()` false if full metric `bags_shadow_bridge_enqueue_total result=full`, worker loop `wait_for 0.25s` processes `_process_job` canonical provider records metric `bags_shadow_bridge_write_latency_ms result inserted|replayed`.
- Coverage window `FeedCoverageWindow` via `measurement_telemetry.record_feed_coverage_window()` states `unknown|healthy|gap|degraded` reason_codes source_key hash sanitized redact creds.
- Rotation jitter `0.85-1.15` exponential up to max, ping 10s pong timeout, `_handle_log_notification()` filters launch marker `InitializeVirtualPoolWithSplToken`, dedupes 0.2s delay propagation retry budget `0.5*2^(attempt-1)` capped 2s jitter, fetch tx `rpc_client.get_transaction_with_commitment_fallback()` parse `parse_bags_launch()` filters mint suffix `BAGS`, platform launch flag persists `token_discovered` + recipients + event + enqueues bridge.
- Bridge materializes `RawProviderEvent` + `NormalizedEvent` type `bags_launch_shadow_bridge` + `EvidenceRecord` correlation + `OpportunityObservation` inclusion_rule `direct_bags_lane`.

### RPC client `monitoring/rpc_client.py`

- `SolanaRPCClient` Helius multi-account rotation speed-first, `HeliusAccountState` endpoint+original_index redacted, fallback chainstack + public mainnet. Concurrency semaphore max 10. `get_transaction` base64 `maxSupportedTransactionVersion 0`, `_post_rpc_unbounded()` round-robin helius retry 429 rate limited HTTP non-200 invalid API key `-32001` removes account permanently adjusts index logs warnings metrics `rpc_errors_total endpoint_class helius|fallback reason`. Fallback jitter `0.1*2^(attempt-1)`. Commitment fallback `processed→confirmed` delay_before_fetch. `get_signatures_for_address`. `validate_endpoints()` probes `getLatestBlockhash` timeout 3s returns healthy counts metric `rpc_healthy_endpoints`. `validate_wss_endpoints()` `getSlot`.
- `fee_claim_listener.py`: Fee Share V2 `FEE2tBh...` IDL `fee_share_v2_idl.json` discriminators `claim_user, claim_damm_v2, claim_dbc` anchor event `115,178,50,219...` + `168,122,235...`, logsSubscribe mentions fee_share_v2, static log extraction base64 anchor `Program data:` filter, fetch tx retry, decodes VersionedTransaction base64 `solders` builds account keys including loadedAddresses writable/readonly balances extracts claim type, claimer first account mint from anchor logs then instruction accounts, SOL delta pre/post balances positive only, persists `fee_claimed` event with amount_sol filtered if < min_persist unless open position, metric `fee_claims_filtered_total`.
- `insider_activity_listener.py`: Cabal Check creator+first N buyers for active positions excluding manual. Watchlist refresh loop queries `get_open_positions(exclude manual)` + `get_insider_wallets_for_mint`, InsiderWallet mapping mint/wallet/role `creator/first_buyer_N` position_id initial_holding raw_json. Subscription dynamic add/remove `logsSubscribe mentions` per wallet max_subscriptions cap request_id monotonic single-reader dispatcher `_ws_reader_loop` reads messages dispatch responses id→_pending_subscriptions future notifications→_notification_queue. Dynamic sub triggers `catchup_scan_for_wallets` `get_signatures_for_address limit catchup_signatures_limit` dedup OrderedDict TTL cache sig ttl max entries prune batch 8. `_handle_log_notification()` transfer/sell via log strings `Instruction: Transfer/Swap/Sell` or SPL Transfer resolves triggered_wallet via sub_id mapping, value hurdle `_check_value_hurdle()` fetch full tx 3-strike jitter, parses account_keys base64, token_change_raw `extract_amount_from_meta()` negative exit filters dust min_transfer, calculates SOL value actual balance delta + estimated via marketcap_service `get_marketcap` + SOL price final max both evaluates hurdles creator_sol_hurdle vs buyer `buyer_sol_hurdle + supply_hurdle_pct` dynamic adjustment when `max_coordinated_cluster_size >= cabal_cluster_threshold` reduces hurdle by `hurdle_reduction_factor`. Emits `insider_dump_detected` event + position flags `insider_dump_detected/insider_dump_at`. Unsubscribe `logsUnsubscribe` 3 retries.

## PumpFun — `pumpfun/` ~28 files

### Protocol v2 `pumpfun/parser.py`

- Program IDs: pump `6EF8rrect...F6P`, migration `39azUYFWPzj...Jjg`, token `Tokenkeg...`. Discriminator `27,114,169,77,222,235,99,118`. Struct layouts create: name,symbol,uri,mint,bondingCurve,user,creator,timestamp,reserves,token_program,mayhem,cashback + migration 301 bytes. Account count gate 19. Log classification `CreateV2, Create, Migrate, Bonding curve already migrated, BuyV2, SellV2` etc fee surface creator fee sharing cashback claim fee recipient attribution documented addresses mayhem/cashback metadata non_pump_mention. RPC balance delta flow facts `preBalances/postBalances` diff minus fee for buy/sell proven fields. `PumpfunParsedEvent / ParseFailure`.

### Listener `pumpfun/listener.py`

- WSS `logsSubscribe` mentions program_id commitment `processed`. Signature cache deque TTL dedup before fetch. Fetch budget exponential retry jitter coverage window `FeedCoverageWindow` telemetry endpoint rotation backoff max. Persists `RawProviderEvent`+`NormalizedEvent`+`EvidenceRecord`+`OpportunityObservation` (creates) via `project_pumpfun_lifecycle`. On create triggers `substrate_service.handle_mint_tick()` armed watch.

### Intelligence models `pumpfun/intelligence_models.py`

- Stable_id hash, `PumpAttentionObservation` viewer_count/platform_live_count/playlist_url, `PumpCurveSnapshot`, `PumpFlowWindow`, `PumpFeatureSnapshot`, `PumpSignalDecision` all require TZ-aware. `FlowWindow` data_quality `complete|incomplete` fields never invented mint/participant/sol_amount/event_time.

### Attention `pumpfun/attention.py`

- `viewer_velocity = Δviewers/elapsed`, `attention_features()` velocity, acceleration, share, surprise MAD-based `robust_zscore`, spike_frequency, persistence, reversal. Never assumes polling cadence uses elapsed.

### Candidate lifecycle `pumpfun/candidate*.py`

- `PumpCandidate` state machine `observed→watch→early_attention→attention_confirmed→high_conviction→on_curve_monitoring`, materiality suppression via `candidates.py`, service `candidate_service.py`.

### Sampler / quality / repo / signals

- `live_sampler.py`, `quality.py` (creator profile normalized follower presence capability `available_observed_with_constraints` when missing), `repository.py` + `signals.py` policy `POLICY_IDS` attention_ignition, viewer_swarm, attention_flow_confirmation. Decisions `qualify|watch|suppress|risk|unknown`.

### Worker `pumpfun/worker.py`

- `PumpIntelligenceWorker`: persists observations→features→decisions, `consume_direct_event_cursor()` reads provider_events after durable cursor `pumpfun_intelligence_shadow_v1` flow evidence `pumpfun_buy/sell_observation` payload mint/participant/sol_amount/event_time never invented extracts `_flow_evidence_payload()` `list_evidence_for_source_event` JSON decode tries specific types then fallback keys mint/participant/sol_amount/flow_complete, aggregates windows `aggregate_flow_window()`, queues Argus RAVN response via same planner as social `ArgusRavnResponseInput/ArgusRavnSocialCorrelation`, budgets via `resolve_argus_budget`, copycat meta registration.

### Runtime `pumpfun/runtime.py`

- Owns client + sampler + worker queue `maxsize=config.sampler_queue_max_entries`, tasks `pump-enrichment-sampler` + `pump-enrichment-worker`, drain on stop with timeout.

### Exit & outcomes

- `attention_exit.py`, `attention_exit_worker.py`, `calibration.py`, `outcomes.py` exit tracking pending_outcomes scheduling horizon [300,900,1800,3600].

### Execution adapter (gated) `pumpfun/trader.py`

- Wraps `BagsDbcTrader` + `MeteoraDammV2Trader`, gates `approval_granted, readiness_granted, safety_granted`, lifecycle state, source event family, route family checks, returns `TradeResult` route_platform pumpfun.

### Operator surfaces

- `coin_type.py` six dimensions mayhem/cashback/fee_sharing/quote_pair/charity/lifecycle_state capability `observed/default/unknown` display composition creator info snapshot, `render.py`, `alert_payload.py` `PumpCardView` `build_pump_attention_alert` materiality helpers, `curve.py` pure reserve delta.

## GeckoTerminal — `geckoterminal/`

- `models.py`: `GeckoTerminalObservation` kind `new_pool|token_info|trending_pool`, network, source_path, provider_item_id, token_address, pair_address, observed_at/received_at TZ-aware capability `available_observed` adapter_version `geckoterminal_public_api@v1` payload dict. Validation stable identity token/pair/provider_item_id. observation_id deterministic `geckoterminal_observation_<hash>`, subject_ref token/pair_or_market/provider_route, `to_provider_records()` Raw `provider geckoterminal dedupe key geckoterminal|network|kind|observation_id uri source_path payload_hash canonicalization geckoterminal.api.v1 schema 20230302` + Normalized `geckoterminal_{kind}` + Evidence `geckoterminal_{kind}_observation` precedence `market_secondary`.

- `client.py`: `GeckoTerminalClient` bounded adapter shared `httpx.AsyncClient`. Process-local rolling minute deque + lock rate_limit rpm 30. Methods `fetch_new_pools, trending, token_info, token_pools, search_pools`. `_request()` url base+path Accept `application/json;version={api_version}` UA `DegenScope-geckoterminal/1.0` retries max 3 timeout 20s retry on Timeout/Transport/429/500/502/503/504 sleep delay*attempt raises immediate 400-499, validates JSON object `_payload_items()` data list or single dict.

- `runtime.py`: `GeckoTerminalRuntime` lifecycle-owned slow-lane slow cycles. `GeckoTerminalConfig` enabled networks sleep_between max_pages candidate_limit max_token_info. Status enabled/running/stopping/network_count/last_observed/last_error/requests_succeeded/failed/events_recorded. `start()` task `_run` `stop()` cancels await. `run_cycle_once()` iterates supported networks: new pool pages up to max_pages_per_cycle + candidate_limit_per_network then token info from trending pools up to remaining budget tracking seen tokens sleep between networks. `_record_new_pool_pages()` → `_record_pool()` filters via mint suffix `evaluate_mint_suffix_ingress()` lane `geckoterminal`, extracts base token address from relationships.base_token.data.id split `_`, provider_item id from id or attributes.address creates observation kind new_pool/trending_pool source_path `/networks/{network}/{kind}s` persists via `_persist()` calls `store.record_provider_event()` + `record_source_decision_trace()` family `GECKOTERMINAL_AUXILIARY` route_family source_path platform geckoterminal output `MATERIAL_UPDATE` reason `geckoterminal_observed` metrics `geckoterminal_provider_events_total network/kind/inserted` optional catalyst hook `_catalyst_observation_hook()` fail-open. `_mint_suffix_allows()` logs `geckoterminal_mint_suffix_skipped` + metric.

- **Aux feeds not alerts:** Gecko traces only unless explicitly wired to a consumer — do not add more write-only producers (Gordo rule). `geckoterminal/models.py` projection must have consumer before delivery.
