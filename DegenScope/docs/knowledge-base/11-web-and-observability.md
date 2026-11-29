# 11 — Web, Monitoring, Analysis, Telegram

## FastAPI factory — `web/main.py`

```python
def create_app(lifecycle: LifecycleManager, config: EffectiveConfig) -> FastAPI
```

Lifespan `startup/shutdown`:

1. Telegram ACL sync `replace_telegram_acl()` from `telegram.allowed_users` → persistence ACL table
2. RPC client `SolanaRPCClient` Helius rotation + fallbacks, `PriorityFeeManager`, curve/mcap services
3. Trading clients `BagsDbcTrader, MeteoraDammV2Trader, PumpfunTrader`, strategies `Scalping, Fortress, Manual`
4. Services: `SocialSubstrateService`, `CatalystClusterEvaluator`,
   `ScopeDexWorker`, DexScreener listener
   `scopedex/dexscreener_events_listener.py`, `CopycatMetaWorker`,
   `GainerExitWorker`, `AttentionExitRepository/Worker` pump, GeckoTerminal
   runtime, `BagsOnchainListener`, `PumpfunListener`, enrichment
   `analysis/enrichment_worker.py`, trading coordinator, alert worker,
   background refresh, Telegram rate-limit cleanup
5. Routers: health, twitterfetcher, observability, telegram. Root `→ /health`.

Middleware: `DocsAuthMiddleware` protects `/docs, /redoc, /openapi.json` via Basic Auth when `docs_auth_enabled`.

## Routes — thin pattern

**Dir:** `web/routes/` re-exports 4 routers health, twitterfetcher, observability, telegram.

**Health** `routes/health.py`:

```python
@router.get("/health") -> HealthResponse(status, version)  # no auth, pure thin
```

**Observability** `routes/observability.py`:

- `prefix=/system` BasicAuth `security` dep `verify_credentials()` constant-time
- `GET /system/status` aggregates components sqlite, redis, supabase, discovery, scopedex, geckoterminal, trading + metrics active_positions, token counts `julianday` diff pipeline latency, trade failures, narrative clusters, runtime snapshot `shared/runtime_metrics.py`. Heavier than ideal thin route but contained for diagnostics reason.
- `GET /trading-readiness` validates RPC blockhash, router, wallet balances `sol_to_lamports`.

**Telegram** `routes/telegram.py`:

- Verifies `X-Telegram-Bot-Api-Secret-Token` constant-time
- `Update.de_json()`, extracts user_id ACL `is_telegram_user_allowed()`, sliding window rate limit 60/min `asyncio.Lock` + periodic prune `_RATE_WINDOW_CLEANUP_INTERVAL=300s`, fallback callback ack 0.85s to prevent spinner, delegates `dispatch_command / dispatch_callback`.
- Middleware `web/middleware/auth.py` + `docs_auth.py` 401 `WWW-Authenticate: Basic`.

**TwitterFetcher webhook** `routes/twitterfetcher.py`:

- `POST /webhooks/twitterfetcher` no inbound auth (HTTPS + Pydantic validation)
- Supported events `new_tweet, new_launchpad_tweet, tweet_detected`
- Discriminator check + cross-lane dedupe via Redis `claim_once()` TTL 23h `tweet_dedupe_key(user_id,tweet_id)` quick 200 OK
- `tweet_detected` fast lane → substrate upsert only
- `new_tweet` → `process_webhook()` trading models `trading/models.py` `TwitterDataWebhookPayload` event+data+meta validator backfilling author when `user.id_str` missing via monitored_id_str
- `new_launchpad_tweet` gated by `scopesocial_launchpad_webhook_enabled`
- Mirrors supported tweets into the substrate through
  `substrate_service.merge_upsert_from_webhook()`. The former write-only
  ScopeSocial `record_provider_event` launchpad branch and
  `scopesocial_enabled` gate are removed; the retained `new_tweet`
  `process_webhook()` path remains a separate trading/event contract.
- `GET /health` for verification probe.

Thin-route principle: dep retrieval from `app.state` (`config`, `store`), Pydantic validation `TwitterDataWebhookPayload`, error → HTTPException mapping, business delegated to services/store. Observability route intentionally heavier.

## Telegram — `telegram/` singleton + handlers

- `bot.py`: `get_bot()` thread-safe double-checked locking, `initialize_telegram_bot()` `HTTPXRequest` HTTP/2 pooling `max_pool_size` from `telegram.defaults.max_pool_size` 15 read 15 write 10 connect 5. `reset_bot()` for tests handles running loop shutdown via `run_coroutine_threadsafe` or new loop.

