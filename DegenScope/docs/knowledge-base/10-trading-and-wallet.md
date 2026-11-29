# 10 — Trading and Wallet Intelligence

## Trading coordinator — `trading/coordinator.py` (>256KB)

Event-driven consuming `ds2:coordinator:events` Redis `BLPOP` with SQL poll fallback, coalescing, immediate handling `insider_dump_detected` and `tweet_catalyst` bypass.

- Loop: cursor via `get_consumer_cursor`, `list_events_after` type filter, `claim_event()` exclusive leased `lease_seconds 60`, building `TokenContext` from store, running strategies `validate→should_enter/should_exit`, enforcing tradeability + capital_policy, handling operator catalysts, runner definitions/opportunities/decisions/outcomes ledger, background refresh, wallet balance, twitter monitor lifecycle, `notify_trade_executed()` for manual.
- Immediate bypass: `insider_dump_detected` triggers `PANIC_SELL` path regardless queue depth.
- Tweet catalyst `tweet_catalyst` bypass coalescing.
- Trade lock per `(mint+strategy+owner)` via store `acquire_trade_lock()` abort if active.

## Router — `trading/router.py` (939 LOC)

```python
RouteDecision: PRIMARY_BAGS, PRIMARY_PUMPFUN, PRIMARY_AGGREGATOR_MANUAL, FALLBACK_JUPITER

TradingRouter:
  init config, bags_trader, jupiter_client, pumpfun_trader optional, slippage_calculator callable
  _execute_jupiter_buy_route / sell_route: slippage via calculator else config default, get quote Jupiter input SOL output token amount lamports fetch swap template fetch_swap_transaction_template optimize_and_sign via optimizer handles LUT sender send via sender if use_sender_for_fallback else trading_client confirm returns TradeResult route_platform aggregator/manual_aggregator reason codes
```

- Normalizes `route_platform` aggregator vs bags vs pumpfun vs jupiter.
- For pumpfun route delegates to `pumpfun_trader` with lifecycle/approval flags.
- Bags primary attempt first, if fails logs warning, checks `enable_jupiter_fallback`, fallback with `classify_bags_error_message()` auth failure critical `primary_bags_route_auth_degraded`.
- Sell similar ATA balance lookup for `sell_all` via `bags_trader.get_ata` + `trading_client.get_token_account_balance` zero balances path.

## Capital policy — `trading/capital_policy.py`

Pure function:

```python
def evaluate_capital_allocation(req: CapitalAllocationRequest) -> CapitalAllocationDecision

Caps: requested by tradeability_permitted, available_after_reserve, strategy_position_cap, platform_cap, correlation_cap
Blocks: open_positions >= max_concurrent or reserve exhausted status blocked
Status: blocked|downsized|eligible reasons position_cap_reached/reserve_exhausted/tradeability_permitted_zero/downsized_by_policy (automated Fortress/Scalping only; manual keyboard/`/buy` amounts are never policy-downsized)

def build_capital_guidance() presentation
```

## Tradeability — `trading/tradeability.py`

```python
def evaluate_tradeability(req: TradeabilityRequest) -> TradeabilityDecision

Checks: route_state unavailable|blocked, exit_route unavailable, quote missing/freshness unknown/stale freshness_deadline, impact/slippage unknown, impact>max → degraded if allow_downsize safe_max>0 else blocked, slippage>max → degraded/blocked, safe_max downsize
```

## Slippage engine — `trading/slippage_engine.py`

```python
SlippageMode: fixed|adaptive|aggressive|conservative
Config: default 500 bps min 200 max 1500 aggressive 1500 conservative 1000
MarketConditions: curve_progress, pool_reserve_sol, trade_size_lamports, is_buy, volatility

def calculate_slippage():
  fixed→default
  aggressive/conservative
  adaptive factors: early curve <10% +100bps <30% +50bps >80% +75bps near grad >50% -25bps, trade size ratio >5% + ratio*500 <1% -20bps, volatility >2 +100 >1 +50, sell +25bps clamp min/max reasoning string debug log
```

## Strategies base — `trading/strategies/base.py`

```python
StrategyAction: HOLD|SKIP|BUY|SELL|SELL_ALL|PANIC_SELL
TradeUrgency: ... NORMAL, HIGH, CRITICAL etc

StrategyDecision(action, reason, sell_percentage, urgency, metadata state_transition)
TokenContext: mint, curve_progress, is_migrated, launchpad_platform/protocol, current_price_usd, market_cap_usd, has_position, position_id, owning_strategy, entry_price/time, position_tokens int+current Decimal, cost_basis_sol, current_value_sol, tier SocialTier, social_lead_twitter_id, tweet_catalyst, operator_catalyst, insider_dump+at, unique_buyers_first_window/extended, metrics_timestamp, first_10_concentration, fresh_wallet_count, dev_bought/holds/verified, max_coordinated_cluster_size, risk_metrics_available bool
  pnl multiple prefers SOL cost_basis vs current_value else price_usd ratio hold seconds TZ-aware
StrategyConfig: enabled, buy_amount, max_concurrent, wallet_private_key masked repr

class BaseStrategy ABC:
  abstract name: str, strategy_version v1, validate_token, should_enter, should_exit
  calculate_adaptive_slippage() maps urgency CRITICAL→conservative HIGH→aggressive NORMAL→adaptive etc
  calculate_hold_seconds / pnl_multiple
```

