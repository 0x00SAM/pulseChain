# 12 — Configuration Reference, Spikes, and Runbooks

## `config/config.yaml` full map (~1050 lines) non-secrets only

Header: non-secrets only secrets in `.env` bots overrides in `bots/*.yaml`. `project` name `DegenScope_V2` chain `solana` launchpad `bags`.

### event_intelligence

- `enabled: true` — sole owner of product Telegram social alerts after prompts
  20/21 cutover. `alert_family_modes` all `live`:
  `SOCIAL_CATALYST_EARLY`, `SOCIAL_MOVE_CONFIRMED`, `NARRATIVE_EMERGENCE`,
  `HIGH_ALPHA_AUTHOR_SIGNAL`, `SOCIAL_RISK_WARNING`.
- Movement → `MarketBridgeService` (market-first). No production
  `evaluation_mode` / dual-delivery delivery gate; evaluation SQLite tables may
  remain for historical soak only.
- Author alpha 16b + curation 17b + narrative/coordination/media lanes as
  configured. See `04-config-and-lifecycle.md`.

### twitterfetcher

- `base_url https://data.twitgram.xyz`, profile cache 86400,
  monitor tier advanced, credentials
  from `${ENV}`, launchpad webhook enabled.
- `social_substrate`: enabled/ingest true (evidence plane), working-set TTL
  3600, anchor engagement 10, `groq_role_model llama-3.1-8b-instant`, Role A/B
  enabled for EI InterpretationPipeline, content exclusion, 14-day
  `groq_evaluations` retention. Legacy F1/F2/F3/reverse producer flags are
  **off / removed** — product Telegram social alerts are EI-owned
  (`event_intelligence.alert_family_modes` all `live`).
- Outbound tweet-search, leading-indicator, Role C1, v1 market-intelligence,
  shadow-Groq, and dual-delivery `evaluation_mode` are not production delivery
  contracts.

### web / telegram

- `web`: docs enabled optional basic auth `${DOCS_AUTH_ENABLED:true}` username/password `${...}`, twitter webhook poll 5s
- `telegram`: bot_token `${TELEGRAM_BOT_TOKEN}` webhook_secret `${TELEGRAM_SECRET_TOKEN}` path `/webhook/telegram` timezone_offset 3 allowed_users 3 operators Darwin 5797181458 CrypticEve 6271698574 Alberto 5352571550 + per-user keys `${MANUAL_KEY_*}` manual_trading enabled independent dry_run false presets buy [0.05,0.12,0.25] sell [25,50,100] cooldown 1s strategy manual, destinations global_default `-1002418675576/121409` ops `-1002267506574/2289`

### supabase / redis / geckoterminal

- `supabase`: disabled `is_enabled false` sync disabled dry_run true interval 300 batch 100 max_retries 3
- `redis`: enabled url `${REDIS_URL:redis://localhost:6379/2}` timeouts connect 2 socket 6 list_pop 3 max_conn 50 queue `ds2:coordinator:events`
- `geckoterminal`: enabled base `https://api.geckoterminal.com/api/v2` version `20230302` RPM 30 timeout 20 retries 3 poll 30 sleep_between 5 max_pages 1 candidate_limit 20 max_token_info 10 networks `solana,base,bsc,eth,ton`

### scopedex

