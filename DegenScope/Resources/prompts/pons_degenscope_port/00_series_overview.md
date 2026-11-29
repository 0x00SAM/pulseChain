# Pons → DegenScope Port — Series Overview

## Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_00`
- **Task Type:** `series_overview`
- **Priority:** P0
- **Authoritative inputs:** `.cursor/plans/pons_port_meta-prompt_5c18814a.plan.md`, `External_Projects_to_Reference/Pump-Tires-Monitor/Resources/Pons_Strategy_Synthesis_Report.md` (§4.2.1, §8, §15 V8, §16), accepted Pons spike JSON under `Pump-Tires-Monitor/data/`, deployed `PonsSniperVault`, and DegenScope live modules.
- **Depends on:** `.cursor/plans/pons_port_meta-prompt_5c18814a.plan.md` (meta-prompt authoring task)
- **Parallel track:** none
- **Finding coverage:** `PONS-C8E2-01..03`, `PONS-V8-01`, `PONS-V6-01`, `PONS-AST-01`, `PONS-FCFS-01`, `PONS-NONCE-01`, `PONS-CREATE2-01`, `PONS-DEPTH-01`, `PONS-RPC-01`, `PONS-COLOC-01`, `PONS-ALERT-01..03`, `PONS-LEDGER-01..03`, `PONS-LAT-01`, `PONS-LOG-01`
- **Owner Intent / Done-when:** every synthesis §16 build step has one bounded child prompt, explicit prerequisites, a Pattern reference per Behavior Contract bullet, and a machine-checkable stop condition; the pack ports **proven spike semantics** into an isolated, production-grade Pons lane without re-litigating settled spike conclusions.
- **Allowed production change:** none in this prompt (governance/manifest only).

## Objective and Business Context

Govern the port of the proven Pons (Robinhood chain, chain_id `4663`) sniper strategy from
`External_Projects_to_Reference/Pump-Tires-Monitor/` into a **completely isolated** production
lane inside DegenScope-V2-Production. The pack is executable by independent, context-free agents;
each child prompt is binding and self-sufficient, cites its own Pattern references, and fails
closed on any verification miss.

This is a **port of settled evidence**, not a research effort. The V8 live run, the C8E2
contested-loss forensics, and the `l1_tick` spike already establish the winning hot-path
contract. Child prompts wire **complete** behavior for their step — buy, fire, unlock, and dump
are core hot path and must not be deferred behind competitor-parity (P2) features.

### Spike-backed synthesis summary (settled — not open questions)

- **C8E2 contested loss.** For token `0xC8E2634A2f6268764223d7BEf78574f72Ce2c22c`, a competitor
  vault `0xc46Da8c6…Ae64` filled at **+5 L2** blocks past the unlock gate while our V7 configuration
  filled at **+20 L2**. Forensics show **on-chain parity**: both sides gate on the same L1
  `block.number > unlock` condition and execute the identical `pool.swap`. The loss was **not** a
  protocol/router advantage — it was **fire timing + RTT + a Sync-first misconfiguration**.
- **V8 `l1_tick` fix.** `PONS_VAULT_UNLOCK_MODE=l1_tick` aligns our fire decision with an
  `eth_call` evaluated on the **same L2 block** at the gate. The software ceiling is ~**0–2 L2**
  blocks; on a laptop the **RTT p95 ~850ms** dominates post-gate latency. `l1_tick` is the
  production unlock mode.
- **FCFS on Robinhood.** Robinhood chain sequences transactions **first-come-first-served**; a tip
  does **not** reorder inclusion, so `tip=0`. Operate a **single in-flight nonce**, **fixed gas
  `350000`**, no `logo`/`getTx`/socials lookup before fire, never mix L1 unlock vs L2
  `eth_blockNumber`, and use the deployed vault's **snipe/dump** path only. Contested success is
  defined as `fill_minus_gate_open_l2 ≤ 2` **and** `rank ≤ 2` on a **contested** launch — a quiet
  rank #1 on an uncontested launch is **not** proof of competitiveness.

The Contabo deploy soak (prompt `08`) is **final validation**, not a gate that greenlights
half-wired earlier steps. Every earlier prompt must be complete and verified on its own.

## Investigation Findings Matrix

