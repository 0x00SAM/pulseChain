# Pons → DegenScope Port — Discrepancy Log

- **Prompt id:** `pons_degenscope_port_03_log`
- **Repository:** DegenScope-V2-Production
- **Task Type:** `governance`

This log is **append-only**. Preserve every historical entry — never delete or rewrite a prior
entry. When a prompt claim conflicts with live code, live config, the deployed vault, or accepted
Pons spike JSON, stop the affected child prompt and append a new entry here before proceeding with
live behavior plus accepted spike evidence.

Record only claims that affect this series. Author-time seed entries are recorded below; executor
entries go in the `## Implementation entries` section at the end.

## How to append an entry

Append a new dated `##` section (newest at the bottom of `## Implementation entries`, or with the
author-time seeds when it is a governance clarification). Each entry must include:

- **Date** — `YYYY-MM-DD` heading with a short title.
- **Prompt claim** — what the prompt/overview asserted.
- **Observed reality** — what live code/config/vault/spike JSON actually shows.
- **Evidence status** — one of `repo-verified`, `spike-verified`, `inferred design`,
  `unknown-needs-spike`, `reference pattern`.
- **Affected prompts** — child prompt ids downstream of the discrepancy.
- **Resolution** — the bounded action taken (adjust prompt, adopt live behavior, add a spike, etc.).
- **Rollback / stop condition** — the explicit condition that reverts or halts the change.

A measurement gap (missing log field, thin sample, incomplete census, absent raw payload dump) is
**not** a capability blocker and must be logged as `unknown-needs-spike` or as an intentional
contract — never as a reason to stub core hot-path behavior. See the Hard Rule in
`00_series_overview.md`.

## 2026-07-23 — Contabo colocation residual is not a capability blocker (PONS-COLOC-01)

- **Prompt claim:** Moving the Pons lane to the Contabo deploy host closes the remaining
  contested-fill gap against sibling vaults.
- **Observed reality:** Forensics (`PONS-COLOC-01`) show the competitor vault still filled at
  `+2` L2 blocks past a _theoretical_ gate even after accounting for the Contabo RTT improvement.
  The residual gap is a colocation/network-topology unknown, not a defect in the ported hot path.
  On-chain parity holds (`PONS-C8E2-02`): there is no router shortcut to copy.
- **Evidence status:** `unknown-needs-spike` (colocation residual only). The port itself is
  `spike-verified` via V8 `l1_tick` (`PONS-V8-01`).
- **Affected prompts:** `08` (deploy-host validation), `10` (final production verification).
- **Resolution:** Treat Contabo soak as **final validation, not a release blocker**. Ship the
  complete `l1_tick` + `edge_async` + single-nonce hot path (`04`) regardless of the residual.
  Capture `fill_minus_gate_open_l2` and `rank` on contested launches as validation metrics; a
  residual `+2` on a _theoretical_ gate does **not** halt the port. Any future colocation work is a
  separate spike, not a blocker for this pack.
- **Rollback / stop condition:** Do **not** stub, defer, or downgrade any core buy/fire/unlock/dump
  behavior on account of the colocation residual. Only revisit if a dedicated colocation spike
  proves a required, port-blocking change to the on-chain contract.

## 2026-07-23 — Depth bands and creator-approve are P2 backlog, not V1 gaps

- **Prompt claim:** A production-grade Pons vault must ship depth-band sizing and creator-approve
  competitor-parity features.
- **Observed reality:** The deployed `PonsSniperVault @ 0x738A…3648` runs V1 with depth bands
  **disabled by contract** (`min=0`, `max=uint256.max`, per `pons_pool_depth_at_unlock_spike.json`,
  `PONS-DEPTH-01`). This is an **intentional production contract**, not a missing feature. The V8
  spike confirmed the deployed vault's snipe/dump path is complete and competitive without them.
- **Evidence status:** `repo-verified` (deployed vault + `spike-verified` depth-band JSON).
- **Affected prompts:** `04` (vault trader), `05` (strategy & exits).
- **Resolution:** Wire the **complete** deployed-vault snipe/dump path in V1. Depth bands and
  creator-approve are explicitly **P2 backlog**; V1-disabled is the production contract. Do not
  add placeholder/stub scaffolding for them or gate the core buy/fire on their absence.
- **Rollback / stop condition:** Do not defer buy/fire/unlock/dump wiring pending depth-band or
  creator-approve prompts. Promote P2 features only under a separate, later spike-gated prompt.

## 2026-07-23 — Pending-mempool N+1 lead is blocked on public RPCs (V6 retired)

- **Prompt claim:** The Pons lane should gain an edge from a pending-mempool N+1 lead (read
  pending transactions to fire one block early).
- **Observed reality:** Public RPCs do not expose a reliable pending mempool
  (`pons_mempool_pending_spike.json`, `pons_*_mempool_probe.json`), and the V6 mempool-lead
  attempt caused a unicorn **94-block lag** (`PONS-V6-01`). Discovery therefore starts on **mined**
  `TokenLaunched` logs, and `PONS_VAULT_MEMPOOL_LEAD=0` is the settled default.
- **Evidence status:** `spike-verified` (mempool probes) + `repo-verified` (V6 retirement).
- **Affected prompts:** `03` (listener), `04` (vault trader).
- **Resolution:** Listener discovery is on mined logs; `PONS_VAULT_MEMPOOL_LEAD=0` in both dev and
  prod env. The absence of a public pending mempool is a **provider limitation**, not a port
  blocker — the `l1_tick` fire path is competitive on mined-log discovery. Do not reintroduce V6
  mempool-lead scaffolding.
- **Rollback / stop condition:** Only revisit a pending-mempool lead if a future spike proves a
  DegenScope-owned RPC exposes a reliable, safe pending feed; never re-enable `MEMPOOL_LEAD>0`
  without that spike.

## 2026-07-23 — Locked Pons module layout (path reconciliation)

- **Prompt claim:** Early draft anchors mixed `src/degenscope_v2/pons/vault_trader.py` /
  `pons/listener.py` with `trading/pons_vault_trader.py` / `monitoring/pons_listener.py`.
- **Observed reality:** DegenScope Pattern references for long-lived WSS discovery and trade
  execution live under `monitoring/` and `trading/` respectively; pure protocol math belongs in a
  new `pons/` package. Mixing both naming schemes would fork imports across prompts `02`–`08`.
- **Evidence status:** `repo-verified` (Bags listener + TradingCoordinator package placement).
- **Affected prompts:** `02`–`10`.
- **Resolution (locked layout — do not re-open without a new discrepancy entry):**
  - `src/degenscope_v2/pons/` — `constants.py`, `protocol.py`, `models.py`/`enums.py`, `runtime.py`
  - `src/degenscope_v2/monitoring/pons_listener.py` — WSS `TokenLaunched` race
  - `src/degenscope_v2/trading/pons_vault_trader.py` — FCFS fire / unlock / broadcast
  - `src/degenscope_v2/trading/pons_strategy.py`, `pons_dump_watch.py`, `pons_bundle_profiler.py`
  - Bot overlay: `bots/pons-sniper.yaml`; non-secret config: `config/pons/`
- **Rollback / stop condition:** Change this layout only with an owner-approved discrepancy entry
  that updates every downstream prompt anchor in the same commit.

## 2026-07-23 — Alert/ledger integration is secondary to FCFS hot path (PONS-LAT-01)

- **Prompt claim:** Telegram alerts, creator ledger enrichment, and first-buyer census must be
  complete before the Pons lane can fire or dump.
- **Observed reality:** Robinhood FCFS wins on sequencer arrival. Bags/Pump alert patterns enqueue
  `alert_queued` and consume asynchronously via AlertWorker. Awaiting format/send/enrich on the
  fire/dump coroutine would regress the C8E2/V8 competitive contract.
- **Evidence status:** `repo-verified` (AlertWorker enqueue pattern) + `spike-verified` (FCFS).
- **Affected prompts:** `11`, `12`, `13`, `10`.
- **Resolution:** Hot paths may only enqueue bounded durable facts. Formatters, ledger joins,
  first-buyer RPC, and Telegram HTTP live in AlertWorker / ledger workers. Finding `PONS-LAT-01`
  = series FAIL if violated.
- **Rollback / stop condition:** Do not add synchronous alert/ledger awaits to
  `pons_vault_trader.py`, `pons_dump_watch.py`, or exit evaluation.

## 2026-07-23 — No Supabase for Pons ledgers (SQLite-local only)

- **Prompt claim:** Pons creator/first-buyer ledgers may sync to Supabase like Bags
  `creator_identities`.
- **Observed reality:** Current DegenScope production build does **not** use Supabase for durable
  authority. SQLite via `PersistenceStore` is the sole authority; Redis is optional acceleration.
- **Evidence status:** `repo-verified`.
- **Affected prompts:** `11`, `10`.
- **Resolution:** Pons ledger tables (`pons_creator_launches`, `pons_first_buyers`,
  `pons_trade_outcomes`) are SQLite-local only. Do not add Supabase sync scaffolding.
- **Rollback / stop condition:** Revisit only if DegenScope adopts Supabase as durable authority
  under a separate owner-approved series.

## 2026-07-23 — GMGN Robinhood URL is locked (not unknown-needs-spike)

- **Prompt claim:** GMGN button should be omitted pending URL verification.
- **Observed reality:** Owner-verified template exists:
  `https://gmgn.ai/robinhood/token/{address}` (example:
  `https://gmgn.ai/robinhood/token/0x830393eeab42df5cfffa7a881c493b5ecded2e04`).
- **Evidence status:** `repo-verified` (owner) + Pattern: `scopedex/chain_profiles.py`
  `gmgn_url_template`.
- **Affected prompts:** `12`, `10`.
- **Resolution:** Include GMGN in Pons link rows and keyboards via chain profile
  `gmgn_url_template: "https://gmgn.ai/robinhood/token/{address}"`.
- **Rollback / stop condition:** Change template only with owner-approved discrepancy entry.

## 2026-07-23 — Pons component logging + aggregate errors.log (PONS-LOG-01)

- **Prompt claim:** Pons may log only to the main process sink.
- **Observed reality:** DegenScope uses per-component JSON log files (`logging_config.py`
  `_OPERATIONAL_COMPONENTS` fanout) plus a shared `errors.log` for ERROR/CRITICAL.
- **Evidence status:** `repo-verified`.
- **Affected prompts:** `11`, `06`, `10`.
- **Resolution:** Register `pons` in operational component fanout; isolated Pons process calls
  `setup_logging` with `component_log_dir` and `error_log_file` matching other lanes.
- **Rollback / stop condition:** N/A — this is the production logging contract.

## 2026-07-23 — DexScreener Robinhood URL is locked (PONS-ALERT-06)

- **Prompt claim:** DexScreener button should use a generic slug or omit until verified.
- **Observed reality:** Owner-verified Robinhood network path:
  `https://dexscreener.com/robinhood/{address}` (GMGN/Pons/Blockscout already locked elsewhere).
- **Evidence status:** `repo-verified` (owner).
- **Affected prompts:** `11`, `12`, `10`.
- **Resolution:** Include DexScreener in chain profile + keyboard row with locked template above.
- **Rollback / stop condition:** Change template only with owner-approved discrepancy entry.

## 2026-07-23 — Dual-process deploy + shared SQLite (PONS-DEPLOY-02)

- **Prompt claim:** Pons lane is a single isolated CLI process with no API coupling.
- **Observed reality:** Operator `pons_sell`/`pons_hold` callbacks require FastAPI
  `POST /webhook/telegram` (`web/routes/telegram.py`) while trading runs in `pons-sniper`;
  both must share `database_path` for `pons_operator_commands` and ledger tables.
- **Evidence status:** `repo-verified` (live webhook + PersistenceStore pattern).
- **Affected prompts:** `06`, `08`, `10`, `13`.
- **Resolution:** Document and validate two-process Contabo topology; shared SQLite; no second
  Telegram bot.
- **Rollback / stop condition:** Do not merge webhook ingress into Pons runtime (violates isolation).

## Implementation entries

<!-- Executors: append new dated entries below, following the "How to append an entry" template.
     Preserve all entries above. Do not delete history. -->

## 2026-07-23 — Pons Lane Config & Environment (pons_degenscope_port_01)

- **Prompt claim:** Pons configuration options must load through `load_config` with Pydantic v2 validation, `${VAR}` environment variable interpolation, bot overlay merging, secret redaction, and default safety guards.
- **Observed reality:** `EffectiveConfig` uses a `BaseModel` tree; `pons: PonsConfig = Field(default_factory=PonsConfig)` keeps non-Pons callers valid. The canonical non-secret skeleton lives in `config/pons/pons.yaml`, auto-merged by `load_config()` when present (`Path(global_config_path).parent / "pons" / "pons.yaml"`). `config/config.yaml` holds only a pointer comment — no duplicate `pons:` block. Nested env defaults such as `${ROBINHOOD_WSS_URL:${ROBINHOOD_PUBLICNODE_WSS:}}` require iterative `_resolve_env_value()` (up to 10 passes); a single-pass resolver leaves literal inner `${...}` tokens and fails URL validation. `unlock_mode` empty string normalizes to `None`. `ROBINHOOD_BROADCAST_PROVIDERS` and `ROBINHOOD_WSS_URL3` wire to `broadcast_providers` and `tertiary_wss`. Depth defaults are literals in YAML (no invented `PONS_DEPTH_*` keys). `SECRET_KEYS` extended with `chainstack_username`.
- **Evidence status:** `repo-verified` (`load_config`, `EffectiveConfig`, `redact_secrets`, `tests/test_pons_config.py`, `tests/test_pons_rpc_rotation.py`).
- **Affected prompts:** `02`, `03`, `04`, `05`, `06`, `08`.
- **Resolution:** Implemented `PonsConfig` model tree, `EffectiveConfig.pons` wiring, auto-merge of `config/pons/pons.yaml`, innermost-first env resolution, `bots/pons-sniper.yaml` overlay, Alchemy/Chainstack x5 rotation pools + `PonsRpcClient`, and focused pytest coverage.
- **Rollback / stop condition:** Revert `EffectiveConfig.pons` and `PonsConfig` submodels in `config.py`; remove `load_config` pons.yaml merge and iterative env resolver if rolling back entirely; delete `config/pons/pons.yaml` and `bots/pons-sniper.yaml`; restore any removed `pons:` block in `config/config.yaml` only if reverting to inline defaults.

