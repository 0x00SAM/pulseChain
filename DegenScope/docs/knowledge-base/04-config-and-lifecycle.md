# 04 — Configuration and Lifecycle

## Loading — `core/config.py`

```python
_ENV_VAR_PATTERN = re.compile(r"\$\{([^}:]+)(?::([^}]*))?\}")

def load_config(global_path, bot_path?, env_file?) -> EffectiveConfig
def redact_secrets(model) -> dict  # SECRET_KEYS exact/suffix _key + env-resolved paths
```

- `_load_env` dotenv override, `_resolve_env_value` via regex `${VAR}` / `${VAR:default}`,
  track resolved paths, recursive `_resolve_env_vars_recursive`, YAML file loader,
  `_deep_merge` recursive dict merge global + bot overlay, extracts `bot_name`/`bot_enabled`,
  validates `EffectiveConfig.model_validate`.
- Secrets `.env` only, non-secrets YAML `config/config.yaml` + `bots/*.yaml`.
- `SecretStr` for credentials, `get_secret_value()` at narrowest call site only.
- `redact_secrets()` uses `shared/constants.py SECRET_KEYS` case-insensitive exact or suffix.

## Argus delivery budgets

```python
class ArgusDeliveryBudgetRule(BaseModel):
    platform: str = "*"  # casefold + " "->"_" *, selector normalized
    chain_id, route_family, trigger: str = "*"
    cap_per_window: int >0
    window_seconds: float = 900.0 >0
    @property bucket_key: str  # f"{platform}|{chain_id}|{route_family}|{trigger}|{int(window)}"
    @property selector_key: str  # without window
    def matches(platform, chain_id, route_family, trigger) -> bool  # * wildcard or ==

class ArgusDeliveryBudgetConfig(BaseModel):
    default_window_seconds: float = 900.0
    budgets: list[ArgusDeliveryBudgetRule]  # validator duplicate selector_key
```

- `default_scopedex_argus_delivery_budgets()` 14+ rules covering SCOPE_ALERT 4 global,
  scopedex 16, ANALYZER 1, OG_ALERT 2, OG_ANALYZER 1, ton scopedex 2/1, GAINER_EXIT_TP/SL 4,
  CATALYST_CLUSTER solana 6 ton 2 global 1 confirm 1 solana, OG solana 3,
  event_intelligence families + historical SCOPE_SOCIAL_* budget keys where present.
- Pure planner `resolve_argus_budget(store, budget_config, platform, chain_id, route_family, trigger, legacy_cap, route_platform)`:
  most specific rule wins (non-* fields count specificity), counts `count_alert_queued_since()`
  per filters within window, computes `remaining = cap - used`, bool `allowed`,
  `suppressed_reason budget_exhausted`, `log_argus_enqueue_suppressed()` metric
  `argus_scope_enqueue_suppressed_total`.

## ScopeDex config

The top-level `uniswap` block is the isolated Robinhood Chain `4663` execution
boundary. It reads `UNISWAP_API` as a `SecretStr`, fixes Universal Router
`2.1.1` and protocols `V2/V3/V4`, and defaults to `execution_enabled: false` plus
`dry_run: true`; API execution therefore cannot disable discovery or Telegram.