## Scalping — `trading/strategies/scalping.py`

```python
ScalpingConfig: max_curve_entry 15%, min_unique_buyers 3, TP1 1.5x 50% TP2 2x timeout 180s trailing 15% graduation 90%, cabal threshold 3, concentration 20%, fresh 5, backfill exit_on_dev_never_bought

Factory create_scalping_config_from_dict() validates required fields

State _take_profit_1_taken map mint→bool, _peaks mint→float
validate_token():
  ultra-early bypass when curve None and risk_metrics_available false → pass else respect
  cluster guard >=threshold → cabal_cluster_detected
  unique_buyers None→insufficient, <min→fail
  dev_bought/holds/insider dump when metrics available, concentration>=max→high_concentration, fresh>=max→too_many_fresh
should_enter(): skip if has_position curve>=max→too_high validate filter BUY
check_backfill_threshold(metrics, cabal_config) called after ultra-early entry: max_cluster, dev_holds_initial fail-open default True, dev_bought if flag, unique_buyers, concentration, fresh logs warnings returns is_safe false reason
should_exit():
  no_position→HOLD
  insider_dump → PANIC_SELL CRITICAL 100%
  graduation >=90% → SELL_ALL CRITICAL
  catalyst detected → trailing mode peak*(1-trailing%) hit→SELL_ALL HIGH else HOLD
  silence mode timeout>= → SELL_ALL HIGH, TP2>=2x→SELL_ALL 100%, TP1>=1.5x if not taken→SELL 50% metadata take_profit_1
restore_position_tracking strict bool restore true/false/1/0 peak float
```

## Fortress — `trading/strategies/fortress.py`

```python
FortressConfig: min_curve 25% max 40%, min_tier small, max_first_10_conc 20% max_fresh 5 min_buyers 3 cabal 3, principal multiple 2x pct 50%, pre stop 30% post trailing 20%, max_hold 7h
TierExitTargets: small 75k 100%, medium 100k 50% 500k 100%, large 500k 25% 1M 25% 5M 100%, major EMA enabled true

State _principal_taken, _tier_step, _peaks
validate_token(): requires risk_metrics_available, tier parsing SocialTier.from_string min/current order micro<small<medium<large<major<mega, conc, fresh, cluster >=threshold, effective buyers extended>0 else first <min→insufficient
should_enter(): skip if has_position curve None/unavailable outside 25-40% dev_bought scenarios insider_dump→skip dev_holds false→skip creator_holding_unverified→skip (permits entry when dev never bought per Trading_Strategies.md) then filters BUY
should_exit():
  insider_dump → PANIC_SELL if dump at > entry_time else historical ignored HOLD
  dev_dumped_initial when dev_bought true and dev_holds false → PANIC_SELL
  operator catalyst → trailing stop post-migration style
  time_cap 7h → SELL_ALL HIGH
  stop loss pre hard threshold=1-pre_pct/100 else post trailing peak*(1-post_pct/100)
  principal exit 2x → SELL 50% transition principal_taken
  tiered moonbag if is_migrated: market_cap vs targets per tier tier_step state medium/large progression returns SELL/SELL_ALL Large/major pending EMA hold
  backfill similar effective buyers
```

## Manual — `trading/strategies/manual.py`

`ManualStrategyConfig buy_amounts [0.05,0.12,0.25] sell [25,50,100] cooldown 5s, ManualStrategy always SKIP enter manual_always_valid and HOLD exit never auto.

## Bags / Meteora / Jupiter traders

- `bags_dbc_trader.py`: Uses Bags API `/api/v1/trade/quote` and `/swap` template rebuilds tx locally with `TransactionOptimizer` priority fees CU limits Jito tips trading via `TradingClient` RPC supports `use_sender_for_buys` token_program IDs from config event dedup TTL balance retry.
- `meteora_damm_v2_trader.py`: Direct DAMM v2 program `cpamdpZCGK...` swap discriminator `248,198,158,145,225,117,135,200` config api_base base_url slippage program IDs max retries backoff balance retries pool struct address/base/quote mint/reserves/lp fee_rate pubkey helpers from config.
- `jupiter_client.py`: Jupiter Lite `/quote` + swap template LUT-aware reconstruction signing Sender tip insertion optimizer `JupiterClient` config trading_client sender_client priority_fee_manager token_program.

Remaining trading files: `background_refresh.py` position refresh, `priority_fee_manager.py`, `sender.py` Helius Sender, `transaction_optimizer.py` shared optimizer, `tweet_matching.py` extract_bags_mint + tweet_mentions_mint, `twitter_monitor_manager.py` trade-scoped monitor lifecycle, `wallet_balance_service.py`, `webhook_handler.py`, `models.py` Twitter Fetcher webhook Pydantic.

## Wallet intelligence — `wallet_intelligence/`

Fresh-launch EVM wallet intel guard.

- `__init__.py` re-exports public contract.

### Eligibility `wallet_intelligence/eligibility.py`

```python
WalletEligibilityRequest: TokenIdentity, SubjectRef, candidate_status fresh|progress|graduated|og|unknown, lineage_status, first_seen, policy_requested, fact types, observed_at
Decision eligible|rejected|deferred|unknown
Logic: chain in deferred ton→ton_deferred_until_provider_contract reject chain_not_eligible, policy_not_requested→deferred, lineage missing→unknown, candidate_status unknown→unknown first_seen missing→unknown, lineage_not_verified only verified_on_curve|verified_graduated|verified_origin_lineage allowed else rejected, candidate_not_fresh→rejected outside_fresh_launch_window 24h→rejected. Eligible yields WalletRequestShell reason_codes eligible_chain/policy/lineage_verified/fresh_window_ok