- `command_handlers.py` (789 LOC): dispatch map `/lookup /label /note /gate /tickerignore /volume /busiest /help` via `send_message_with_retry()` MarkdownV2.
  - `_format_timestamp_with_offset()` `timezone_offset -12..14 default 3` `Mon Day hh:mm:ss AM/PM (UTC ±X)`.
  - `/lookup token`: `store.lookup_by_token()` formats ticker CA status label blacklisted ⚫️/whitelisted ⚪️/neutral, score/6 bonded recipients labels trade triggers latest trade local time note.
  - Wallet lookup: label twitter link launches count other wallets 5 created tokens 10 trade triggers.
  - Twitter lookup screen_name link followers launches recipient appearances 10.
  - `/label <wallet> <text>` validates base58 32-44 upserts, `/note <key> <text>` strips @, `/gate blacklist|whitelist add|remove <id> [reason]` delegates store, `/tickerignore add|remove|list`, `/volume` sums spent/received net SOL, `/busiest` top5 bot_executed vs all_observed hours local tz bar `█` capped 20, `/help` list.

- `callback_handlers.py` (1122 LOC): prefixes from `message_formatter` `manual_buy:, manual_sell:, scalping_hold:, fortress_hold:, scalping_sell:, fortress_sell:, scope_report:, noop`.
  - Safety: idempotency via `manual_trade_callbacks` table `is_callback_processed()`, cooldown per mint monotonic tracker default 5s `telegram.manual_trading.cooldown_seconds`, position check sells require open, ACL already verified upstream.
  - `manual_buy`: parse mint+amount validate enabled+amount in `buy_amounts_sol` allowlist exact match 1e-9 checks cooldown token exists FK idempotency records callback immediate ack toast simulated vs live calls `trade_executor.execute_manual_buy()` with the operator-requested amount (no capital-policy rewrite) extracts executed_amount_sol `sol_spent` records cooldown `update_manual_callback_status()` executed. Failure path failed + reply markdown error.
  - `manual_sell` sell_percentages allowlist check open manual position owned by user.
  - HOLD/SELL fortress/scalping: validate `Pubkey.from_string()`, idempotency, open position strategy, requires coordinator `_handle_operator_catalyst / _handle_operator_sell()` toasts+replies.
  - Scope report drill-down `get_scope_report()` payload_json parses `ScopeAlertViewModel / ScopeAnalyzerReport / ScopeReviewDecision` formats `format_scope_alert_message` + chain action surface note.

- `execution_mode.py`: `manual_trading_is_simulated()` checks `config.telegram.manual_trading.dry_run`, `needs_live_trading_rpc()` true if auto live `trading.enabled + coordinator.dry_run false` OR manual live.

- `trade_executor.py` (1620 LOC): `ManualTradeResult` extends `BagsTradeResult` trade_id, `_get_manual_keypair()` resolves per-user key dict telegram_id→base58 SecretStr raises if missing, `_record_runner_definition_idempotent()` handles UQ `idx_runner_definitions_semantic_uq`.
  - `execute_manual_buy()`: trade lock `acquire_trade_lock()` mint+MANUAL+user_id abort if active. Dry_run path persists simulated `TradeTaken` sender simulation `manual_simulated` opportunity `direct_bags_lane` decision `manual_action_received` outcome `manual_unconfirmed` volume ledger manual simulated position simulation platform simulation entry_tokens amount*1000 estimate. Live: resolves keypair, venue via `resolve_execution_venue_with_store` + `_resolve_manual_route_platform()`, best-effort opportunity ledger (`_build_context` + `manual_action_received`; context failure does not block), **does not** call `evaluate_buy_policy` or rewrite `amount_sol`, checks SOL reserve, adaptive slippage `ManualStrategy.calculate_adaptive_slippage()`, executes via `bags_trader.execute_buy` or `coordinator.router.execute_buy` aggregated or pumpfun route needs lifecycle state route_family. Persists trade_taken runner definition/opportunity/decision/outcome ledger volume position open entry_trade_id entry_amount entry_tokens platform is_migrated owner_user_id `notify_trade_executed()` releases lock. Sell dry_run simulated closes position if >=100% else remaining tokens Decimal helpers `_calculate_partial_sell_tokens()` `_estimate_sell_notional_lamports()`. Live sell lookup open manual position owned by user determines platform/is_migrated sell amount DB source truth not live balance for 100% hard fails if entry_tokens missing partials may fetch live balance via bags/meteora traders slippage via TradeUrgency NORMAL executes via bags/meteora/router handling 100% ATA cleanup queued offline `queue_ata_cleanup()` decoupled updates position closed or remaining tokens.

## Monitoring — `monitoring/`

Already detailed in 09 for Bags + FeeShare + Cabal: `bags_onchain_listener`, `fee_claim_listener`, `insider_activity_listener`, `rpc_client`.