```python
ScopeDexConfig:
  enabled: bool = False
  presets_path: Path
  browser_root_url, browser_user_agent, prefetch_proxy_url, io_proxy_url  # resolved_* methods fallback uniform localhost placeholder strip
  snapshot_retention_days: int = 14
  queue_max_entries: int = 512
  hot_lane_worker_count, cold_lane_worker_count: 4,1
  hot_lane_admission_limit_per_observation, cold: 8,24
  discovery_poll_interval_seconds, enrichment: 10,5
  prefetch_timeout_seconds, http_timeout_seconds: 10,10
  http_max_connections, max_keepalive: 24,12
  request_reuse_ttl_seconds: int = 60
  forensic_sink_queue_max_entries, drain_timeout_seconds: 1024,10
  sub-configs: requalification, dexscreener_events, argus_delivery, lineage_origin, primary_alert_gate, graduated_discovery_gate, og_pump_gate, blocked_dex_label_rules, holder_concentration, mint_suffix_filter, catalyst_cluster, copycat_meta_cluster, gainer_exit

PrimaryAlertGateConfig: min_price_change_m5 float 5.0, max_pair_age_hours 168h
GraduatedDiscoveryGateConfig: enabled True, max_post_graduation_age_minutes 15m
OgPumpGateConfig: min_pair_age 168h, min_price_change 20, min_liquidity 1000, min_volume_m5 500, min_txns_buys 5, max_sane 500%, cooldown 300s
BlockedDexLabelRule: dex_id lowercased, labels dedup lowercased
MintSuffixFilterConfig: enabled False, strict_for_scoped_presets True, infer_for_catchall True, launchlab_strict_bonk True, require_recognized_suffix_for_aux True, exempt_lanes pumpfun_rpc,pumpfun_platform_api,bags_onchain
HolderConcentrationConfig: exclude_lp_and_contracts bool, og_favorable 20%, high_warning 35%
LineageOriginConfig: require_pair_details_when_unscoped True, block_when_missing_pair_details_launchpad_missing True, route_missing_origin_to_og_lane False
RequalificationConfig: enabled, profile_changes_require_verified True, boost delta 25% rank_movement 10 top_bucket 20 debounce 60s cooldown 180s require_prior_entry_alert, boost/migration_require_baseline, min_minutes_since_entry_alert 15, telegram_signal_kinds boost|market, notify True
DexScreenerEventsConfig: enabled, watchlist_refresh 60s, ttl 7d, reconnect_backoff 5s, evidence_ttl 300s, boosts/profile_updates True, allow_http_fallback True, deprecate_profile_orders_polling, connect_timeout 15s, message 30s
CatalystClusterConfig: enabled, window 5m, early_min 2, confirm_min 5,
  optional_gain 40%, og_movement 20%,
  corroboration_lookback_minutes 10,
  corroboration_forward_minutes 5,
  min_corroboration_tweet_engagement 5, min_tweets_in_window 2,
  corroboration recheck 30, pending ttl 300, allow_market_only,
  max_copycat 6, bullets 5, fast_path, buy_ranking
CopycatMetaClusterConfig: enabled True, window 900, early/confirm delays 300/900, early_min_segments 4 member 10 median 12 confirm 5 member 15 median 15 runner_min_change 500% ttl 86400 min_sane_mcap 50k liq 10k max_ratio 15 exit trailing 15% time_cap 1800 take_profit 25% stall 180 poll 30 deliver_exit_for_early_only False sigma_referral x5797181458 horizons [300,900,1800,3600]
```

- **Proxy WARP sidecar** (recent `0310819`): three env vars `SCOPEDEX_PROXY_URL` uniform, `_PREFETCH_PROXY_URL` browser prefetch, `_IO_PROXY_URL` WS+pair-details; dev direct prefetch + WARP socks5 `127.0.0.1:40000` io, prod uniform WARP, public `api.dexscreener.com` direct. `resolved_prefetch_proxy_url()/io_proxy_url()` normalization strips empty or `${...:}` placeholders, fallback to uniform.

## Social substrate config

Evidence plane only — not product Telegram ownership. EI owns social alerts.

```python
SocialSubstrateConfig:
  enabled, ingest_enabled: bool
  working_set_ttl_seconds 3600, min_anchor_engagement 10,
  groq_role_model llama-3.1-8b-instant,
  groq_role_a_pre_pair_enabled, groq_role_b_movement_enabled,  # EI InterpretationPipeline
  reverse_stem_groq_homonym_block_enabled,
  groq_queue_limit_per_min, groq_tokens_per_call_estimate,
  groq_allowed_tweet_kinds: original,reply,quote,
  retention source_decision_traces 7d, groq_evaluations 14d,
  common_word_stem_blocklist: btc,eth,sol,
  content_exclusion_enabled True with webhook-ingest and working-set-evidence lanes
```

Legacy F1/F2/F3/reverse producer flags (`forward_f1_*`, `forward_f2_*`,
`armed_watch_enabled`, `reverse_lookup_enabled`) and `materiality_gate` are
removed from production ownership. Stale YAML keys, if present, are ignored —
do not document them as live delivery switches.