evaluate_wallet_eligibility_from_config() uses WalletIntelligenceConfig
```

### Evidence `wallet_intelligence/evidence.py`

- `WalletFactType` 8 literals `creator_dev_wallet, early_buyers, sell_transfer_behavior, prior_tokens, ath_sell_market_cap_history, hold_time, wallet_balance, smart_wallet_tags, top_trader_tags`.
- `WalletEvidence` v1 evidence_id deterministic hash candidate+wallet SubjectRef fact_type provider casefold value_or_value_ref observed_at/fresh_until TTL capability_state normalized confidence 0-1 explanation source_event_id/pointer schema version request_shell_id. Methods fresh_until, _evidence_payload, to_evidence_record evidence_type wallet_evidence precedence provider_evidence, to_storage_row SQLite-friendly JSON.
- `WalletRequestShell` v1 shell_id hash candidate ref chain identity_key status lineage first_seen window seconds fact types policy_version reason_codes.
- `WalletVerdict` positive/caution/unknown reason_codes missing/stale/rate_limited/contradictory evidence_ids verdict_context.
- `classify_wallet_verdict()` counts usable available_authoritative/observed/derived + fresh vs degraded verdict complete/partial/degraded/absent/policy_not_requested.
- Helper `build_wallet_subject_ref()` validates EVM 0x40 lowercased base/bsc/ethereum.

### Provider `wallet_intelligence/provider.py`

- `WalletSourceName` scopedex/geckoterminal/pumpfun/twitterfetcher status success/partial/unsupported/rate_limited/outage `DEFAULT_SOURCE_PRECEDENCE` scopedex,geckoterminal,pumpfun,twitterfetcher.
- `WalletSourceObservation` bounded fact, Request envelope, Response bounded, Protocol `WalletSourceClient` async fetch.
- `WalletEvidenceRouter`:
  - if not eligible / no shell → unknown verdict wallet_eligibility_not_eligible
  - else iterates precedence missing client→unsupported source_client_missing exception→outage source_fetch_exception builds evidence via `build_wallet_evidence_from_source_observation` selects preferred per fact via `select_preferred_wallet_evidence()` usable first then precedence index then newest observed_at.
- `build_wallet_analysis_view()` projection coverage rows + source summaries.
- `route_wallet_evidence()` convenience wrapper + records `source_decision_trace` family `SCOPEWALLET_INTERNAL_EVIDENCE` when store present.

## Slippage / priority / sender plumbing

- `background_refresh.py`: position/mcap/curve refresh loop.
- `priority_fee_manager.py`: fee estimation from Helius, multiplier, tips.
- `sender.py`: Helius Sender fast endpoint `sender.helius-rpc.com/fast` TPS limit 15.
- `transaction_optimizer.py`: shared LUT handling, CU limit, tip insertion, signing.
- `wallet_balance_service.py`: wallet SOL balance polling.
- `tweet_matching.py`: Bags mint extraction from tweet + mention detection.
- `twitter_monitor_manager.py`: trade-scoped Twitter monitor lifecycle per `monitoring/` bindings.

## Safety invariants

- Config defaults keep trading disabled; `CoordinatorConfig enabled False dry_run True`; strategies require `private_key` non-empty when enabled live else warning `fortress_private_key_missing`.
- No hidden execution path via intelligence/eligibility/capital policy; trading must be explicit `trading.enabled + coordinator.dry_run false` matrix (see README dry_run matrix) vs manual `manual_trading.dry_run` independent.
- `dev_bought` guard: only when true that `dev_holds_initial` meaningful; prevents false rug detection when dev never bought (per `Trading_Strategies.md` fortieth).
- `max_coordinated_cluster_size >= cabal_cluster_threshold` signals bundling → dynamic hurdle reduction `hurdle_reduction_factor` + cluster guard reject.