| ID | Finding | Evidence | Production implication |
| --- | --- | --- | --- |
| `PONS-C8E2-01` | Contested loss to sibling vault | Winner `+5` L2 @ block `16866620` via `0xc46Da8c6…Ae64`; our fill `+20` L2 | Success metric = contested `fill_minus_gate_open_l2 ≤ 2` |
| `PONS-C8E2-02` | On-chain parity (no router cheat) | Same unlock gate + identical `pool.swap` on both sides | No router shortcut to copy; win on timing + config |
| `PONS-C8E2-03` | Loss decomposition | Gate lag `+4`; post-ready `+13` from Sync-first + RTT | Fix config + `l1_tick` + `edge_async`; Contabo reduces RTT |
| `PONS-V8-01` | `l1_tick` ≡ `eth_call` at gate | `pons_l1_tick_fire.json`: same L2 `16866618`; 0 unsafe ticks | Production unlock mode `l1_tick` |
| `PONS-V6-01` | Mempool lead retired | V6 mempool-lead caused a unicorn 94-block lag | `PONS_VAULT_MEMPOOL_LEAD=0` |
| `PONS-AST-01` | ASTEROID late buy | Blocked on `getLaunchedToken`/logo before buy | Hard reject only `initialBuyAmount < 0.05`; no logo/getTx gate |
| `PONS-FCFS-01` | Tip does not reorder | RH docs + tip=0 spike evidence | Inclusion-only fee; `tip = 0` |
| `PONS-NONCE-01` | Multi-nonce double fill | Observed double fill `0x1a19…` and `0x2c4B…` | Single in-flight nonce until fill or deadline |
| `PONS-CREATE2-01` | Local CREATE2 ~3ms | `pons_local_create2_full_spike.json` p50 `2.589ms` | Parallel precompute path never blocks fire |
| `PONS-DEPTH-01` | Depth bands disabled in V1 | `min=0`, `max=uint256.max` | V1 disabled by contract; depth bands are P2 backlog |
| `PONS-RPC-01` | Dev vs prod WSS + provider rotation | Laptop WSS PublicNode; Contabo WSS Chainstack; Alchemy/Chainstack **x5 pools** rotate **within lane** on reconnect; **~3 parallel lanes** (one socket per class) via `listener_wss_race_lanes()` | Env boundary + `PonsRpcConfig` + `PonsRpcClient` HTTP rotation on 429 |
| `PONS-COLOC-01` | Contabo necessary, not sufficient | Winner still `+2` after theoretical gate | `unknown-needs-spike` colocation; NOT a capability blocker |

## Generated File List

| File | Type | Purpose |
| --- | --- | --- |
| `00_series_overview.md` | overview | Governance, order, invariants, env boundary, spike oracle index, discrepancy pointer |
| `03_discrepancy_log.md` | governance | Series authoring/runtime drift; preserve history, append-only |
| `01_config_and_env.md` | implementation | `config/pons/`, `bots/pons-sniper.yaml` overlay, Pydantic models; env key table dev vs prod |
| `02_protocol_module.md` | implementation | `degenscope_v2/pons/` protocol: CREATE2 pool derivation + snipe/dump calldata encode |
| `03_listener.md` | implementation | Robinhood WSS **race lanes** (`listener_wss_race_lanes`); `TokenLaunched`; reject `< 0.05 ETH`; persist/emit |
| `04_vault_trader.md` | implementation | FCFS buy pipeline, `l1_tick` unlock, `edge_async`, single in-flight nonce — full port of spike semantics |
| `05_strategy_and_exits.md` | implementation | Tiers, dump-watch, bundle profiler (soft), exit policy (synthesis §4) |
| `06_lifecycle_isolated_process.md` | implementation | Isolated-process wiring; Telegram live by default; trading `dry_run` off by default |
| `07_integration_parity.md` | verification | Machine parity vs spike fixtures / replay metrics |
| `08_deploy_host_validation.md` | verification | Contabo `production.env`, RPC table (synthesis §8.3), contested metric as validation not blocker |
| `09_post_task_verification_general.md` | verification | Reusable per-step verification gate (run after each implementation prompt) |
| `10_final_production_verification.md` | verification | End-to-end production closure across the whole Pons lane |
| `11_identity_schema_and_ledger.md` | implementation | Chain identity `4663`, SQLite creator/first-buyer/outcome ledger, Redis TTL mirror, retention/pruning, component logging |
| `12_telegram_alerts_and_keyboards.md` | implementation | Telegram discovery/entry/exit shapes, GMGN RH links, honest execution feedback, keyboards, no link previews |
| `13_operator_overrides_and_webhook.md` | implementation | `pons_sell`/`pons_hold` cross-process command bus, ACL, idempotency |
| `14_local_soak_remediation.md` | implementation | Local soak remediation (gas reserve, exit feed, webhook) |
| `15_pons_launch_filter_and_social_quality.md` | implementation | Centralized launch filter, fingerprints, serial creator, Telegram alert contract |
| `16_pons_graduate_admission_and_deployer_provenance.md` | implementation | Buy-min-tier T1 floor, deployer wallet-age/funder denylist, post-fill microstructure observability (2026-07-28 graduate contrast) |
| `17_pons_manual_trading_dedicated_wallet.md` | implementation | Solana-parity Telegram manual buy/sell presets on dedicated EOA via SwapRouter; vault Force Sell/Hold unchanged; collision-free books |

