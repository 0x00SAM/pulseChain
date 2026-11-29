# DegenScope-V2-Production Discrepancy Log

Canonical destination for behavioral config/contract changes per
`Resources/prompts/production_integrity_remediation/10h_documentation_taxonomy_and_discrepancy_log_sync.md`.

Each entry records a behavior change that diverges from a prior documented
contract, the config flag that gates it, its scope, the supporting evidence, and
the rollback path.

---

## 2026-07-21 — Solana-only ScopeDex runtime (BSC/TON disabled)

- **Change:**
  - Disabled all enabled BSC/TON ScopeDex presets (`bsc_fourmeme_*`,
    `ton_uranus_*` gainers + launchpad_discovery).
  - GeckoTerminal polling: `supported_networks` → Solana only.
  - Chain scheduling: `hot:solana` receives all 12 hot workers / 8192 queue;
    removed `hot:bsc` / `hot:ton` partition blocks.
  - DexScreener CTO polling: `cto_chain_ids` → Solana only.
  - Wallet intel: removed `bsc` from `eligible_chain_ids` (`ton` stays deferred).
  - Chain profiles + launchpad registry entries for BSC/TON set `enabled: false`.
- **Config:** `config/scopedex/presets.yaml`, `config/config.yaml`
  (`geckoterminal`, `scopedex.scheduling`, `dexscreener_events`,
  `wallet_intelligence`), `config/scopedex/chain_profiles.yaml`,
  `config/launchpads/bsc.yaml`, `config/launchpads/ton.yaml`.
- **Evidence:** Operator request to eliminate BSC queue flood while tuning
  Solana alert-first scheduling post prompt 34.
- **Rollback:** Re-enable BSC/TON presets; restore three-chain scheduling block
  (solana 8 / bsc 3 / ton 1); restore gecko networks + `cto_chain_ids` + wallet
  `eligible_chain_ids` + chain profile/launchpad `enabled: true`.

---

## 2026-07-21 — ScopeDex chain-fair scheduling + alert-first enrich (prompt 34)

- **Change:**
  - Chain-partitioned hot queues/workers: `hot:solana` (8), `hot:bsc` (3),
    `hot:ton` (1); cold lane unchanged (4 workers, CTO `priority=-10`).
  - M5-aware priority for `argus_gainers`; dedupe priority upgrade within
    60s TTL when WS m5 rises.
  - WS sub-pools: discovery 3 + enrich 1 under total cap 4.
  - `alert_first` enrich profile on all six enabled `argus_gainers` presets:
    HTTP snapshot → gates → `alert_queued` before holders/pairs-search; cold
    follow-up via forensic sink.
  - Metrics: `chain_id`, `preset_id`, `enrich_profile` on enrich lag; 
    `latency_samples.workflow_kind=scopedex_alert_delivery`.
  - Provider budget auto-scale with worker pool sum (floor 240/min pair/token).
- **Config:** `scopedex.scheduling.*`, preset `enrich_profile: alert_first`,
  `scopedex.scheduling.ws_pools`, `scopedex.scheduling.provider_budget`.
- **Evidence:** Prompt 34 Bruno/BSC panda forensic class; plan
  `scopedex_enrich_remediation_5df9caa5`.
- **Rollback:** Set `scopedex.scheduling.enabled: false` to restore monolithic
  hot queue + top-level worker counts; remove preset `enrich_profile` overrides
  to restore full enrich before alert gates.

---

## 2026-07-21 — audit-p14: ScopeDex prompt 14 partial implementation status (prompt 34 baseline)

- **Change:** Document live status of
  `14_scopedex_enrich_concurrency_hot_cold_lanes_and_storage_scaling.md`
  before prompt 34 chain-fair scheduling delivery. **Done:** multi-worker
  capacity lift (`hot_lane_worker_count: 12`, `cold_lane_worker_count: 4`),
  `queue_max_entries: 8192`, `ScopeDexForensicSink` post-alert async persist,
  `scopedex/ws_concurrency.py` + `ws_max_concurrent: 4` (2026-07-21 CF probe).
  **Not done (prompt 34 owns):** chain-partitioned queues, m5-aware priority,
  dedupe priority upgrade, WS discovery/enrich sub-pools, alert-first pre-I/O
  split, provider budget auto-scale with worker pools, Redis snapshot mirror.
- **Errata (ARCH-03):** Prompt 14 claimed `launchpad_discovery` priority
  inversion starves `argus_gainers`. Live code assigns `argus_gainers=0`,
  `launchpad_discovery=1`. Bruno/BSC panda-class lag is **shared hot-queue
  volume contention** (~76% BSC four.meme completions in spike window), not
  role priority inversion.
- **Evidence:** Bruno incident SQLite (`market_snapshots.observed_at`→
  `received_at` 833s); prompt 34 findings BRUNO-01…04, LAG-01…05, ARCH-01…08;
  live `scopedex/worker.py` `_enqueue_observation` priority assignment.
- **Rollback:** N/A (documentation-only entry).

---

## 2026-07-21 — Limit BUY UX + Jupiter Swap API v2 (Lite Metis v1 false TOKEN_NOT_TRADABLE)

- **Change:**
  - Operator Limit BUY/SELL copy: show **MC** (not SOL/token),
    `Expires in: XmYs (h:mm AM/PM)` via `telegram.timezone_offset_hours`,
    trying line `⏳ Trying limit BUY for … of $TICKER.`, drop user-facing
    failed footer; no em dashes on touched limit strings.
  - Migrate `trading.jupiter.api_base_url` from
    `https://lite-api.jup.ag/swap/v1` to `https://api.jup.ag/swap/v2`.
    `JupiterClient` now uses `GET /order` (+ `POST /execute`); order txs are
    signed as-is (no Sender tip rewrite). Optional `api_key` /
    `JUPITER_API_KEY` as `x-api-key`.
  - Jupiter buy/sell failures use `jupiter_*` reason codes (never
    `pumpfun_quote_failed` for Jupiter misses).
  - **No Meteora secondary** for pumpswap (aggregator remains Jupiter).

- **Config:** `trading.jupiter.api_base_url`, `trading.jupiter.api_key`
  (`${JUPITER_API_KEY:}`), formatters consume `telegram.timezone_offset_hours`.

- **Evidence:** Incident order `01ky20d37anchztv8vg1g57y89` /
  mint `CV3GLC8…pump` — Lite v1 `TOKEN_NOT_TRADABLE` while pair is ~112d
  PumpSwap-liquid; operator Solscan
  `9P71bTZAwa8my5XaRThFU9bgWRLs2YrYPkDEPNNEZmdSaZ9mR48ntsT8uKvBnuanhEYSuWYrpTPmzKS1wqRJnEP`
  (Jupiter RouteV2 → PumpSwap). Live probe: v1 quote 400 vs v2 `/order`
  200 `Pump.fun Amm`. Prior “fresh migration” RCA retracted.

- **Rollback:** Restore `api_base_url: https://lite-api.jup.ag/swap/v1` and
  prior quote+swap client only if Swap v2 regresses; do **not** reintroduce
  Meteora as pumpswap secondary.

---

## 2026-07-20 — Manual Solana limit orders (poll + market fill)

### Genesis (2026-07-20) — core product from
`.cursor/plans/solana_limit_orders_2b09bcd0.plan.md` /
`Resources/prompts/solana_manual_limit_orders_implementation.md`

- **Change:** Operators can arm Solana limit BUY (−15/−30/−50 dip, two-step
  size) and limit SELL (+30/+50/+75 ROI, 100% position) from Telegram.
  - Durable SQLite `manual_limit_orders` (+ optional `manual_limit_order_drafts`
    fallback); Redis drafts for two-step buy (`dict[str, str]` + SQLite if
    Redis write fails).
  - `LimitOrderWorker` polls, claims `pending→executing` with
    `execution_key`, re-quotes, enforces `max_price_impact_pct`, and
    market-fills via existing `execute_manual_buy` / `execute_manual_sell`
    (Bags/Pump/Jupiter **swap** only — **no** Jupiter Limit Order API).
  - Lifecycle beside `ManualPositionMilestoneWorker` under
    `trading.enabled` in `web/main.py`.
  - Shared buy-spot (`trading/buy_spot_price.py`) and ROI helpers
    (`trading/manual_position_math.py` / `remaining_cost_basis_sol`).
  - Unified Solana keyboards: Limit BUY on trade actions; Limit SELL on
    **every** market and limit buy success path (`create_trade_action_keyboard`,
    `create_scope_alert_keyboard`, `build_manual_position_keyboard`).
  - OCO: first successful 100% limit-sell fill cancels sibling limit sells
    for that position; pending limit buys cancel after successful buy;
    remaining limit sells cancel after any 100% position close.
  - Milestone TP alerts suppressed when a matching limit sell is
    pending/executing/filled.
  - Manual sell PnL corrected to use `remaining_cost_basis_sol`.
  - Limit callbacks use `build_telegram_callback_data` (64-byte budget);
    Cancel / Cancel-all via `lc:` / `lc_all:`.
- **Why:** Resting limits that still settle through DegenScope’s existing
  swap stack without third-party limit-book fees.
- **Config (genesis):** `telegram.manual_trading.limit_orders` — `enabled`,
  `poll_interval_seconds` (initially 5.0), `buy_dip_pcts`, `sell_tp_pcts`,
  `max_open_orders_per_user: 20`, `draft_ttl_seconds: 600`,
  `executing_stale_seconds: 120`, `max_price_impact_pct: 0.05`, optional
  `probe_amount_sol` else first `buy_amounts_sol`.
- **Tradeability note:** Market manual buys still bypass coordinator
  capital/tradeability evaluation (unchanged). Limit fills add an
  **explicit** `max_price_impact_pct` gate at arm preview and fill-time
  re-quote (Bags/Jupiter `TradeQuote.price_impact_pct`; pump-native
  derived vs mid). Unknown impact (including marketcap-only spot with
  `price_impact_pct=None`) aborts arm/fill — intentional finance-safe
  contract, not a soft allow.
- **Out of scope (genesis, still locked):** Scalping/Fortress auto limits;
  Jupiter Limit/Trigger/DCA; DexScreener/ScopeDex as mark price; trailing
  or SL limit sells; partial limit sells; rewriting legacy market BUY/SELL
  callback f-strings.

### Follow-up (2026-07-21) — operator feedback /
`.cursor/plans/limit_buy_ttl_f8752651.plan.md`

- **Change:** Dip-catch robustness + inventory UX on top of the genesis
  stack (same fill path; no second swap stack).
  - Resting Limit BUY `expires_at = now + buy_order_ttl_seconds` (default
    **300**, `ge=30`); worker expires **pending** buys only →
    `cancelled` + `error_reason='ttl_expired'` + Telegram notify
    (`expire_pending_manual_limit_buys` before mint eval).
  - Limit SELL remains intentional **GTC** (`expires_at` NULL) until OCO /
    100% close / Cancel.
  - Arm-time reject when live spot is already at/below the dip trigger
    (`already_at_trigger`) — after spot quote, **before** impact gate.
  - Armed-ack shows remaining TTL; expired formatter for notify.
  - Limit worker `poll_interval_seconds: 2.0` (model + YAML); **milestones
    stay 5.0**.
  - Existing DBs: `_migrate_manual_limit_order_expires_at` adds
    `expires_at` + index; grace backfill `now+300s` for open buys with
    NULL TTL (avoids instant mass-cancel on first boot).
  - Granular `/limits` inventory: list all / `buys|sells` / `<mint>` /
    `cancel <order_id>` / `cancelall <mint>` / `help`; Cancel buttons
    reuse `lc:` / `lc_all:` (max 8); cancel-all only when mint-filtered or
    all rows share one mint — never global multi-mint cancel-all.
- **Why:** Dip buys must not sit GTC into late dumps; operators need
  inventory/cancel without hunting armed acks.
- **Config (current, supersedes genesis poll default):** same nested
  `limit_orders` block with `poll_interval_seconds: 2.0` and
  `buy_order_ttl_seconds: 300`.
- **Out of scope (follow-up, still locked):** Illiquid / LP-pull /
  migration guards on the limit path (parity with market manual); sell-side
  TTL; metrics dashboards.

### Shared evidence / rollback

- **Evidence:** plan `.cursor/plans/solana_limit_orders_2b09bcd0.plan.md`;
  plan `.cursor/plans/limit_buy_ttl_f8752651.plan.md`;
  prompt `Resources/prompts/solana_manual_limit_orders_implementation.md`
  (§1 genesis + §1b settled follow-up);
  tests `tests/test_manual_limit_orders.py`.
- **Rollback:** set `telegram.manual_trading.limit_orders.enabled: false`,
  or raise `buy_order_ttl_seconds` for TTL-only soften. Durable rows remain
  cancellable via Cancel / Cancel-all / `/limits`; worker does not start
  when disabled. No schema drop required.

---

## 2026-07-19 — Filter Pump.fun Mayhem-mode tokens from ScopeDex admission