- `presets` path `config/scopedex/presets.yaml` browser root dexscrenner UA `DegenScope-scopedex/1.0` proxy envs `SCOPEDEX_PROXY_URL, _PREFETCH, _IO` snapshot 14d queues 512/1024 hot 4 cold 1 admission 8/24 poll discovery 10 enrichment 5 prefetch/http 10 connections 24/12 reuse 60
- Gates in 04/05 detailed: primary m5>=5% age 168h graduated 15m blocked dex label meteora dyn,dyn2,dbc,dlmm og pump age>168h m5>=20 liq 1k vol 500 buys 5 max sane 500 cooldown 300 holder concentration exclude LP og 20 warn 35 mint_suffix enabled strict_for_scoped true infer_for_catchall true launchlab_strict_bonk true require_aux true exempt pumpfun_rpc,pumpfun_platform_api,bags_onchain (recent 3eacedc) lineage_origin pair-details required block missing route_missing_to_og false argus_delivery window 900 budgets per trigger SCOPE_ALERT wildcard cap 4 scopedex 16 etc catalyst cluster enabled window 5m early 2 confirm 5 search lookback 10 forward 5 min_faves 5 og m5 20 fast_path+buy_metrics ranking copycat meta enabled window 900 early delay 300 confirm 900 early_min 4 member 10 median 12 confirm 5/15/15 runner 500 TTL 86400 min sane mcap 50k liq 10k ratio 15 exit trailing 15% time cap 1800 TP 25 stall 180 poll 30 sigma referral budgets horizons [300,900,1800,3600] blocked dex `meteoradbc, dbc, moonshot, moonit, boop, believe, launchlab, raydium-launchlab` gainer exit enabled tp 25 sl 15 trailing 15 stall 180 time 1800 grace 900 poll 30 requalification profile_changes_require_verified true boost delta 25% rank_move 10 bucket 20 debounce 60 cooldown 180 prior entry true boost/migration baseline true min 15m kinds boost/market notify true dexscreener_events watchlist 60 ttl 7d reconnect 5 evidence 300 boosts/profile true http fallback true deprecate polling true timeouts 15/30

### wallet_intelligence / providers / solana / geyser / bags

- `wallet_intelligence`: enabled policy v1 eligible `base,bsc,ethereum` deferred `ton` fresh 24h default fact types 8
- `providers`: policy `2026-06-24.v1`, shared coordination across process /
  deployment / egress / account scopes, with budgets for Bags, DexScreener,
  ScopeDex, TwitterFetcher profile/monitor operations, GeckoTerminal, and
  Pumpfun. Provider-policy search route names are not evidence of a live
  outbound social-search worker.
- `solana`: startup validation enabled 3s concurrency 10 helius endpoints x5 rotation + wss x5 helius tx API x5 fallbacks rpc_http_fallback rpc_ws_fallback public mainnet commitment processed
- `geyser`: enabled endpoint `${GEYSER_ENDPOINT}` token `${GEYSER_API_TOKEN}` auth `x-token`
- `bags`: api base `https://api2.bags.fm` bearer_first guest_fallback indexing budget 60s protocol `dbcij3...` fee_share v2 `FEE2tBhCK...` v1 `FEEhPbKV...` LUT `Eq1EVs...` launch marker `InitializeVirtualPoolWithSplToken` mint_suffix `BAGS` enforce_platform_launch flag

Additional subdirs `config/`: `f2_market_context/`, `launchpads/`, `local_product_gates.yaml`, `logrotate/`, `nginx/`, `scopedex/`, `social/`, `systemd/` `scopedex/` chain_profiles.yaml presets.yaml `f2_market_context/` *.json social per-chain yaml.

## Bot overlays `bots/*.yaml`

- `fortress.yaml`: High-conviction tiered runner enabled private_key `${FORTRESS_PRIVATE_KEY}` filters min_tier Small 5k max_first_10_conc 20% max_fresh 5 min_buyers 3 entry min_curve 25 max 40 + dev_holds_initial true principal exit 2x sell 50% stop loss pre -30 post trailing -20% time cap 7h tier targets Small $75k 100% Medium $100k 50% + $500k 100% Large $500k 25% $1M 25% $5M 100% Major/Mega EMA cross Valhalla social tiers micro 1k-4999 small 5k-9999 medium 10k-99k large 100k-999k major 1M-9M mega 10M+ trade 0.05 SOL use_sender_for_buys true

- `scalping.yaml`: Velocity play quick in/out enabled private_key `${SCALPING_PRIVATE_KEY}` entry max curve 15% min buyers 2 max conc 20% max fresh 5 backfill safety exit_on_dev_never_bought true exit silence TP1 1.5x 50% TP2 2x timeout 180s catalyst trailing -15% graduation force sell 90% trade 0.05 SOL sender true