`09_post_task_verification_general.md` is a **reusable** gate: it is executed after each
implementation prompt in the strict order below, not once.

**Series scope:** this pack contains prompts **`01`–`17`** plus governance (`00`, `03`) and
verifiers (`09`, `10`). Prompts `14`–`17` are post-port soak/admission/manual extensions; do not
regress `04` unlock/presign or `15` Telegram reject-silence contracts.

## Sequencing Rationale and Parallel Tracks

- `01` establishes typed config, env boundary, and secret key names first — everything downstream
  reads it.
- `02` (protocol) is the pure, deterministic core (CREATE2 + calldata) and must land before the
  listener and trader.
- `03` (listener) and `04` (vault trader) may run **in parallel after `02`** — the listener owns
  discovery, the trader owns fire; they meet at the coordinator in `06`.
- `05` (strategy/exits) requires the trader (`04`) so dump-watch and exit policy can drive real
  fire/dump paths.
- `06` wires the **isolated process** lifecycle (Telegram live; trading flag off by default;
  shared SQLite + maintenance coordinator with API process).
- `11`–`13` extend the lane with ledger, Telegram shapes, and operator callbacks (after `06`).
- `07` proves machine parity vs spike fixtures **and alert/ledger/operator integration**; `08`
  validates dual-process Contabo deploy (API webhook + `pons-sniper`).
- `09` runs after every implementation prompt; `10` is the final production closure (includes
  `11`–`13` closure criteria).

```mermaid
flowchart TD
    P00[00 series overview] --> P01[01 config & env]
    P01 --> V09a[09 verification]
    V09a --> P02[02 protocol module]
    P02 --> V09b[09 verification]
    V09b --> P03[03 listener]
    V09b --> P04[04 vault trader]
    P03 --> V09c[09 verification]
    P04 --> V09d[09 verification]
    V09c --> P05[05 strategy & exits]
    V09d --> P05
    P05 --> V09e[09 verification]
    V09e --> P06[06 lifecycle isolated process]
    P06 --> V09f[09 verification]
    V09f --> P11[11 identity schema ledger]
    P11 --> V09g[09 verification]
    V09g --> P12[12 telegram alerts]
    P12 --> V09h[09 verification]
    V09h --> P13[13 operator overrides]
    P13 --> V09i[09 verification]
    V09i --> P07[07 integration parity]
    P07 --> V09j[09 verification]
    V09j --> P08[08 deploy host validation]
    P08 --> V09k[09 verification]
    V09k --> P10[10 final production verification]
```

## Authority Order

1. Live DegenScope code/config/tests for current behavior; `AGENTS.md` / `CLAUDE.md` for
   workflow/style.
2. This overview and child prompts for locked target architecture, sequencing, and product intent.
3. Accepted Pons spike JSON under `Pump-Tires-Monitor/data/` for measured contracts/defaults —
   **when narrative conflicts with spike JSON, spike JSON wins**.
4. `Pons_Strategy_Synthesis_Report.md` for canonical narrative (V8 conclusions are settled).
5. `External_Projects_to_Reference/Pump-Tires-Monitor/` source (`spike_pons_tx_landing.py`, env
   files, contract) as **reference patterns only** — port semantics; never import at runtime.

Prompts are **binding**. Executors do **not** rediscover strategy from
`External_Projects_to_Reference/`; the pack already inlines the facts. If a live path/symbol/config
key conflicts with a prompt claim, stop that child, record it in `03_discrepancy_log.md`, and use
live behavior plus accepted spike evidence.