- **Change:** ScopeDex `solana_pumpfun_gainers_m5` admission now rejects
  Pump.fun **Mayhem-mode** tokens. Detected from the **same** late-bind
  `GET /coins/{mint}` payload already fetched for origin provenance (no extra
  API call): a token is Mayhem iff the body has a non-null `mayhem` object
  (`{"state","mode","complete_reason"}`) and/or a populated `mayhem_state`.
  `origin_provenance.parse_pump_origin_payload` now captures
  `is_mayhem` / `mayhem_mode` / `mayhem_state` and stamps them into the
  `pump_api_origin` audit; the worker skips with reason
  `pump_mayhem_mode_blocked` (counter `scopedex_pump_mayhem_blocked_total`)
  before venue/lineage.
- **Why:** Owner report + live probe: Mayhem tokens (e.g. `$BTC`
  `BbyGL9dwXzWEFkzVv9Jto8V53cg6LF2sGG87hD2mpump` mcap ~$257,
  `$ESP` `4q1T57E6JJA6c1qCYHx7abA68jjw85dQwuDVPpeApump` mcap ~$0.45) have
  total-loss risk and unpredictable liquidity; pump.fun itself warns. They
  surfaced as Mid Reheat alerts. The prompt-33 late-bind origin proof is what
  let graduated pumpswap Mayhem tokens pass lineage, so the filter belongs at
  that same seam. Non-Mayhem tokens omit both keys (contrast samples
  `WORLDCUP`/`SPCXAI`/`IMT` — `mayhem` absent).
- **Config:** `scopedex.lineage_origin.block_mayhem_mode: true` (live YAML +
  Pydantic default true).
- **Evidence:** probe `playground/out/pump_mayhem_category/probe_report.json`;
  spike `playground/tests/pump_mayhem_category_spike.py`; tests in
  `tests/test_scopedex_pump_api_origin.py`
  (`test_parse_pump_origin_detects_mayhem_mode`,
  `test_late_bind_stamps_mayhem_flag`).
- **Residual (impact-classified):** On-curve `dexId=pumpfun` candidates skip the
  Pump API (origin already known) so Mayhem is not API-detected there —
  **measurement gap**, `blocks_implementation: false` (reported samples are all
  graduated pumpswap, which are covered). Materiality-failing Mayhem tokens are
  never alerted regardless.
- **Rollback:** Set `scopedex.lineage_origin.block_mayhem_mode: false`.

---

## 2026-07-18 — Pump lifecycle authority + tip-less Sender skip + pre-send 6001 retry

- **Change:** (1) `TransactionOptimizer.optimize_and_sign` returns
  `OptimizedTransaction(tx, sender_eligible)`. Size-envelope sim tip-less
  rebuilds set `sender_eligible=False`; Jupiter/Bags/router send arms RPC-send
  only and never call Helius Sender for tip-less txs. (2) Shared
  `trading/pump_lifecycle.resolve_pump_migration_state` resolves pump
  on-curve vs migrated from durable `token_global_state.is_bonded`, then
  Jupiter `bondingCurve >= 100`, then on-chain BondingCurve `complete`;
  persists `set_bonded_state` when live/on-chain proves graduation. Manual
  buy/sell feed that state into venue resolve and no longer overwrite
  route_family from coordinator context. Coordinator `_build_context` uses
  the same helper (never reads nonexistent `global_state.is_migrated`).
  (3) Jupiter buy/sell exception path runs one same-venue fill-retry when
  `classify_execution_error` is slippage (covers pre-send sim `6001`).
- **Why:** Manual buys `Hcfn…pump` / `9Lx4…pump`: tip-less size-skip tx was
  still submitted to Sender (`must send a tip of at least 200000`); venue
  logged suffix `on_curve` then silently flipped to pumpswap; pre-send
  `6001` skipped fill-retry.
- **Config:** None (code-path). Tip floor `min_tip_lamports: 200_000`
  unchanged (failure was missing tip, not tip amount).
- **Evidence:** Soak `logs/trading.log` ~20:03Z / 20:13Z; Jupiter
  `bondingCurve=100` + `graduatedPool` for both mints; tests
  `tests/test_pump_lifecycle_venue.py`, `tests/test_sender_size_recovery.py`,
  `tests/test_trading_robustness_prompt31.py`.
- **Rollback:** Revert `transaction_optimizer.py`, `jupiter_client.py`,
  `bags_dbc_trader.py`, `router.py`, `pump_lifecycle.py`, `curve_native.py`
  complete parse/fetch, `trade_executor.py`, `coordinator.py` (+ tests).
  Do **not** re-enable tip-less Sender submission or suffix-only lifecycle.

---

## 2026-07-18 — ScopeDex pumpfun gainer late-bind Pump API origin (prompt 33)

- **Prompt:** `production_integrity_remediation_33`
- **Change:** Graduated `solana_pumpfun_gainers_m5` candidates that pass cheap
  Dex Fresh/Mid/OG materiality may call Pump frontend-api
  `GET /coins/{mint}` once. Provenance requires `program=pump` and non-empty
  `bonding_curve` (not HTTP 200 alone; not `*pump`+`pumpswap`). On success,
  stamp `pump_api_proven_launchpad_id` / `launchpad_origin_source=pump_frontend_api`
  into lineage facts and prefer API `pump_swap_pool` for venue (retarget before
  venue gate). Stamp-once on `alert_queued` trace context. Dedicated lifecycle
  `PumpApiClient` for ScopeDex (intelligence URL/token fields only; independent
  of attention shadow runtime). `PumpApiClient` now uses Gecko-style process-local
  RPM throttle + bounded retries for 429/5xx/timeout/transport; `Retry-After`
  honored but capped (`max_retry_after_seconds`, default 15) because CF returned
  `Retry-After: 300` under sustained load.
- **Why:** DexScreener does not supply graduated pumpfun origin; unscoped m5
  board mass-failed `missing_live_launchpad_origin_proof` /
  `non_launchpad_lineage` while venue often passed via suffix proof. Retracted
  unsafe draft that treated suffix+PumpSwap as origin. Rate limits are real:
  short bursts stayed 200; sustained concurrency 30 hit 429.
- **Config:** `scopedex.lineage_origin.pump_api_origin_enabled: true` (live YAML);
  reuses `pumpfun.intelligence.frontend_api_base_url` / `api_token`; new
  `pumpfun.intelligence.rate_limit_rpm` (120), `max_retries` (3),
  `retry_delay_seconds` (1.0), `max_retry_after_seconds` (15.0),
  `request_timeout_seconds` (10.0).
- **Evidence:** `playground/out/scopedex_gainer_origin_probe/pump_api_origin_probe.json`;
  `playground/out/pump_api_rate_limit/spike_report.json` + `sustained_report.json`;
  admission dump + cert artifacts; findings `SDX-GAIN-01`…`19`;
  consumer handoff
  `Resources/prompts/production_integrity_remediation/33_spike_artifact_reference.md`.
- **Rollback:** Set `scopedex.lineage_origin.pump_api_origin_enabled: false`
  (or omit client wiring). Do **not** re-enable Dex pair-details as origin
  oracle or promote suffix+PumpSwap to origin. For HTTP resilience only: lower
  `rate_limit_rpm` / keep retries; do not disable retries to “fix” 429s.
- **Residuals (impact-classified):**
  - Exact CF RPM threshold unmapped beyond burst-ok / sustained-429 —
    **measurement gap**; `blocks_implementation: false`; `blocks_cutover: false`;
    minimum proof = landed throttle/retry + `tests/test_pump_api_client_retry.py`.
  - Post-deploy Argus enqueue lift not yet soaked —
    **measurement gap**; `blocks_implementation: false`; soft soak only;
    minimum proof = `tests/test_scopedex_pump_api_origin.py` unlock/materiality/stamp.
  - Flat m5 (`SDX-GAIN-11`) — **out-of-scope product silence**; must not HOLD origin path.
  - Do **not** re-open rate limits / auth as `unknown-needs-spike`.

---

## 2026-07-18 — Pump settle honesty + Jupiter sim size-envelope skip

- **Change:** Pump native `curve_native._send_and_settle` now settles via shared
  `trading/settle.settle_after_confirm` (same path as Bags/Jupiter), so
  `confirm=False` still surfaces on-chain `status_err` instead of opaque
  `confirmation_failed`. `fill_retry` classifies pump IDL `Custom(6042)` /
  `BuySlippageBelowMinTokensOut` as slippage so existing same-venue widen
  retry can fire. `sender.is_size_envelope_error` recognizes the
  `simulateTransaction` soak shape (`VersionedTransaction too large` /
  `max: encoded/raw`). `TransactionOptimizer.optimize_and_sign` skips
  fail-close on size-envelope sim rejects, rebuilds tip-less with default CU,
  and returns a sendable tx; real program sim failures still fail-close.
- **Why:** Manual buy `DZfnRi8…pump` / trade `01kxtq1vc5dbm6smzwp3mydk4k`:
  primary on-chain `6042` was labeled `confirmation_failed` (fill-retry
  skipped); Jupiter fallback died when prompt-31 sim fail-close hit an
  oversized tip+CU envelope (1684 base64 vs max 1644).
- **Config:** None (code-path change).
- **Evidence:** Plan
  `.cursor/plans/pump_jupiter_trade_robustness_de72f21d.plan.md`; soak logs
  for trade `01kxtq1vc5dbm6smzwp3mydk4k`; tests in
  `tests/test_trading_robustness_prompt31.py` and
  `tests/test_sender_size_recovery.py`.
- **Rollback:** Revert `pumpfun/curve_native.py`, `trading/fill_retry.py`,
  `trading/sender.py`, `trading/transaction_optimizer.py` (+ focused tests).
  Do **not** restore opaque pump `confirmation_failed` settle or sim
  size-envelope fail-close as a “feature.”

---

## 2026-07-18 — EI Solana keyboard venue Bags-default on sparse payloads (prompt 32)

- **Prompt:** `production_integrity_remediation_32` (+ follow-up multi-venue deeplinks).
- **Change:** Event Intelligence `alert_queued` payloads previously omitted
  `market_link` / `launchpad_id` / `primary_launchpad_id` while keeping
  `route_platform=scopedex` for Argus budget. Shared
  `alerting/venue_links.resolve_solana_venue_link_from_payload` walked only
  ScopeDex/Pump nests (not `intelligence_alert`), ignored mint suffix, and
  fallthrough-defaulted to Bags — so Move confirmed / Early keyboards showed
  Bags / bags.fm for Solana `*pump` mints. Fix: mint-suffix authority via
  `infer_launchpad_from_mint_suffix` (suffix before launchpad/product labels)
  + `intelligence_alert` nest walk; EI enqueue stamps `market_link` and
  inferred launchpad ids when known. Keyboard venues expanded beyond Bags /
  Pump: LaunchLab → `https://www.letsbonk.fun/token/{mint}` (🐶), Printr →
  `https://app.printr.money/trade/{mint}` (🖨️), TON Uranus →
  `https://x1000.finance/tokens/{mint}` (🪐), BSC four.meme →
  `https://four.meme/en/token/{mint}` (🍀). Unknown venue **omits** the
  launchpad button (no Bags fallthrough; owner follow-up supersedes prompt 32
  Bags-default-for-unknowns). Router passes event ``fallback_mint`` into
  venue resolve when queue payload omits mint fields. Trade execution venue
  unchanged (prompt 31 suffix-first).
- **Why:** Operator Telegram `$Gorou` / mint
  `7cVQJKGHnBjUhdHX63tze98e9hxn1gmPQ7n9NsDzpump` showed Bags keyboard despite
  durable `tokens.platform=pumpfun` and suffix-correct buy routing; other
  ScopeDex launchpads likewise lacked honest venue deeplinks.
- **Config:** None (no new YAML knobs).
- **Evidence:** Plan
  `.cursor/plans/fix_ei_bags_venue_mislabel_24fabf44.plan.md`; owner URL
  shapes for letsbonk / x1000; Printr from TwitterFetcher
  `launchpad_registry`; tests `tests/test_venue_links_intelligence.py`.
- **Rollback:** Revert `alerting/venue_links.py`,
  `alerting/message_formatter.py`, `intelligence/alert_enqueue.py`,
  `scopedex/worker.py` SCOPE_REVIEW stamp, router SCOPE_REVIEW coerce
  (+ focused tests). Do **not** restore Bags-default keyboard for sparse
  EI `*pump` / LaunchLab / Printr payloads as a “feature.”

---

## 2026-07-17 — Manual buys: no capital-policy silent downsize

- **Change:** Keyboard `manual_buy:` and `/buy` no longer call
  `TradingCoordinator.evaluate_buy_policy` and never rewrite operator
  `amount_sol` via `final_amount_sol` / `downsized_by_policy`. Removed dead
  `manual_buy_override:` callback plumbing and the unreachable
  `manual_override_required` / `ManualPolicyOverride` /
  `record_manual_policy_override` runtime path. Stopped inventing
  `ManualStrategyConfig.buy_amount_sol` from the first keyboard preset.
  Opportunity ledger prelude (`manual_action_received`) remains
  best-effort; `_build_context` failure no longer blocks live submission.
  SOL reserve + venue/execution gates unchanged. Fortress/Scalping live
  buys still use capital/tradeability policy (downsize/block only).
  SQLite `manual_policy_overrides` + `manual_override_requested` column
  retained for historical rows (writes always `0` / no override writer).