- `local_product_gates.yaml`: Dev overlay is not used by
  `deploy_development.sh` by default; opt in via `--bot` or
  `DEGENSCOPE_DEV_BOT_CONFIG`. Retired search keys do not create a runtime
  worker.

## Spikes — `playground/tests/` taxonomy

Local-only gitignored ~120 top-level files + subdirs. **Rule:** spikes before production mandatory. Artifacts `playground/out/<spike_name>/` JSON only.

### Main categories

- Alert perf: `alert_performance_analysis.py`
- Catalyst: `catalyst_*` family (alert_format, buy_metrics_probe, incident_replay `cluster.windows` path critical, latency_audit, twitter_probe v1/v2, threshold_calibration `recommendation.gain_filter >=100%` stale vs `member_early_gains`, search_lib wrapper local-only no Cloudflare prefetch). **Buy USD origin locked:** `catalyst_ws_volumeBuy_probe` + `playground/out/catalyst_buy_volume_verification/ws_volumeBuy_conclusion.json` — see prompt-pack `volumeBuy_path_spike_artifact_reference.md` (do not re-litigate public-API absence as a capability blocker).
- Gainer: `gainer_exit_eval_replay.py`
- F2 (historical soak / replay only — producers deleted post-cutover): `f2_*`
  audit, `f2_cashtag_audit/`, `f2_groq_spike/`, `f2_hardening/` (20+ modules).
  Do not treat these as live product Telegram lanes; EI families supersede.
- Hot path audit: `hot_path_audit/`
- Launchpad: `launchlab_bonk_suffix_spike.py`, `launchpad_origin_contract_spike.py`, `launchpad_origin_field_spike.py`, `meteora_pool_taxonomy_spike.py`, `mint_suffix_filter_spike.py`, `og_material_pump_lane_analysis.py`
- Holders: `probe_dexscreener_holders.py`, `probe_panda_bsc_gainer_discovery.py`, `probe_scopedex_enrich_queue_lag.py`
- Production soak: bonded graduation, config delta, deep winrate, dex historical backfill, dexscreener cache, dex transport lib `spike_contabo_warp_dexscreener_transport.py`, direct flow audit, exemplar ohlcv, false negative analysis from json, gate pareto, local analysis runner, log forensics, open questions, pnl strategy, schema inventory, social funnel, survivorship exit, vps db subset/mint extract/orchestrator, `pump_attention_exit_replay_spike.py`, `pump_coin_type_fixture_spike.py`, `pumpfun_attention_flow_preflight/replay`, `pumpfun_bounded_delivery_soak_analysis.py`, `pumpfun_fee_claim_observability_spike.py`, `pumpfun_flow_parser_completion.py`, `pumpfun_listener_parser_spike.py`, `pumpfun_live_manual_trade_proof.py`, `pumpfun_shadow_calibration_rollout_spike.py`, `_vps_audit_runner.py`, `redis_sqlite_hotpath_jul02_spike.py`
- ScopeDex: binary pairs decode, discovery enrich budget, enrich scaling, extraction lib, gainer pagination, launchpad gainer filter probe, lineage classifier, requalification, structured extraction replay, transport decoder, ws candidate extraction audit `spike_scopedex_*`
- Signals: `scope_signal_outcome_breakdown/replay/remediation`
- Soak monitors: `soak_monitor_60m.sh`
- Social substrate: `social_substrate_bakeoff_v2/`, `spike_12d`
- Specific spikes: `spike_bags_runner_truth_ledger.py`, `spike_coverage_latency_strategy_benchmark.py`, `spike_dexscreener_ws.py`, `spike_launch_entity_graph.py`, `spike_launchpad_pair_details_probe.py`, `spike_narrative_meta_clustering.py`, `spike_position_lifecycle_handover.py`, `spike_pumpfun_curve_lifecycle_adapter.py`, `spike_pumpfun_migration_identity.py`, `spike_report_lib.py`, `spike_scopedex_cache_hit_alert_path.py`, `spike_scopedex_fourmeme_gainers_lineage.py`, `spike_scopedex_graduate_venue_gate.py`, `spike_scopedex_pair_alert_identity.py`, `spike_scopedex_preset_matrix_audit.py`, `spike_scopedex_ws_extraction_regression.py`, `spike_scopesocial_twitterfetcher_adapter_contract.py`, `spike_scopewallet_fresh_launch_eligibility.py`, `spike_scopewallet_internal_evidence_routing.py`, `spike_source_taxonomy_decision_fanin.py`, `spike_tradeability_capital_policy.py`, `sqlite_soak_benchmark.py`, `test_*` alert (markdown v2, priority lanes, forensics, argus social market response, argus scope delivery, bags bearer quote integrity, coordinator runner idempotency, copycat meta replay, dexscreener monitor corroboration, fee claim alert, narrative meta clustering, pumpfun platform contract, redis cache fail safe, scopealert analyzer rendering, scopedex boost semantics, candidate gating, extraction spikes, memory lifecycle, scopeforge lab replay, scope_signal remediation, sqlite benchmark, twitterfetcher launchpad webhook contract), `twitter_search_health_probe.py`, `validate_ca_markdown.py`, `young_launchpad_metric_integrity_spike.py`