## Strict Execution Order

```text
00 → 01 → 09 → 02 → 09 → (03 and 04 parallel after 02) → each 09 → 05 → 09 → 06 → 09 → 11 → 09 → 12 → 09 → 13 → 09 → 07 → 09 → 08 → 09 → 10
```

| Order | Prompts | Depends on | Required stop condition |
| --- | --- | --- | --- |
| 0 | `00` | meta-prompt | Manifest, invariants, and authority accepted |
| 1 | `01` | `00` | Typed Pons config + env boundary land; secret **names** copied (no secret values in yaml) |
| 1v | `09` | `01` | Gates pass; env boundary asserted dev vs prod |
| 2 | `02` | `01` | CREATE2 derivation matches spike fixture; snipe/dump selectors exact |
| 2v | `09` | `02` | Gates pass; protocol determinism proven |
| 3 | `03`, `04` (parallel) | `02` | Listener detects `TokenLaunched`; trader ports full FCFS + `l1_tick` + single-nonce semantics |
| 3v | `09` (per prompt) | `03`, `04` | Gates pass for each; no invariant violated |
| 4 | `05` | `03`, `04` | Dump-watch + exit policy drive real fire/dump; bundle profiler soft |
| 4v | `09` | `05` | Gates pass |
| 5 | `06` | `05` | Isolated process; CLI bot dispatch; `degenscope-pons.service` template; shared DB; maintenance coordinator |
| 5v | `09` | `06` | Gates pass; lane isolation asserted (not on Bags hot path) |
| 6 | `11` | `06` | Chain identity `4663`; SQLite ledger + `pons_operator_holds`; `PonsLedgerRepository`; creator summary pre-cache; retention/pruning; `pons.log` |
| 6v | `09` | `11` | Gates pass; no hot-path ledger/alert coupling |
| 7 | `12` | `11` | Telegram shapes + keyboards + honest execution feedback; link previews off |
| 7v | `09` | `12` | Gates pass; formatters not on fire/dump path |
| 8 | `13` | `12`, `06` | `pons_sell`/`pons_hold` command bus; cross-process webhook ingress |
| 8v | `09` | `13` | Gates pass; dump path not awaiting Telegram |
| 9 | `07` | `13` | Machine parity + alert/ledger/hold integration tests vs spike oracle |
| 9v | `09` | `07` | Gates pass |
| 10 | `08` | `07` | Contabo cutover; **`deploy_production.sh`** installs `degenscope-pons`; deploy manual; contested metric |
| 10v | `09` | `08` | Gates pass |
| 11 | `10` | `08` | End-to-end production closure PASS (includes alert/ledger/operator) |

## Locked Owner Decisions

| Topic | Decision |
| --- | --- |
| **Lane isolation** | **Complete lane isolation** — own process, separate from the Bags/Solana hot path. Not a shared API hot path with Bags. **Exception:** FastAPI `degenscope-api` still runs for Telegram webhook ingress + shared SQLite operator bus (`13`). |
| **Deploy topology** | **Two processes on Contabo:** `degenscope-api` (webhook) + `pons-sniper` (trading/alerts). **Same** `database_path` and Telegram bot token. |
| **Telegram alerts** | **Live by default.** No feature flag disables Telegram for the Pons lane; discoveries and exits always alert. **Same** `telegram.destinations` as the rest of DegenScope — no separate Pons bot. |
| **Live trading** | Gated by explicit typed `dry_run` (default **true**, i.e. trading **off**). Enabling live on-chain buy/sell is operator action, never a prompt default. |
| **Secrets & env** | Copy `ROBINHOOD_*` and `PONS_*` **key names** into DegenScope `.env` / typed config. Laptop → `development.env` semantics; Contabo → `production.env` semantics. No secret values in tracked yaml. |
| **Vault** | Work with the **deployed** `PonsSniperVault @ 0x738A0F600df4A767F9DC92e83EC1b13c409a3648`. Do **not** defer buy/fire/unlock/dump wiring for P2 competitor-parity features. |
| **Contabo soak** | **Final validation, not a release blocker** that greenlights half-wired earlier steps. |
| **Production grade** | **Not an MVP.** No "optional later", "placeholder until capable", "stub for future", or "MVP slice" for any core hot-path step. |