- **Why:** Manual strategy `buy_amount_sol` was set to the first keyboard
  preset (`0.05`) and reused as `strategy_position_cap_sol`, so Buy 0.12 /
  0.25 silently executed as 0.05 with no operator-facing explanation.
- **Config:** None (code-path change).
- **Evidence:** `src/degenscope_v2/telegram/trade_executor.py`,
  `callback_handlers.py`, `alerting/message_formatter.py`,
  `trading/capital_policy.py`, `contracts/profitability.py`,
  `persistence/store.py`, `web/main.py`; regression in
  `tests/test_manual_trade_execution_mode.py`.
- **Rollback:** Restore the `evaluate_buy_policy` + `amount_sol =
  final_amount_sol` block in `execute_manual_buy` and the
  `manual_buy_override:` dispatch (not recommended — reintroduces silent
  downsize).

---

## 2026-07-17 — Reject PumpSwap without live bonding-curve origin

- **Change:** Removed `bound_lane_graduation` admission. Preset
  `expected_launchpad_id` / `candidate_launchpad_ids_bound` stamps no longer
  unlock `verified_graduated` / `launchpad_member`. Stamp-only PumpSwap →
  `traditional_venue_only` + `missing_live_launchpad_origin_proof`. Re-enabled
  pair-details origin fetch for unscoped boards even when
  `expected_launchpad_id` is set. Bound stamps also excluded from
  `proof_backed_launchpad_ids`.
- **Why:** Owner intent is bonding-curve launchpad tokens only. Labeling fix
  alone still admitted permissionless PumpSwap (`$Rdlv`) via bound stamp.
- **Preserved:** On-curve `dex_id=pumpfun`; HTTP `http_launchpad_ids`;
  WS-profile observed `candidate_launchpad_ids`; scoped
  `filters.launchpadIds`. Graduated glance still prefers trading venue when
  live origin proves graduation (e.g. `🎓 PumpSwap: graduated`).
- **Config:** None (code-path). `expected_launchpad_id` remains mint-suffix /
  lane bind only.
- **Evidence:** Tests
  `test_classify_bound_lane_stamp_does_not_admit_without_live_origin`,
  `test_classify_bound_lane_rdlv_incident_rejected_without_http_origin`,
  `test_classify_pumpswap_with_http_launchpad_origin_still_graduates`;
  worker gate `solana_pumpfun_gainers_m5` requires pair-details again.
- **Rollback:** Restore `bound_lane_graduation` block and
  `expected_launchpad_id` pair-details bypass (not recommended — re-admits
  unproven PumpSwap).

---

## 2026-07-17 — PumpSwap venue labeling vs pump.fun bound stamp

- **Change:** Split launchpad hint provenance:
  - `candidate_launchpad_ids` = WS-profile **observed** origin only (live proof).
  - `candidate_launchpad_ids_bound` = preset `expected_launchpad_id` / mint-suffix
    binds (admission only → reason `bound_lane_graduation`).
  Graduated Telegram glance prefers the **trading venue** when `dex_id` differs
  from the origin launchpad (e.g. `🎓 PumpSwap: graduated` instead of
  `🎓 pump.fun: graduated`).
- **Why:** `solana_pumpfun_gainers_m5` `expected_launchpad_id: pumpfun` was
  stamped into observed hints and treated as `live_launchpad_origin_proof`, so
  PumpSwap pairs were operator-labeled as pump.fun (incident `$Rdlv`).
- **Superseded:** Bound-lane admission removed same day — see
  "Reject PumpSwap without live bonding-curve origin". Venue glance preference
  retained.
- **Evidence:** Alert payload
  `primary_launchpad_id=pumpfun` + `dex_id=pumpswap` + empty
  `launchpad_origin`; venue glance tests.
- **Rollback:** Revert lineage/client/worker hint split and venue glance; restore
  stamping into `candidate_launchpad_ids` only.

---

## 2026-07-17 — Trading venue decoupling, settle honesty, CU sim, urgency/fill-retry (prompt 31)

- **Prompt:** `production_integrity_remediation_31`.
- **Change:**
  1. Shared `trading/venue_resolution.py`: discovery lane
     (`tokens.platform=scopedex`) never selects Bags/Pump. Order: mint
     suffix → optional lineage hint → direct `pumpfun`/`bags`/`meteora`
     → bare migration without launchpad → **unresolved → Jupiter
     aggregator** (`route_platform=aggregator`,
     `route_family=manual_aggregator`).
  2. Wired into manual `trade_executor` + coordinator `_determine_platform`.
  3. Bags **and Jupiter** buy/sell settle via shared `trading/settle.py`
     `settle_after_confirm` (re-query `status_err` even when
     `confirm_transaction` returns False) so `Custom(6001)` / `0x1771`
     surfaces for fill-retry classification; Bags sell no longer returns
     `error=None` with quote `sol_received` on failure. Stay on Lite
     `/quote`+`/swap` (no Swap API V2 `/order` migration).
  4. `TransactionOptimizer` pre-send simulates and feeds
     `units_consumed` into `get_cu_limit_from_simulation` (Meteora pattern);
     sim failure fail-closes before send. Jupiter passes template
     `account_keys` into the optimizer.
  5. Urgency mapping: `CRITICAL` → wide `aggressive_bps` (2000 under live
     YAML); `HIGH` → adaptive (not tight 200). SlippageMode docs aligned to
     configured numeric roles.
  6. Config-gated one same-venue fill-retry on slippage/`6001`/`0x1771`
     (`trading.routing.fill_retry_enabled`, default true) for Bags, Jupiter,
     and pumpfun curve primaries: requote+widen toward `aggressive_bps`.
     CU-class errors do **not** enter slippage retry. Inclusion tip-step
     deferred (P2) — never tip-escalate for 6001.
- **Why:** Incident manual buy on ScopeDex `*pump` mint misrouted to Bags
  (opaque `confirmation_failed`), CU cliff at 200k, Jupiter `6001` without
  same-venue widen; CRITICAL urgency inverted under live YAML.
- **Config:** `config/config.yaml` `trading.routing.fill_retry_enabled: true`;
  `RoutingConfig.fill_retry_enabled` in `core/config.py`.
- **Evidence:** Plan
  `.cursor/plans/trading_robustness_upgrade_06cef3e7.plan.md`; soak
  trade `01kxr3461h9m33j2v4ng96wdk8`; tests
  `tests/test_trading_robustness_prompt31.py`.
- **Rollback:** Revert this prompt's `src/` + config diff (do **not** restore
  Bags-default for unresolved venue). Independently disable fill-retry with
  `trading.routing.fill_retry_enabled: false`. CU-sim and venue resolver are
  code-path changes — roll back the commit, not a single flag.

---

## 2026-07-17 — ScopeDex 3-band gainer gates (Fresh / Mid / OG)

- **Change:** Replaced primary→OG age handoff with continuous bands:
  - **Band A Fresh** (`primary_alert_gate`): `m5≥20`, `age≤2h`,
    `max_holder_concentration_pct=35` (fail-open when unknown) → `SCOPE_ALERT`.
  - **Band B Mid** (new `mid_age_gainer_gate`): `(2h, 168h]`, `m5≥40`,
    same conc fail-open → `SCOPE_MID_ALERT` / product `scopedex_mid_reheat`;
    EXIT registration mirrors primary for soak scoring.
  - **Band C OG** (`og_pump_gate`): **`min_pair_age_hours` stays 168**; no
    retune of OG floors beyond the earlier m5=10 soak change.
  Routing after `primary_gate_stale_pair`: mid → graduated_moving → OG.
- **Why:** Cap primary at 2h without a mid band creates a **2h–168h black
  hole**. Lowering OG min age to 2h would dump mid-age into OG product/EXIT
  semantics. Soak EXIT cohort: Fresh 0–2h ~6.1% TP (m5≥20 ~9.3%); Mid
  2–168h ~0.95% (only viable with strict m5≥40); conc ≥35% dead zone.
- **Config:** `config/config.yaml` `primary_alert_gate` + new
  `mid_age_gainer_gate` + Argus budgets `SCOPE_MID_ALERT` /
  `SCOPE_MID_ANALYZER`. Defaults in `PrimaryAlertGateConfig` /
  `MidAgeGainerGateConfig`.
- **Evidence:** Plan holistic_gainer_gate_package; soak
  `playground/out/scope_gainer_exit_outcome_review/`; tests
  `tests/test_argus_mid_age_gainer_gate.py`.
- **Rollback:** Restore `primary_alert_gate` to `m5=5` / `age=168` and omit
  conc; set `mid_age_gainer_gate.enabled: false` (or remove section); leave OG
  `min_pair_age_hours: 168`. Restart serve. Do **not** lower OG min age as a
  substitute for Band B.

---

## 2026-07-17 — ScopeDex analyzer follow-ups disabled

- **Change:** Added `scopedex.scope_analyzer_delivery_enabled` (default `false`).
    When false, `_queue_argus_ravn_response` skips analyzer enqueue
  (`SCOPE_ANALYZER` / `SCOPE_MID_ANALYZER` / `SCOPE_OG_ANALYZER` /
  `SCOPE_GRAD_MOVING_ANALYZER` / `SCOPE_CTO_ANALYZER`) after logging
  `scope_analyzer_disabled`. Primary `SCOPE_*_ALERT` delivery is unchanged.
- **Why:** Live "Scope Gainer Analyzer" Telegram follow-ups duplicated the
  primary Scope Alert without actionable delta; soft materiality/budget gates
  still allowed them. Mirrors Pump
  `attention_analyzer_delivery_enabled: false`.
- **Config:** `config/config.yaml` + `ScopeDexConfig.scope_analyzer_delivery_enabled`.
- **Evidence:** Plan disable_gainer_analyzer; tests
  `test_scope_analyzer_delivery_disabled_skips_analyzer_enqueue` and updated
  analyzer-enqueue suites with the flag explicitly true.
- **Rollback:** Set `scopedex.scope_analyzer_delivery_enabled: true` and restart
  serve.

---

## 2026-07-17 — Pumpfun gainers admission + OG m5 floor 10%

- **Change:**
  1. Lineage WS hint lookup also tries `http_mint` / `http_pair_address` so
     mint-keyed `candidate_launchpad_ids` survive pair-route enrich
     (`missing_live_launchpad_origin_proof` / `traditional_venue_only` on
     pumpswap `*pump`).
  2. `solana_pumpfun_gainers_m5` gains `expected_launchpad_id: pumpfun` for
     strict `*pump` admission + origin stamp without `launchpadIds=pumpfun`
     (upstream empty). Pair-details origin requirement skipped when binding set.
  3. Enrich targets carry dual-keyed launchpad hints; lineage merges
     `enrich_context_json.candidate_launchpad_ids`.
  4. `scopedex.og_pump_gate.min_price_change_m5` lowered **20 → 10** (config +
     `OgPumpGateConfig` default) so modest OG reheats are not dead-zoned.
  5. `hot_lane_admission_limit_per_observation` raised **48 → 72** after soak
     showed pumpfun board regularly trimmed 48/48.
- **Why:** Live dump showed 75/76 pumpfun-board suffixes and 13/20 pumpswap
  rows dying solely on origin-proof key mismatch; Meteora DYN/DLMM remain
  venue-blocked. OG 20% floor left 5–20% old-CA reheats unalerted after
  primary age-fail.
- **Config:** `config/scopedex/presets.yaml` `expected_launchpad_id`;
  `config/config.yaml` `scopedex.og_pump_gate.min_price_change_m5: 10.0`;
  `hot_lane_admission_limit_per_observation: 72`.
- **Evidence:**
  `playground/out/pumpfun_gainers_pipeline_admission_dump/admission_dump.json`;
  post-redeploy soak: `primary_launchpad_id=pumpfun` + `verified_graduated`;
  tests `test_scopedex_lineage.py`, `test_scopedex_gainer_presets_m5.py`.
- **Rollback:** Restore OG floor to 20.0 and admission to 48; remove
  `expected_launchpad_id` and revert lineage hint-key / enrich dual-key
  wiring. Do not re-enable `launchpadIds=pumpfun` on m5 (still upstream-empty).

---

## 2026-07-17 — EI Move confirmed identity + ARM non-delivery (prompt 29)