## 2026-07-23 — Alchemy/Chainstack multi-account rotation (pons_degenscope_port_01 extension)

- **Prompt claim:** Pons RPC used single Alchemy/Chainstack credentials (`ROBINHOOD_ALCHEMY_HTTP`, one Chainstack basic-auth pair).
- **Observed reality:** Free-tier Alchemy and Chainstack quotas require Helius-style **x5 account pools** under operator workload. Solana already uses `helius_rpc_endpoints` x5 + `SolanaRPCClient` round-robin on 429.
- **Evidence status:** `repo-verified` (`SolanaConfig`, `monitoring/rpc_client.py`); operator-supplied multi-account `.env` block.
- **Affected prompts:** `01` (config/env — extended), `03` (listener WSS union), `04` (broadcast rotation via `PonsRpcClient`), `08` (prod env table).
- **Resolution:** Extended `PonsRpcConfig` with `alchemy_*` and `chainstack_*` rotation lists; added `degenscope_v2.pons.rpc_client.PonsRpcClient`; restructured `.env` to `ROBINHOOD_ALCHEMY_HTTP_1..5` / `ROBINHOOD_CHAINSTACK_*_1..5` with legacy `_1` aliases; updated prompt pack anchors.
- **Rollback / stop condition:** Revert rotation list fields and `pons/rpc_client.py`; restore single-account env keys only; listener/trader must not reference `PonsRpcClient` until rotation is reintroduced.

## 2026-07-23 — PonsRpcClient JSON-RPC parsing (spike `_rpc()` parity)

- **Prompt claim:** N/A — raised by automated review (CodeRabbit) using generic EVM assumptions.
- **Observed reality:** Spike reference `_rpc()` uses `"error" in body` and returns `body["result"]`
  including valid JSON `null` (pending `eth_getTransactionReceipt`). Prior `PonsRpcClient` treated
  any `None` as rotation failure, which would churn providers on receipt polls. RH provider probes
  (`pons_provider_docs_review.json`, `pons_txpool_rpc_probe.json`) show dict-shaped JSON-RPC errors
  `{code, message}`; non-dict errors are defensive-only. Buy broadcast hot path returns tx hash or
  receipt object on success — null is relevant for read/poll paths porting from spike.
- **Evidence status:** `spike-verified` (`spike_pons_tx_landing.py` `_rpc`); `repo-verified`
  (provider JSON artifacts).
- **Affected prompts:** `01` (rpc client), `04` (trader read/receipt + parallel broadcast split),
  `09` (automated-review precedence rule).
- **Resolution:** Added `_RPC_RETRY` sentinel, `"result" in data` success gate, `"error" in data`
  failure gate, `_json_rpc_error_code()` for non-dict errors, `pons_rpc_missing_result` log, and
  focused tests. Prompt pack updated: spikes/synthesis beat CodeRabbit for Pons RPC contracts;
  prompt `04` documents parallel broadcast race vs sequential rotation.
- **Rollback / stop condition:** Revert `rpc_client.py` parsing helpers if a future spike proves
  a different Robinhood JSON-RPC contract and update prompt-pack anchors in the same change.

## 2026-07-29 — Prompt 18 stale test-file anchors use existing PONS test seams

- **Prompt claim:** `18_pons_manual_trading_failure_formatting.md` names `tests/test_pons_manual_trader.py` and `tests/test_pons_alert_formatting.py` as the target unit-test files for the regression coverage.
- **Observed reality:** The live repo already carries adjacent local-only PONS test modules that own these seams: `tests/test_pons_manual_trading.py`, `tests/test_pons_alert_formatters.py`, and `tests/test_pons_manual_buy_alert.py`. The prompt-named files do not exist in the current checkout.
- **Evidence status:** `repo-verified`.
- **Affected prompts:** `18`, `09`.
- **Resolution:** Extend the existing PONS test modules for prompt 18 coverage instead of creating duplicate prompt-named files.
- **Rollback / stop condition:** Revisit only if the repo later consolidates these tests into new filenames and the prompt pack is updated in the same change.

## 2026-07-29 — PONS manual trade alerts keep a distinct simulated status

- **Prompt claim:** Prompt 18 narrows `PonsTradeAlertViewModel.execution_status` to `Literal["confirmed", "failed"]`.
- **Observed reality:** Live PONS manual operator flows already enqueue successful dry-run manual trades with `execution_status="simulated"` in `pons.operator_commands`, while exit alerts remain on the stricter `confirmed` / `failed` contract. Preserving that trade-only distinction keeps manual operator feedback honest and aligned with existing Solana manual-trade behavior.
- **Evidence status:** `repo-verified`.
- **Affected prompts:** `17`, `18`, `09`.
- **Resolution:** Keep `PonsExitAlertViewModel` unchanged, add a trade-only status type for `PonsTradeAlertViewModel`, and preserve `"simulated"` through the `PONS_TRADE` builder/formatter path.
- **Rollback / stop condition:** Collapse trade status to `confirmed` / `failed` only if the manual-trade payload producers are changed in the same commit and the formatter still renders simulation-honest operator messaging.
  RH providers treat `null` differently for a specific method — log discrepancy first; do not revert
  without spike evidence.

## 2026-07-23 — WSS discovery race lanes vs x5 pool fan-out (prompt 03)

- **Prompt claim:** Early `03_listener` drafts implied subscribing on all URLs in
  `listener_wss_endpoints()` (up to 11 simultaneous sockets).
- **Observed reality:** Spike `_wss_race_targets` and latency soak used **one host per provider
  class** (3 parallel connections). x5 WSS lists exist for **within-lane reconnect rotation**
  (quota relief), same semantics as HTTP pool rotation but per lane not per request.
- **Evidence status:** `spike-verified` + `repo-verified` (`listener_wss_race_lanes()` in
  `PonsRpcConfig`, prompt `03` §2.1 mermaid).
- **Affected prompts:** `01`, `03`, `06`, `00` (`PONS-RPC-01`).
- **Resolution:** Added `PonsWssRaceLane` + `listener_wss_race_lanes(env_name)`; locked prompt
  `03` end-to-end flow (config → parallel lane tasks → shared dedupe/handler → trader/alerts).
- **Rollback / stop condition:** Do not open all x5 Alchemy + x5 Chainstack WSS URLs concurrently
  for discovery without a new spike proving benefit outweighs quota burn.

## 2026-07-23 — Pons Protocol Module (pons_degenscope_port_02)

- **Prompt claim:** `encode_snipe(token, min_pool_weth, max_pool_weth, max_weth_per_snipe, max_weth_per_block, unlock_arg)` per prompt §4.5 pseudocode; EVM deps optional under `analysis-spike`; `TokenLaunched` indexed layout unspecified in prompt body.
- **Observed reality:** Deployed `PonsSniperVault.sol` and landing spike `build_vault_snipe()` encode `snipe(address,uint256,uint256,uint256,uint256,uint256)` as `(token, wethIn, minTokenOut, restrictionsEndBlock, minPoolWeth, maxPoolWeth)` — selector `0x2587596a` unchanged; `maxWethPerSnipe` / `maxWethPerBlock` are vault storage, not calldata. Factory ABI (`Pons Factory.json`) + spike `parse_token_launched_log`: indexed topics `token`, `deployer`→creator, `dexFactory`; non-indexed data `pairToken`, `pool`, `dexId`, `launchConfigId`, `positionId`, `restrictionsEndBlock`, `initialBuyAmount`. Golden pool vector and bytecode hash verified locally before ship. Production module requires main-deps `eth-utils` + `eth-abi` (not spike-only).
- **Evidence status:** `repo-verified` (vault + `protocol.py`); `spike-verified` (CREATE2/decode/encode); golden vector `repo-verified` (local compute).
- **Affected prompts:** `02` (this module), `03` (listener decode), `04` (trader encode/fire), `07` (parity).
- **Resolution:** Implemented `degenscope_v2.pons.constants` + `protocol.py` with vault-order `encode_snipe`/`encode_dump`, full `LaunchedTokenEvent`, CREATE2 token/pool prediction, bundled `data/token_creation_bytecode.bin` (9453 bytes). Moved `eth-utils` to main deps; added `eth-abi`. Prompt §4.5 depth-arg pseudocode superseded by live vault signature.
- **Rollback / stop condition:** Revert to prompt pseudocode arg order only if a future on-chain spike proves deployed vault at `0x738A…3648` uses a different snipe layout — log and halt trader/listener until reconciled; do not silently change selectors or init-code hashes.

## 2026-07-23 — Pons listener persistence seam (pons_degenscope_port_03)

- **Prompt claim:** Mirror Bags `_persist_launch` via `upsert_token_discovered`, `update_token_metadata`, and `upsert_token_recipients`.
- **Observed reality:** `PersistenceStore._require_solana_legacy_token()` rejects any `TokenDiscovered` row where `chain != "solana"`. Robinhood (`4663`) identity registration and `pons_*` ledger tables are owned by prompt **11**.
- **Evidence status:** `repo-verified` (`persistence/store.py`).
- **Affected prompts:** `03` (listener), `11` (identity/ledger), `06` (runtime wiring).
- **Resolution:** `PonsListener` persists accepted launches via `store.append_event(EventPayload(event_type="pons_token_launched", ...))` with the full decoded field payload. Do not call Solana-locked upsert methods until **11** registers `robinhood` identity and ledger writers.
- **Rollback / stop condition:** Switch to ledger upserts only after **11** lands and a follow-up prompt explicitly migrates the discovery row contract; do not dual-write without an owner-approved discrepancy entry.

## 2026-07-23 — Pons listener emit seam (pons_degenscope_port_03)

- **Prompt claim:** After persist, emit onto the existing strategy/alert seam with a live consumer for trader and Telegram.
- **Observed reality:** `PonsVaultTrader.handle_launch` is prompt **04**; `enqueue_pons_alert` / `PONS_LAUNCH` AlertWorker routing is prompt **12**; process wiring is prompt **06**. No Pons listener module existed before this task.
- **Evidence status:** `repo-verified` (prompt pack anchors).
- **Affected prompts:** `03`, `04`, `06`, `12`.
- **Resolution:** `PonsListener` requires injectable `on_launch: Callable[[PonsLaunchNotification], Awaitable[None]]` as the production in-process emit contract. Prompt **06** binds trader + alert enqueue. Do **not** append `alert_queued` from the listener (write-only until **12** routing exists).
- **Rollback / stop condition:** Do not add synchronous Telegram or enrichment awaits to the listener hot path (`PONS-LAT-01`).

## 2026-07-23 — Pons listener reconnect config (pons_degenscope_port_03)

- **Prompt claim:** Mirror Bags reconnect/backoff from typed Pons monitoring config.
- **Observed reality:** `PonsConfig` has no `monitoring` subtree (prompt **01** scope closed without WSS backoff fields). Bags defaults live under `config.bags.monitoring`.
- **Evidence status:** `repo-verified` (`core/config.py`).
- **Affected prompts:** `03`, `01` (future optional extension).
- **Resolution:** `pons_listener.py` uses module-level constants matching Bags defaults: `RECONNECT_BACKOFF_SECONDS=5.0`, `RECONNECT_MAX_BACKOFF_SECONDS=60.0`, `SUBSCRIPTION_TIMEOUT_SECONDS=10.0`, `PING_INTERVAL_SECONDS=30.0`. Full jittered exponential backoff + per-lane pool rotation implemented against these constants — not coupled to `config.bags.monitoring`.
- **Rollback / stop condition:** Promote to `PonsMonitoringConfig` only under a config prompt with explicit defaults and tests; do not stub reconnect behind a config TODO.

## 2026-07-23 — Post-task verification prompt 03 (pons_degenscope_port_09)