## Analysis — `analysis/`

- `__init__.py` re-exports risk helpers `RiskMetricsService`, narrative presenter, entity graph.
- `enrichment_worker.py`: `EnrichmentWorker` background poller `token_discovered` events cursor `get_consumer_cursor("enrichment_worker")`, backfill creator identities 500 on start loop poll `get_new_events` limit 10 `claim_event()` exclusive `_enrich_token()`: sequential identity resolve `IdentityResolver` + `materialize_creator_identities_for_mint()` fail-open IndexingTimeout parallel risk+twitter prefetch `asyncio.gather` `RiskMetricsService + ScoringResolver.prefetch_missing_profiles` then sequential `score_token()`, latency `runtime_metrics.observe("enrichment_latency_ms")`.
- `risk_metrics.py` (884 LOC): early insider/sniper/bundle `BuyRecord` buyer/slot/block_time/signature/initial_holding_raw `BuyerHolding` TypedDict `compute_burst_metrics()` dual windowing time-based first_n_seconds and slot-based first_n_slots unique buyers ratio slot_concentration max same slot max_coordinated_cluster_size unique buyers per slot buys_in_creation_slot extended window Fortaleza dual-window 180s fallback slot approximated 0.4s per slot `compute_buyer_clustering_metrics()` address age `getSignaturesForAddress` pagination 20 pages checks oldest tx against fresh threshold fresh_address_hours bounded concurrency semaphore max_requests_per_second `compute_buyers_holdings()` first 10 unique buyers % supply `TOTAL_SUPPLY_RAW` `_window_fully_indexed()` fetched sigs cover early endpoint zero-buyer trap `_probe_for_swaps()` probes oldest N signatures default 25 valid swap `extract_buy_from_tx()` prevents eager break pool init `compute_risk_metrics()` main orchestrator fetches pool sigs retry deadline first_n_seconds swap confirmation sticky flag signature count stability `implicit_stability_threshold` large >=10 implicitly stable to avoid 2s latency window completeness exponential backoff base**attempt then filters window sigs fetches txs semaphore concurrency sorts chronologically truncates max_tx_for_metrics burst metrics extended buyer clustering holdings creator initial/final holding extraction distinguishes verified zero vs failed extraction `dev_bought = initial>0` `dev_holds_initial = final>=initial if verified else True` fail-open.
- `risk_metrics_service.py` (361 LOC): orchestrates pool derivation+metrics persistence `compute_metrics_for_token()` idempotent check existing `risk_metrics_computed` event derives pool from launch tx `extract_pool_from_init_tx()` DBC program id updates token dbc_pool+creator+launch_slot/block_time launch_time_source pool_info/db/fallback detected_at computes metrics persists event upserts token_recipients creator+first 10 buyers raw holdings JSON for cabal monitoring.
- `marketcap_service.py` (413 LOC): Jupiter asset search `/assets/search` mcap/fdv/usd_price/supply TTL cache `time.monotonic()` clock immunity cache_ttl 5s dedicated SOL price cache 60s stale fallback returns last known even if expired to keep hurdle checks operational tenacity retry 3 exponential 1-4s retry_if_result None dedicated timeout SOL 10s vs 5s others `get_sol_price_usd`, `get_meteora_tvl` `/pools/{pool}` `clear_cache_for_mint()`, factory `create_marketcap_service_from_dict()` requires jupiter_base_url + meteora_api_base_url from services config.
- `curve_progress_service.py` (214 LOC): fetches bondingCurve progress from Jupiter normalizes 0-1 fraction vs 0-100% format label not cached volatility retry 3 exponential helpers `normalize_bonding_curve_progress`, `format_bonding_curve_progress_label`.
- `entity_graph.py` (1123 LOC): `materialize_launch_entity_graph()` shadow-only deterministic from evidence_records/tokens/opportunities/runners nodes launch/token_lifecycle/wallet/route/cohort same_slot same_early_window/candidate/outcome edges creator_of early_buyer_of appears_in_cohort bought_in_slot appears_in_same_early_window migrated_to observed_funding_relation associated_with_outcome feature snapshots creator_launch_count repeat early_distribution_rate evidence_completeness wallet_first_buyer_repeat cohort_prior_runner_association collapse_association same_slot_cluster_overlap pre/post migration distribution outcome cohorts validation `validate_relationship_claim()` Observed relationship: prefix.
- `narrative_cluster_presenter.py`: headline chain_scope+top2 terms title-cased priority label freshness label age minutes ambiguity/support labels map clear/ambiguous/competing/unsupported/unknown and supported/unsupported/unknown-needs-spike rendered lines.
- `coverage_latency_benchmark.py`: coverage latency benchmark report.
- `scoring/score_computer.py`: pure `followers_to_tier()`, `tier_score_to_name()`, `compute_score()` max all, `generate_score_breakdown()` tier_name concentration fresh_wallet unique buyers dev_bought/holds/verified lead ids/usernames max_coordinated_cluster_size unique_buyers_extended metrics_timestamp.
- `scoring/scoring_resolver.py`: `ScoringResolver` Bags new tokens query fee_recipients and creator via `token_recipients LEFT JOIN twitter_profiles LEFT JOIN creator_identities` enrich missing twitter profiles `SocialEnrichmentResolver.enrich_recipients()` (username profile lookup — **not** outbound tweet search; retained through social fresh-baseline cleanup) parallel compute tiers find social lead highest followers risk metrics map to breakdown first_10 holdings concentration sum fresh buys buyer windows dev flags coordinated cluster size persists `TokenScore` and `token_scored` event decision trace `BAGS_NEW_TOKENS|bags_social_scoring` gating `gating_followers_min` if passed batch fetch `get_enriched_known_data(wallets,usernames)` labels/notes/statuses build known_entities wallet/label/twitter/note/is_whitelisted/blacklisted gating_reason prior launches persist `alert_queued` trigger `SOCIAL_LEAD_SIGNAL` decision trace primary_alert.