- **Prompt:** `production_integrity_remediation_29`.
- **Change:** Live `SOCIAL_CATALYST_EARLY` / `SOCIAL_MOVE_CONFIRMED` require
  `ALERT_NOW` in `map_decision_to_family` (ARM → non-product). Enqueue
  defense-in-depth skip `arm_not_alert_now` plus delivery identity gates:
  `_IDENTITY_BASES`, `ticker_collision_block`, `tweet_ca_mismatch`, and Move
  confirmed `market_mint_mismatch` when market mint is present. Market re-eval
  hydrates observation exact CAs via Dex tokens-by-mint
  (`SocialMarketLookup.pairs_for_exact_cas`) and links with `chain_id=None` when
  CAs exist so cross-chain exact-CA force-pass is reachable.
- **Why:** Operator Move confirmed for `$PUMPVERSITY` on Base
  `0xc39ee8…` while tweet carried Solana CA `A7WL…pump`; durable decision was
  `ARM_FOR_MARKET` + STEM + `ticker_collision`, yet Telegram still sent.
- **Config:** No new flag — code-enforced default-safe. High-alpha ARM mapping
  and Role B `groq_fail_open_movement` ranking/ARM semantics unchanged.
- **Evidence:** Incident SQLite forensics (EI-ID-01…07); modules
  `alert_contracts.py`, `alert_enqueue.py`, `delivery_identity.py`,
  `event_coordinator.py`, `market_lookup.py`, `interpretation/pipeline.py`;
  tests `tests/test_intelligence_alert_contracts.py`,
  `tests/test_intelligence_interpretation.py`.
- **Rollback:** Revert the prompt-29 mapping/enqueue/identity/pipeline/hydrate
  commits (restore ARM→Early/Move family mapping and remove delivery identity
  skips / exact-CA pool hydrate). Do not weaken launchpad admit or movement
  structure gates from prompt 26 while rolling back.

---

## 2026-07-16 — Pump curve Sender size recovery + native curve primary + Jupiter posture (prompt 28)

- **Prompt:** `production_integrity_remediation_28`.
- **Change (Tier A):** Helius Sender size-envelope failures (`base64 encoded too
  large`, raw `>1232`) are non-retriable; Jupiter buy/sell and Bags tipped buys
  rebuild with `optimize_and_sign(use_sender=False)` and submit via
  `TradingClient.send_transaction`. Shared helper:
  `trading/send_recovery.send_with_sender_size_recovery`. Bare `-32602` alone is
  **not** treated as size (too broad); size phrases required.
- **Change (Tier C):** When Jupiter fallback runs after a known primary error,
  unsuccessful `TradeResult.error` is
  `primary_failed: …; fallback_failed: …` (reason_code stays the fallback code).
  PumpSwap remains Jupiter-primary; curve/Bags still use Jupiter as last resort
  when `enable_jupiter_fallback` is true. Sender tip is best-effort acceleration
  on the Jupiter path — size law forces tip-less RPC without aborting Jupiter.
- **Change (Tier B):** Native `buy_exact_quote_in_v2` / `sell_v2` is production
  curve primary. Live spike
  `playground/out/pump_native_curve_buy/{verdict,live_execution}.json` →
  **proceed** (tiny buy+sell on `H2GN…pump` with soak wallet). Reserve-based
  `min_tokens_out` / `min_sol_output` + ATA balance retry; buy fill via
  `extract_transaction_balance_changes` then ATA. CU
  `native_compute_unit_limit: 400000`.
- **Soak confirmation (operator Telegram):** BUY trade
  `01kxnq58qe1spdrtqew45jk4az` landed as `route_platform=aggregator` /
  `route_family=pumpfun_curve` (Jupiter last-resort after Bags primary miss);
  SELL `01kxnq5q5md62rwkd59sghm4v5` `route_platform=pumpfun`. Then native live
  spike buy `5PVygeg1…` + sell `4FDVqMA4…` cleared Tier B gate.
- **Why:** Manual on-curve BUY `H2GN…pump` / trade `01kxnm0…` — Bags primary
  `ProgramFailedToComplete`, Jupiter Sender size terminal without tip-less RPC.
- **Config:** `trading.pumpfun_trader.curve_backend: native` (rollback `bags`);
  `native_compute_unit_limit`; existing Jupiter/Sender flags unchanged.
- **Evidence:** SQLite `trades_taken` soak rows; spike live_execution.json;
  tests `tests/test_sender_size_recovery.py`,
  `tests/test_pumpfun_native_curve_backend.py`.
- **Rollback:** Set `curve_backend: bags`; leave Jupiter fallback flags alone.
  Do **not** disable Jupiter.

---

## 2026-07-15 — Bags-aligned settle + Token-2022 sizing

- **Change:** Jupiter (and `TradingClient.confirm_transaction`) settle from
  `getSignatureStatuses.err` / Bags `confirm.value.err`; meta lag with null
  status err is **success** (removed sell `confirmation_meta_unavailable`
  fail-closed). Live balance / sell clamp / ATA cleanup prefer mint-owner then
  Token-2022-first (Pump create_v2). Buy fill prefers tx token delta / live ATA
  over bare quote for `entry_tokens`. **Clamp only when live > 0**;
  `live==0` keeps requested DB amount (soak: immediate sell after buy saw
  `aggregator_no_tokens` / `pumpfun_no_tokens` from clamp-to-zero lag).
- **Why:** Soak failures A/B/C — quote oversell → Custom 6024 false-success;
  classic ATA miss on Token-2022 inventory; Ok sell `2LEKrr8D` ghosted by meta
  lag fail-closed. Follow-up soak: Bags `2BFE…BAGS` + Pump `47M2…pump` first
  sell after buy failed with live_balance=0 clamp.
- **Config:** No new flag; default classic `token_program_id` strings unchanged
  for non-Pump lanes; probe order is code-owned.
- **Evidence:** `playground/out/trade_settle_token2022/`; refs bags-sdk /
  pump-public-docs / pumpfun-bonkfun-bot-main / damm-v2-sdk; serve logs
  `sell_amount_clamped_to_ata live_balance=0`.
- **Rollback:** Restore sell meta-None fail-closed; classic-first
  `get_token_balance_for_mint` / get_ata prefetches; confirm fail-open without
  status-err gate; restore clamp-on-any-live including zero.

---

## 2026-07-15 — PumpSwap Jupiter primary + Solana Jupiter fallback wiring

- **Prompt:** `production_integrity_remediation_27` (owner override of Change 5).
- **Change:** `TradingRouter` routes `pumpfun_pumpswap` buy/sell straight to
  Jupiter (`_execute_jupiter_*`) and never calls `PumpfunTrader`/Meteora for that
  family. `pumpfun_curve` keeps PumpfunTrader primary and uses
  `enable_jupiter_fallback` → Jupiter on failure. Manual Bags buy/sell and
  Bags/`pumpfun_curve` sell prefer `coordinator.router`. Coordinator residual
  (non-bags/non-pumpfun) Solana prefers `route_platform=aggregator` when router
  exists.
- **Why:** Live SOLARD incident — graduated PumpSwap mint hard-failed
  `pool_not_found` via Meteora DAMM alias; Meteora API returns zero pools for
  canonical PumpSwap graduates (JUP-FB-07/08). Hitting Meteora first only adds
  latency.
- **Config:** Existing `trading.routing.enable_jupiter_fallback: true` (YAML);
  pumpswap Jupiter primary does **not** require this flag; curve/Bags fallback
  does.
- **Evidence:** Prompt findings JUP-FB-01…14; router/manual/coordinator wiring.
- **Rollback:** Revert router pumpswap short-circuit + curve fallback arms;
  restore direct Bags/meteora calls in trade_executor/coordinator; set
  `enable_jupiter_fallback: false` for curve/Bags-only fallback off.

---

## 2026-07-15 — EI Move confirmed: shared multi-TF on arm + alert paths

- **Change (Event Intelligence only):** Replace weak
  `movement_min_h1/h6_change` “not both below -3” helper with
  `movement_min_price_change_m5` (default 5) + shared
  `evaluate_multi_timeframe_momentum_gates` (`movement_gate_*` reasons).
  Apply the gate on **ARM_FOR_MARKET** paths that previously bypassed it
  (`arm_despite_role_block`, deadline arm, stem-weak arm) as well as
  `ALERT_NOW`. Linker `score_components` now carry `price_change_m5` and
  `volume_buy/sell_h24` for the shared helper.
- **Why:** Soak Alert `$ANSEM` Move confirmed fired via mature_pair_age →
  `MATURE_MOVE` + `arm_despite_role_block` while Dex showed m5 0% and
  negative HTF — movement gate never ran on that arm path.
- **Scope:** `intelligence/interpretation/aggregator.py`,
  `token_linker.py`, `EventIntelligenceConfig`, `event_intelligence` yaml.
  **Legacy social substrate intentionally untouched** (tail-end EI cleanup
  prompts own retirement).
- **Config:** `event_intelligence.movement_min_price_change_m5: 5.0` and
  `movement_require_non_negative_h{1,6,24}` /
  `movement_require_buy_volume_greater_h24: true`. Removed
  `movement_min_h1_change` / `movement_min_h6_change`.
- **Rollback:** restore prior yaml keys/defaults and aggregator
  `_has_upward_structure` / early ARM returns without gate.

---

## 2026-07-15 — Pump Direct Launch delivery mode default `off`

- **Change:** `pumpfun.intelligence.direct_launch_delivery_mode` operational
  yaml and `PumpfunIntelligenceConfig` Python default flip from `live` →
  `off`. Light (`PUMP_DIRECT_LAUNCH`) and analyzer
  (`PUMP_DIRECT_LAUNCH_ANALYZER`) both early-return via the existing 13b
  contract in `pumpfun/worker.py`. `PUMP_ATTENTION` is unchanged.
- **Why:** Live soak showed degraded 1-buy creates + duplicate Analyzer bodies
  without differentiated operator value; Direct Launch firehose outran quality
  gates (creator gate still shadow; organic policy can degrade to minimum
  materiality).
- **Prior contract:** 13a soak schema defaults = pre-soak `live`; 13b mode
  enum remains `off|shadow|live`.
- **Config:** `pumpfun.intelligence.direct_launch_delivery_mode: "off"`
  (quoted — bare `off` is YAML bool `false` and fails Pydantic Literal).
- **Also this cutover:** ScopeDex `primary_alert_gate` gains the shared
  multi-TF anti-dead-cat flags (parity with OG / Graduated Moving); explicit
  yaml on `primary_alert_gate`, `og_pump_gate`, and `graduated_moving_gate`.
- **Rollback:** set yaml (and optionally schema default) back to `"live"` or
  `"shadow"` and restart; no enqueue-path deletion to restore. To remove
  primary MTF, set the four `require_*` flags false and restart.

---

## 2026-07-14 — DexScreener volumeBuy/volumeSell via v8 pairs-search (production)

- **Change:** Production buy/sell USD is `Pair.volumeBuy` / `volumeSell` from
  `wss://io.dexscreener.com/dex/screener/v8/pairs-search` (curl_cffi + browser
  cookies + optional `io_proxy_url`), not public `api.dexscreener.com` aggregate
  volume and not HTML `__SERVER_DATA`. Wired into ScopeDex enrich →
  `MarketSnapshot` (migration `045`), OG pump gate (`min_buy_share`, buy-USD
  floor when present), catalyst enrich/rank/format, and EI
  `market_lookup` cold enrich + `buy_skew_usd`.
- **Scope:** ScopeDex / catalyst / Event Intelligence market linking. Public
  search remains aggregate + txn peer for identity discovery.
- **Fail-open:** transport/decode statuses (`pairs_search_*`) leave buy fields
  `None`; aggregate + txn-share remain **labeled degradation**, not the design
  primary path.
- **Not a capability blocker:** public API lacking `volumeBuy` is a provider
  surface fact; production already has the pairs-search path.
- **Evidence / handoff:**
  `playground/out/catalyst_buy_volume_verification/ws_volumeBuy_conclusion.json`,
  `ws_v8_pairs_search_volumeBuy.json`,
  `Resources/prompts/modern_degenscope_prompt_pack/volumeBuy_path_spike_artifact_reference.md`.
- **Config:** `scopedex.og_pump_gate.min_buy_share` (default `0.5`); catalyst
  `min_copycat_volume_m5_usd` description rewritten to prefer pairs-search.
- **Rollback:** disable pairs-search merge call sites (ScopeDex / catalyst / EI)
  and rely on prior aggregate+txn fields; revert migration only on cold DBs that
  never received buy columns in use.

---

## 2026-07-14 — Event Intelligence major-asset denylist from curated CMC bundle

- **Change:** Replaced inline `_MAJOR_ASSET_STEMS` in `token_linker.py` with
  `config/intelligence/major_crypto_assets.json` (name + symbol only) loaded by
  `degenscope_v2.intelligence.major_assets`. Stems built from normalized symbol,
  full name, and compact name. Scrape fields (`rank`, `price`, …) are not stored.
- **Scope:** Event Intelligence mint-pick identity abstain only.
- **Note:** Source scrape was missing rank 55 (99 assets recovered); equity tickers
  like `mstr`/`strc` are not in this crypto majors list — substring identity still
  blocks armstrong⊃mstr via weak/boundary rules.