- **Prompt claim:** Prompt `03` Done-when satisfied with Bags-style `upsert_token_discovered` persist and immediate alert-queue producer from the listener.
- **Observed reality:** Live `PonsListener` persists via `append_event(event_type="pons_token_launched")` and emits via required `on_launch(PonsLaunchNotification)`; Telegram `PONS_LAUNCH` enqueue is owned by runtime `06` / prompt `12`, not the listener module.
- **Evidence status:** `repo-verified` (`monitoring/pons_listener.py`, `tests/test_pons_listener.py` 16/16, `mypy`/`black`/`ruff` exit 0).
- **Affected prompts:** `03` (Change 1/2 contract text), `04`, `06`, `12` (prompt-chain alignment edits in verification passes).
- **Resolution:** Verifier emits **CONDITIONAL_PASS** for prompt `03`. Core discovery contract fully wired including CodeRabbit hardening (narrow dedupe lock, append-failure rollback, handler error isolation, duplicate `provider_class` guard, `_optional_int` malformed guard). Residual: broad `pytest tests/ -k 'pons and (listener or launch or ws)'` blocked by 3 **pre-existing** unrelated collection errors; live WSS soak not in `03` scope; `on_launch` consumer wiring remains prompt `06` / `04`.
- **Rollback / stop condition:** Do not revert listener to Solana upsert or write `alert_queued` from the discovery hot path.

## 2026-07-23 — Pons listener dedupe lock scope + rollback (CodeRabbit / PONS-FCFS-01)

- **Prompt claim:** Early `03_listener` pseudocode held `asyncio.Lock` across persist + emit; duplicate `provider_class` lanes could share one `_LaneRuntimeState`.
- **Observed reality:** Holding the lock through `append_event` and `on_launch` serialized unrelated launches across parallel WSS lanes, violating FCFS discovery latency. Duplicate `provider_class` in `race_lanes` collapsed per-lane pool rotation state. Failed persist with claim retained dropped launches until LRU eviction.
- **Evidence status:** `repo-verified` (CodeRabbit review + `tests/test_pons_listener.py`: concurrent different tokens, append rollback, min-buy claim retention, `on_launch` failure claim retention).
- **Affected prompts:** `03`, `04` (replay from durable `pons_token_launched` when `on_launch` fails), `06`.
- **Resolution:** Lock covers duplicate check + `seen_tokens`/`token_queue` claim only. Min-buy reject keeps claim. `append_event` failure rolls back claim via `_rollback_dedupe_claim`. Successful persist + failed `on_launch` keeps claim (downstream replay owns recovery). `__init__` rejects duplicate `provider_class`. `_recv_log_notification` isolates handler errors from WSS reconnect.
- **Rollback / stop condition:** Do not widen the lock back across I/O; do not roll back claim after successful persist.

## 2026-07-23 — Pons listener constructor vs prompt Change 1 (no rpc_client)

- **Prompt claim:** `PonsListener.__init__` accepts `rpc_client` for non-subscribe reads.
- **Observed reality:** Listener owns lane WSS only; HTTP JSON-RPC is trader/dump-watch owned per `06` §Change 3. Constructor is `race_lanes`, `store`, `config`, required `on_launch` — no `rpc_client`.
- **Evidence status:** `repo-verified` (`monitoring/pons_listener.py`, `06_lifecycle_isolated_process.md` wiring anchor).
- **Affected prompts:** `03`, `06`.
- **Resolution:** Prompt `03` Change 1 updated to match live constructor; `06` wires `on_launch=trader.handle_launch`.
- **Rollback / stop condition:** Add `rpc_client` to listener only with a discrepancy entry proving a subscribe-independent read on the discovery hot path.

## 2026-07-23 — Pons vault trader eth-account dep + unlock_mode effective default (pons_degenscope_port_04)

- **Prompt claim:** Prompt `04` requires EIP-1559 presign of vault `snipe` txs; production deps only had `eth-utils` + `eth-abi`; `unlock_mode` prod default is `l1_tick`; signed broadcast uses spike parallel race semantics.
- **Observed reality:** No `eth-account` / `web3` in `pyproject.toml` before this task. `PonsVaultConfig.unlock_mode` default is `None` (docstring: prod `l1_tick`). `PonsRpcClient` had read/rotation only — no signed-tx broadcast path that bypasses PublicNode fallbacks. `TradeTaken` + `insert_trade_taken` can represent Pons buys without a new store method.
- **Evidence status:** `repo-verified` (`pyproject.toml`, `core/config.py`, `pons/rpc_client.py`, `persistence/store.py`) + owner authorization in prompt `04` execution.
- **Affected prompts:** `04`, `05`, `06`, `09`.
- **Resolution:** Add production dep `eth-account` (sign only; **no** `web3.py`). `PonsVaultTrader` treats effective unlock mode `None` → `l1_tick` on the buy hot path (skip `eth_call`). Extend `PonsRpcClient` with signed-tx-only `broadcast_raw_async` + `race_send_raw_sync` (Alchemy 1-arg Sync, Chainstack hex timeout, 20ms receipt poll). Persist buys via `insert_trade_taken`; fill metrics via `append_event(event_type="pons_fill_metrics")`.
- **Rollback / stop condition:** Remove `eth-account` only if signing is replaced by an equally bounded audited primitive; do not revert to PublicNode signed broadcast or `landing_buy_sync_only=True` without a discrepancy entry.

## 2026-07-23 — Post-task verification prompt 04 (pons_degenscope_port_09)

- **Prompt claim:** Prompt `04` Done-when: full FCFS vault trader with presign-before-wait,
  `l1_tick` unlock, single-nonce `edge_async` fire, signed broadcast (Alchemy/Chainstack only),
  `dump(...)`, `on_fill(FillResult)`, dry_run `simulated_signature`, and focused tests/gates.
- **Observed reality:** Live `PonsVaultTrader` + `PonsRpcClient` broadcast seam implemented;
  `eth-account` added (no `web3.py`); effective `unlock_mode` `None` → `l1_tick`;
  broadcast methods named `broadcast_raw_async` / `race_send_raw_sync` (spike
  `broadcast_parallel` symbol ported, not copied); presign gated by `_should_presign()` (`trading.enabled` or
  private key present — default dev dry_run without key skips presign but still simulates);
  shared `PonsRpcClient` started by trader `start()` but **not** closed on trader `stop()`
  (runtime `06` owns `close()`); dump-watch not armed in `04` (`on_fill` consumer is `05`/`06`);
  invariant 7 (always dump-watch) deferred to `05`+`06`.
- **Evidence status:** `repo-verified` (`trading/pons_vault_trader.py`, `pons/rpc_client.py`,
  `tests/test_pons_vault_trader.py` 14/14, `mypy`/`black`/`ruff` exit 0).
- **Affected prompts:** `04` (verified), `05` (`on_fill`/`dump` consumer), `06` (runtime wiring +
  RPC `close()`), `07` (parity replay), `08` (contested live soak).
- **Resolution:** Verifier emits **CONDITIONAL_PASS** for prompt `04`. Core buy/fire/unlock contract
  fully wired and proven. Residual owners: `05` dump-watch + strategy consume `FillResult`;
  `06` bind `on_fill` + `on_launch=trader.handle_launch` + shared RPC lifecycle;
  `08` contested-fill live metrics; broad `pytest tests/ -k 'pons and (vault or fire or unlock or nonce)'`
  blocked by 3 **pre-existing** unrelated collection errors (maintenance coordinator circular import,
  pumpfun conftest missing `make_pump_signal_decision`).
- **Rollback / stop condition:** Do not stub buy/fire/unlock; do not route signed broadcast through
  PublicNode fallbacks; do not treat quiet rank #1 as contested success.

## 2026-07-23 — Pons listener log metadata parsing (\_optional_int)

- **Prompt claim:** N/A — raised by automated review (CodeRabbit).
- **Observed reality:** Malformed `logIndex`/`blockNumber` hex strings raised `ValueError` in `_optional_int`, propagating to handler errors.
- **Evidence status:** `repo-verified` (`_optional_int`, `test_malformed_log_index_does_not_crash_handler`).
- **Affected prompts:** `03`.
- **Resolution:** `_optional_int` catches `ValueError` and returns `None`; persist/emit continues with null metadata fields.
- **Rollback / stop condition:** N/A — defensive boundary only.

## 2026-07-23 — Pons broadcast API split + CodeRabbit remediation (pons_degenscope_port_04)

- **Prompt claim:** Prompt `04` / spike `broadcast_parallel`: spam-ack raw is **non-blocking**; first provider ack wins; generic RPC failure must not report success; `release_last` only before dispatch.
- **Observed reality:** Initial `04` implementation used `broadcast_raw_async` with `asyncio.gather` (waited for slowest provider) and treated `post_to_account` `None` as `ok=True` when `expected_hash` was set; dump receipt timeout called `release_last()` after broadcast; simulated fill used dev `initial_buy_amount` instead of `max_weth_per_snipe`.
- **Evidence status:** `repo-verified` (CodeRabbit review + spike `broadcast_parallel` / `release_last` docstring + `tests/test_pons_rpc_client.py`, `tests/test_pons_vault_trader.py` 26/26).
- **Affected prompts:** `04` (remediation), `05`, `06`, `07`.
- **Resolution:** Split broadcast seam: `broadcast_raw_parallel` (first-ack race, hot path await) vs `broadcast_raw_async` (fire-and-forget spam). Full JSON-RPC error parsing in `_broadcast_raw_one`; `race_send_raw_sync` wall-clock cap before `poll_receipt`. Trader edge-async follows spike sequence (parallel → spam → sync task → poll). Dump/buy exit paths `resync` after dispatch; unlock-not-ready `release_last` when presigned. Kept `nonce too low` in `_is_already_known_error` (spike parity; poll is truth gate). **Deferred:** unlock wall-clock timeout; cancel edge-async background tasks on early receipt.
- **Rollback / stop condition:** Do not revert to gather-all broadcast await on hot path; do not treat rate-limit/HTTP `None` as successful ack; do not `release_last` after signed tx dispatch.

## 2026-07-23 — Prompt 05 owner-locked ETH stakes, exit policy, and cohort dump-watch (pons_degenscope_port_05)

- **Prompt claim:** Prompt `05` / synthesis §4.1: tier stakes map to USD bands ($25–$30 / $15–$20 / $5–$10); bundled forced TP at **15–25%** graduation progress with partial take-profit; organic trailing **−12/−15%** ATH band; dump-watch watches creator only; logo/socials available pre-fire from listener metadata.
- **Observed reality:** Owner-approved plan (2026-07-23) supersedes synthesis defaults for production: fixed **ETH** stakes T1 `0.011` / T2 `0.0079` / T3 `0.0037` WETH (dev+prod); bundled TP at **35%** progress (`pairedPrincipal / 4.2 WETH`) with **100% FULL** dump (no moonbag); trailing stop locked to **−15%** only (not a −12/−15 band); **420s** max-hold full exit; Level **0** cohort dump-watch via profiler `expand_watched`; Level **2** ladder fractions apply to **original entry token balance** (33/33/34), not remaining; logo/socials enrichment runs **post-fill** via launch tx decode (`enrich_launch`), not listener pre-fire metadata; buy size on hot path remains `max_weth_per_snipe` — tier stake is classifier output for audit/future sizing only (`PONS-STRAT-01`); `pons_exit_tracking` SQLite table owned by `05` (not prompt `11` ledger schema); ledger bridge is `EventBackedPonsLedger` Protocol until `11` lands tables.
- **Evidence status:** `repo-verified` (owner plan `.cursor/plans/pons_strategy_exits_234dc818.plan.md`, live `config/pons/pons.yaml`, `core/config.py`, `trading/pons_*.py`); prompt `04` **CONDITIONAL_PASS** accepted as upstream seam.
- **Affected prompts:** `05` (implemented), `06` (bind `build_pons_post_fill_orchestrator` → `on_fill`), `11` (ledger schema/repo replaces event bridge), `12` (format `PONS_CREATOR_EXIT` / `PONS_EXECUTION` enqueue facts).
- **Resolution:** Implemented resolver, dump-watch (creator + cohort), exit engine L1–4, bundle profiler, shared exit lock, orchestrator factory, RPC reads (`eth_call`/`get_transaction`/`get_logs`), `pons_exit_tracking` persistence, focused tests; config defaults aligned (`max_weth_per_snipe` ≥ T1 stake).
- **Rollback / stop condition:** Disable via `pons.strategy.tiering_enabled`, `pons.dump_watch.enabled`, `pons.exits.bundled_enabled`, `pons.exits.organic_enabled`, `pons.bundle_profiler.enabled`; live dumps respect global `pons.trading.dry_run`. Revert ETH stake overrides only with owner-approved discrepancy entry.

## 2026-07-23 — Post-task verification prompt 05 (pons_degenscope_port_09)