## Hard Rule

> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing log
> fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in synthesis,
> spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven spike semantics**; do
> not re-litigate spike conclusions.

`unknown-needs-spike` is reserved **only** for genuine provider/chain unknowns (e.g. `PONS-COLOC-01`
colocation residual). It must **never** be used for "we haven't written the module yet."

## Canonical Constants Fact Block

These are settled constants; child prompts inline the subset they touch. Reject the wrong pool
init-code hash — a mismatch is a hard stop, not a warning.

| Constant | Value |
| --- | --- |
| `chain_id` | `4663` |
| Pons factory | `0xA5aAb3F0c6EeadF30Ef1D3Eb997108E976351feB` |
| Pool fee | `10000` |
| `TokenLaunched` topic0 | `0xdb51ea9ad51ab453a65a4cb7e60c3cb378c9501bb002609f8f97778fb6c4235a` |
| Pool init code hash | `0xe34f199b19b2b4f47f68442619d555527d244f78a3297ea89325f843f87b8b54` |
| Pool init code hash (**REJECT**) | `0x89569766…` (wrong — hard stop if derived) |
| Vault | `0x738A0F600df4A767F9DC92e83EC1b13c409a3648` |
| Vault snipe selector | `0x2587596a` |
| Vault dump selector | `0x5d2d1e88` |
| Unlock offset | `2` |
| Buy gas (fixed) | `PONS_LANDING_BUY_GAS = 350000` |
| WETH | `0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73` |
| Uni factory | `0x1f7d7550B1b028f7571E69A784071F0205FD2EfA` |
| SwapRouter | `0xCaf681a66D020601342297493863E78C959E5cb2` |
| Position manager | `0x73991a25C818Bf1f1128dEAaB1492D45638DE0D3` |
| Graduation | `4.2 WETH` |
| Launch fee | `0.0005 ETH` |
| Caps | `maxWethPerSnipe = maxWethPerBlock = 0.011 ETH` (T1 stake; owner-locked prompt `05` — see `03_discrepancy_log.md`) |

## Env Boundary

Laptop defaults resolve to `development.env` semantics; Contabo deploy resolves to `production.env`
semantics. The flip is WSS primary (and unlock mode); HTTP primary stays Alchemy. Secrets live in
`.env` only — never in tracked yaml.

| Setting | development (laptop) | production (Contabo) |
| --- | --- | --- |
| WSS primary | PublicNode | Chainstack |
| HTTP primary | Alchemy | Alchemy |
| Unlock mode | unset (A/B) | `PONS_VAULT_UNLOCK_MODE=l1_tick` |
| Mempool lead | `PONS_VAULT_MEMPOOL_LEAD=0` | `PONS_VAULT_MEMPOOL_LEAD=0` |
| Buy edge async | `PONS_LANDING_BUY_EDGE_ASYNC=1` | `PONS_LANDING_BUY_EDGE_ASYNC=1` |

**Secret key names to copy (names only — never values in yaml):**

- `ROBINHOOD_*`: `ROBINHOOD_WSS_URL`, `ROBINHOOD_WSS_URL_BACKUP`, `ROBINHOOD_HTTP_URL`,
  `ROBINHOOD_HTTP_URL_BACKUP`, `ROBINHOOD_PRIVATE_KEY`, `ROBINHOOD_WALLET_ADDRESS`,
  `ROBINHOOD_CHAIN_ID` (`4663`).
- `PONS_*`: `PONS_SNIPER_VAULT_ADDRESS`, `PONS_VAULT_UNLOCK_MODE`, `PONS_VAULT_MEMPOOL_LEAD`,
  `PONS_LANDING_BUY_EDGE_ASYNC`, `PONS_LANDING_BUY_GAS`, `PONS_VAULT_UNLOCK_OFFSET`,
  `PONS_MAX_WETH_PER_SNIPE`, `PONS_MAX_WETH_PER_BLOCK`, `PONS_MIN_INITIAL_BUY`.

Store `ROBINHOOD_PRIVATE_KEY` as `SecretStr`; call `get_secret_value()` only at the narrow fire
call site. Persist provenance (`source_path`, `source_ref`) as **repo-relative** strings; never a
laptop absolute path.

## Spike Oracle Index