- **Rollback:** Restore prior frozenset in `token_linker.py` and delete
  `config/intelligence/major_crypto_assets.json`.

---

## 2026-07-14 — Event Intelligence soak hardening: lived_book_v2 mint-pick, semantic gates, movement gates, content exclusion lane scoping (prompt 26)

- **Change:** Mint-pick ranking, major-asset/exit-intent semantic gates, movement upward-structure gates, content exclusion lane scoping based on dual-delivery soak forensics and mint_pick_spike_v1 `lived_book_v2`:
  - **Mint-pick:** `lived_book_enabled: true` (default) uses `lived_book_v2` scorer (exact/boundary identity 100/80/20, multi-horizon volume, capped momentum, dormancy + micro floor). Dormancy: `lived_book_dormancy_flat_vol_h24: 50`, `lived_book_dormancy_abs_vol_h24: 5`; micro floor AND: `lived_book_micro_floor_vol_h24: 100`, `lived_book_micro_floor_vol_h1: 50`. Missing `volume_h24` **and** `volume_h1` is a measurement gap (not dormant); exact-CA `force_pass` never dormancy-filters. Exact identity all above `max_market_cap_usd` → terminal abstain `above_market_cap_ceiling_terminal` (no clone fallback).
  - **Semantic gates:** Role S `major_asset` / abstaining `protocol_product` terminal abstain (no arm). Exit-intent phrases: `closed a position`, `closed position`, `took profit`, `taking profit`, `just sold`, `sold my`, `sold all`, `exited` — **no bare `sold`**. Product stems (`live`, `orders`, `boost`, `twap`, `dca`, `limit`) stripped from association stems without `$cashtag`/CA; verb stems (`aped`/`aping`/`ape`) dropped when CA/`$cashtag` present. Role A `explicit_cashtag_or_ca` forced false without deterministic cashtag/CA entities. Multi-ticker subject preference (EI-SOAK-13): literal `$cashtag` / buy/of-subject cashtag preferred over incidental name stems (ANSEM whale → `$Chud`).
- **Major assets:** `config/intelligence/major_crypto_assets.json` (name+symbol) via `intelligence.major_assets` — operator-curated to limit meme ticker collisions with majors.
  - **Movement gates (EI-SOAK-10):** STARTING_MOVE / MATURE_MOVE require upward structure (h1/h6 not both below config mins, default -3) plus micro-floor dormancy before ALERT_NOW. Missing price horizons fail-open with `movement_gate_price_data_missing`; missing volumes record `movement_gate_volume_data_missing` (not capability hold).
  - **Content exclusion:** Keyword/phrase exclusion only on `new_launchpad_tweet` at dual-lane ingest (`lane=launchpad_webhook`); author denylist remains global via `content_exclusion_apply_to_webhook_ingest`. Candidate policy no longer re-applies launchpad keyword exclusion on every observation.
  - **Role S persistence:** `raw_response_json` stored for Role S evaluations (aligns with Role A).
- **Scope:** Event Intelligence interpretation / dual-lane ingest only; legacy F2 substrate unchanged (prompt 20/21).
- **Owner-deferred (spike open question, not missing codebase capability):** graduated non-suffix admit (`PUMPCADE`/`CHUD`) remains deferred; continue `admit_recognized_launchpad_mint(..., ingress_lane="social")` — do not invent Solana-only graduated admit as truth.
- **Evidence:** Spike artifacts `playground/out/mint_pick_spike_v1/{gold_labels.json, weighting_bakeoff.json, weight_proposal_v2.json}`; soak forensics `Resources/audits/14_july.md` cases `EI-SOAK-01` through `EI-SOAK-16`.
- **Multi-chain:** Mint-pick remains chain-parameterized; suffix admit uses configured launchpads per chain.
- **Rollback:** Set `lived_book_enabled: false` to restore RF reranker mint-pick. Revert aggregator major-asset terminal abstain; remove exit-intent check in `candidate_policy.py`; restore blanket dual-lane `lane="webhook_ingest"` keyword scan; remove Role A cashtag grounding override and product/verb stem stripping in `pipeline.py`; revert movement gate helpers in `aggregator.py`.

---

## 2026-07-14 — ScopeDex hot-lane queue capacity emergency lift

- **Change:** Soak evidence showed thousands of `scopedex_queue_full` drops
  (hot lane) with `queue_max_entries: 1024` and 4 hot workers; enrich lagged
  discovery. Raised capacity only (gates/lineage/m5 thresholds unchanged):
  - `scopedex.queue_max_entries: 1024 → 8192`
  - `hot_lane_worker_count: 4 → 12`, `cold_lane_worker_count: 1 → 4`
  - `hot_lane_admission_limit_per_observation: 24 → 48`,
    `cold_lane_admission_limit_per_observation: 48 → 96`
  - `http_max_connections: 24 → 64`, `http_max_keepalive_connections: 12 → 32`
  - `forensic_sink_queue_max_entries: 1024 → 4096`
- **Scope:** Local soak / ScopeDex delivery path only. No Groq/EI changes.
- **Evidence:** `logs/errors.log` enrich timeouts; `logs/scopedex.log`
  `scopedex_queue_full` (e.g. >5k since 22:00Z); only 7 `SCOPE_ALERT` in soak.
- **Local restart note:** `.env` keeps ScopeDex **direct** (no WARP) for local
  development; WARP is datacenter-only. First post-cap restart hit intermittent
  DexScreener 403 on browser prefetch; retry succeeded
  (`hot_workers=12`, `scopedex_browser_prefetch_complete`).
- **Rollback:** Restore prior values from
  `## 2026-07-13 — Internal budget audit soak remediation (prompt 19)`.

---

## 2026-07-13 — Internal budget audit soak remediation (prompt 19)

- **Change:** Soak-relaxable internal caps only; spike-locked and external limits preserved.
  - `groq_tokens_per_call_estimate: 600` (global fallback; per-role acquire in code)
  - `scopedex.hot_lane_admission_limit_per_observation: 24`, `cold_lane: 48`, `queue_max_entries: 1024`
  - `pumpfun.intelligence.direct_launch_delivery_mode: live` (`shadow_mode` unchanged — calibration)
  - `alerts.scope_duplicate_window_minutes: 5`
- **Code:** Per-role `estimated_tokens` in `GroqKeyPool.acquire()`; Groq wait timeout ≥ HTTP+2s; dynamic dedup reason in `alert_router`.
- **Not changed:** Groq completion tokens/prompts, `max_market_lookups_on_hot_path`, cascade limits, `author_alpha_read_timeout_ms`, EI bridge queues (no `bridge_enqueue_full` in soak logs).
- **Scope:** Prompt 19 dual-delivery soak / cutover verification.
- **Rollback:** Restore `hot_lane: 8`, `cold: 24`, `queue_max: 512`, `direct_launch_delivery_mode: shadow`, `scope_duplicate_window_minutes: 15`, `groq_tokens_per_call_estimate: 800`; revert per-role acquire + timeout alignment in `groq_role_gates.py` / `pipeline.py`.

---

## 2026-07-13 — Soak Argus + EI stage budget relaxation

- **Change:** Raised all `argus_delivery.budgets[].cap_per_window` to `100` and
  `bounded_delivery_alert_cap_per_hour` to `100` for prompt 19 soak so Argus
  does not suppress enqueue during dual-pipeline verification. Relaxed
  `event_intelligence.stage_budgets` (`groq_role_call_ms: 15000`,
  `internal_slo_p95_ms: 30000`) and decoupled Groq from interpretation SLO:
  Groq always invoked (queue fail-open), HTTP timeout 20s, no
  `internal_deadline` from clock/stage overflow; provider timeouts map to
  epistemic abstain not pipeline veto.
- **Config:** `stage_budgets.*`, `groq_queue_limit_per_min: 300`, Argus caps.
- **Scope:** Local soak / cutover verification only.
- **Evidence:** logs showing `argus_scope_enqueue_suppressed` and
  `suppression_kind=internal_deadline` at ~440ms with `internal_slo_p95_ms=2000`.
- **Rollback:** Restore prior caps in `config/config.yaml`; revert pipeline
  `extract_over`/`link_over` sticky deadline in `interpretation/pipeline.py`.

---

## 2026-07-13 — Prompt 19 dual-delivery evaluation soak

- **Change:** Added `event_intelligence.evaluation_dual_delivery_enabled` so EI
  Telegram may enqueue while `evaluation_mode: true` still records runtime
  comparisons. Prompt 19 owner soak supersedes prompt 18 “no duplicate Telegram”
  for the local verification window only.
- **Config:** `evaluation_dual_delivery_enabled: true`, `alert_family_modes:
live` (soak), `evaluation_mode: true` (unchanged for scoreboard).
- **Scope:** Local ngrok soak / cutover verification (`19_cutover_verification.md`).
- **Evidence:** `tests/test_intelligence_evaluation_mode.py` dual-delivery gates;
  soak journal in prompt 19 completion chat.
- **Rollback:** Set `evaluation_dual_delivery_enabled: false`; restore
  `alert_family_modes: evaluation_preview`; redeploy.

---

## 2026-07-11 — Social Substrate Fresh-Baseline cleanup

- **Change:** Retained only inbound TwitterFetcher → SQLite working set +
  optional Redis mirror, ephemeral syndication hydration, F1, F2 + Role A,
  F3, reverse-only Role B (`include_evidence_fields=False`), local catalyst
  corroboration, social materiality/Argus/suffix/FxEmbed enqueue, and existing
  profile enrichment.
- **Deleted:** shadow Groq and migration 030; v1 market-intelligence gate;
  leading-indicator product lane; Role C1; outbound search worker/planners and
  `social_search_requests` / `social_search_runs` with migration 022; write-only
  ScopeSocial provider-event branch; launchpad correlation.
- **Architecture/config:** `stem_tokens.py` is the syntax owner;
  `SocialSubstrateService` delegates to `working_set_ingest.py`,
  `movement_reactions.py`, and `social_alert_enqueue.py`; Groq uses
  `groq_role_model`; catalyst windows use
  `corroboration_lookback_minutes` / `corroboration_forward_minutes` and
  `min_corroboration_tweet_engagement`.
- **Fresh DB:** Migration gaps 022/030 are intentional and retired tables are
  absent.
- **Rollback:** Revert the cleanup as one code/schema/config unit only; do not
  restore retired tables or lanes piecemeal. `forward_f2_min_pair_score=0.0`
  remains intentional. Raising it to 80 is a deferred behavioral change and
  requires soak replay evidence before config rollout; rollback any future
  increase to `0.0`.

---

## 2026-07-11 — Social substrate alert headlines, m5 gate, FxEmbed tweet formatting

- **Change:**
  - Standardized **F1/F2/F3 forward-path** Telegram headlines: `Armed watch matched on first mint tick`, `Cashtag live pair`, `Exact CA` (stem/symbol remain in body as `Stem:` / `$SYMBOL` / `CA:`).
  - Added `social_alert_min_price_change_m5: 0.0` and `social_alert_m5_fail_open: true` under `twitterfetcher.social_substrate` — skip enqueue when `price_change_m5 < floor`; fail-open when m5 is missing.
  - Matching Known Tweets: FxEmbed URL rewrite (`x.com` → `fixupx.com`, `twitter.com` → `fxtwitter.com`), `@handle: "text"` per tweet from `text_trunc`, optional FxEmbed API fallback when `text_trunc` is empty and `http_client` is injected.
  - New modules: `social/materiality_gate.py`, `social/tweet_embed.py`. `MovementAnchor.price_change_m5` populated from ScopeDex snapshot in `scopedex/worker.py`. F2 threads m5 via `ClusterMember` → `RankedPairCandidate.price_change_m5`.
- **Config flags:** `twitterfetcher.social_substrate.social_alert_min_price_change_m5`, `social_alert_m5_fail_open`.
- **Evidence:** `tests/test_social_matching_tweets_formatter.py`, `tests/test_social_materiality_gate.py`, `tests/test_tweet_embed.py`, `tests/test_social_armed_watch.py`, `tests/test_f2_pair_resolution.py::test_rank_pairs_preserves_price_change_m5`.
- **Rollback:** Restore prior headers in `substrate_service.py` / `message_formatter.py`; set `social_alert_min_price_change_m5: -100` to disable m5 skip (keep `social_alert_m5_fail_open: true`); remove FxEmbed rewrite in `matching_tweet_ref_to_payload` and formatter `rewrite_tweet_url_for_embed` calls.
- **Known gaps (not in this slice):**
  - **F1 exact CA** and **pump.fun first-mint F3** pass `price_change_m5=None` → fail-open by default; down tokens can still alert when m5 is unknown.
  - **FxEmbed API fallback** triggers on empty `text_trunc` only (not `text_complete=False`); client reuses injected `http_client`, not a separate `LifecycleManager` registration.
  - Skip log events: `social_alert_skipped` / `reason=social_gate_flat_m5`; missing-m5 pass logs `social_alert_m5_missing_fail_open` (not `social_alert_m5_missing`).