Outbound Twitter search, leading indicator, Role C1, v1 market intelligence,
and shadow evaluation have no live config contract.

## Event Intelligence (`event_intelligence` in `config.yaml`)

Additive intelligence stack under `degenscope_v2.intelligence`. Parent flag
`event_intelligence.enabled` gates lifecycle wiring (**true** in production after
prompt 20/21 cutover). EI is the sole owner of product Telegram social alerts
via `IntelligenceAlertEnqueue` + `alert_family_modes`.

There is **no** production `evaluation_mode` / `evaluation_dual_delivery_enabled`
delivery gate. Migration `044` evaluation audit tables
(`intelligence_legacy_substrate_decisions`, `intelligence_evaluation_comparisons`,
`intelligence_evaluation_disagreements`) may remain for historical soak data;
`EvaluationExportWorker` is not a delivery gate.

**Author alpha (16b — landed):**

```python
EventIntelligenceConfig:
  enabled: true
  alert_route_family: event_intelligence
  alert_family_modes:  # all live after cutover
    SOCIAL_CATALYST_EARLY, SOCIAL_MOVE_CONFIRMED, NARRATIVE_EMERGENCE,
    HIGH_ALPHA_AUTHOR_SIGNAL, SOCIAL_RISK_WARNING → live
  author_alpha_enabled: true
  author_alpha_model_version: author_alpha_hierarchical_lower_bound_v1
  author_alpha_observation_mapper_version: author_obs_mapper_v1
  author_alpha_prior_strength: 2.0
  author_alpha_time_decay_half_life_days: 21.0
  author_alpha_lower_bound_quantile: 0.8
  author_alpha_read_timeout_ms: 5.0
  author_alpha_poll_interval_seconds: 120
  # movement → MarketBridgeService (not substrate F3/reverse)
  movement_min_price_change_m5: 5.0
  # tables: intelligence_author_dossiers, intelligence_author_signal_observations,
  #         intelligence_author_alpha_snapshots, intelligence_author_alpha_recalc_claims
```

**Operator curation (17b — rescoped, not TF mutation):**
`author_curation_audit_enabled`, `author_curation_accounts_path` (default
`Resources/audits/accounts.txt`), `author_dossier_ingest_enabled` — audit export
+ Grok ingest only.

**Alert families** (`intelligence/alert_contracts.py`): per-family mode
`disabled | evaluation_preview | live`. Production cutover sets all five to
`live`. Activating `HIGH_ALPHA_AUTHOR_SIGNAL` reads 16b snapshots — it does
**not** enable intelligence-side TwitterFetcher monitor CRUD.

**Forbidden config intent:** no `intelligence_author_subscriptions` desired-state
table or reconciliation worker flags — ingress stays operator-owned upstream.
See `07-social-substrate.md` § Twitter monitor ingress ownership.

## TwitterFetcher & other providers

```python
TwitterFetcherConfig:
  base_url data.twitgram.xyz, api_key SecretStr, customer_id, batch_users_by_id_max 100,
  monitor_tier advanced, rate_limit_per_minute 120,
  scopesocial_launchpad_webhook_enabled, social_substrate

GeckoTerminalConfig: base https://api.geckoterminal.com/api/v2 version 20230302 RPM 30 timeout 20 retries 3 poll 30 sleep-between-nets 5 max_pages 1 candidate_limit 20 max_token_info 10 networks solana,base,bsc,eth,ton
RedisConfig: url ${REDIS_URL:redis://localhost:6379/2} timeouts socket_connect 2 socket 6 list_pop 3 max_connections 50 event_queue_name ds2:coordinator:events (socket_timeout must > list_pop)
```

## Trading / wallet / misc config

