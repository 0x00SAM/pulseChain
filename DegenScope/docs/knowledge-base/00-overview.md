# 00 — Overview: Identity, Layout, Chain Model, Runtime, Gates

## Repository identity

- **Repo name:** `DegenScope-V2-Production` — use for repository, workspace,
  prompt packs, verification targets.
- **Package namespace:** `degenscope_v2` — import root; never `src.degenscope_v2`.
- **Source layout:** `src/`.
- **Python:** 3.12+. Package manager: Poetry.

## Chain model (live config reality — not Solana-only)

DegenScope **is multi-chain today**. `project.chain: solana` in `config/config.yaml`
is the **historical Bags lane primary**, not a global scope constraint.

| Chain | ScopeDex presets `config/scopedex/presets.yaml` | GeckoTerminal | Wallet intel | Bags/Pump lane |
|-------|------------------------------------------------|---------------|--------------|----------------|
| `solana` | ✅ active: `solana_launchpad_gainers_m5`, `solana_pumpfun_gainers_m5`, `solana_bags_gainers_m5`, `solana_launchlab_gainers_m5`, `solana_printr_gainers_m5` + on_curve/graduated family | ✅ `solana` | ❌ (Solana native) | ✅ Bags DBC `dbcij3...` + Pump `6EF8..F6P` |
| `bsc` | ✅ active: `bsc_launchpad_gainers_m5` + `bsc_fourmeme_gainers_m5` + `bsc_fourmeme_on_curve/graduated` — suffix `0x..4444$` fourmeme `0x[a-f0-9]{36}4444$` | ✅ `bsc` | ✅ eligible `base,bsc,ethereum` | ❌ |
| `ton` | ✅ active: `ton_uranus_gainers_m5` + `ton_uranus_on_curve/graduated` — launchpad `uranus` | ✅ `ton` | ⏳ deferred `ton` | ❌ |
| `base` | ✅ active Base launchpad/gainer and wildcard presets | ✅ `base` | ✅ eligible | ❌ |
| `ethereum` | ✅ active Ethereum launchpad/gainer and wildcard presets | ✅ `eth` | ✅ eligible | ❌ |
| `robinhood` | ✅ active `robinhood_uniswap_gainers_m5/h24`, pair enrichment, `dexId=uniswap` only | ❌ (no Gecko lane) | ❌ | ❌ Pons remains isolated |

- **Mint suffix filtering** `contracts/launchpad_mint_shape.py`: Solana base58
  `pump$` pumpfun, `bags$` bags, `brrr$` printr, `bonk$` launchlab,
  BSC hex `0x..4444$` fourmeme — `infer_launchpad_from_mint_suffix()` +
  `evaluate_mint_suffix_ingress()` ingress lanes
  `scopedex_enqueue/enrich/snapshot/alert_enqueue/geckoterminal` + cluster
  filter `filter_cluster_members_by_mint_suffix()`.
- **GeckoTerminal** `geckoterminal`: 5 networks `solana,base,bsc,eth,ton`
  rate 30 RPM fallback for DexScreener 403.
- **Wallet intelligence** `wallet_intelligence`: `eligible_chain_ids base,bsc,ethereum`
  `deferred_chain_ids ton` — fresh-launch EVM guard 8 fact types.
- **Lineage** per-chain `config/launchpads/*.yaml` registry
  `launchpad_member` gate `verified_on_curve/graduated/origin_lineage`.
  Bags/Pump lanes are Solana-only by protocol; ScopeDex is the multi-chain
  discovery/comparison lane.
- **Robinhood Uniswap** uses the dedicated `robinhood_uniswap` alert route. DexScreener
  `v2`, `v3`, and `v4` labels are typed while original provider labels remain in
  snapshots and alert context. The Uniswap Trading API uses Router `2.1.1`, and
  execution defaults to dry-run independently of discovery and Telegram alerts.
  Runtime readiness is established only by the authenticated `/system/status` and
  `/system/trading-readiness` checks for the API client, chain-4663 RPC, public signer,
  worker lifecycle, and manual/automatic gates; module/config presence alone is not proof.

See also `02-contracts.md` suffix section + `04-config-and-lifecycle.md` +
`05-scopedex-pipeline.md` + `09-bags-pumpfun-geckoterminal.md`.

## Top-level layout (tracked vs local-only)