## 2026-07-11 — Social substrate reverse/leading headlines + Telegram link previews

- **Change:**
  - Standardized **reverse / leading-indicator** headlines: `Reverse stem match`, `Leading indicator` (attention-driver / homonym detail moved to `leading_indicator_note` in body).
  - Added `telegram.social_substrate_link_preview_enabled: true` — social-substrate sends use `disable_web_page_preview=False` so fixupx/fxtwitter URLs render Telegram embed cards; all other alerts remain preview-off.
  - `SCOPE_SOCIAL_LEADING_INDICATOR_ALERT` added to `SCOPE_ALERT_TRIGGERS`, `SOCIAL_SUBSTRATE_ALERT_TRIGGERS`, and Argus budget trigger set.
- **Config flags:** `telegram.social_substrate_link_preview_enabled`.
- **Evidence:** `tests/test_social_matching_tweets_formatter.py` (reverse/leading headers + leading note), `tests/test_tweet_embed.py::test_send_message_with_retry_link_preview_toggle`.
- **Rollback:** Restore prior reverse/leading headers in `substrate_service.py` / `message_formatter.py`; set `social_substrate_link_preview_enabled: false`.

## 2026-07-11 — Social tweet preview correction (LinkPreviewOptions)

- **Change:**
  - Replaced blanket `disable_web_page_preview=False` on social alerts (caused Dexscreener OG preview to win over tweet URLs).
  - Social alerts with `matching_tweets` now use Telegram `LinkPreviewOptions.url` pinned to first `fxtwitter.com` status URL.
  - Removed redundant `@handle: "text"` lines from Telegram body; FxEmbed preview card carries tweet content.
  - Standardized `rewrite_tweet_url_for_embed()` to map all x.com/twitter.com/fixupx.com → `fxtwitter.com`.
- **Config flags:** `telegram.social_substrate_link_preview_enabled` (semantics: pin tweet preview when matching tweets present).
- **Evidence:** `tests/test_tweet_embed.py`, `tests/test_social_matching_tweets_formatter.py`, `tests/test_social_alert_link_preview.py`.
- **Rollback:** Set `social_substrate_link_preview_enabled: false`; restore inline tweet text in `format_social_substrate_message` / `render_matching_known_tweets_section` if needed.

---

## 2026-07-11 — SQLite retention lifecycle defaults (Prompt 25)

- **Finding ids:** RET-01 through RET-15 (retention orchestration slice)
- **Change:**
  - Added centralized `PersistenceMaintenanceCoordinator` (300s interval) owning all day-based prunes.
  - Spike-tuned defaults: `evidence_records_days: 7`, `provider_events_days: 14`, `pump_audit_days: 7`, `scope_review_days: 14`, `scopedex_requalification_days: 14`, `groq_evaluations_retention_days: 14` (YAML).
  - Removed duplicate prune hooks from substrate (day-based), coordinator (`prune_old_data`), and ScopeDex worker (idle snapshot prune).
  - `market_snapshots_raw_json_strip_after_days` remains `0` (spike blocked slimming — hot paths require `raw_json`).
- **Config flags:** `persistence.maintenance.*`, `persistence.retention.*`, `twitterfetcher.social_substrate.groq_evaluations_retention_days`.
- **Evidence:** `playground/out/sqlite_retention_audit/baseline_metrics.json`, `fk_delete_order.json`, `steady_state_projection.json`, `raw_json_slim_read_paths.json`.
- **Rollback:** Set `persistence.maintenance.enabled: false`; re-enable legacy hooks from pre-25 commit if needed.

---

## 2026-07-11 — Outbound Twitter search disabled (operator request)

- **Change:**
  - Disabled outbound Twitter search worker and all catalyst/OG/primary search enqueue paths.
  - Disabled local-first DB threshold short-circuit for search skip (`local_first_search_enabled: false`).
  - Disabled catalyst-cluster Groq Role C1 corroboration (`groq_role_c1_catalyst_enabled: false`) — the Groq leg of onchain→social corroboration that runs when search/DB evidence is collected.
  - Inbound webhook ingest, working-set stem/CA lookup, reverse lookup, and Role A/B on forward/reverse paths remain enabled.
  - **Not disabled:** BAGS social-lead scoring via TwitterFetcher profile lookup (`batch_users_by_id` in `scoring_resolver.py`). Only outbound tweet **search** and launchpad **webhook destinations** were affected; TF launchpad webhooks (`bags_app` included) were torn down separately via `scripts/teardown_twitterfetcher_webhook.py` while the service is stopped.
- **Config flags:** `twitterfetcher.scopesocial_search_enabled`, `twitterfetcher.search.enabled`, `twitterfetcher.social_substrate.local_first_search_enabled`, `scopedex.catalyst_cluster.search_on_suspicion`, `scopedex.catalyst_cluster.groq_role_c1_catalyst_enabled`.
- **Evidence:** Operator request; no new spike required for a disable-only rollback-safe change.
- **Rollback:** Set `scopesocial_search_enabled: true`, `search.enabled: true`, `local_first_search_enabled: true`, `search_on_suspicion: true`, and re-enable `groq_role_c1_catalyst_enabled` after allowlist/spike review.

---

## 2026-07-10 — 2026 SMI stack closure (Prompt 22)

- **Finding ids:** SMI-01 through SMI-20 (closure slice)
- **Prompt:** `production_integrity_remediation/22_2026_social_market_intelligence_post_implementation_review_and_closure.md`
- **Change:**
  - Decoupled `forward_f2_groq_shadow_enabled` from `groq_social_market_intel_enabled` (removed validator mirror).
  - Set both flags **false** in `config/config.yaml`; shadow runs only when explicitly enabled, canonical intel disabled, and F2 `alert_eligible`.
  - Wired `record_groq_evaluation` + `prune_groq_evaluations`; synced `groq_evaluations` into `schema.sql`.
  - Leading indicator typed config (`leading_indicator_enabled: false`, `leading_indicator_min_engagement: 77`); pump mint ticks route via `handle_movement_tick`.
  - F2 Option B narrow fields added (off-by-default); commented soak values in yaml.
  - Classifier prompt scrubbed (Virtuals/Moonshot → DegenScope launchpad vocabulary).
- **Config flags:** `twitterfetcher.social_substrate.forward_f2_groq_shadow_enabled`, `groq_social_market_intel_enabled`, `leading_indicator_enabled`, `forward_f2_require_cashtag_or_launch_kw`, `forward_f2_min_pair_score`.
- **Evidence:** `playground/out/2026_smi_closure/` (S0–S8 artifacts); S8 **FAIL** TP kill 100% — do **not** enable canonical intel until S8 passes on `v1_social_market_intel_2026_07_10`.
- **Rollback:** Restore `forward_f2_groq_shadow_enabled: true` and re-add shadow→canonical mirror in `SocialSubstrateConfig._sync_groq_intent_aliases` only if operator explicitly wants legacy shadow-as-intel; set `groq_social_market_intel_enabled: false` to disable veto.

---

## 2026-07-10 — ScopeDex WS preset soak remediation (Prompt 21)

- **Finding ids:** SDX-01 through SDX-14
- **Prompt:** `production_integrity_remediation/21_scopedex_ws_preset_soak_remediation_pumpfun_discovery_aggregate.md`
- **Change:**
  - `solana_pumpfun_gainers_m5` WS URL switched from `launchpadIds=pumpfun` (upstream
    empty) to aggregate Solana m5 graduated shape; pump mints admitted via `*pump`
    suffix filter.
  - `discover_preset` skips mint-suffix admission when `enrich_kind=pair` (fixes
    launchpad_discovery on-curve discovery for launchlab/fourmeme).
  - Disabled aggregate catch-all gainers (`solana_launchpad_gainers_m5`,
    `bsc_launchpad_gainers_m5`) — zero DB snaps despite 150k+ WS candidates; per-launchpad
    lanes cover chains.
  - Disabled upstream-dead presets: `solana_pumpfun_on_curve` (spike STOP; pump on-curve
    owned by `pumpfun.listener` / `pump_curve_snapshots`).
  - **Follow-up (same day):** TON uranus on-curve/graduated use `discovery_source: http_search`
    (`search?q=uranus` / `dedust`) because WS uranus-filter URLs decode empty. `ton_uranus_gainers_m5`
    stays on `browser_ws` with operator-aligned m5 WS URL (no `launchpadIds=uranus`); WS decode
    skips empty padding fields before friendly `EQ…` addresses (`lineage_gate: launchpad_member`
    filters uranus). Graduated HTTP search keeps `http_search_min_liquidity_usd: 2000`.
- **Config flags:** `config/scopedex/presets.yaml` `enabled` + `ws_url` per preset;
  `discovery_source` / `http_search_*` for TON uranus; `config/launchpads/solana.yaml`
  pumpfun registry note only.
- **Evidence:** `playground/out/scopedex_ws_preset_remediation/` (phase1a–1e artifacts,
  `ton_uranus_http_discovery.json`),
  `playground/out/pumpfun_ws_no_payload_spike/pumpfun_ws_forensics.json`,
  `playground/out/f2_soak_eod_jul10/scopedex_preset_soak_audit.json`.
- **Rollback:** Restore prior `presets.yaml` URLs/enabled flags; revert
  `src/degenscope_v2/scopedex/client.py` pair suffix bypass; re-enable aggregate presets
  only if a proof-back C2 spike is completed without weakening `blocked_dex_label_rules`.

## 2026-07-08 — Contabo ScopeDex WARP internal transport (Prompt 17)

- **Finding ids:** WARP-CONTABO-01 through WARP-CONTABO-08, WARP-IMPL-01 through WARP-IMPL-03
- **Prompt:** `production_integrity_remediation/17_contabo_warp_scopedex_internal_transport_production_contract.md`
- **Change:** Optional `scopedex.proxy_url` (`SCOPEDEX_PROXY_URL`) routes **all**
  curl_cffi internal ScopeDex lanes through a local SOCKS proxy. Production deploy
  (`scripts/deploy_production.sh`) installs `cloudflare-warp`, configures proxy mode,
  and verifies worker startup — proxy URL default is in `config/config.yaml`.
- **Config flag:** `scopedex.proxy_url` / env `SCOPEDEX_PROXY_URL`. Empty or unset
  → `None` (direct egress, local-dev default).
- **Routing policy:** Uniform internal proxy (no split prefetch-only routing).
- **Evidence:** Part A spike pack — Contabo direct prefetch **403**, WARP prefetch
  **200**; public API HTTP/WS healthy direct.
- **Rollback:** Stop `degenscope-api` → stop/disable `degenscope-warp` → unset
  `SCOPEDEX_PROXY_URL` → restart API. See
  `Resources-tracked/deploy/Degenscope_Deploy_Manual.md` WARP sidecar section.

## 2026-07-08 — `missing_pair_details_launchpad_origin` NO_OP → OG-route (Gordo Part B)

- **Finding ids:** GORDO-MISS-01, GORDO-MISS-02, GORDO-MISS-07
- **Prompt:** `production_integrity_remediation/15_gordo_catalyst_cluster_detection_social_loop_and_latency_contract.md`
- **Change:** ScopeDex enrich previously returned a terminal `origin_skip`
  (reason `missing_pair_details_launchpad_origin`) for `argus_gainers`-role
  candidates whose pair-details enrichment lacked launchpad origin proof. A new
  reversible flag routes those candidates into OG/traditional-venue materiality
  instead of dropping them.
- **Config flag:** `scopedex.lineage_origin.route_missing_origin_to_og_lane`
  (default `false`). When `true`, origin-missing `argus_gainers` candidates
  record trace reason `origin_routed_to_og_lane`, bypass/relax the
  `launchpad_member` lineage gate for the OG path only, and invoke
  `_maybe_queue_og_pump` directly (not only via `primary_gate_stale_pair`).
- **Scope / guardrails:** Applies to `argus_gainers` role only. `launchpad_discovery`
  strict origin blocking is unchanged. OG candidates still must pass
  `og_pump_gate` thresholds and `evaluate_og_pump_gate`.
- **Evidence:** `playground/out/gordo_incident/incident_replay.json`
  (`db_reason_histogram`: 2,077 `missing_pair_details_launchpad_origin` drops,
  only 2 `trigger_og_pump`); `Resources/audits/gordo.md` PART 1–2.
- **Rollback:** Set `route_missing_origin_to_og_lane: false`. Monitor the
  `origin_routed_to_og_lane` vs `missing_pair_details_launchpad_origin` trace
  histograms after enabling.

## 2026-07-08 — Catalyst cluster durable state + closed social loop

- **Finding ids:** GORDO-MISS-03/04, GORDO-TW-02, GORDO-LAT-03
- **Change:** Catalyst cluster detection is now backed by durable SQLite state
  (migration `027_catalyst_cluster.sql`) instead of in-memory only; the evaluator
  hydrates the rolling registry on startup so a restart does not reset the
  detection window. The social evidence consumer now reads persisted
  `social_search_result` evidence rows back into corroboration ranking (loop
  closed producer → consumer → alert). Discovery-anchored `latency_samples` rows
  are written durably (`workflow_kind=catalyst_cluster_alert`) with
  `source_received_at` populated.