- `TradingRpcConfig` helius_mainnet_url, blockhash_refresh 5s, confirmation retry delay 1.2s.
- `TradingSenderConfig` fast_url `sender.helius-rpc.com/fast` tps 15.
- `PriorityFeeConfig` multiplier 1.5 max 40k min 1k micro-lamports, tips min 200k max 2M cu_buffer 15%, validators range.
- `BagsTraderConfig` api_base_url `api2.bags.fm` bearer_token, use_sender_for_buys True, slippage manual/auto/number, balance retry 3 0.5s, dedup ttl 60s, program ids.
- `CoordinatorConfig`: poll 2s, balance refresh 60s, `sol_reserve 25M lamports >0`, `dry_run True`, `enabled False`, safety poll 2s, dedup 60s, shutdown 120s, backfill delay 2s max_retries 1, retention 7d, metrics cache 60s, pruning 24h, maturation poll 30 window 3600 threshold 25% cooldown 180 batch 200 coalesce 100ms retries 3 capital_block 300 fee_buffer 2.5M candidate_retry 300.
- `CabalCheckConfig`: enabled False min_transfer 1 interval 1s max_first_buyers 10 (1-20) close_account_on_panic_sell True max_subscriptions 900 creator_sol_hurdle 0.05 buyer 0.5 supply_pct 50 cabal_cluster_threshold 3 hurdle_reduction 0.5 ping 20 sub_timeout 10 reconnect 5-60 sig cache ttl 300 max 1536.
- `TelegramConfig`: bot_token SecretStr webhook_secret path `/webhook/telegram`, allowed_users alias/role (Darwin 5797181458, CrypticEve 6271698574, Alberto 5352571550), defaults pool 15 backoff 2, destinations `global_default -1002418675576/121409` ops `-1002267506574/2289` delay, manual_trading enabled dry_run True buy `[0.05,0.12,0.25]` sell `[25,50,100]` cooldown 5s strategy manual user_keys `MANUAL_KEY_*` SecretStr validator requires key when live, timezone_offset 3.
- `WebConfig` docs enabled docs_auth env, twitter webhook poll 5s.
- `SolanaConfig` helius lists x5 rotation + wss x5, fallbacks, commitment processed.
- `BagsConfig` base `api2.bags.fm` bearer auth disabled (`bearer_first: false`), guest fallback enabled, indexing budget 60s, protocol `dbcij3...` fee_share v2 `FEE2...` v1 `FEEh...` LUT `Eq1EV...` launch marker `InitializeVirtualPoolWithSplToken` suffix `BAGS`.
- `WalletIntelligenceConfig` enabled policy v1 eligible base/bsc/ethereum deferred ton fresh window 24h fact types 8.
- `ProvidersConfig` policy `2026-06-24.v1` shared_coordination true provider_keys bags/dexscreener/scopedex/twitterfetcher/geckoterminal/pumpfun route_families 16 shared_scopes, budgets rpm/daily: bags launch 120/5k, dexscreener http 300/12k ws 30/3k, scopedex ws 30/3k http_token/pair 240/240k search 120/120k, etc.
- `ProjectConfig` name/chain/launchpad.
- `EffectiveConfig` aggregates all subconfigs + bot_name/bot_enabled.

## Lifecycle — `core/lifecycle.py`

```python
CleanupCallback = Callable[[], Awaitable[None] | None]

class LifecycleManager:
    def __init__(self): _shutdown_event / _cleanup_callbacks LIFO / _loop / _shutdown_triggered / _original_handlers / _shutdown_task
    @property shutdown_event -> Event  # raises outside run_context
    @property should_stop -> bool
    def register_cleanup(callback)  # append log cleanup_registered
    async def shutdown(self) -> None  # idempotent await existing task if triggered, log shutdown_initiated, set event, reversed LIFO log running/complete await if coroutine exception log cleanup_error continue, shutdown_complete count
    def _signal_handler(sig): log signal_received schedules shutdown create_task or call_soon_threadsafe
    def _install_signal_handlers() / _remove_signal_handlers()  # win32 only SIGINT else SIGINT+SIGTERM save original via getsignal installs via loop.add_signal_handler closure log installed warning on ValueError/OSError restores via signal.signal
    @asynccontextmanager def run_context(): if first entry captures loop creates Event reset triggered installs logs lifecycle_started yields catches CancelledError lifecycle_cancelled re-raise finally shutdown remove reset (enables reuse in tests) logs lifecycle_ended
```

Pattern: LIFO cleanup, signal via loop, tolerant no signal support, preserves `CancelledError`.