Subdirs: `2026_stack_preliminary_spikes/`, `content_exclusion/` fixtures + keyword spike, `deterministic_analysis_bakeoff/` (audit_rendered_language, build_corpus, evaluate_classifier/embeddings/exact_rules/external_interpretation/rapidfuzz/spacy_rules/tfidf verifiers), `f2_cashtag_audit/`, `f2_groq_spike/`, `f2_hardening/`, `hot_path_audit/`, `social_substrate_bakeoff_v2/`, `playground/`

**Wrapper for public endpoints** local-only (no Cloudflare prefetch) `playground/tests/catalyst_search_lib.py` provides `enumerate_cluster()` for spikes using DexScreener `api.dexscreener.com/latest/dex/search/?q=` + GeckoTerminal search, syndication CDN.

## Prompt packs — `Resources/prompts/`

Top-level (local-only gitignored) ~9 files: `10b_bags_runner_truth_ledger_implementation.md`, `coderabbit_review_verified_hardening_2026_06_26.md`, `modern_degenscope_final_product_completion_prompt.md`, `production_integrity_audit.md`, `prompt_structure.md` canonical template, `pumpfun_14d_success_oriented_full_bundle_implementation.md` etc

`external/` + `modern_degenscope_prompt_pack/` 13a-13c pumpfun fee surface, 16a scopedex PRD gap, 03 discrepancy_log.md behavioral config changes with rollback path, 39-42 post_task_verification gates for scopedex/pump launchpad argus meta formatter docs telemetry delivery unblock taxonomy meta.