- **Config flag:** `scopedex.catalyst_cluster.enabled`.
- **Bug fixed:** the catalyst latency write previously `await`ed the synchronous
  telemetry-sink method (a runtime `TypeError`); it now uses the durable async
  `PersistenceStore.record_latency_sample`.
- **Rollback:** Set `catalyst_cluster.enabled: false`.

## 2026-07-08 — Outbound Twitter search query shapes (alias_bundle removed)

- **Finding ids:** GORDO-TW-02 (query-quality follow-up)
- **Change:** Generic `build_twitter_search_query_plans` no longer emits bare-word
  `alias_bundle` OR queries (`"Name" OR $SYM OR ...`) that returned HTTP 4xx from
  TwitterFetcher. Plans now prefer CA-exact (`exact_address`), `$SYMBOL min_faves:N`
  (`ticker_cashtag`), and quoted token name with `min_faves` when distinct from
  symbol. `narrative_meta` is limited to `from:handle` when an author handle is
  present.
- **Config flag:** none (planner contract change only).
- **Evidence:** `playground/out/twitter_search_shapes/search_shape_probe.json`
  (legacy `alias_bundle` vs repaired shapes); prior
  `playground/out/twitter_search_health/search_probe.json` endpoint-health probe.
- **Rollback:** Revert `degenscope_v2.social.twitter_search.build_twitter_search_query_plans`
  to re-enable `alias_bundle` lexical OR plans (not recommended — known 4xx).

## 2026-07-08 — Social substrate engagement floor (Prompt 16)

- **Finding ids:** SUBSTRATE-FWD-03, SUBSTRATE-CORR-02, SUBSTRATE-P15-01
- **Change:** `twitterfetcher.social_substrate.min_anchor_engagement` defaults to
  **10** for armed watch, reverse lookup, and local-first evidence floors.
  `scopedex.catalyst_cluster.min_anchor_engagement` remains **77** for
  `passes_corroboration_gate` (Prompt 15 unchanged).
- **Config flag:** `twitterfetcher.social_substrate.min_anchor_engagement` (raise
  from soak histograms if armed-watch/reverse noise increases).
- **Evidence:** `playground/out/social_substrate_bakeoff_v2/` (directional at 77);
  production tests assert floor **10** per owner soak-first calibration.
- **Rollback:** Increase `social_substrate.min_anchor_engagement` (e.g. 77) in
  `config/config.yaml`; catalyst gate unaffected.

## 2026-07-11 — SMI Groq one-pass Role A/B/C1 + Stage 0 (Prompt 23)

- **Prompt id:** `production_integrity_remediation_23` (closure: prompt 24)
- **Change:** Architectural placement fix for F2 false positives — not prompt tuning.
  - Stage 0 TF launchpad author denylist → `config/content_exclusion/blocked_authors.json`
  - Role A pre-pair gate before stem rank/DexSearch (`groq_role_gates.py`)
  - Post-pair F2 v1 SMI block removed unconditionally from `maybe_enqueue_f2`
  - Role B movement homonym on leading indicator (+ optional reverse block)
  - Role C1 catalyst cluster corroboration (`evaluate_role_c1_cluster`)
  - `f2_groq_shadow.py` module deleted; historical table retained
- **Config flags (all default false in yaml):**
  - `twitterfetcher.social_substrate.groq_role_a_pre_pair_enabled`
  - `twitterfetcher.social_substrate.groq_role_b_movement_enabled`
  - `twitterfetcher.social_substrate.leading_indicator_groq_escalation_only` (default true)
  - `twitterfetcher.social_substrate.reverse_stem_groq_homonym_block_enabled` (default false)
  - `scopedex.catalyst_cluster.groq_role_c1_catalyst_enabled`
  - `twitterfetcher.social_substrate.content_exclusion_apply_to_webhook_ingest` (**yaml ships false**)
- **Enable order (staging only until spikes pass):**
  1. Ship bundle + engine (done); verify denylist counts via `extract_tf_author_blacklist.py --check`
  2. Staging: `content_exclusion_apply_to_webhook_ingest: true` — verify `twitter_content_exclusion_matched` on spam author
  3. Staging: `groq_role_a_pre_pair_enabled: true` — re-measure abstain rate with production payload mapping (not labeled bank SLA)
  4. Staging: `groq_role_b_movement_enabled: true` — leading fail-open soak
  5. Staging: `groq_role_c1_catalyst_enabled: true` — catalyst pending/recheck soak
  6. Optional cleanup: remove deprecated `forward_f2_groq_shadow_*` config keys after soak
- **Deferred:** `forward_f2_groq_shadow_enabled/model` remain in Pydantic for backwards compat (GROQ-24-14).
- **Rollback:** Set all `groq_role_*` false; set `content_exclusion_apply_to_webhook_ingest: false`; disable Role A first if abstain rate unacceptable.
- **Evidence:** Prompt 24 verification pytest + ripgrep audits; Phase 2 spikes under `playground/out/groq_prompt_v2/`.

## 2026-07-12 — Media evidence 08d Jupiter product_collision live-artifact drift (prompt 13c)

- **Change / contract:** Prompt `13c` production media lane enforces the locked
  08d anti-regression gate: when vision returns `product_collision=True`, set
  `suppression_kind=content_exclusion` / abstain regardless of merged cashtags
  (DCA/USDC must not alone produce `alert_now`). No `VERIFIED_TOKENS` registry.
- **Drift recorded:** `playground/out/media_evidence_spike/live_enrichment_results.json`
  fixture `2076025979492028858` has `product_collision=false` and
  `image_category=launch_announcement`, while `verdict.json` / `08d_spike_artifact_reference.md`
  narrate `product_collision=True` / `product_ui`. Spike still matched `abstain`
  via non-production `VERIFIED_TOKENS` miss — that path must not ship.
- **Classification:** Measurement / model-output drift on a thin live sample —
  **not** a capability blocker. Scheduling profile latency numbers remain synthetic.
- **Config flags:** `event_intelligence.media_enabled` (default false); vision model
  locked to `meta-llama/llama-4-scout-17b-16e-instruct`.
- **Evidence:** `08d_spike_artifact_reference.md`, `verdict.json`,
  `live_enrichment_results.json`, `media_capability_matrix.json`.
- **Rollback:** Disable `media_enabled`; revert media package / migration 040 as one unit.

---

## 2026-07-13 — Event Intelligence author alpha + ingress rescope (prompts 16b, 17a, 17b)

- **Change:** Author alpha snapshots landed (`author_alpha_enabled: true`); TwitterFetcher ingress model is operator-curated upstream — intelligence does **not** mutate monitors.
- **Config flags:** `event_intelligence.author_alpha_enabled`; `HIGH_ALPHA_AUTHOR_SIGNAL` remains `disabled` until prompt `20`.
- **Evidence:** `Resources/prompts/event_intelligence_replacement/03_discrepancy_log.md` §2026-07-13 (16b, 17a/17b rescope); `src/degenscope_v2/intelligence/author_alpha/`.
- **Rollback:** `author_alpha_enabled: false`; do not reintroduce intelligence subscription reconciliation without owner decision + new spike.

---

## 2026-07-13 — Event Intelligence evaluation soak enablement (prompt 18)

- **Change:** Flip `event_intelligence.enabled: true` with `evaluation_mode: true`
  for pre-cutover soak so dual-lane ingest, legacy decision capture, runtime
  comparisons, signal-outcome worker, author-alpha recalc, curation audit, and
  scoreboard export collect live facts. Enable `coordination_enabled: true` for
  metadata snapshots only (`coordination_suppression_enabled` stays false).
  Legacy substrate remains Telegram delivery owner; EI `alert_family_modes` stay
  `evaluation_preview` / `disabled`.
- **Config flags:** `event_intelligence.enabled`, `event_intelligence.evaluation_mode`,
  `event_intelligence.coordination_enabled`, `evaluation_scoreboard_interval_seconds`.
- **Evidence:** migration `044`, `src/degenscope_v2/intelligence/evaluation/`,
  `tests/test_intelligence_evaluation_mode.py`, cutover JSON under
  `playground/out/event_intelligence_cutover/`.
- **Rollback:** `event_intelligence.enabled: false` (stops dual-lane + export
  worker); keep SQLite comparison rows for replay; do not set `evaluation_mode:
false` or `alert_family_modes: live` until prompt `20` GO rows.

- **Finding ids:** ZIGO-METEORA-01, ROBINHOOD-EXIT-01, LAUNCHPAD-ORIGIN-01
- **Change:** Expanded `scopedex.blocked_dex_label_rules` for Meteora (`dyn`,
  `dyn2`, `dbc`, `dlmm`) with `proof_backed_launchpad_ids` exemption only when
  discovery/HTTP/WS proof exists (`launchpad_proof.py`). Enabled
  `scopedex.mint_suffix_filter` for Solana/BSC scoped presets and catch-all
  inference. Set `scopedex.lineage_origin.require_pair_details_when_unscoped:
false` (pair-details remains holders-primary). Added `solana_pumpfun_gainers_m5`
  scoped preset. Pump Attention automated exit worker polls
  `pump_curve_snapshots` with `PUMP_ATTENTION_EXIT_TP` / `_SL` triggers; entry
  Telegram copy uses `Exit guidance (not automated)`. Suffix-only Meteora venue
  proof is registry-aligned (`bags`/`printr` → `meteora`; `launchlab` → `raydium`
  only) so ambiguous `…bonk` mints on Meteora DYN2 cannot inherit exemptions.
- **Config flags:** `scopedex.mint_suffix_filter.*`,
  `scopedex.lineage_origin.require_pair_details_when_unscoped`,
  `pumpfun.intelligence.attention_exit_monitoring_enabled`,
  `pumpfun.require_pump_mint_suffix`.
- **Evidence:** `playground/out/meteora_pool_taxonomy/`,
  `playground/out/launchlab_bonk_suffix/`, `playground/out/launchpad_origin_contract/`,
  `playground/out/mint_suffix_filter/`, `playground/out/pump_attention_exit_replay/`.
- **Rollback:** Restore prior `blocked_dex_label_rules` (dyn2-only), disable
  `mint_suffix_filter.enabled`, set `require_pair_details_when_unscoped: true`,
  set `attention_exit_monitoring_enabled: false`.

- **Finding ids:** GROQ-CONTEXT-01, GROQ-TPM-ACCOUNTING-01
- **Change:** Clarified two independent knobs for Event Intelligence Groq:
  **Knob A** (payload builders in `role_s.py`, `groq_role_gates.py`, media fusion)
  controls what context Groq receives; **Knob B** (`groq_tokens_per_call_estimate`
  - per-lane `estimated_tokens_for_groq_lane`) is TPM pool accounting only and
    does not truncate prompts. Lowering config fallback `800→600` does not add or
    remove Groq context. Role S reserve aligned to spike p95 (~1100).
- **Evidence:** `playground/out/role_s_spike/verdict.json`,
  `playground/out/event_intelligence_latency/groq_pool_budget.json`,
  production wiring in `interpretation/pipeline.py`.
- **Rollback:** Revert payload builders and pool constants; restore Markdown
  ingest only if sanitized JSON load is disabled.

---

## 2026-07-20 — Media vision model cutover + ScopeDex Retry-After: 0 harden

- **Change:** Groq retired `meta-llama/llama-4-scout-17b-16e-instruct`
  (`model_not_found` on live `/v1/models` + chat probe). Cutover
  `event_intelligence.media_vision_model` → `qwen/qwen3.6-27b` (live multimodal
  image_url + json_object probe OK). Also harden ScopeDex
  `ProviderBudgetDecision` path: HTTP `Retry-After: 0` no longer raises
  ValidationError in `record_rate_limited` / `_parse_retry_after_seconds`
  (falls back to route policy retry_after).
- **Config flags:** `event_intelligence.media_vision_model`
- **Evidence:** soak `logs/errors.log` `media_vision_failed` /
  `scopedex_enrich_loop_failed`; live Groq model list + vision probe;
  `tests/test_scopedex_contracts.py::test_record_rate_limited_zero_retry_after_falls_back_to_policy`
- **Rollback:** Restore prior vision model id only if Groq re-publishes scout;
  revert provider/client Retry-After normalization.

---

## 2026-07-20 — Pumpfun WS ping: activity grace (no rotate on hot pong miss)

- **Change:** Hot `logsSubscribe` traffic can keep the Pumpfun WS alive while
  Helius protocol pongs are delayed/dropped. `_ping_loop` now ignores a missed
  pong when a frame was received within
  `max(2 * ping_interval_seconds, 60s)` (`pumpfun_ping_timeout_ignored_active`);
  idle misses still close + rotate. Library keepalive disabled on this connect
  (`ping_interval=None`) so a second closer cannot race the owned policy.