Facts are inlined in child prompts; these paths are for author/executor provenance only. Live under
`External_Projects_to_Reference/Pump-Tires-Monitor/data/` (do **not** import at runtime). When
narrative conflicts with these JSON files, the JSON wins.

| Artifact | Proves |
| --- | --- |
| `data/pons_tx_landing_spike.json` | V8 live: `l1_tick_gate`, `fill_minus_gate_open_l2`, `rank` |
| `data/pons_l1_tick_fire.json` | `l1_tick` ≡ `eth_call` at gate; same L2 `16866618`; 0 unsafe ticks |
| `data/pons_unlock_fire_budget.json` | RTT vs software budget; C8E2 decomposition |
| `data/pons_local_create2_full_spike.json` | Local CREATE2 ~3ms (p50 `2.589ms`); precompute never blocks fire |
| `data/pons_provider_latency_comparison.json` (+ `_SERVER` mirror) | RPC provider defaults dev vs prod |
| `data/pons_pedro_unlock_forensics.json` | Unlock offset `= 2`; Locked-ladder anti-pattern |
| `data/pons_pool_depth_at_unlock_spike.json` | Depth bands disabled in V1 (`min=0`, `max=uint256.max`) |
| `data/pons_2c4b_second_forensics.json` | Multi-nonce double fill (`PONS-NONCE-01`); profiler |
| `data/pons_rare_bundle_casestudy.json` | Bundle/creator study feeding soft bundle profiler |
| `data/pons_dump_late_forensics.json` | Late-dump forensics informing exit policy |
| `data/pons_tx_landing_asteroid_recovery.json` | ASTEROID late-buy (`PONS-AST-01`); reject-only gate |
| `data/pons_optimal_exit_and_winrate.json`, `data/pons_optimal_exit_repaired.json` | Exit tiers / win-rate model |
| `data/pons_mempool_pending_spike.json`, `data/pons_*_mempool_probe.json` | Public-RPC pending-mempool limits (`PONS-COLOC`/discovery on mined logs) |
| `data/pons_provider_docs_review.json` | Alchemy/Chainstack RH JSON-RPC quirks (Sync args, txpool empty, tip=0) |

**Authority order (locked):** spike JSON + synthesis report + `spike_pons_tx_landing.py` beat
automated code-review suggestions (CodeRabbit/Bugbot). Reconcile review findings against RH
provider probes and extended soaks before changing hot-path contracts.

## Hot-Path Invariants

Include these **verbatim** in every child prompt that touches buy/fire/unlock/dump.

1. Never compare `eth_blockNumber` (L2) to `unlock_arg` (L1).
2. Never `estimate_gas` on the buy hot path — fixed `PONS_LANDING_BUY_GAS=350000`.
3. Never parallel multi-nonce buys — one in-flight buy until fill or deadline.
4. Never gate buy on logo/socials/getTx — hard reject dev buy only before fire.
5. Never tip-auction — RH is FCFS; `tip=0`.
6. Never `SwapRouter` buy when the vault env is set — vault snipe/dump only.
7. Always dump-watch: `Approval(any spender)` + `Transfer` from creator → `vault.dump`.
8. Always presign the buy before the unlock wait; fire immediately on `l1_tick_gate`.
9. Always emit structured metrics: `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`, `rank`.
10. Competitive success = a contested launch with `fill_minus_gate_open_l2 ≤ 2` — **not** a quiet rank #1.

## Hot-Path Latency Isolation (alert/ledger/operator — locked)

Robinhood FCFS wins on **sequencer arrival**. Telegram formatting, ledger enrichment, first-buyer
census, known-creator lookups, Redis mirrors, pin, and outbound HTTP to Telegram are **secondary**.
Their failure, backlog, or slow processing must **never** delay:

- WSS race → reject → encode/presign → `l1_tick` → fire / single-nonce pipeline (`04`)
- Dump-watch signal → vault `dump()` broadcast (`05`)
- Tier / exit **decision evaluation** that gates fire or dump (evaluation may read a **pre-cached**
  creator summary; it must not await Telegram, SQLite enrichment joins, or first-buyer RPC on the
  critical path)
- Operator `pons_sell` command consumption → vault `dump()` (`13`)

**Contract (embed verbatim in `11`, `12`, `13`, and `10`):**