- **Prompt claim:** Prompt `05` Done-when: post-fill tier classifier, parallel dump-watch, bundled/organic exits via `vault.dump`, bundle profiler, structured metrics, config knobs, tests, discrepancy log; then `09` verifier before `06`.
- **Observed reality:** Live modules: `trading/pons_strategy.py`, `pons_dump_watch.py`, `pons_bundle_profiler.py`, `pons_post_fill.py`, `pons/enums.py`, `pons/models.py`, `pons/eth_calls.py`, `pons/exit_lock.py`, `pons/ledger_bridge.py`, `persistence/pons_exit_repository.py`, `alerting/pons_enqueue.py`; schema `pons_exit_tracking` in `persistence/schema.sql`; `FillResult` extended with `weth_in`/`token_got`/`initial_buy_amount`/`launch_tx_hash`; orchestrator arms dump-watch before async tier/profiler/exit tasks; no ERC20 `approve` on sell path; classifier not imported by `pons_vault_trader.py` buy path; `06` owns `on_fill=` wiring + RPC lifecycle `close()``.
- **Evidence status:** `repo-verified` — `mypy`/`black`/`ruff` exit 0; `pytest tests/test_pons_strategy.py tests/test_pons_dump_watch.py tests/test_pons_exits.py` **16/16** pass; no new runtime import from `External_Projects_to_Reference/` in Pons modules (pre-existing comment-only refs elsewhere unchanged).
- **Affected prompts:** `05` (verified), `06` (orchestrator consumer + process wiring), `11` (ledger tables replace event bridge), `12` (alert formatters for enqueued `PONS_*` facts).
- **Resolution:** Verifier emits **CONDITIONAL_PASS** for prompt `05`. Core strategy/exit contract fully wired. Residual owners: `06` bind `build_pons_post_fill_orchestrator(...)` to trader + shared RPC close; `11` durable ledger tables + `PonsLedgerRepository`; `12` Telegram routing for `PONS_CREATOR_EXIT`/`PONS_EXECUTION`; live WSS dump-watch soak + contested exit metrics under `08`/`10` (measurement gap, not stub).
- **Rollback / stop condition:** Do not start prompt `06` until operator accepts `CONDITIONAL_PASS` residuals; do not gate buy on tier/logo/socials; do not revert owner-locked −15% trail / 35% bundled full dump / 420s max-hold without discrepancy entry.

## 2026-07-23 — Post-task verification prompt 05 re-run (pons_degenscope_port_09)

- **Prompt claim:** Prompt `05` Done-when + `09` verifier: re-prove Changes 1–7 against live diff; mandatory gates exit 0; hot-path invariants hold or N/A; later pack files aligned for owner-locked exit policy and `build_pons_post_fill_orchestrator` seam.
- **Observed reality:** Focused slice **16/16** pass (`test_pons_strategy.py`, `test_pons_dump_watch.py`, `test_pons_exits.py`); `mypy`/`black`/`ruff` exit 0; classifier absent from `pons_vault_trader.py` buy path; structured events `pons_tier_classified`, `pons_dump_watch_armed`, `pons_dump_fired`, `pons_exit_organic`, `pons_exit_bundled`, `pons_bundle_profiled` live; dump-watch enqueues `PONS_CREATOR_EXIT`; exit engine enqueues `PONS_EXECUTION`; broad `pytest tests/ -k 'pons and (strategy or dump or exit or tier)'` blocked by **3 pre-existing** unrelated collection errors (`test_maintenance_coordinator.py`, `test_pumpfun_bounded_delivery_triggers.py`, `test_pumpfun_candidate_lifecycle.py`). Prompt-chain alignment: `00_series_overview.md` caps row → `0.011 ETH`; `06_lifecycle_isolated_process.md` anchors `build_pons_post_fill_orchestrator`.
- **Evidence status:** `repo-verified` (live modules + gates + focused tests + pack-file diffs).
- **Affected prompts:** `05` (verified), `06` (orchestrator wiring), `11` (ledger tables replace `EventBackedPonsLedger`), `12` (format enqueued `PONS_*` facts), `08`/`10` (live WSS soak).
- **Resolution:** Verifier re-confirms **CONDITIONAL_PASS** for prompt `05`. Residual owners unchanged: `06` process wiring + RPC `close()`; `11` durable ledger; `12` Telegram formatters; `08`/`10` contested exit live metrics.
- **Rollback / stop condition:** Prompt `06` may proceed under `CONDITIONAL_PASS`; do not revert orchestrator factory or owner-locked exit thresholds without discrepancy entry.

## 2026-07-23 — CodeRabbit remediation on prompt 05 exit safety (pons_degenscope_port_05)

- **Prompt claim:** Prompt `05` / vault `dump(minWethOut)` uses entry slippage floor for all exits; failed dumps may still mark positions exited and stop retry paths.
- **Observed reality:** CodeRabbit review (`.cursor/plans/coderabbit_pons_review_e2b50eda.plan.md`) confirmed on-chain `SlippageFailed` when emergency `minWethOut` exceeds swap output during rugs/crashes; pre-remediation code called `mark_exited`, ledger patches, and alerts even when `DumpResult.success=False`, permanently disabling dump-watch and exit-engine retry. Sibling issues: partial ladder `minWethOut` used full `weth_in`; `is_bundled=False` stored as SQL `NULL`; `register_tracking` returned fresh UUID on `ON CONFLICT DO NOTHING`; untracked fire-and-forget ledger/alert tasks.
- **Evidence status:** `repo-verified` — live `trading/pons_strategy.py` (`_min_weth_out_for_exit`, success-gated `_dump_full`/`_after_dump`), `trading/pons_dump_watch.py` (`_fire_dump`), `trading/pons_post_fill.py` (`is_bundled=profile.is_bundled`), `persistence/pons_exit_repository.py` (SELECT persisted `tracking_id`), `pons/tasks.py` (`track_background_task`), `pons/exit_lock.py` (`claim()` CM + lock cleanup on exit), `pons/constants.py` DRY defaults + `TIER_T3_DEV_BUY_WEI`, `config/pons/pons.yaml` `emergency_min_weth_wei: 0`; lazy `PonsRpcClient` import in `pons/__init__.py` breaks `config.py` ↔ `pons.constants` cycle.
- **Affected prompts:** `05` (remediated), `06` (must await/drain orchestrator `background_tasks` on shutdown), `11` (replace `EventBackedPonsLedger`; preserve `load_creator_summary_from_events` launch-only replay + `FirstBuyerRow` tip/gas/value), `12` (alerts enqueue only on successful dumps — `PONS_EXECUTION` / `PONS_CREATOR_EXIT` facts), `08`/`10` (live failed-dump retry soak).
- **Resolution:** **P0 fixes shipped:** emergency exits (`DUMP_WATCH`, `TRAILING_STOP`, `MAX_HOLD_TIMEOUT`, full bundled fraction) use configurable `pons.exits.emergency_min_weth_wei` (default `0`); partial ladders scale `minWethOut` by sold fraction; success gates `mark_exited`, ledger patches, alerts, and dump-watch lane cancellation; bundled partial (`fraction < 1.0`) continues monitor when vault balance remains; ladder config validates equal tuple lengths and fractions ≤ 1.0. Focused tests: `tests/test_pons_remediation.py` (7 cases) + existing suites **23/23** pass; gates exit 0.
- **Rollback / stop condition:** Do not revert success-gated exit cleanup or emergency `minWethOut=0` without owner discrepancy entry; do not reintroduce entry-anchored slippage floor on Level 0 / trailing / max-hold exits. `gainer_exit_repository` ON CONFLICT return-value parity remains **deferred** (separate lane).

## 2026-07-23 — Post-task verification prompt 04 re-run after CodeRabbit remediation (pons_degenscope_port_09)

- **Prompt claim:** Prompt `04` Done-when + remediation plan: FCFS vault trader with spike-aligned broadcast (`broadcast_raw_parallel` first-ack, fire-and-forget spam, Sync race + 20ms poll), nonce safety, dry_run simulate, `on_fill(FillResult)`, `dump(...)`.
- **Observed reality:** Live `PonsVaultTrader` + `PonsRpcClient` include remediation; `tests/test_pons_rpc_client.py` (6) + `tests/test_pons_vault_trader.py` (20) = **26/26** focused pass; `mypy`/`black`/`ruff` exit 0. Dump-watch / `on_fill` consumer still unimplemented (`05`/`06`). Shared RPC `close()` still runtime `06` owner.
- **Evidence status:** `repo-verified` (`pons/rpc_client.py`, `trading/pons_vault_trader.py`, focused tests, gates).
- **Affected prompts:** `04` (verified + remediated), `05` (prompt-pack anchors updated for `broadcast_raw_parallel`), `06`, `07`, `08`.
- **Resolution:** Verifier emits **CONDITIONAL_PASS** for prompt `04` (including remediation). Core buy/fire/unlock contract proven; residual owners unchanged: `05` dump-watch + `on_fill` consumer; `06` lifecycle wiring + RPC `close()`; `08` contested live soak. Broad `pytest tests/ -k 'pons and (vault or fire or unlock or nonce or rpc)'` blocked by 3 **pre-existing** unrelated collection errors.
- **Rollback / stop condition:** Do not start prompt `05` until operator accepts `CONDITIONAL_PASS` residuals; do not revert broadcast API split.

## 2026-07-23 — Prompt 06 lifecycle wiring claim verification (pons_degenscope_port_06)

- **Prompt claim:** Prompt `06` / Spike Reference Matrix: use `LifecycleManager.create_task(...)` for long-lived worker loops; register `prune_pons_*` maintenance jobs; optional `pons.alerts.enabled` gate for Telegram.
- **Observed reality:** Live `core/lifecycle.py` exposes `register_cleanup`, `shutdown`, and `run_context` only — **no** `create_task` method. Bags API process (`web/main.py`) uses `asyncio.create_task(worker.run())` after `register_cleanup`. `PersistenceMaintenanceCoordinator` has no `prune_pons_*` registration APIs until prompt `11`. Owner decision locks Telegram always on — `AlertWorker` must not be gated on `pons.alerts.enabled`.
- **Evidence status:** `repo-verified` (`core/lifecycle.py`, `web/main.py`, `persistence/maintenance_coordinator.py`, prompt `06` meta).
- **Affected prompts:** `06` (implemented), `11` (`prune_pons_*` + durable ledger), `12` (rich `PONS_*` formatters/keyboards replace minimal text route).
- **Resolution:** Prompt `06` registers cleanups via `LifecycleManager.register_cleanup` and launches loops with `asyncio.create_task` (Bags-proven seam). Maintenance coordinator starts when `persistence.maintenance.enabled` but Pons prune families wait for `11`. `AlertWorker` always constructed in `pons/runtime.py` regardless of trading/dry*run/alerts.enabled. Minimal ``PONS*\*`router branch delivers text alerts via existing`telegram.destinations`until`12`` owns shapes.
- **Rollback / stop condition:** Do not fork a parallel lifecycle manager; do not add a disable flag for Pons Telegram; do not invent `prune_pons_*` without prompt `11` schema.

## 2026-07-23 — CodeRabbit triage: Pons maintenance sole-owner + listener supervision (pons_degenscope_port_06)

- **Prompt claim:** Prompt `06` / `PONS-LIFE-09`: start `PersistenceMaintenanceCoordinator` in the isolated Pons process when `persistence.maintenance.enabled`.
- **Observed reality:** With global `config/config.yaml` maintenance enabled, both `degenscope-api` and `degenscope-pons` would run duplicate prune loops against `data/degenscope.db`. DegenScope has WAL + retry but **no** cross-process SQLite file lease (Twitter-Fetcher `sqlite_startup_lock` is reference-only). Prompt `11` has not yet registered `prune_pons_*` families in Pons.
- **Evidence status:** `repo-verified` — CodeRabbit triage plan cross-checked against Twitter-Fetcher/Twitgram systemd units and `06_lifecycle_isolated_process.md` `PONS-LIFE-08` shared-DB requirement.
- **Affected prompts:** `06` (triage remediation), `08` (systemd MemoryMax/StartLimit on both units), `11` (re-enable Pons maintenance after lease + `prune_pons_*`).
- **Resolution:** `bots/pons-sniper.yaml` sets `persistence.maintenance.enabled: false` — API remains sole maintenance owner until cross-process lease lands. `pons/runtime.py` supervises `listener.run()` via `_wait_listener_or_shutdown` (race against `shutdown_event`; propagate listener failure). `PonsVaultTrader.set_on_fill()` replaces private assignment. Shared `resolve_degenscope_sqlite_path()` in `persistence/paths.py`.
- **Rollback / stop condition:** Re-enable Pons maintenance only with exclusive cross-process lease evidence; do not revert listener supervision without replacing with Supervisor-equivalent liveness.

## 2026-07-23 — Post-task verification prompt 06 (pons_degenscope_port_09)

- **Prompt claim:** Prompt `06` Done-when: isolated Pons process, AlertWorker always on, dry_run default, shared SQLite, systemd unit, lifecycle cleanup, `09` gate before `11`.
- **Observed reality:** Live `pons/runtime.py` wires listener/trader/orchestrator/AlertWorker with `register_cleanup`; `_wait_listener_or_shutdown` supervises `listener.run()`; `resolve_degenscope_sqlite_path` shared with CLI; `bots/pons-sniper.yaml` disables overlay maintenance (API sole owner); `degenscope-pons.service` + `degenscope-api.service` ship StartLimit/MemoryMax; `PONS_*` router branch live; trading `dry_run: true` / `enabled: false`.
- **Evidence status:** `repo-verified` — gates: `mypy`/`black`/`ruff` exit 0; `pytest tests/test_pons_runtime.py tests/test_pons_lifecycle.py tests/test_pons_cli_dispatch.py` **13/13** pass; `systemd-analyze verify degenscope-pons.service` fails locally on missing `/var/www/degenscope/.venv` (expected on dev host).
- **Affected prompts:** `07` (parity harness — may proceed), `08` (deploy script install only; units/caps authored), `11` (prune registration on API coordinator; re-enable Pons maintenance after lease).
- **Resolution:** Verifier emits **CONDITIONAL_PASS** for prompt `06`. Core lifecycle contract fully wired and proven; residuals: (1) Contabo `systemd-analyze verify` + dual-unit soak — owner `08`; (2) `prune_pons_*` + durable ledger — owner `11`; (3) rich Telegram shapes — owner `12`; (4) operator webhook bus — owner `13`; (5) cross-process SQLite lease before dual maintenance — spike-owned, `unknown-needs-spike`; (6) AlertWorker internal `_run_loop` supervision — deferred (same gap as API process).
- **Rollback / stop condition:** Do not start prompt `07` until operator accepts `CONDITIONAL_PASS` residuals; do not re-enable Pons maintenance without lease evidence.

## 2026-07-23 — Prompt 11 identity, durable ledger, Redis mirror, prune, logging (pons_degenscope_port_11)

- **Prompt claim:** Register Robinhood chain identity (`robinhood`/`rh`/`4663`); four SQLite ledger tables; `PonsLedgerRepository` with full Change 6 APIs; fail-open Redis creator-summary mirror; API-process `prune_pons_ledger_tables`; `"pons"` component logging; hot-path ledger isolation (`PONS-LAT-01`); no Supabase; replace interim `EventBackedPonsLedger` as production default in post-fill orchestrator.
- **Observed reality:** Implemented: `contracts/identity.py` EVM registry + aliases; `config/scopedex/chain_profiles.yaml` `robinhood` profile (Blockscout, GMGN RH, DexScreener RH, Pons launchpad); `schema.sql` tables `pons_creator_launches`, `pons_first_buyers`, `pons_trade_outcomes`, `pons_operator_holds` (`pons_exit_tracking` untouched); `core/config.py` `PonsLedgerConfig` + `config/pons/pons.yaml` retention/TTL knobs; `pons/repository.py` `PonsLedgerRepository`; `store.prune_pons_ledger_tables` + `maintenance_coordinator` `pons_ledger` family (API sole owner; `bots/pons-sniper.yaml` maintenance still `false`); `pons_post_fill.py` default ledger → repository; `EventBackedPonsLedger` retained for replay tests only; expanded `CreatorSummary` / `PriorLaunchRow`; focused tests **11/11** pass; gates exit 0.
- **Evidence status:** `repo-verified` — `mypy`/`black`/`ruff` exit 0; `pytest tests/test_pons_identity.py tests/test_pons_ledger.py tests/test_pons_ledger_prune.py` **11/11**; no Supabase imports under `degenscope_v2/pons/`; no `pumpfun.repository` from Pons modules; `"pons"` already in `_OPERATIONAL_COMPONENTS` (prompt `06`).
- **Affected prompts:** `03` (schedule `upsert_pons_creator_launch` async off listener accept), `04`/`06` (schedule `record_pons_trade_outcome` entry on fill), `12` (read `get_pons_creator_summary` / trade outcome for Telegram), `13` (operator hold semantics via CRUD), `08`/`10` (live soak metrics).
- **Resolution:** Prompt `11` delivers complete schema + repository + prune + Redis mirror contract. Soft writers (dump-watch, bundle profiler, exit engine) use SQLite via post-fill default without hot-path `await`. Writer **scheduling** for listener launch upsert and trader entry outcome remains downstream per Change 9 — APIs are production-ready, not stubs. Cross-process SQLite lease before dual maintenance remains `unknown-needs-spike`; Pons overlay maintenance stays disabled.
- **Rollback / stop condition:** Disable via `pons.ledger.enabled: false`, `redis_mirror_enabled: false`, or retention days `0` (skip slice); do not revert identity registration without discrepancy entry; do not re-enable Pons-process maintenance without exclusive lease evidence.

## 2026-07-23 — Post-task verification prompt 11 (pons_degenscope_port_09)

- **Prompt claim:** Prompt `11` Done-when + `09` verifier: identity, four tables, repository APIs, Redis fail-open, prune on API coordinator, logging, `PONS-LAT-01`, focused tests, discrepancy log; then `12` may start.
- **Observed reality:** All acceptance rows verified against live diff; grep guards OK for Pons modules (no new Supabase); hot-path AST guard in `tests/test_pons_ledger.py` passes; residual owners: `03` listener launch upsert scheduling, `04`/`06` entry outcome scheduling, `12` formatters, `13` hold behavior, cross-process lease for dual maintenance.
- **Evidence status:** `repo-verified` (live modules + gates + **11/11** focused tests).
- **Affected prompts:** `12` (Telegram shapes), `13` (operator overrides), `03`/`04` (writer call-site scheduling).
- **Resolution:** Verifier emits **CONDITIONAL_PASS** for prompt `11`. Core ledger contract complete; residuals are explicit downstream scheduling/UX owners, not missing schema/API capability.
- **Rollback / stop condition:** Prompt `12` may proceed under `CONDITIONAL_PASS`; do not block on listener/trader writer scheduling — those are Change 9 downstream owners with complete APIs available.

## 2026-07-23 — Prompt 11 amendment: wire ledger writers + lock API-only maintenance (pons_degenscope_port_11)

- **Prompt claim:** Prior CONDITIONAL_PASS deferred listener `upsert_pons_creator_launch` and fill `record_pons_trade_outcome` scheduling to prompts `03`/`04`, and treated cross-process SQLite lease as a residual before maintenance completeness. Series overview forbids shipping unwired production paths as "later."
- **Observed reality:** Writers now scheduled off hot path: `PonsPostFillOrchestrator.schedule_creator_launch_upsert` called from `pons/runtime.py` `on_launch` before `trader.handle_launch`; `schedule_trade_entry_outcome` called at start of `on_fill` before awaited `dump_watch.arm` — both via `track_background_task`. Owner decision locks **API-only** maintenance as production-complete (`degenscope-api` runs `pons_ledger` prune; `bots/pons-sniper.yaml` keeps `persistence.maintenance.enabled: false`; no file lease).
- **Evidence status:** `repo-verified` — `tests/test_pons_ledger_wiring.py` + prior ledger/identity/prune/strategy/runtime slice; gates `mypy`/`black`/`ruff` exit 0.
- **Affected prompts:** `12` (Telegram enrichment reads), `13` (operator hold behavior). Writer scheduling and maintenance ownership no longer residual for `11`.
- **Resolution:** Prompt `11` ledger durability upgraded to **PASS**. Accepted launch → async `pons_creator_launches` upsert; confirmed fill → async `pons_trade_outcomes` entry row; `PONS-LAT-01` preserved (no await of ledger I/O on fire/dump critical path).
- **Rollback / stop condition:** Disable via `pons.ledger.enabled: false`; do not re-enable Pons-process maintenance without an explicit exclusive-lease spike and owner decision.

## 2026-07-23 — CodeRabbit Prompt 11 ledger triage (M1–M4 + m1)

- **Prompt claim:** CodeRabbit findings on Prompt `11` ledger: (M1) prune family gate uses only `creator_launches_days`; (M2) silent skip of unparseable `observed_at`; (M3) Redis creator-summary parse not fully fail-open; (M4) `record_pons_trade_outcome` ON CONFLICT leaves stale exit columns; (m1) redundant `idx_pons_first_buyers_token`.
- **Observed reality:** All five are real. `_run_family` skips when gate `<= 0`, so creators=0 with outcomes/first_buyers > 0 never pruned. `float(last_exit_pct)` / corrupt `prior_launches_json` broke Redis fail-open. Re-entry upsert left `exit_tx`/`closed_at`/pcts. Index columns matched PK. Sibling silent skip existed for `launched_at` in creator summary SQLite load. Same single-field gate smell exists on `intelligence_author_alpha` (`snapshots_days` vs three prune knobs) — **deferred**, not in this PR.
- **Evidence status:** `repo-verified` against live `maintenance_coordinator.py`, `pons/repository.py`, `schema.sql`, `store.prune_pons_ledger_tables`.
- **Affected prompts:** `11` (this remediation), `12` (Telegram must not show closed trade after re-entry).
- **Resolution:** Gate = `max(creator, outcomes, first_buyers)` when ledger enabled; Redis parse wraps `ValueError`/`TypeError` and treats corrupt prior JSON as full miss; ON CONFLICT clears exit-phase columns; log `pons_first_buyer_row_skipped` / `pons_creator_launch_row_skipped`; drop redundant index from schema (existing DBs keep old index harmlessly). All-zero retention still skips the family (holds cleanup runs only when family is invoked) — by design, not a holds-only tick.
- **Rollback / stop condition:** Revert the five diffs if soak shows unexpected prune volume or Redis miss storms; do not invent a holds-only maintenance tick without owner spike.

## 2026-07-23 — Prompt 12 Telegram alerts, keyboards, PnL, honest execution (pons_degenscope_port_12)

- **Prompt claim:** Prompt `12` / allowed production change lists `config/pons/alerts.yaml` for pin policy + family toggles; separate from Telegram master disable.
- **Observed reality:** `load_config()` only merges `config/pons/pons.yaml` (no `alerts.yaml` loader path). Expanding `PonsAlertsConfig` under `pons.alerts` in `pons.yaml` is the proven seam. Placeholder `format_pons_alert_message` replaced by dedicated `pons_alert_models.py` / `pons_message_formatter.py` / `pons_alert_build.py`; `enqueue_pons_alert` fail-open; router hydrates ledger ≤2s; preview always off for `PONS_*`; venue `pons` registered; producers emit `PONS_LAUNCH` / `PONS_TRADE` / `PONS_EXIT_*` / `PONS_CREATOR_EXIT` / `PONS_EXECUTION` with `execution_status=confirmed|failed` (dry_run → `dry_run_only`); pin first `PONS_TRADE` when `pin_first_fill=true`; critical lane includes exit/execution triggers; same `telegram.destinations`.
- **Evidence status:** `repo-verified` — `mypy`/`black`/`ruff` exit 0; `pytest tests/test_pons_alert_*.py` **18/18**; hot-path `rg` clean on vault trader + dump-watch.
- **Affected prompts:** `12` (this deliverable), `13` (callback handlers for `pons_sell` / `pons_hold`), `09` verifier before `13`.
- **Resolution:** Production-grade alert pipeline shipped without MVP placeholders. Family toggles are rollback knobs only — Telegram remains always-on for the Pons lane.
- **Rollback / stop condition:** Disable families via `pons.alerts.launch_enabled` / `trade_enabled` / `exit_enabled`; do not add a global Telegram off switch; do not move formatters onto fire/dump await paths.

## 2026-07-24 — CodeRabbit triage on prompt 12 alerts (pons_degenscope_port_12)

- **Prompt claim:** Prompt `12` duplicate window, formatter truncate, and first-buyer hydration should follow Bags/AlertWorker patterns without suppressing execution-critical exits or breaking MarkdownV2 at Telegram limits.
- **Observed reality:** (M1) Shared `check_duplicate_alert(mint, trigger)` suppressed distinct exit/execution alerts for the same token within `scope_duplicate_window_minutes` (ladder partials, creator dump + strategy exit). (M2) Three formatters duplicated naive `[:4000]` truncation. (m1) `build_pons_message_and_keyboard` list-comp `model_validate` could fail the entire alert on one bad buyer row. Sibling: `PONS_TRADE` BUY/HOLD shared mint+trigger window.
- **Evidence status:** `repo-verified` — `resolve_pons_duplicate_action` in `pons_enqueue.py` (exit/execution keyed by `exit_tx` → `tx_hash` → `event_id`; trade keyed by `action`); `check_duplicate_alert` + `_persist_alert_result` use generic `trigger:action` composite; `truncate_telegram_markdown` / `_finalize_message` in `pons_message_formatter.py`; per-row buyer validation in hydrate + build; tests `test_pons_alert_*` **18/18**; gates exit 0.
- **Affected prompts:** `12` (remediated), `13` (operator sell confirmations inherit tx-scoped dedup keys).
- **Resolution:** Real bugs fixed; `PONS_LAUNCH` retains mint+trigger spam guard; hash idempotency unchanged for exact retries.
- **Rollback / stop condition:** Do not revert tx-scoped exit dedup without owner entry; do not reintroduce batch buyer validate that fails whole alert.

## 2026-07-24 — Telegram photo caption limit vs text limit (pons_degenscope_port_12)

- **Prompt claim:** Prompt `12` formatters truncate to Telegram-safe length; logo photos on `PONS_LAUNCH` / `PONS_TRADE` via `sendPhoto`.
- **Observed reality:** Bot API caps **text** at 4096 (soft buffer 4000 in formatters) but **media captions** at **1024** regardless of Premium client limits. `build_pons_message_and_keyboard` could emit up to 4000 chars while `alert_router` passes body as `sendPhoto` caption when `photo_url` present — `telegram_client.send_photo_with_retry` then hard-sliced at 1024 mid-entity.
- **Evidence status:** `repo-verified` — `TELEGRAM_CAPTION_LIMIT = 1024`; photo path re-truncates in `pons_alert_build.py`; `_truncate_caption` in `telegram_client.py` uses newline-aware cut; `test_photo_path_uses_caption_limit` passes.
- **Affected prompts:** `12` (shipped), `13` (operator HOLD alert with photo follows same build path).
- **Resolution:** Caption-aware truncation at build boundary + send safety net; text-only exits without `photo_url` keep 4000 soft limit.
- **Rollback / stop condition:** Do not assume Premium 4096 caption for bots; keep photo and text limits distinct.

## 2026-07-24 — Post-task verification prompt 12 (pons_degenscope_port_09)

- **Prompt claim:** Prompt `12` Done-when + `09` verifier: view models, formatters, keyboards, PnL + honest execution, `PONS-LAT-01`, same `telegram.destinations`, preview off, pin first fill, focused tests; then `13` may start.
- **Observed reality:** All core deliverables live: `pons_alert_models.py`, `pons_message_formatter.py`, `pons_alert_build.py`, `pons_enqueue.py`, router branch, `venue_links` `pons`, `worker.py` critical triggers, producers (runtime/post_fill/strategy/dump_watch), `PonsAlertsConfig` under `config/pons/pons.yaml` (not separate `alerts.yaml`). Operator UX additions: logo `photo_url`, tier footnotes, dry-run `✅ Executed (simulated)`, Blockscout tx links. Residual owners: `13` callback handlers; optional USD PnL (formatter field exists, no price feed wired); optional partial ETH sell keyboard row deferred. Prompt `12` §2 paragraph claiming failed dumps never enqueue is superseded by §7.2/Change 7 honest execution — producers enqueue with `execution_status=failed` + `failure_reason` (not silent).
- **Evidence status:** `repo-verified` — `mypy`/`black`/`ruff` exit 0; `pytest tests/test_pons_alert_*.py` **18/18**; hot-path `rg` clean; GMGN RH URL locked in formatter.
- **Affected prompts:** `13` (`pons_sell` / `pons_hold` callbacks), `07`/`08`/`10` (live alert soak).
- **Resolution:** Verifier emits **CONDITIONAL_PASS** for prompt `12`. Core alert pipeline complete; operator callback execution remains explicit `13` owner.
- **Rollback / stop condition:** Prompt `13` may proceed under `CONDITIONAL_PASS`; do not block on USD PnL or partial sell presets.

## 2026-07-24 — Prompt 13 operator sell/hold command bus + webhook ingress (pons_degenscope_port_13)

- **Prompt claim:** Thin shared FastAPI webhook enqueues `pons_operator_commands`; isolated `pons-sniper` consumer executes `vault.dump` / durable `pons_operator_holds`; ACL + idempotency + cooldown; hold suppresses dump-watch + exit engine; honest `PONS_EXECUTION` after dump broadcast; same SQLite `database_path` for API + Pons process.
- **Observed reality:** Shipped: `PonsOperatorConfig` + `config/pons/operator.yaml` merge; `pons_operator_commands` table + `PonsLedgerRepository` claim/insert/finish/prune helpers; `pons/operator_commands.py` enqueue (webhook-safe) + `run_pons_operator_command_consumer`; `callback_handlers.py` routes `pons_sell:` / `pons_hold:`; `pons/runtime.py` registers consumer task; hold gating in `pons_dump_watch._fire_dump` and `pons_strategy` `_evaluate_levels` / `_dump_*`; operator hold upsert at webhook for immediate cross-process suppression; `_ensure_pons_token_row` satisfies `manual_trade_callbacks.mint` FK for Robinhood tokens; gates exit 0; `pytest tests/test_pons_operator_*.py` **11/11**; thin-webhook `rg` clean.
- **Evidence status:** `repo-verified` — dual-process topology unchanged: `degenscope-api` owns `POST /webhook/telegram`; `degenscope-pons` consumes shared SQLite at `persistence.database_path` (`resolve_degenscope_sqlite_path`).
- **Affected prompts:** `07` (integration parity + operator/hold tests), `08` (Contabo dual-unit soak), `10` (final closure).
- **Resolution:** Prompt `13` complete — final implementation task before verification-only prompts `07`/`08`/`10`. Rollback via `pons.operator.enabled=false` (logged no-op toasts; keyboards remain). V1 operator actions: sell + hold only; sell clears hold implicitly.
- **Rollback / stop condition:** Disable `pons.operator.enabled`; do not add second webhook; do not move dump/signing into API process.

## 2026-07-24 — Post-task verification prompt 13 (pons_degenscope_port_09)

- **Prompt claim:** Prompt `13` Done-when + `09` verifier: command bus, thin webhook, hold enforcement, honest execution alerts, `PONS-LAT-01`, focused tests, discrepancy log; then `07` may start.
- **Observed reality:** All seven Change rows verified against live diff. Hot-path invariant section **N/A** (operator consumer touches dump off webhook path only; no buy/fire/unlock regression). Residual owners: `07` machine parity fixtures, `08` Contabo dual-process soak, `10` final closure — not capability gaps in `13`.
- **Evidence status:** `repo-verified` — `mypy`/`black`/`ruff` exit 0; `pytest tests/test_pons_operator_callbacks.py tests/test_pons_operator_consumer.py` **11/11**; `rg` thin-webhook OK; `rg` callback prefixes registered.
- **Affected prompts:** `07`, `08`, `10`.
- **Resolution:** Verifier emits **PASS** for prompt `13`.
- **Rollback / stop condition:** Prompt `07` may proceed; do not reintroduce vault dump or private-key load into webhook handlers.

## 2026-07-24 — CodeRabbit peer review hardening (pons_degenscope_port_13)

- **Prompt claim:** Operator command bus is production-grade: no race between automated exits and operator sell; failed dumps must not corrupt ledger; consumer crash must not strand commands in `processing`; runtime must fail fast if consumer dies first.
- **Observed reality:** Shipped fixes: (1) `runtime._wait_listener_or_shutdown` checks operator consumer failure before listener-not-in-done early return; `cancelled()` guarded before `exception()`; (2) hold re-check moved under `PositionExitLock` in `pons_dump_watch._fire_dump` and `pons_strategy._dump_full` / `_dump_partial`; (3) operator sell shares orchestrator `exit_lock` via `run_pons_operator_command_consumer(exit_lock=...)`; (4) `patch_trade_outcome` gated on `result.success` in `_process_sell_command`; (5) `reclaim_stale_pons_operator_commands` on consumer startup with `pons.operator.processing_stale_seconds` (default 300).
- **Evidence status:** `repo-verified` — `mypy`/`black`/`ruff` exit 0; `pytest tests/test_pons_operator_*.py` **14/14**.
- **Affected prompts:** `07`, `08`, `10`.
- **Resolution:** Prompt `13` peer-review remediation complete; behavior contracts unchanged at operator UX boundary (sell clears hold; hold suppresses automated exits only).
- **Rollback / stop condition:** Tune `processing_stale_seconds` if reclaim is too aggressive on slow sells; do not remove shared `exit_lock` without re-proving dump/operator exclusivity.

## 2026-07-24 — Local integration capital + infra isolation (pons_degenscope_port_07 dev)

- **Prompt claim:** Prompt `07` local live dev uses `$2/tier` (`0.0011 ETH`), reserves ~$1 native ETH on signing EOA for gas, and must not start non-Pons pipelines (Solana, BSC, TON, DexScreener, etc.).
- **Observed reality:** **`config/config.yaml`** disables Event Intelligence, ScopeDex (+ catalyst/copycat/gainer/requalification/DexScreener CTO), Pumpfun, Geyser, GeckoTerminal, Twitter substrate, wallet intel, Solana trading/scalping/fortress/manual trading. **`config/pons/pons.yaml`** + **`bots/pons-sniper.yaml`** set `$2/tier` (`1100000000000000` wei), `eoa_gas_reserve_wei`, and local live trading. **`scripts/deploy_development.sh`** starts dual process (API + Pons sniper), runs `setup_telegram_webhook.py`, requires `WEBHOOK_BASE_URL` (ngrok). Gas reserve enforced in `PonsVaultTrader._ensure_eoa_gas_headroom()`.
- **Evidence status:** `repo-verified` — no overlay YAML band-aids; revert `config/config.yaml` `enabled` flags before full-stack / Contabo prod.
- **Affected prompts:** `07`, `08`.
- **Resolution:** Local integration uses tracked config + deploy script only.
- **Rollback / stop condition:** Re-enable pipeline flags in `config/config.yaml`; set `pons.trading.dry_run: true` in `bots/pons-sniper.yaml` for safe simulation.

## 2026-07-24 — Prompt 07 parity harness field-name reconciliation (pons_degenscope_port_07)

- **Prompt claim:** Parity oracle names `our_rank_1based`, env constant `PONS_LANDING_BUY_GAS`, alert enqueue at `pons/alert_enqueue.py`; machine harness is primary Done-when with required local smoke secondary.
- **Observed reality:** Live `FillResult` + `_persist_fill_metrics` already emit `unlock_ready_reason`, `gate_open_l2`, `fill_minus_gate_open_l2`, `rank`, and `our_rank_1based` (both set to the same 1-based rank). Buy gas authority is `pons.depth.buy_gas` (default `350000`), not a `PONS_LANDING_BUY_GAS` symbol in `src/`. Alert enqueue lives at `alerting/pons_enqueue.py` only. Contested-success predicate was absent until prompt `07` adds `trading/pons_metrics.py` + `is_contested_success()`.
- **Evidence status:** `repo-verified` — `pons_vault_trader.py`, `alerting/pons_enqueue.py`, `config/pons/pons.yaml`.
- **Affected prompts:** `07`, `08`, `10`.
- **Resolution:** Add typed `PonsHotPathMetrics` + contested-success helper; parity harness aliases `rank` ↔ `our_rank_1based`; invariant suite asserts `pons.depth.buy_gas`; alert/ledger parity tests target `alerting/pons_enqueue.py`. Required secondary local smoke: `scripts/pons_fund_vault.py` (`depositWETH` `0.0011 ETH`) then `deploy_development.sh` after harness green — smoke validates field emission, not quiet rank #1 as contested success.
- **Rollback / stop condition:** Remove parity test suites and `pons_metrics.py` helper; revert fund script hook from deploy workflow; no hot-path timing changes in this prompt.

## 2026-07-24 — Intelligence package init import cycle blocked API startup (pons_degenscope_port_07 deploy)

- **Prompt claim:** Local dual-process deploy (`deploy_development.sh`) starts API + Pons sniper for integration smoke.
- **Observed reality:** API startup failed with `ImportError: IntelligenceRepository from partially initialized intelligence_repository` — cycle: `intelligence_repository` → `intelligence.assessments` → `intelligence/__init__.py` eager re-exports → `author_alpha.service` / `alert_enqueue` → `IntelligenceRepository`.
- **Evidence status:** `repo-verified` — reproduced on `deploy_development.sh` run; fixed by slimming `intelligence/__init__.py` (submodule imports only) + `TYPE_CHECKING` guard in `intelligence/alert_enqueue.py`.
- **Affected prompts:** `07` local smoke, `08`, `13` webhook ingress.
- **Resolution:** No eager re-exports in `intelligence/__init__.py`; callers import `degenscope_v2.intelligence.<module>` directly (already the live pattern — no `from degenscope_v2.intelligence import …` usages in `src/`).
- **Rollback / stop condition:** Restore prior `intelligence/__init__.py` re-export surface only if a consumer requires package-root imports; do not reintroduce repository imports into package init.

## 2026-07-24 — Prompt 14 local soak remediation (pons_degenscope_port_14)

- **Prompt claim:** Align config to on-chain vault caps (no runtime preflight); buy-only EOA gas reserve; Telegram webhook observability + registration health; exit PnL persistence; WSS newHeads exit pricing with 2s heartbeat; ops hardening.
- **Observed reality:** On-chain read verified `maxWethPerSnipe=maxWethPerBlock=1100000000000000` wei for vault `0x738A0F600df4A767F9DC92e83EC1b13c409a3648` — config already matched; deploy uses `--verify-only` (not config→chain push). Buy reserve gated in `_ensure_eoa_gas_headroom`; dumps use `_ensure_dump_tx_gas` only. `telegram_webhook_received` log added. `decode_weth_to_vault_wei` + `merge_dump_outcome_extra` wired on all exit paths. `PonsExitPriceFeed` default `price_mode=newheads_slot0`, `heartbeat_poll_s=2.0`.
- **Evidence status:** `repo-verified` — one-time RPC read during implementation; spike artifacts under `playground/out/pons_soak_forensics/` and `playground/out/pons_exit_price_wss_spike/`.
- **Affected prompts:** `07` local smoke, `08` Contabo validation (fill−gate deferred).
- **Resolution:** Local soak can restart without SOAK-01/03/04/05/07 failure modes when deploy checklist followed.
- **Rollback / stop condition:** Revert `pons.exits.price_mode` to `http_poll`; restore reserve gate on dumps in `pons_vault_trader._fire_signed_tx`; re-enable `pons_set_vault_limits.py` write path in deploy if new mutable vault deployed; remove `--verify-only` gate.

## 2026-07-24 — Prompt 14 vault cap mirror (pons_degenscope_port_14 / Change 1)

- **Decision:** Config depth/stake mirror on-chain caps at `1100000000000000` wei; deploy uses `pons_set_vault_limits.py --verify-only` (no config→chain push).
- **Rollback:** Align yaml downward if vault address changes; run one-time RPC read before editing caps.

## 2026-07-24 — Prompt 14 buy-only EOA gas reserve (pons_degenscope_port_14 / Change 2)

- **Decision:** `_ensure_eoa_gas_headroom` for buys only; dumps use `_ensure_dump_tx_gas` (balance >= tx cost, no reserve).
- **Rollback:** Remove `_ensure_dump_tx_gas` branch in `_fire_signed_tx`; restore unified reserve gate.

## 2026-07-24 — Prompt 14 exit price_mode default (pons_degenscope_port_14 / Change 5)

- **Decision:** `pons.exits.price_mode` default `newheads_slot0`; rollback `http_poll` uses `poll_interval_s`.
- **Rollback:** Set `price_mode: http_poll` in `config/pons/pons.yaml`.

## 2026-07-24 — Prompt 14 exit heartbeat default (pons_degenscope_port_14 / Change 5)

- **Decision:** `pons.exits.heartbeat_poll_s` default `2.0` when newHeads is quiet.
- **Rollback:** Increase heartbeat interval or switch to `http_poll` mode.

## 2026-07-24 — Prompt 14 Telegram webhook local checklist (pons_degenscope_port_14 / Change 3)

- **Decision:** Local Force Sell requires ngrok + `WEBHOOK_BASE_URL` + `setup_telegram_webhook.py`; health scripts distinguish ngrok running vs Bot API registration.
- **Rollback:** Remove `_telegram_webhook_health.py` checks from monitor/health scripts if reverting to manual-only setup.

## 2026-07-24 — Buy safety gates (circuit breaker + position cap)

- **Decision:** Pre-presign admission in `pons_vault_trader`: in-process circuit breaker (3 reserve failures or EOA below `eoa_floor_wei` → 5 min pause); max 5 concurrent open positions (`pons_exit_tracking.status = tracking` + pending buy slots). No vault WETH pre-check on hot path. Dumps/operator sells unchanged.
- **Config:** `pons.buy_safety.*` in `config/pons/pons.yaml` and `bots/pons-sniper.yaml`.
- **Rollback:** Set `buy_safety.enabled: false` or raise `max_concurrent_positions`; restart runtime clears in-memory breaker state.

## 2026-07-24 — CodeRabbit Pons remediation batch

- **Decision:** Watchdog resilient loop (`pons_eoa_watchdog_error`); metrics rank/fill_minus guards; stable `pons_buy_rejected` log event; admission skips SQLite when `buy_safety.enabled=false`; removed dead `_price_events`; `TYPE_CHECKING` for `DumpResult`; index `idx_pons_exit_tracking_chain_status`; validator `eoa_floor_wei <= eoa_gas_reserve_wei`; exit price feed exponential reconnect backoff (1s→60s cap).
- **Rejected:** In-memory open-position counter replacing SQLite `count_tracking` (buy-safety design).
- **Rollback:** Revert listed modules; drop new index via maintenance if needed; restore dynamic log event names only if ops dashboards depend on them.

## 2026-07-24 — Pons Telegram alert UX override (soak audit / operator feedback)

- **Decision:** Override prompt-12 Blockscout/5-button keyboard contract for operator-facing Pons alerts:
  - Creator links → DeBank profile/history (`debank.com/profile/{address}/history`); tx hashes monospace only (no explorer URL).
  - Prior launches → exclude active token; DexScreener `$SYMBOL` body links (not Pons+Blockscout pair).
  - Keyboard → 3 rows × 2 buttons; action emojis (`🔴 Force Sell`, `✋ Hold`); Explorer button removed.
  - Exit/failure reasons → humanized labels; failed sells show `WETH: in → in (Unsold)` and `PNL / ROI: N/A (Execution Failed)`.
  - EXECUTION identity fallback from `pons_creator_launches` metadata; TRADE payload carries profiler first-buyers + `first_buyers_indexed`; LAUNCH defaults to `pending` until indexed.
  - BUY fills populate `token_got` from receipt Transfer logs or vault `balanceOf`.
- **Spike evidence (2026-07-24):** `playground/out/pons_token_got_spike/token_got_probe.json` — receipt decode on SHRIMPLE buy tx `0x866c…d3e4` returned `675962042586096855758780` wei; vault `balanceOf` 0 post-exit (expected).
- **Rollback:** Revert `pons_message_formatter.py`, `pons_alert_build.py`, `pons_post_fill.py`, `pons_bundle_profiler.py`, `pons_vault_trader.py`, `pons/repository.py` metadata helpers; restore prompt-12 Blockscout keyboard/links.

## 2026-07-24 — Pons launch alert T1-only gate

- **Decision:** `pons.alerts.launch_min_tier: t1` (default); runtime `_enqueue_pons_launch_alert` classifies from launch tx enrichment and skips enqueue when tier below floor. TRADE/exit alerts unchanged.
- **Rollback:** Set `launch_min_tier: t3` or disable `launch_enabled`.

## 2026-07-24 — Prompt 15 launch quality filter engine (pons_degenscope_port_15)

- **Decision:** Centralized `PonsLaunchFilterEngine` shared by vault trader + runtime; hardened social counting via `social_links.py`; Redis fingerprint store (`ds2:pons:fp:*`) with fail-closed semantics when `launch_quality.require_redis: true`; serial creator gate at `max_creator_prior_launches: 2` (launch #3+ suppressed); presign-first hot path preserved (filter rich phase parallel to unlock wait, gated at `unlock_ready`); filtered launches produce structlog only (`pons_launch_filtered`, `pons_buy_rejected`) — no Telegram reject messages.
- **Config:** `pons.launch_quality.*` defaults `enabled: true`, `require_redis: true`, `fingerprint_ttl_s: 1800`.
- **Telegram UX:** Social Links + Prior Launches bullet sections on passing LAUNCH/TRADE only; no reject/skip/recycle text in formatters.
- **Rollback:** Set `launch_quality.enabled: false` (emergency kill-switch only) or disable individual reject flags; revert `launch_filter.py` wiring in `runtime.py` / `pons_vault_trader.py`.

## 2026-07-25 — CodeRabbit position-lifecycle hook deadlock triage

- **Prompt claim:** CodeRabbit M1–M4 on position close hooks: startup reconcile must not abort runtime; `disarm`/`stop_monitor` must not self-cancel; reconcile must process full chain-scoped tracking set with per-row fault isolation; deduplicate vault `balanceOf` reads.
- **Observed reality:** `close_position` hooks invoked from inside dump-watch lane tasks and exit-engine monitor tasks caused asyncio self-deadlock (`disarm`/`stop_monitor` cancel+await `asyncio.current_task()`). Startup reconcile was unguarded (RPC blip could fail entire Pons runtime boot). `list_tracking(limit=500)` was misleading for reconcile though unreachable at `max_concurrent_positions: 3`. `_fire_dump` duplicated lane cancellation before `close_position` → `disarm`.
- **Evidence status:** `repo-verified` (call-graph analysis) + precedent from prompt 05 success-gated close, prompt 13 shared `exit_lock`, 2026-07-24 watchdog resilient-loop batch, runbook vault-`balanceOf` authority (`token_got` spike).
- **Affected prompts:** Position lifecycle remediation (post prompt 13/14), `07`/`08` soak, operator runbook reconcile path.
- **Resolution:** Skip `asyncio.current_task()` in `disarm` cancel/gather and in `stop_monitor` when called from the monitor task; wrap startup reconcile in try/except (`pons_position_startup_reconcile_error`); `list_tracking(chain_id=...)` SQL filter + per-row `pons_position_reconcile_row_error`; delegate balance reads to `read_vault_token_balance`; remove redundant `_fire_dump` pre-close lane cancel loop.
- **Rollback / stop condition:** Revert `pons_dump_watch.py`, `pons_strategy.py`, `pons/runtime.py`, `position_lifecycle.py`, `pons_exit_repository.py`, and balance dedup call sites; do not revert success-gated close, SQLite `count_tracking` buy cap, or hook order (durable → lock → hygiene).

## 2026-07-28 — Graduate-admission buy floor, deployer provenance, funder denylist (prompt 16)

- **Prompt claim:** Allocate buy capital to graduate-enriched admissions via
  `buy_min_tier=t1`, reject deployers with resolved wallet age ≥7d, reject
  operator-curated funders, extend post-fill unique-buyer observability — without
  loosening hard-reject, rejecting fresh &lt;1h wallets alone, or blocking unlock on
  Blockscout HTTP.
- **Observed reality:** Implemented on the unified `PonsLaunchFilterEngine` path
  (parallel to unlock wait). Launch age reference is
  `PonsLaunchNotification.source_received_at` (not spike HAR `launchedAt`); 7d
  gate makes the skew immaterial. Provenance uses lifecycle-owned Blockscout HTTP
  (`deployer_blockscout_api_url`) with fail-open on timeout/unavailable. Soft
  prefer age 1h–7d is a quality flag only (`deployer_age_soft_prefer`). Funder
  denylist seeded in `config/pons/funder_denylist.json` from
  `microcompare_actionable.json` rest-only funders (≥3 rest, 0 winners).
  `BundleProfile.unique_buy_senders` logged on `pons_bundle_profiled`; exit path
  unchanged.
- **Evidence status:** `spike-verified` (artifacts under
  `playground/out/pons_winner_analysis/`) + `repo-verified` (filter/trader wiring).
- **Affected prompts:** `pons_degenscope_port_16` (this change); preserves
  `15` Telegram reject silence and `04` unlock/presign moat.
- **Resolution:** Defaults — `buy_min_tier: t1`, `deployer_min_age_reject_s: 604800`,
  denylist path `config/pons/funder_denylist.json`, provenance timeout 2s.
- **Rollback / stop condition:** Set `buy_min_tier: t3` to re-admit T2/T3 buys;
  set `deployer_provenance_enabled: false` or empty denylist JSON to disable age /
  funder gates; revert prompt-16 filter/config/provenance modules if Blockscout is
  host-blocked (gates already fail-open).

## 2026-07-28 — Provenance transport: Blockscout-only; local latency + timeout (prompt 16 follow-up)

- **Prompt claim:** Deployer funding/age via Blockscout or RPC-equivalent; timeout
  default 2.0s; fail-open on unavailable.
- **Observed reality (local workspace spike
  `playground/out/pons_provenance_latency/summary.json`):**
  - Alchemy `alchemy_getAssetTransfers` rejects RH (`internal` category unsupported);
    `trace_filter` / Otterscan methods unsupported on Alchemy+Chainstack+PublicNode
    for this query — **no faster RH RPC substitute**.
  - Blockscout `account/txlist` ~1.3–1.5s with UA; `txlistinternal` ~2.2s+; parallel
    dual-fetch triggers **429** and worse wall (~6s).
  - Client resolve under **2.0s budget consistently fails** (timeout/fail-open).
  - Successful external-first resolves observed ~2.3–4.2s when not rate-limited.
- **Evidence status:** `spike-verified` (local host).
- **Affected prompts:** `pons_degenscope_port_16`.
- **Resolution:** Keep Blockscout; add spike User-Agent; **external-txlist first,
  internal only if empty** (no parallel); raise
  `deployer_provenance_timeout_s` default **2.0 → 4.0** in typed config + yaml +
  bots overlay. Gates remain fail-open on timeout.
- **Rollback / stop condition:** Set `deployer_provenance_timeout_s: 2.0` or
  `deployer_provenance_enabled: false` if post-unlock delay from a 4s budget is
  unacceptable on soak (accept more fail-open).

## 2026-07-28 — Align `max_creator_supply_fraction` with graduate T1 buys

- **Prompt claim / prior default:** `max_creator_supply_fraction: 0.10` (prompt 15
  quality stack) as a creator-concentration cut.
- **Observed reality:** Graduate contrast (`compare_dataset.json` `winners_today`)
  has median initialBuy **1.0 ETH**, p95 **2.5 ETH**. Live VHOOD
  (`0x2EdE6C0D…`, initialBuy 2.5 ETH) held **~64.6%** of fixed total supply and was
  rejected with `creator_supply_exceeded` under 0.10 — fighting `buy_min_tier=t1`
  (T1 ≥0.5 ETH already implies ≫10% creator share on this curve). Creator is the
  first buyer; supply is fixed, so the post-unlock `balanceOf(creator)` fraction
  is the direct concentration metric for that initial buy.
- **Evidence status:** `spike-verified` (compare_dataset) + `repo-verified` (soak
  reject log for VHOOD).
- **Affected prompts:** `pons_degenscope_port_16` / live soak config.
- **Resolution:** Raise default to **0.70** in `PonsLaunchQualityConfig`,
  `config/pons/pons.yaml`, and `bots/pons-sniper.yaml` (clears p95 graduate shape
  ~0.65 with margin; still rejects near-total creator dumps).
- **Rollback / stop condition:** Set `max_creator_supply_fraction: 0.10` if soak
  shows excessive creator-dominated fills; tighten toward 0.65 only with new
  fraction histogram evidence.

## 2026-07-28 — Soak exit: `max_hold_seconds` → 5s (portfolio-best fixed hold)

- **Prompt claim / prior default:** `max_hold_seconds: 420` (~7 min) plus
  organic ladder / dump-watch / operator Hold (`hold_timeout_seconds: 3600`).
- **Observed reality (spike
  `playground/out/pons_exit_hold_timing/hold_timing.json`, PublicNode Swap
  sqrtPriceX96 MTM of `token_got`, ~180s lookahead):**
  - **n=10** (first soak slice): best portfolio fixed hold **5s** (~1.09×);
    peak time median/p75 **24.5s / 36s**.
  - **n=19** (expanded closed set): best portfolio fixed hold still **5s**
    (~1.06× spot book, ~+0.0012 ETH vs actual **−0.0015 ETH**); peak time
    median/p75 shifted later to **~74s / ~134s** as more late-pump names
    entered the sample. Waiting for median/p75 still hurts the book because
    early dumpers fade before late peaks.
- **Evidence status:** `spike-verified` (local soak SQLite + PublicNode logs;
  Gecko minute OHLCV corroboration only — too coarse for seconds).
- **Affected prompts / soak config:** live Pons exits; operator Hold still
  suppresses auto exits including max-hold.
- **Resolution:** Set soak `max_hold_seconds: 5` in `config/pons/pons.yaml` +
  `bots/pons-sniper.yaml`; tighten `heartbeat_poll_s: 0.5` so the timer can
  fire near 5s. Document later A/B candidates: **25, 36, 74, 134** (peak
  quantiles / prior slice) — do not promote those without a new portfolio
  sweep.
- **Rollback / stop condition:** `max_hold_seconds: 420` (and heartbeat 2.0)
  if 5s truncates too many held winners under operator Hold, or if dump-watch
  alone is preferred; re-run spike after more fills before changing default.

## 2026-07-28 — Fingerprint TTL 1800 → 3600 (recycled logo window)

- **Prompt claim / prior default:** `fingerprint_ttl_s: 1800` Redis-hot recycled
  logo/social keys; SQLite `pons_launch_fingerprints` write-behind only.
- **Observed reality:** `0x96895aDC…` (EPIK) recorded 00:34:12; same CID
  `bafkreigbesh…` on `0xb037ddA1…` at 01:04:28 (Δ≈1817s) passed buy — Redis key
  had expired ~16s earlier.
- **Evidence status:** `repo-verified` (SQLite fingerprints + soak reject gap).
- **Resolution:** Raise TTL to **3600** in typed default, `config/pons/pons.yaml`,
  and `bots/pons-sniper.yaml`.
- **Rollback / stop condition:** `fingerprint_ttl_s: 1800` if Redis key pressure
  is unacceptable; SQLite fallback on miss is a separate follow-up.

## 2026-07-28 — Target 1.10 ETH farm band (T1 + 120s hold)

- **Prompt claim / prior default:** T1 = dev buy ≥ 0.5 ETH (no logo/social);
  `max_hold_seconds: 5` (mixed-book portfolio-best); `min_initial_buy_eth: 0.05`.
- **Observed reality:** Chart twins ANDY / CLARITY / APES / SFOX
  (`0x4acaAA29…`) share creator buy **1.10 ETH**, logo + Twitter-only (or
  tweet-status) socials, and ~1.3 ETH disposable-creator seed. Farm-twin Swap
  MTM best fixed hold ~**120s** (~1.63×); 5s exits sold before the pump.
- **Evidence status:** `soak-verified` (fills + Blockscout seed +
  `playground/out/pons_exit_hold_timing/farm_twins_hold.json`).
- **Resolution:** Soak overlay — `tier_t1_dev_buy_wei: 1.1e18`,
  `tier_t1_require_logo: true`, `tier_t1_min_socials: 1`,
  `min_initial_buy_eth: 1.0`, `max_hold_seconds: 120`. Stake main (t1) and
  `max_weth_per_snipe` remain equal at 0.0011 ETH (unchanged).
- **Rollback / stop condition:** Restore T1 floor `5e17` / logo+socials off /
  `min_initial_buy_eth: 0.05` / `max_hold_seconds: 5` if the band is too narrow
  or mixed-book dumpers dominate again under 120s.

## 2026-07-28 — Pons Manual Trading Dedicated EOA Wallet (Prompt 17)

- **Prompt claim / prior state:** Manual trading on Robinhood chain was un-implemented in Pons; prompt 17 requires dedicated EOA wallet execution via SwapRouter, 3× buy/sell presets, dual idempotency command bus, separate nonce/custody from vault, and complete isolation from vault sniper book.
- **Observed reality:**
  1. `PersistenceStore.insert_position` and `record_position_lifecycle_change` checked `if position.strategy == "manual"` for owner-scoped open position checks. Extended to `if position.strategy in {"manual", "pons_manual"}` to allow multi-operator manual trading on the same token.
  2. `PonsManualTradingConfig` owns its own `slippage_bps` (default 500) rather than overloading vault exit slippage.
  3. `PonsTradeAction` extended with `"MANUAL_BUY"` and `"MANUAL_SELL"` to format honest Telegram confirmations without misusing vault exit templates.
  4. Quote estimation uses slot0 `eth_call` spot price and fails closed (`pons_manual_swap_quote_unavailable`) when unavailable.
  5. Dedicated EOA manual trader `PonsManualTrader` owns single persistence write path (`insert_trade_taken` + `insert_position`/`update_position_status`); consumer only claims/finishes command and enqueues Telegram alert.
- **Evidence status:** `repo-verified` (`PonsManualTrader`, `PonsManualTradingConfig`, `operator_commands.py`, `pons_message_formatter.py`, `pons_alert_build.py`, `store.py`, `manual_protocol.py`, `swap_sim_result.json`).
- **Affected prompts:** `17` (implemented), `13` (operator bus extended).
- **Resolution:** Full production wiring completed with safe defaults (`enabled=false`, `dry_run=true`).
- **Rollback / stop condition:** Set `pons.manual_trading.enabled: false` to disable manual trading UI and execution.

## 2026-08-01 — Pons Lineage Graph Hardening and EIP-7702 Unconditional Rejection (Prompt 27)

- **Prompt claim:** Prompt `27` lines 370–395 for `PonsDumpWatch._fire_dump()`; upstream lineage blacklisting must propagate to creator AND upstream private funder EOAs; CEX/Bridge routers must not be blacklisted; CEX terminal nodes must be classified as `complete=True`; EIP-7702 proxy structures must be rejected unconditionally when `reject_eip7702_factory_syndicate=True`.
- **Observed reality:**
  1. `PonsDumpWatch._fire_dump()` actual location is around line 330 (not 370–395 as claimed in prompt).
  2. `PonsCreatorGraphStore.mark_blacklisted()` originally accepted single `address` parameter only; extended to accept optional `addresses: tuple[str, ...]` for batch blacklisting with CEX/Bridge boundary protection.
  3. `KNOWN_CEX_BRIDGES` constant added to `deployer_provenance.py` containing known CEX/Bridge deposit router addresses (e.g., `0xada5bb90...` with nonce > 500k).
  4. `_is_cex_or_bridge_node()` helper added to `PonsCreatorGraphStore` checking static registry and high fan-out patterns (> 20 distinct children).
  5. `_is_cex_or_bridge_address()` helper added to `deployer_provenance.py` for terminal node detection.
  6. `PonsDeployerProvenanceClient.resolve_lineage()` updated to classify CEX/Bridge funders as Terminal Root Nodes, setting `complete=True` when lineage terminates at a CEX.
  7. `_WatchState` dataclass extended with `lineage_addresses: tuple[str, ...]` field.
  8. `PonsDumpWatch.arm()` updated to accept and store `lineage_addresses` parameter.
  9. `PonsDumpWatch._fire_dump()` updated to blacklist creator AND all upstream lineage addresses (filtered through CEX boundary protection).
  10. `PonsLaunchFilterEngine._reject_feeder_syndicate_if_needed()` updated with unconditional EIP-7702 rejection at method entry: any launch with `proxy_type=="eip7702"` OR `implementation_contract` present triggers immediate rejection with `reason="eip7702_proxy_detected"` and auto-blacklisting of deployer, implementation, and funder ring.
- **Evidence status:** `repo-verified` (live code updated in `creator_graph.py`, `deployer_provenance.py`, `pons_dump_watch.py`, `launch_filter.py`).
- **Affected prompts:** `27` (this implementation), `05` (dump watch wiring), `15` (provenance gates), `25` (graph store).
- **Resolution:** Complete production-ready implementation of upstream lineage blacklisting with CEX/Bridge boundary protection, CEX terminal node classification, and unconditional EIP-7702 proxy structure rejection. Parallel multi-hop lineage resolution deferred (concurrency already managed by existing semaphore in `PonsDeployerProvenanceClient`).
- **Rollback / stop condition:** Revert `mark_blacklisted()` signature and CEX checks only if future spike proves different CEX detection contract; do not roll back EIP-7702 unconditional rejection without owner-approved discrepancy entry.

## 2026-08-01 — CodeRabbit Peer Review: Deduplication & CEX Heuristics (Post-Prompt 27)

- **CodeRabbit Finding 1:** `mark_blacklisted()` in `creator_graph.py:255-325` should deduplicate `filtered_addresses` before the per-address loop to avoid redundant DB operations when duplicate addresses exist in input.
- **Observed reality:** The batch `mark_blacklisted(addresses=...)` support was added in prompt 27. Input from `pons_dump_watch.py:419` constructs `[fill.creator] + list(lineage_addresses)` which can contain duplicates if `fill.creator` appears in `lineage_addresses`. No deduplication existed after CEX filtering, causing redundant `_load_creator_counts()`, `_write_snapshot()`, and `_collect_descendants()` calls for duplicate addresses.
- **Evidence status:** `repo-verified` (empirical code inspection + git history showing batch support was just added).
- **Resolution:** **ACCEPTED**. Added `filtered_addresses = list(dict.fromkeys(filtered_addresses))` after CEX filtering, matching the pattern used in `_refresh_snapshots()` line 691. This prevents wasted DB queries and graph walks.
- **User Note:** Hardcoded `KNOWN_CEX_BRIDGES` constant in `deployer_provenance.py` should be removed. "There are tens of exchanges and bridges out there" — maintaining a static list adds code maintenance burden and becomes stale quickly.
- **Observed reality:** `KNOWN_CEX_BRIDGES` frozenset contained 2 hardcoded addresses. DB fan-out heuristic (> 20 children) already existed as fallback in `_is_cex_or_bridge_node()`. The heuristic is self-maintaining and scalable.
- **Evidence status:** `repo-verified` (architectural concern validated by code inspection).
- **Resolution:** **ACCEPTED**. Removed `KNOWN_CEX_BRIDGES` constant entirely. Updated:
  1. Removed `KNOWN_CEX_BRIDGES` from `deployer_provenance.py`
  2. Removed `_is_cex_or_bridge_address()` helper function
  3. Added `PonsDeployerProvenanceClient._is_likely_cex_bridge()` method using runtime heuristics: `inbound_transfer_count > 100` OR `distinct_funder_count > 20`
  4. Updated `resolve_lineage()` to use `_is_likely_cex_bridge(provenance)` instead of static address checks
  5. Updated `_is_cex_or_bridge_node()` in `creator_graph.py` to rely purely on DB fan-out heuristic (> 20 children)
  6. Updated tests to verify DB heuristic detection instead of hardcoded addresses
- **Affected prompts:** `27` (implementation), `05` (dump watch wiring), `15` (provenance gates), `25` (graph store).
- **Rollback / stop condition:** Revert to hardcoded list only if future spike proves runtime heuristics miss legitimate CEX routers and cause false-positive blacklisting; document the specific missed pattern before reverting.

## 2026-08-02 — Prompt 32 Relay funding-route contract and source-history boundary

- **Prompt claim:** `PONS-RECALL-14` requires dynamic cross-chain evidence for the
  verified path, without a static chain/provider/address list or inferred route from
  amount or timestamp similarity.
- **Observed reality:** The case study token
  `0xc46040572B68597AA86bb2d1f6fE2D66Cd5b0f95` has Robinhood funding transaction
  `0x53b1f116a495f962423ae687e43ad39a0021ff34f1b79db9e05b926733e18806`.
  `GET https://api.relay.link/requests?hash=<funding_tx>` returned a successful
  Relay request whose `data.inTxs`, `data.outTxs`, and `data.metadata` explicitly
  identify origin/destination chain IDs, transaction hashes, all transaction
  parties, amounts, and ordered timestamps. The source tree now validates exactly
  those fields, uses the lifecycle-owned provenance client/request semaphore and
  bounded cache/coalescing, persists the typed result in existing
  `pons_creator_funding_edges.metadata_json`, and blocks buy/alert when an exact
  Relay route is found but source lineage is not yet complete.