- **Config flags:** none (uses existing `pumpfun.ping_interval_seconds`)
- **Evidence:** post-clean soak rotated all 5 Helius endpoints ~every 40s on
  `pumpfun_ping_timeout` while `pumpfun_event_detected` continued; bags/fee_claim
  on same pool stayed on index 0. Unit:
  `tests/test_pumpfun_ping_activity_grace.py`
- **Rollback:** Restore close-on-any-pong-timeout + default library ping_interval.

---

## 2026-07-21 — PumpfunListener Helius HTTP trim (log-first fetch gate)

- **Change:** Classify WSS log families via `classify_pumpfun_logs` before
  `getTransaction`. Fetch only `create` / `migration`, and `buy`/`sell` when
  `PumpfunIntelligenceConfig.direct_flow_ingest_enabled()` is true
  (`direct_flow_features_enabled` and `direct_launch_delivery_mode` in
  `{shadow, live}`). Skipped signatures are cached with
  `pumpfun_rpc_skipped`. `consume_direct_event_cursor` early-returns on the
  same predicate. YAML `direct_flow_features_enabled` set `false` while
  delivery remains `off`.
- **Config flags:** `pumpfun.intelligence.direct_flow_features_enabled`,
  `pumpfun.intelligence.direct_launch_delivery_mode`
- **Evidence:** buy/sell evidence only fed shadow direct-launch while delivery
  was off; PUMP_ATTENTION does not use listener Buys/Sells.
  `tests/test_pumpfun_rpc_trim.py`
- **Re-enable:** set `direct_flow_features_enabled: true` **and**
  `direct_launch_delivery_mode: shadow|live`, then restart.
- **Rollback:** restore pre-gate fetch-all in `_handle_log_notification`,
  remove cursor ingest early-return, restore
  `direct_flow_features_enabled: true`.

---

## 2026-07-21 — Limit BUY draft cancel UX (/cancel + keyboard)

- **Change:** Amount keyboard gains Cancel (`lb_cancel:{draft_id}`); prompt
  shows draft TTL + `/cancel` hint. New dip for same owner+mint invalidates
  prior drafts. `/cancel` clears all owner drafts. Worker purges expired
  SQLite draft rows. Redis owner set index
  (`ds2:manual_limit_draft_owner:{user_id}`) tracks drafts for cancel.
- **Config flags:** none (uses existing `draft_ttl_seconds`)
- **Evidence:** operator feedback — abandoned amount selection with no abort;
  Twitgram `/cancel` + clear-state pattern.
- **Rollback:** remove Cancel button / `/cancel` handler / purge / owner index.

---

## 2026-07-21 — ScopeDex WS 429s are concurrency, not missing WARP

- **Change:** Process-local `scopedex.ws_max_concurrent` (default/YAML **4**)
  gates all `io.dexscreener.com` WS upgrades in discovery + pairs-search via
  `scopedex/ws_concurrency.py`. Prefetch/cookies unchanged.
- **Why:** Local residential + CF cookie prefetch is healthy (sequential WS
  ok). Live soak + probe showed concurrent upgrade storms (12 discovery
  loops + 12 hot workers) → `Refused WebSockets upgrade: 429`. Burst probe:
  4 concurrent ok, 6+ all 429. WARP/proxy is **not** required for this
  failure mode on residential egress.
- **Config:** `scopedex.ws_max_concurrent: 4`, `ws_min_interval_seconds: 0.2`
- **Evidence:** soak `scopedex_ws_discovery_page_failed` / alternating
  ok↔blocked minutes; live curl_cffi probe same host.
- **Rollback:** raise `ws_max_concurrent` only with soak evidence, or remove
  the gate (restores pre-fix burst 429s).

---

## 2026-08-27 — Telegram operational alert policy and lifecycle integrity

- **Change:** Add typed alert-family controls. Analytical trade decisions and
  simulation notifications default off; confirmed live execution, trade
  failure, and fee-claim notifications remain independently enabled. ScopeDex
  and Pump.fun exit follow-ups now require a durable real open position, and
  Pons family checks honor the top-level `pons.alerts.enabled` gate. Accepted
  manual trades use signature-idempotent atomic trade/position/lifecycle
  persistence, while Telegram outcomes after an early callback acknowledgement
  use visible follow-up messages.
- **Config flags:** `alerts.trade_decision_notifications_enabled`,
  `alerts.trade_execution_notifications_enabled`,
  `alerts.trade_failure_notifications_enabled`,
  `alerts.fee_claim_notifications_enabled`,
  `alerts.simulation_notifications_enabled`, and existing
  `pons.alerts.enabled` / family flags.
- **Evidence:** Production-integrity remediation 35 source-claim gate;
  focused local regression tests for alert policy, durable position filtering,
  Pons gating, callback acknowledgement, and manual lifecycle replay.
- **Rollback:** Set the five `alerts.*_notifications_enabled` flags to their
  prior values, remove the real-position exit predicate, and restore the
  callback-only post-ACK paths only as a coordinated code rollback. Keep
  SQLite lifecycle idempotency and no-broadcast boundaries intact.

---

## 2026-08-27 — Telegram callback, limit-order route, and ScopeDex capacity remediation

- **Change:**
  - `solana_gainers_h24` and `solana_gainers_h6` are disabled; the remaining
    active ScopeDex preset matrix and disabled-chain safeguards are unchanged.
  - ScopeDex provider authorities are raised for the active Solana route to
    `720` token/minute, `720` pair/minute, and `360` search/minute, with daily
    caps of `720000`, `720000`, and `360000` respectively. Claim-once,
    retry-after, backoff, cooldown, and circuit-breaker behavior remains in
    force.
  - Full queues now replace/coalesce a stale queued generation during a
    same-key priority upgrade without consuming another slot; bounded queue
    depth/composition diagnostics remain available.
  - Telegram callback ACK state is claim-once and lock-protected only around
    state transitions. Accepted callback actions ACK before provider or
    persistence work and deliver later outcomes through follow-up helpers.
  - Limit orders persist canonical route platform/family, lifecycle state,
    token decimals, unit basis, and evidence source. Every evaluation resolves
    that context before quote, trigger, impact, or fill; unknown context fails
    closed. Draft TTL remains `600s`; armed BUY TTL remains `300s` and is
    labelled separately.
  - Signed provider-accepted attempted/confirmed manual trades retain their
    `execution_key` for deferred reconciliation and restart recovery.
- **Config flags:** `config/scopedex/presets.yaml` and the two ScopeDex budget
  authorities in `config/config.yaml`.
- **Evidence:** Prompt 36 focused local tests cover callback ACK races and
  visibility, route/unit persistence, execution-key recovery, active preset
  startup expectations, budget floors, and full-queue priority replacement.
  Stale assertions were reconciled to the current Solana-only preset matrix
  and current DexScreener v7 URL contract.
- **Rollback:** Restore `solana_gainers_h24.enabled` and
  `solana_gainers_h6.enabled` to `true`; restore token/pair/search minute caps
  to `240/240/120` and daily caps to `240000/240000/120000`; restore the
  previous queue replacement behavior and revert the callback/route-schema
  migration as one coordinated code rollback. No deployment, signing,
  broadcast, or externally originated DEX sale/position closure is included.

---

## 2026-08-27 — ScopeDex source reduction, queue outcomes, and backlog observability

- **Change:** The active ScopeDex discovery matrix is now exactly
  `solana_pumpfun_gainers_m5` and `solana_gainers_m5`. All other discovery
  presets, including every H6 preset, are disabled while their definitions and
  nonnegative H6 evaluation gates remain intact. Worker and queue partitions are
  derived from enabled sources and alert-first cold follow-up consumers.
- **Change:** ScopeDex queue admission reports accepted, duplicate,
  priority-upgrade, stale-generation replacement, physical-full, and
  unknown-partition outcomes. Queued priority upgrades replace one logical
  target in place; in-flight targets receive at most one replacement wrapper.
  Queue and forensic status expose bounded, redacted composition and age.
- **Change:** Provider-budget telemetry distinguishes lock contention,
  cooldown, rolling exhaustion, daily exhaustion, rate limiting, and admission.
  Argus suppression remains a separate budget signal. Pump.fun direct flow
  remains disabled; expected skipped-RPC logs are locally rate-limited and
  aggregated without changing counters or fetch guards.
- **Config:** Existing ScopeDex token/pair/search authorities remain
  `720/720/360` per minute and `720000/720000/360000` daily. WebSocket
  concurrency remains capped at `4`; Argus `cap_per_window` remains `100`.
- **Discrepancy:** The remediation prompt referenced `scopedex/scheduler.py`,
  but the live module is `scopedex/scheduling.py`. The prior Prompt 36 entry
  claimed queue composition diagnostics were already available; the live status
  contract lacked them, so this entry records their implementation here. No
  reusable shared logging rate-limiter was found; Pump.fun uses a narrow
  listener-local aggregator following the existing structured logging boundary.
- **Evidence:** Prompt 37 live-claim verification; focused queue, scheduling,
  preset, forensic-sink, and Pump.fun tests; source gates and local soak remain
  required before any deployment decision.
- **Rollback:** Restore the prior enabled preset matrix and the Prompt 36
  queue/telemetry code as one coordinated rollback. Preserve the current
  `720/720/360` authorities unless a separately evidenced capacity rollback is
  authorized; never re-enable disabled lanes or Pump.fun direct flow as part of
  an observability rollback.

---

## 2026-08-28 — ScopeDex cold-path and exact-request single-flight remediation

- **Prompt discrepancy:** Prompt 38 references
  `Resources/prompts/modern_degenscope_prompt_pack/05_general_verification_and_evidence_contract.md`,
  but that tracked file is absent from the current checkout. The live
  `AGENTS.md`, `.cursor` rules, prompt structure, current code, tests, and this
  discrepancy log were used as the applicable verification contract.
- **Implementation:** Alert-first cold enrichment now enters a bounded,
  scheduler-derived cold follow-up queue carrying the fetched snapshot and
  target. Cold workers own holders/pairs-search I/O; the forensic sink accepts
  only typed materialized persistence work and drains through `PersistenceStore`.
  Provider admission is not repeated for cold follow-up.
- **Discovery decision:** The active Pump and generic Solana presets share the
  WebSocket host/path but their live request filters differ
  (`minLaunchpadProgress` plus h24 transactions versus minimum liquidity), and
  current decoder/filter fixtures do not prove equivalent candidate sets and
  gate outcomes for a synthesized broad request. **unknown-needs-spike** remains
  for provider-side filter equivalence; the safe shipped behavior retains both
  exact upstream URLs and adds bounded in-flight exact-request single-flight
  with immediate completed-task cleanup and leader/follower/coalesced
  diagnostics.
- **Capacity:** WebSocket total remains `4` with the observed `3/1`
  discovery/enrich split. No `2/2` change was made. Rollback is removal of the
  single-flight wrapper and cold queue worker wiring while retaining the
  persistence-only sink contract; do not alter the `4` cap or pacing controls.
- **Preserved authorities:** ScopeDex token/pair/search budgets remain
  `720/720/360` per minute and `720000/720000/360000` daily; Argus cap remains
  `100`; SQLite remains durable authority; disabled BAGS and Pump.fun direct
  flow remain inert. Active Pump Attention, Event Intelligence, catalyst, and
  user-triggered metadata consumers still use their existing direct
  DexScreener paths. Several such consumers bypass the ScopeDex provider
  registry; platform-wide DexScreener accounting is a separate follow-up and
  no second budget authority was introduced here.
- **Audit:** Suppressed notifications and simulated positions were traced to
  downstream policy/exclusion paths and do not reach ScopeDex provider
  admission. Queue, forensic, WebSocket, single-flight, duplicate, replacement,
  cold-worker, and redaction diagnostics were extended with fixed bounded
  dimensions. The stale active-gainer pagination and disabled-launchpad preset
  fixtures, two tests missing the current lineage store helper, the stale
  `ArgusRavnResponsePlan.search_requests` fixture, missing narrative cluster
  table, and missing lineage helper remain unrelated baseline failures.

---

## 2026-08-28 — ScopeDex fresh high-market-cap alert exclusion

- **Change:** ScopeDex Argus/RAVN roles now skip candidates immediately after a
  cached or freshly fetched market snapshot when pair age is `<= 5` minutes and
  market cap is `> 500000` USD. Unknown age or market cap remains on the
  existing gate path. ScopeAlert rendering no longer includes internal
  relation, freshness, support, action-surface, social-correlation, or exit
  guidance blocks; persisted view fields remain unchanged.
- **Config:** `scopedex.fresh_high_market_cap_exclusion.enabled` with
  `max_pair_age_minutes` and `min_market_cap_usd` in `config/config.yaml`.
- **Evidence:** Focused formatter, boundary, cache-path, HTTP-path, role, and
  rollback tests; `mypy`, Black, and Ruff source gates.
- **Rollback:** Set
  `scopedex.fresh_high_market_cap_exclusion.enabled: false` to restore the
  prior ScopeDex candidate flow. Revert the formatter change separately if
  the internal ScopeAlert blocks must be restored.