`production_integrity_remediation/` ~62 files series overview 00, 01 source taxonomy decision fanin, 02b external boundary, 02 pump launch attention manual closure, 03a argus social market response, 03 scopesocial search scopewallet evidence, 04a redis sqlite hot path, 04 local soak deploy lifecycle, 05 python style import, 06 final verification, 07a-07d coordinator runner idempotency exit closure bags bearer restoration quote integrity alert priority lanes alert worker forensics backlog health, 07 local soak overview, 08a scopedex candidate validation pre-enrich gating, 08b argus ravn scope alert delivery cross-chain enqueue, 08c pump bounded delivery social lane, 08d copycat meta cluster exit signal outcome tracking, 09a redis sqlite hot path fanout pressure, 09b soak operator visibility manual trade messaging exit block alerts, 10a identity mint pair pool earliest ingest, 10b structured ws candidate extraction, 10c pump dedicated trigger formatter bounded delivery, 10d launchpad lineage gating registry enrichment, 10e argus primary gates delivery mix budgets, 10f meta mcap cluster confirm exit formatter dedupe, 10g telegram formatting quick wins view model, 10h docs taxonomy discrepancy log sync, 10i post alert horizon telemetry bags mcap replay, 11 overview alert decoupling true copycat, 11a remove copycat telegram suppress gate, 11b stop young age as copycat label, 11c pump direct launch without argus noop, 11d pump attention viewer gate first class, 11e product label taxonomy operator copy, 11f true copycat runner related cluster, 11g og runner related parallel meta registration, 11h legacy pending fade docs errata, 11i pump creator history enrich calibrated gates, 12a p0 venue chain gating blocked dex presets, 12b p0 analyzer enrich only dedupe, 12c p1 pump coin type creator snapshot badges, 12d p1 holder concentration operator message cleanup, 12e p1 curve progress pump link UX gainer pagination spike, 12f verification 12a-12e telegram pump gate, 12 telegram feedback overview, 13a pump intelligence config schema, 13b direct launch shadow gate baseline join, 13c attention exit guidance TP30 SL20, 13d tiered viewer gate organic fastpath, 13e recall caps materiality monitoring, 13f direct launch curve observability, 13g verification, 13 production soak overview, 14 scopedex enrich concurrency hot cold lanes storage scaling, 15 gordo catalyst cluster detection social loop latency contract, 16 social substrate tweet working set armed watch local first search, 17 contabo warp scopedex internal transport production contract, 18 f2 cashtag live pair social early entry hardening, 19 f2 cashtag production promotion from spike evidence, 20 hot path performance audit triage matrix

Also `Resources/audits/gordo.md` PART 3 spike-verified public lanes canonical.

## Tracked runbooks — `Resources-tracked/`

Git-tracked deploy recovery:

```
Resources-tracked/README.md
deploy/Degenscope_Deploy_Manual.md — Contabo VPS prod scope.twitgram.xyz Nginx + systemd + WARP sidecar verification setup_warp_sidecar.sh, deploy_production.sh
prompts/prompt_structure.md — canonical template for task prompts (Investigation Findings Matrix, Spike Reference Matrix, Mandatory Claim Verification Gate, traceability)
production_soak_audit.md, production_soak_implementation_plan.md, TwitterFetcher_API_Documentation.md, meta_ai.md, prompts/
```

 Unlike `Resources/` local-only, these survive deploys and branch history.

## Quality gates — mandatory source gates

Per AGENTS.md:

```bash
poetry run mypy src/          # zero errors required before sign-off, record skipped/pre-existing cause
poetry run black src/ --check  # 88-col double quotes
poetry run ruff check src/     # E,W,F,I,B,C4,UP minus E501,B008,B904
poetry run pytest tests/ -q    # relevant existing/required tests after implementation
```

Spike execution:

```bash
poetry run python playground/tests/<spike>.py
# artifacts → playground/out/<spike_name>/  JSON/CSV only
# forensic bundles (failure taxonomy, redaction checks, backlog-health, operator messaging samples) → task completion chat, not .md under playground/out/
```

## Deployment — WARP sidecar (recent 0310819)

- `config/nginx/` + `config/systemd/` + `scripts/setup_warp_sidecar.sh`
- Env vars `SCOPEDEX_PROXY_URL, SCOPEDEX_PREFETCH_PROXY_URL, SCOPEDEX_IO_PROXY_URL`
- Dev: direct prefetch + WARP socks5 `127.0.0.1:40000` io for pair-details enricher, prod: uniform WARP localhost, public `api.dexscreener.com` direct (no Cloudflare prefetch bypass, but WARP routing avoids blocks)
- Proxy normalization in `core/config.py` strips empty or `${...:}` placeholders, fallback to uniform.
- `deploy_production.sh` verification sidecar up before worker start.

## Telescope: local dev soak

Per README: ngrok soak steps, observability health/status/logs, known issue `rpc_startup_endpoint_unhealthy` Chainstack fallback expired expected.

`bots/local_product_gates.yaml` is opt-in via `--bot` or
`DEGENSCOPE_DEV_BOT_CONFIG`; retired search keys do not create a runtime worker.