1. **Enqueue-only from hot paths:** Fire/fill/dump success may only do a bounded, non-awaited
   durable handoff — e.g. append `alert_queued` / command row / in-memory queue put with fail-open.
   No `await telegram_client.send_*`, no formatter work, no `known_entities` join, no first-buyer
   `getLogs` on the fire/dump coroutine.
2. **AlertWorker / ledger workers are consumers:** Separate asyncio tasks (Pattern:
   `alerting/worker.py` poll of `alert_queued`). Delivery lag is an operator UX metric, not a
   trading metric.
3. **Ledger writes are async/off-path:** Creator launch upsert, first-N census, prior-launch
   enrichment, Redis cache warm — scheduled after fire (like soft bundle profiler). Prefer
   `create_task` / dedicated worker with its own concurrency limit; never hold the buy nonce lock
   or dump broadcast wait.
4. **Fail-open secondary, fail-closed trading:** Telegram/ledger errors → structured log (component
   + aggregate `errors.log`) + retry/drop policy; **do not** revert or delay a successful on-chain
   decision. Trading/safety failures remain fail-closed.
5. **No network under SQLite write lock:** Follow AGENTS.md — do not await provider/Telegram inside
   `PersistenceStore.transactional()`.
6. **Operator sell is trading-critical; confirmation is honest but secondary:** `pons_sell` must
   reach vault `dump()` with FCFS urgency. After dump fire, enqueue a confirmation alert that
   states **confirmed execution** (tx hash / receipt) or **honest failure** (revert, timeout,
   broadcast miss) — never silent omit.
7. **Verification:** Focused tests must prove hot-path functions do not call send/format/enrich;
   any await of Telegram/enrichment/first-buyer RPC inside fire/dump/evaluation is finding
   `PONS-LAT-01` = **series FAIL**.

**Explicitly closed (not open questions):**

- **Supabase:** Current DegenScope build does **not** use Supabase for production authority. Pons
  ledgers are **SQLite-local only**.
- **GMGN Robinhood:** Locked template `https://gmgn.ai/robinhood/token/{address}` — include in
  keyboards and link rows.
- **DexScreener Robinhood:** Locked template `https://dexscreener.com/robinhood/{address}`.
- **Pons history module:** `degenscope_v2/pons/repository.py` (`PonsLedgerRepository`) — **not**
  `pumpfun/repository.py`.
- **Operator holds:** Durable table `pons_operator_holds` (prompt `11` schema, `13` semantics).
- **Creator summary pre-cache:** Redis TTL mirror + `get_pons_creator_summary` (prompt `11`);
  tier/alert reads in `05`/`12` — never on fire/dump hot path.
- **Pool address on Telegram body:** Not required — omit from operator message contract.
- **Link previews:** All Pons Telegram sends use `disable_web_page_preview=True`.

## Codebase Anchors

Port these DegenScope patterns; do not copy legacy density. Confirm each path on the active branch
before use.

- `src/degenscope_v2/monitoring/bags_onchain_listener.py` — listener lifecycle / WSS subscription
  pattern (reference for the Pons `TokenLaunched` listener in `03`).
- `src/degenscope_v2/trading/coordinator.py` — coordinator + `dry_run` gating pattern (reference
  for the isolated Pons coordinator in `04`/`06`).
- `src/degenscope_v2/web/main.py` — lifecycle registration / startup-shutdown ownership (reference
  for isolated-process wiring in `06`).
- `src/degenscope_v2/core/config.py` + `config/config.yaml` — typed Pydantic v2 config + overlay
  (reference for `config/pons/` and `bots/pons-sniper.yaml` in `01`).
- `src/degenscope_v2/persistence/store.py` — `PersistenceStore` boundary, `transactional()`,
  centralized lock retry (reference for all Pons durable writes).
- `src/degenscope_v2/alerting/message_formatter.py`, `alerting/worker.py`, `alerting/venue_links.py`,
  `alerting/alert_router.py` — Telegram alert shapes, enqueue-only delivery, link preview policy
  (reference for prompts `12`/`13`).
- `src/degenscope_v2/shared/logging_config.py` — per-component log fanout + aggregate `errors.log`
  (reference for prompt `11`).
- `AGENTS.md` / `CLAUDE.md` — mandatory Python style, typing, secrets, logging, and workflow gates.

## Scope Contract