## Shared — `shared/`

- `logging_config.py` (418 LOC): globals `_logging_configured`, `_logging_lock`, `_component_file_loggers`, `_error_file_logger`, constants `_OPERATIONAL_COMPONENTS` 15 names `alerting,analysis,core,geckoterminal,monitoring,narrative,persistence,pumpfun,scopedex,scopeforge,social,telegram,trading,wallet_intelligence,web` `_ERROR_LEVELS` error/critical helpers `_close_logger_handlers`, `_reset_component_file_loggers`, `_create_file_logger()` isolated no propagate FileHandler "%(message)s" mkdir `_init_component_file_loggers(dir,error_file,level)` per-component loggers `degenscope.component.{comp}` at `{dir}/{comp}.log` sorted plus errors.log `_resolve_component_name()` explicit component field if in set else parse logger name `degenscope_v2.<component>.` `_component_log_method`, `_route_to_component_files()` copies dict resolves level casefold component sets field writes json.dumps to component logger appropriate level plus error file if error/critical returns dict `redact_secrets()` recursive checks `SECRET_KEYS` exact case-insensitive or suffix `_{secret}` redacts "[REDACTED]" MutableMapping list/tuple/set namedtuple `_make` fallback `setup_logging(log_level INFO json_output False log_file None component_log_dir None error_log_file None enable_component_fanout True)` double-checked locking validates level stderr fallback handlers Stream stdout + optional FileHandler mkdir basicConfig format `%(message)s` suppress httpx/httpcore INFO→WARNING to avoid key leakage resolve component_log_dir provided or parent of log_file (no logs/components subdir) error file default `logs/errors.log` init fanout try OSError reset shared_processors merge_contextvars add_log_level add_logger_name TimeStamper iso StackInfoRenderer UnicodeDecoder redact_secrets CallsiteParameterAdder MODULE,FUNC_NAME,LINENO _route_to_component_files colorize if isatty no log_file JSONRenderer vs ConsoleRenderer plain_traceback `structlog.configure` BoundLogger dict LoggerFactory cache True.

- `constants.py` (86 LOC): `TOTAL_SUPPLY=1_000_000_000 TOKEN_DECIMALS=9 CIRCULATING 1e9 LAMPORTS_PER_SOL 1e9 RETRY_THRESHOLD 3 SOL_MINT WSOL same BAGS_TOKEN_AUTHORITY TOKEN_PROGRAM TOKEN_2022 ASSOCIATED_TOKEN PROGRAM SYSTEMIC_ADDRESSES frozenset System Program 111..., token programs, SysvarRent, ComputeBudget, BAGS authority, DBC program FhVo3... Pool Authority PDA excluded creator ID `SPL_TRANSFER_DISCRIMINATOR=3` `SECRET_KEYS` frozenset SOLANA_PRIVATE_KEY BAGS_BEARER_TOKENS SUPABASE_KEY TELEGRAM_BOT_TOKEN TWITTERFETCHER_API_KEY GEYSER_API_TOKEN suffixes private_key secret_key api_key bearer_tokens auth_token access_token refresh_token password secret plus signature tx_signature`.

- Other: `decimal_utils.py` helpers, `json_utils.py` `to_json()`, `measurement_telemetry.py` `MeasurementTelemetrySink`, `runtime_metrics.py` `runtime_metrics.observe/increment`, `url_security.py` `redact_url`.