```
src/degenscope_v2/          # production code (tracked)
  alerting/ catalyst/ contracts/ core/ geckoterminal/
  persistence/ pumpfun/ scopedex/ social/ trading/
  web/ monitoring/ analysis/ narrative/ scoring/
bots/                       # bot overlays (bags bot tracked, *.yaml)
config/                     # non-secret global config + f2 context + launchpads
  config.yaml               # ~1050 lines, non-secrets only, chain model above
  scopedex/presets.yaml     # ScopeDex discovery presets (active/gated table above)
  launchpads/               # launchpad registry YAMLs for lineage per chain
  f2_market_context/         # meta vocab JSON for social ranking
  social/                   # per-chain social yaml (base/bsc/eth/sol/ton)
supabase/                   # migration / type hints (disabled by default)
tests/                      # final contract tests — local-only gitignored
playground/tests/           # spikes — local-only gitignored
playground/out/<spike>/     # machine-readable spike artifacts (JSON/CSV) — gitignored
Resources/prompts/          # task prompts — local-only gitignored
Resources-tracked/          # runbooks that must survive deploys (tracked)
  deploy/Degenscope_Deploy_Manual.md
  prompts/prompt_structure.md
docs/knowledge-base/        # this KB — tracked (14 files)
```

`.gitignore` whitelists `!.vscode/settings.json`, `!.vscode/mcp.json`,
`!.cursor/rules/**` — style baselines and cursor rules stay tracked despite
IDE/editor ignores.

## Toolchain

| Tool | Config | Notes |
|------|--------|-------|
| Python | 3.12 (`>=3.12.3`) | Built-ins `list[X]`, `X\|Y` preferred |
| Ruff | `tool.ruff` target `py312` 88-col, double quotes, `I` order | `E,W,F,I,B,C4,UP` + `E501,B008,B904` ignored |
| Black | `tool.ruff.format` quote-style `double` | Black-compatible wrapping |
| mypy | `tool.mypy` `strict=true` + `explicit_package_bases` | Primary correctness gate; must pass 0 errors |
| Poetry | `poetry-core>=1.8.0` | All commands via `poetry run` |

**Mandatory gates for any Python source change:**

```bash
poetry run mypy src/              # zero errors required
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/ -q        # final contract after src/ change
poetry run python playground/tests/<spike>.py   # spikes before src/
```

## Runtime model (single process, multi-chain aware)

`poetry run degenscope --serve` → Uvicorn `:8000` dev `:8002` prod behind
Nginx → `web/main.py` `create_app(lifecycle, config)` lifespan starts all
workers sharing one `PersistenceStore` (SQLite WAL `data/degenscope.db`,
optional Redis `ds2:coordinator:events`).

- **Control plane:** `/health` no auth, `/system/status` BasicAuth,
  `/docs` optional, webhooks `/webhooks/twitterfetcher`,
  `/webhook/telegram` secret header + ACL 60/min.
- **Discovery lanes:**
  - Bags WSS `dbcij3...` **Solana-only** `BagsOnchainListener` → `token_discovered`.
  - PumpFun WSS `6EF8..F6P` **Solana-only** shadow intelligence flow facts.
  - ScopeDex browser WS **multi-chain** `solana+base+bsc+ethereum+ton active` —
    enriched per-chain via `launchpad_member` + venue + origin gates.
  - GeckoTerminal REST **5 networks** `solana,base,bsc,eth,ton` 30 RPM.
  - Social substrate: inbound TwitterFetcher webhooks → SQLite working set +
    optional Redis mirror; ephemeral syndication hydration; evidence for
    catalyst/EI via `load_working_set_evidence`. **Not** a product alert
    coordinator — Event Intelligence owns all product Telegram social alerts
    (`IntelligenceAlertEnqueue` + `alert_family_modes`, all live). Role A/B
    serve EI InterpretationPipeline. ScopeDex/Pump movement →
    `MarketBridgeService`. User-tweet monitor ingress is **operator-curated
    upstream** (audit mirror `Resources/audits/accounts.txt`) — DegenScope does
    not mutate TwitterFetcher monitors for intelligence. Author alpha (16b) +
    curation export/ingest (17b) remain. No outbound Twitter search or
    leading-indicator lane; legacy F1/F2/F3/reverse Telegram producers deleted.
- **Chain-specific wiring:** Bags protocol marker `InitializeVirtualPoolWithSplToken`,
  suffix `BAGS` Solana; fourmeme suffix `0x..4444$` BSC; uranus on TON. Trading
  is Solana-primary today (BagsDbc/Meteora/Jupiter), EVM guard via wallet intel
  `base,bsc,ethereum`. Adding new active chain: enable preset in
  `scopedex/presets.yaml` + extend `geckoterminal/supported_networks` +
  wallet intel `eligible_chain_ids` + Argus budgets per `chain_id` +
  mint suffix rules if applicable.