**In scope:** typed Pons config + env boundary; protocol module (CREATE2 + snipe/dump encode);
Robinhood WSS `TokenLaunched` listener with `initialBuyAmount ≥ 0.05` reject; full FCFS vault
trader (`l1_tick`, `edge_async`, single in-flight nonce, fixed gas, tip=0); strategy tiers,
dump-watch, exit policy, soft bundle profiler; isolated-process lifecycle with Telegram live and
trading `dry_run` off by default; machine parity and Contabo deploy validation; durable
persistence via `PersistenceStore`; **alert/ledger/operator integration** (prompts `11`–`13`):
chain-aware creator/first-buyer/outcome ledger, Telegram message shapes + keyboards, operator
sell/hold callbacks via cross-process command bus — all strictly decoupled from FCFS hot path.

**Out of scope:** depth bands and creator-approve competitor-parity features (P2 backlog — V1
disabled is the intentional production contract); pending-mempool N+1 lead (V6 retired,
`MEMPOOL_LEAD=0`); tip auctions / SwapRouter buys when the vault env is set; re-deploying the vault;
importing any code from `External_Projects_to_Reference/` at runtime; secrets in tracked yaml or
spike output.

## Required Evidence Format

- Spike/probe scripts: `playground/tests/`; machine JSON/CSV: exact child-prompt
  `playground/out/<name>/` path (local-only, gitignored).
- Production assertions: focused `tests/` plus the mandatory Poetry gates.
- Forensic interpretation, failure taxonomy, and operator samples: completion chat only — never as
  markdown under `playground/out/`.
- Every child report lists changed files, behavior delta, commands/results, source claims
  re-opened, discrepancies, risks, and skipped checks with cause.

## Verification Plan (pack completeness)

Before starting the series, verify the manifest and per-prompt contract coverage:

```bash
ls -1 Resources/prompts/pons_degenscope_port/
rg -n "Pattern reference|Hot-Path Invariants|Mandatory Claim Verification Gate" Resources/prompts/pons_degenscope_port/*.md
rg -n "0xe34f199b19b2b4f47f68442619d555527d244f78a3297ea89325f843f87b8b54" Resources/prompts/pons_degenscope_port/*.md
```

Expected: every file in the Generated File List exists; every implementation prompt carries a
Pattern reference per Behavior Contract bullet, the 10 hot-path invariants where buy/fire/unlock is
touched, and a Mandatory Claim Verification Gate; the correct pool init-code hash appears and the
rejected hash `0x89569766…` never appears as a valid value.

Mandatory source gates for any Python source change (highest priority on mypy):

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
```

## Blocking Conditions

Halt the affected dependency chain on: derived pool init-code hash `≠`
`0xe34f199b19b2b4f47f68442619d555527d244f78a3297ea89325f843f87b8b54`; any hot-path invariant
violation (multi-nonce, `estimate_gas` on buy, L1/L2 mixing, tip auction, SwapRouter buy with vault
env set, logo/getTx gate before fire); missing required spike fact a prompt claims to inline;
unexplained mypy regression; a hidden live-trading path enabled without operator `dry_run=false`;
Redis becoming durable authority; network I/O inside a SQLite transaction; or Contabo validation
used to greenlight a half-wired earlier step. A measurement gap alone (missing log field, thin
sample, absent census) is **never** a blocking condition — see the Hard Rule.

## Discrepancy Log pointer

Record any authoring or runtime drift that affects this series in
`Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`. It is append-only: preserve history,
never delete. Author-time seed entries cover the Contabo colocation residual (`PONS-COLOC-01`), the
P2 depth-band/creator-approve backlog, and the public-RPC pending-mempool limit — all recorded as
`unknown-needs-spike` or intentional-contract, **not** capability blockers.

## Mandatory Claim Verification Gate

Before executing any child prompt, re-open every named path/symbol and its upstream artifacts.
Confirm files, signatures, config keys, contract addresses, selectors, the pool init-code hash,
event topic0, and prompt dependencies exist on the active branch and match the Canonical Constants
Fact Block. Confirm each cited spike JSON fact against `Pump-Tires-Monitor/data/` (spike JSON wins
over narrative). If a claim differs, stop that child, record prompt claim, observed reality,
evidence status, affected prompts, resolution, and rollback/stop in `03_discrepancy_log.md`, then
proceed with live behavior plus accepted spike evidence. Ignore unrelated dirty-worktree changes
unless they conflict directly. Fail closed on any verification miss.