- **Evidence status:** `spike-verified` for the Relay request contract and
  `repo-verified` for its typed fail-closed integration. `unknown-needs-spike` for
  generic source-chain intermediary-transfer traversal: Relay order data establishes
  the bridge relationship, but does not establish a provider-independent address
  history endpoint for every dynamically discovered source chain.
- **Latency evidence:** 20 fresh-connection calls to the exact Relay request endpoint
  all returned HTTP 200; the observed maximum was **1.438s** (the second 12-sample
  batch median/p95 was **0.436s / 0.524s**). The production provenance client parsed
  the same route in **0.780s**. Therefore the retained **2.0s** Relay sub-budget is
  evidence-backed: a proposed 1.25s cap would have rejected the observed outlier.
  Relay now starts immediately after root funding is known and overlaps same-chain
  lineage inside the shared 7.0s provenance deadline. Machine-readable sanitized
  evidence: `playground/out/pons_relay_latency_probe_v1/summary.json`.
- **Affected prompts:** `32` (implemented Relay evidence path); a future bounded
  source-chain history slice may extend verified destination-transfer taint only
  after recording that provider's endpoint/schema, request count, cache behavior,
  latency, and error results.
- **Resolution:** No static chain list, address list, amount tolerance, timestamp
  tolerance, schema migration, or guessed adapter was added. A missing, malformed,
  timed-out, or incomplete Relay result remains typed unsafe at admission; a
  successful no-route lookup is cached and adds no graph write.
- **Rollback / stop condition:** Disable the Relay lookup only if the endpoint no
  longer returns the asserted request fields or its lifecycle ownership changes;
  preserve the provenance fail-closed gate and record a replacement verified
  provider contract before introducing another adapter.