- **Enrichment:** identity resolver (Bags Solana), risk metrics (Solana RPC),
  Bags scoring + Twitter **profile** enrichment → optional `SOCIAL_LEAD_SIGNAL`,
  suffix ingress `pump$/bags$/brrr$/bonk$/0x..4444$`.
- **Alerting:** `alert_queued` → `AlertWorker` → Telegram routing. Product labels
  closed taxonomy; EI social families (all live) + Bags `SOCIAL_LEAD_SIGNAL` +
  catalyst `SCOPE_CATALYST_CLUSTER_ALERT`; `copycat_meta_cluster` + catalyst
  early 2 confirm 5 per-chain `chain_id` buckets; Argus budgets
  `platform|chain|route_family|trigger|window` `wildcard *` + per-chain e.g.
  `solana/ton` — most-specific wins. Historical `SCOPE_SOCIAL_*` formatters only.
- **Trading:** Solana-primary `BagsDbcTrader/MeteoraDammV2Trader/JupiterFallback`,
  coordinator `BLPOP` bypass, strategies `scalping/fortress/manual` + cabal panic.
  EVM support deferred; wallet intel EVM eligible base/bsc/eth.

## HTTP / Event surface

| Trigger | Path | Chains | Notes |
|---------|------|--------|-------|
| `token_discovered` | N/A (WSS `BagsOnchainListener`) | `solana` | EnrichmentWorker + Coordinator; suffix `BAGS` |
| `risk_metrics_computed` | N/A | `solana` | Coordinator; dual windowing |
| `token_scored` | N/A | `solana` primary | Coordinator + Alert Worker; `SocialTier`; may enqueue `SOCIAL_LEAD_SIGNAL` after profile enrichment |
| `alert_queued` | N/A | `solana,bsc,ton,base,eth` multi | ScopeDex multi-chain + Pump + Catalyst + Gainer; Argus budget per `chain_id` |
| `fee_claimed` | N/A | `solana` | AlertWorker fee_claim alert `FEE2tBhCK...` |
| `insider_dump_detected` `tweet_catalyst` | N/A | `solana` | Coordinator immediate bypass |
| TwitterFetcher inbound | `POST /webhooks/twitterfetcher` | All | Events `new_tweet`, `new_launchpad_tweet`, `tweet_detected` fast lane; dedupe `claim_once` 23h; `chain_id` parsed via `TokenIdentity` |
| Telegram command/callback | `POST /webhook/telegram` | All | token header constant-time + ACL 60/min sliding window |

## Configuration layers

- Global non-secrets: `config/config.yaml` — `project.chain: solana` historical
  Bags default; full chain scope via `scopedex/presets.yaml` +
  `geckoterminal/supported_networks` + wallet intel.
- Bot-specific overlays: `bots/*.yaml` (deep merge over global) — fortress/scalping
  + `local_product_gates.yaml` (opt-in `DEGENSCOPE_DEV_BOT_CONFIG`).
- Per-module tuned: `config/scopedex/*.yaml` (chain model table above),
  `config/f2_market_context/*.json`, `config/launchpads/*.yaml` per-chain.
- Env interpolation: `${VAR}` / `${VAR:default}` regex, `.env` via `python-dotenv`.
- Secrets: never in YAML, only `.env` + `SecretStr` + `redact_secrets()` keyed
  on suffix `_key` + tracked env-resolved paths.
- Trading gates: `trading.enabled` global + per-strategy `private_key
  ${*_PRIVATE_KEY}`. Auto `coordinator.dry_run` vs manual `manual_trading.dry_run`
  independent matrix — see README. Wallet intel `eligible_chain_ids base,bsc,ethereum`
  deferred `ton`.
- Argus: `scopedex.argus_delivery.budgets` wildcard `*` + per `chain_id` e.g.
  `solana/ton` + `SCOPE_ALERT/ANALYZER` + `GainerExit` 4 + OG per chain +
  `event_intelligence` families — most-specific wins. See
  `04-config-and-lifecycle.md`.

## Reference-only material (intentionally NOT adopted)

- `External_Projects_to_Reference/pumpfun-bonkfun-bot-main/.cursor/rules/` — generic formatting ideas compatible; package tree, `uv`, logging wrapper, aggressive trading modes NOT DegenScope rules.
- `0x00SAM/Twitter-Fetcher:python-Data_layer/python-style.md` — inspected reference for strict typing, Pydantic v2, thin-route, lifecycle, structured logging, SQLite/Redis discipline infusions; `src.*` namespace, package layout, test location, Redis-required posture NOT DegenScope rules.
- TwitterFetcher `sqlite_startup_lock.py`, `customer_runtime_store.py`, `sqlite_maintenance.py` — reference patterns for lease, versioned mirrors, WAL maintenance; NOT runtime dependencies.
