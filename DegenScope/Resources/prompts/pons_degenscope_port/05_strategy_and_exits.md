# TASK TITLE: Pons Lane Strategy, Tiering, Dump-Watch, and Exit Policy

> **Executor weakness header.** You are a context-free executor. You have **zero** prior
> knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not** open
> `External_Projects_to_Reference/` — every spike fact you need is inlined below. **Fail
> closed:** if any Codebase Anchor, selector, or contract detail does not match live code,
> stop that slice, append a dated entry to
> `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose the nearest
> proven seam instead of inventing one. No MVP, "placeholder until capable", "stub for
> future", or "defer to later prompt" language for the hot path — wire **complete** behavior.

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_05`
- **Task Type:** `implementation` (proven spike semantics already exist; port them)
- **Priority:** P0
- **Authoritative inputs:**
  - This prompt (binding behavior contract; inlined spike facts are authoritative)
  - `contracts/PonsSniperVault.sol` (deployed vault ABI/behavior)
  - Live modules listed in Codebase Anchors
  - `AGENTS.md` / `CLAUDE.md` (Python style, typing, structlog, PersistenceStore authority,
    task completion verification gate)
- **Depends on:** `pons_degenscope_port_03` (RH WSS `TokenLaunched` listener + dev-buy gate),
  `pons_degenscope_port_04` (FCFS vault trader: `l1_tick` unlock, presign, single-nonce,
  edge-async fire). This prompt consumes the trader's fill-confirmation seam and the
  listener's discovery events; it does **not** re-implement buy/fire/unlock.
- **Parallel track:** none that edits the Pons strategy resolver, dump-watch subscriber, or
  exit engine in the same files without coordination.
- **Finding coverage:** `PONS-STRAT-01` … `PONS-STRAT-08` (Investigation Findings Matrix).
- **Owner Intent / Done-when:** The Pons lane classifies every discovered launch into the
  §4.1 stake tiers **in parallel after fire** (never blocking the buy), runs a first-wins
  **dump-watch** the instant a fill is confirmed, executes **bundled** and **organic** exit
  policy through `vault.dump`, and computes the **RARE bundle profiler** as post-fill soft
  analytics only. All strategy/exit decisions persist through `PersistenceStore` and emit
  the required structured metrics. **After Done-when, run
  `09_post_task_verification_general.md` before starting `06`.**
- **Allowed production change:**
  - `src/degenscope_v2/trading/pons_strategy.py` (tier classifier + exit engine — new module in
    the Pons trading namespace alongside the `04` trader; align to any `trading/pons/` submodule
    layout `04` created)
  - `src/degenscope_v2/trading/pons_dump_watch.py` (Approval/Transfer subscriber → `vault.dump`)
  - `src/degenscope_v2/trading/pons_bundle_profiler.py` (post-fill soft analytics)
  - `src/degenscope_v2/pons/models.py` / `pons/enums.py` (add tier + exit value contracts to the
    pure `pons` domain package created by `02`)
  - `src/degenscope_v2/core/config.py` + `config/pons/*.yaml` (typed `pons.*` tier/exit knobs)
  - Persistence store methods for tier/exit/dump rows (reuse existing Pons tables from `03`)
  - Focused tests under `tests/`; machine-readable fixtures under
    `playground/out/pons_strategy_spike/` only
  - Discrepancy log entry in `03_discrepancy_log.md`
- **Out of scope:** editing the buy hot path (owned by `04`); any tip-auction / mempool-lead
  logic (retired — invariant 5); depth-band re-enable (V1 disabled — `V1_MIN_POOL_WETH=0`,
  `V1_MAX_POOL_WETH=max`); redeploying the vault; Blockscout verification; running the buy
  as part of the shared Bags/Solana API hot path (isolation is owned by `06`).

## 2) Objective and Business Context

The Pons lane snipes Robinhood-Chain Uniswap-V3 launches through the **already deployed**
`PonsSniperVault` at `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`. Prompt `04` already wins
the landing race (FCFS, `l1_tick` unlock gate, presigned single-nonce buy, `tip=0`,
`gas=350000`). This prompt owns everything **around** that buy: how much to stake, when to
sell, and how to detect a creator rug before it lands.

Business framing distilled from the synthesis (do not re-derive):

- **Stake sizing is risk-tiered but never a buy gate.** The synthesis §4.1 tier table
  decides *position size*, not *whether to fire*. The only pre-fire filter is the hard dev-buy
  reject already applied by the listener/trader (invariant 4). Full logo/socials tier
  classification runs **in parallel after fire** because it is too slow for the landing race.
- **Exits are creator-rug-aware.** A Pons creator dumps by first `approve`-ing an aggregator
  and/or `transfer`-ing their allocation. The winning strategy is a **first-wins dump-watch**:
  the moment either signal appears, race `vault.dump` out before the creator's sell lands.
- **Bundle profiling is analytics, not a hot-path gate.** Identifying bundled/sniped launches
  (clustered identical `tip`+`gasLimit`, first-N unique buyers) is valuable for post-mortem
  and future tier tuning, but it must **never** run on the buy path.

## 3) Investigation Findings Matrix

Treat these as **hypotheses already evidenced** by the Pons spikes. Re-open the cited live
modules before coding. If live code disagrees, stop, record a discrepancy, and replan.

| ID | Finding | Evidence (inlined spike fact) | Production implication |
| --- | --- | --- | --- |
| `PONS-STRAT-01` | Tier classification never blocks the buy | Synthesis §4.1: tiering is parallel after fire; only pre-fire filter is dev-buy hard reject | Classifier runs off the hot path; consumes fill-confirmation event |
| `PONS-STRAT-02` | Dev buy `< 0.05 WETH` is a hard reject | §4.1 hard-reject row | Listener/trader already reject; strategy must not re-admit rejected launches |
| `PONS-STRAT-03` | Stake tiers T1/T2/T3 map to fixed USD bands | §4.1 tier table (inlined below) | Tier → WETH stake conversion at current WETH/USD; caps bounded by vault `maxWethPerSnipe` |
| `PONS-STRAT-04` | Creator rug is signalled by `Approval` or `Transfer` first | Dump forensics: creator `approve(owner=creator, ANY spender)` **or** `transfer(from=creator)` precedes sell | First-wins dump-watch → `vault.dump` |
| `PONS-STRAT-05` | Approval spender filter must NOT be SwapRouter-only (BARNACLE) | Dump forensics: creators approve **aggregators**, not only the V3 `SwapRouter` | Subscribe to `Approval(owner=creator, spender=ANY)` |
| `PONS-STRAT-06` | Dump-watch must start in parallel with fill confirmation | Spike: late dump-watch loses the exit race | Arm watcher when the buy is fired/confirmed, not after tier classification |
| `PONS-STRAT-07` | Bundle profiler is soft analytics, post-fill only | RARE bundle case study: profiling after fill; first N=15 unique value>0 senders; cluster identical `tip`+`gasLimit` | Profiler never on buy hot path (invariant 2/3) |
| `PONS-STRAT-08` | Vault `dump` needs no ERC20 approve | `contracts/PonsSniperVault.sol` `dump(token,amountIn,minWethOut)` — tokens already held by vault; callback pays `token` | Sell path never sends an ERC20 `approve` tx |

## 4) Spike Reference Matrix

| Change area | Proven semantics to port (inlined — do not open External_Projects) | What to reuse from live code |
| --- | --- | --- |
| Tier table §4.1 | Hard reject `< 0.05 WETH`; T1 `≥ 0.5 WETH → $25–$30`; T2 `logo + 2+ socials + ≥ 0.1 → $15–$20`; T3 `logo + 1+ social + ≥ 0.05 → $5–$10`; else reject | Config pattern in `core/config.py`; Pons config package from `01` |
| Dump-watch | First-wins `Approval(owner=creator, ANY spender)` OR `Transfer(from=creator)` → `vault.dump` via `eth_sendRawTransactionSync` race; creator address from `TokenLaunched` | WSS log subscription pattern in `monitoring/bags_onchain_listener.py`; trader broadcast seam from `04` |
| Bundled exits | Forced TP at 15–25% graduation progress (`pairedPrincipal / 4.2 WETH`); no approve needed for `vault.dump` | Vault `dump` selector; trader tx-build seam |
| Organic exits | Trailing −12/−15% ATH stop + 2x/5x/10x ladders | Price source from listener/trader; persistence for ATH state |
| RARE bundle profiler | Post-fill only; first N=15 unique `value>0` swap senders; cluster identical `tip`+`gasLimit`; MUST NOT run on buy hot path | Off-path async task registered by `06` |

Spike rules (mandatory):

- Spikes validate/probe; `tests/` assert the final production contract after implementation.
- Machine-readable JSON only under `playground/out/pons_strategy_spike/`; forensic narrative
  belongs in the completion chat, never as markdown under `playground/out/`.
- Do not promote unspiked numeric changes; the tier bands and exit ladders above are the
  proven defaults — port them, do not invent new thresholds.

## 5) Codebase Anchors

Re-open before editing. Line numbers go stale; module and symbol names are the anchors.

**Pons modules (created by `02`–`04`, extended here)**

- `src/degenscope_v2/pons/protocol.py` + `pons/constants.py` — CREATE2 pool derivation, snipe/dump
  calldata encode, `is_locked_error` (selectors `snipe` `0x2587596a`, `dump` `0x5d2d1e88`)
- `src/degenscope_v2/trading/pons_vault_trader.py` — FCFS fire, `l1_tick` unlock, presign,
  single-nonce, `dump(...)`, `on_fill(FillResult)` fill-confirmation seam (consume; do not edit
  the buy path); signed broadcast via `PonsRpcClient.broadcast_raw_parallel` (first-ack hot path),
  `broadcast_raw_async` (fire-and-forget spam), and `race_send_raw_sync` (never PublicNode)
- `src/degenscope_v2/monitoring/pons_listener.py` — RH WSS `TokenLaunched`, creator address,
  dev-buy hard reject (`initialBuyAmount < 0.05`)
- `src/degenscope_v2/pons/models.py` / `pons/enums.py` — Pons value contracts

**Deployed vault**

- `contracts/PonsSniperVault.sol` — `dump(address token, uint256 amountIn, uint256 minWethOut)`
  `onlyOperator whenNotPaused nonReentrant`; tokens held by vault so **no ERC20 approve**;
  `Dumped(token, pool, tokenIn, wethGot)` event; `Sniped(...)` event

**Patterns to reuse (do not import from External_Projects)**

- `src/degenscope_v2/monitoring/bags_onchain_listener.py` — WSS log-subscription + topic
  filter lifecycle
- `src/degenscope_v2/trading/coordinator.py` — `dry_run` gating for durable execution
- `src/degenscope_v2/persistence/store.py` — `PersistenceStore` boundary, `transactional()`
- `src/degenscope_v2/core/config.py` + `config/config.yaml` — typed nested config
- `AGENTS.md` / `CLAUDE.md`

## 6) Scope Contract

### In scope

1. `PonsStrategyResolver` (tier classifier) that runs **after** the fire/fill event, classifies
   each launch into `HARD_REJECT` / `T1` / `T2` / `T3` / `REJECT`, converts the tier's USD band
   into a WETH stake bounded by vault `maxWethPerSnipe`, and persists the decision. It must
   **never** be awaited before the buy fires.
2. `PonsDumpWatch` — a per-launch first-wins subscriber armed **in parallel with fill
   confirmation**, watching `Approval(owner=creator, spender=ANY)` and `Transfer(from=creator)`
   and racing `vault.dump` on the first hit.
3. Exit engine: **bundled** forced take-profit at 15–25% graduation progress
   (`pairedPrincipal / 4.2 WETH`) and **organic** trailing −12/−15% ATH stop with 2x/5x/10x
   ladders, executed via `vault.dump` (no approve).
4. `PonsBundleProfiler` — post-fill soft analytics (first N=15 unique `value>0` swap senders;
   cluster identical `tip`+`gasLimit`), off the buy hot path, write-through to persistence with
   a real consumer (tier tuning / audit), never a write-only producer.
5. Typed config knobs (tier bands, exit ladders, ATH trail %, graduation constant `4.2`,
   dump-watch topics) with rollback flags; focused tests; discrepancy log; source gates.

### Out of scope / Non-goals

- Editing the buy/fire/unlock/presign path (owned by `04`).
- Re-enabling depth bands (`V1_MIN_POOL_WETH`/`V1_MAX_POOL_WETH` stay disabled).
- Any tip-auction, multi-nonce, mempool-lead, or `estimate_gas`-on-buy behavior.
- A SwapRouter sell path — sells go through `vault.dump` only.
- Blocking the buy on tier/logo/socials/`getTx`.

## 7) Behavior Contract

Every Change cites a **Pattern reference**. Implement exactly; do not widen scope.

### §4.1 Stake tier table (port verbatim)

| Outcome | Condition | Stake |
| --- | --- | --- |
| **Hard reject** | Dev buy `< 0.05 WETH` | none — launch dropped pre-fire |
| **T1** | Dev buy `≥ 0.5 WETH` | `$25–$30` |
| **T2** | Logo present **and** `2+` socials **and** dev buy `≥ 0.1 WETH` | `$15–$20` |
| **T3** | Logo present **and** `1+` social **and** dev buy `≥ 0.05 WETH` | `$5–$10` |
| **Reject** | none of the above | none |

Tier classification is **PARALLEL after fire — it never blocks the buy.**

### Change 1: `PonsStrategyResolver` tier classifier (parallel, post-fire)

- **Current:** `04` fires the buy on `l1_tick_gate` after the listener applies only the dev-buy
  hard reject. No USD-tiered stake sizing exists.
- **Required:** Implement `PonsStrategyResolver.classify(launch, fill_event)` returning a typed
  `TierDecision(tier, stake_weth, reasons)`. Apply the §4.1 table exactly. Convert the USD band
  to WETH at the configured WETH/USD reference and **clamp** to vault `maxWethPerSnipe`. The
  resolver is invoked from the post-fill async task registered in `06`, **never** on the buy
  path (invariant 4). Persist `TierDecision` via `PersistenceStore`. Logo/socials/dev-buy
  inputs come from listener metadata already captured pre-fire; the resolver must not perform
  new `getTx`/RPC gating that could stall. For **known-creator context** (optional tier
  annotation / alert enrichment only — tier table itself uses logo/socials/dev-buy only),
  call `PonsLedgerRepository.get_pons_creator_summary(creator)` off the hot path; treat cache
  miss as empty summary — **never** block classification on ledger latency (`PONS-LAT-01`).
- **Pattern reference:** typed config + decision dataclass like `trading/coordinator.py`
  decision flow; `@dataclass(frozen=True, slots=True)` value contract per `AGENTS.md`.

### Change 2: `PonsDumpWatch` first-wins creator-rug subscriber

- **Current:** No creator-rug detection exists in the Pons package.
- **Required:** For each filled launch, arm a subscriber (WSS log subscription) filtering the
  token's logs for **both** `Approval(owner=creator, spender=ANY)` **and**
  `Transfer(from=creator, ...)`. Creator address comes from the `TokenLaunched` event captured
  by the listener. On the **first** matching log (first-wins), immediately build and race a
  `vault.dump(token, amountIn=full_vault_token_balance, minWethOut)` tx via the trader's
  `eth_sendRawTransactionSync` broadcast seam. **BARNACLE rule:** the `Approval` spender filter
  must **not** be SwapRouter-only — match ANY spender (creators approve aggregators). No ERC20
  `approve` is sent by us — the vault already holds the tokens (`PONS-STRAT-08`). **Ledger writes
  (owned here, APIs from `11`):** after dump broadcast is in flight, schedule async
  `PonsLedgerRepository.mark_pons_creator_exit(...)` and patch `pons_trade_outcomes` with
  `exit_reason=dump_watch`; enqueue `PONS_CREATOR_EXIT` / `PONS_EXECUTION` via prompt `12`
  `enqueue_pons_alert(...)` only — never format/send on this coroutine.
- **Pattern reference:** WSS topic-filtered subscription lifecycle in
  `monitoring/bags_onchain_listener.py`; broadcast seam from `trading/pons_vault_trader.py` (`04`);
  `dump` selector `0x5d2d1e88` in `pons/protocol.py`.

### Change 3: Dump-watch armed in parallel with fill confirmation

- **Current:** N/A (new).
- **Required:** `PonsDumpWatch` must be armed **at the moment the buy is fired/confirmed**, not
  after tier classification or any analytics. Wire the arming call into the trader's
  fill-confirmation callback (or the `06` post-fill orchestration) such that dump-watch
  subscription setup does not wait on the resolver (`PONS-STRAT-06`, invariant 7).
- **Pattern reference:** fill-confirmation seam exposed by `trading/pons_vault_trader.py`; the
  parallel-arming orchestration lives in `06` lifecycle wiring.

### Change 4: Bundled forced take-profit

- **Current:** N/A (new).
- **Required:** Implement a bundled-exit rule that forces `vault.dump` when graduation progress
  reaches **15–25%**, where graduation progress `= pairedPrincipal / 4.2 WETH`. `4.2` is a typed
  config constant. On trigger, dump the full (or configured fraction of) vault token balance via
  `vault.dump` with a `minWethOut` slippage floor derived from current pool state. No approve.
- **Pattern reference:** exit-decision persistence like existing exit repositories; `dump`
  calldata encode in `pons/protocol.py`.

### Change 5: Organic exit — trailing stop + ladders

- **Current:** N/A (new).
- **Required:** Track ATH per position; trigger a `vault.dump` on a trailing **−12%/−15%** drop
  from ATH (configurable; default the lower/upper band per config), and support partial-sell
  **2x/5x/10x** profit ladders. Persist ATH and ladder-fill state durably so restart replay does
  not double-sell. Sells always go through `vault.dump`.
- **Pattern reference:** trailing/ladder state persistence akin to
  `persistence/gainer_exit_repository.py` / `attention_exit_repository.py`; `transactional()`
  for multi-statement ladder-fill writes.

### Change 6: `PonsBundleProfiler` (soft analytics, post-fill only)

- **Current:** N/A (new).
- **Required:** After a fill, asynchronously profile the launch: collect the **first N=15**
  unique swap senders with `value > 0`, and **cluster** transactions sharing identical
  `tip`+`gasLimit` (bundle signature). Persist via `PonsLedgerRepository.upsert_pons_first_buyers`
  (prompt `11` schema) with a real consumer (alert enrichment / audit export). The profiler must
  **never** run on the buy hot path and must never gate a buy (invariants 2, 3, 4).
- **Pattern reference:** off-path worker registration in `06`; write-through-with-consumer rule
  from `AGENTS.md` ("wire or delete dormant helpers").

### Change 7: Structured metrics, config, tests, discrepancy log

- **Required:** Emit stable structured events (`pons_tier_classified`, `pons_dump_watch_armed`,
  `pons_dump_fired`, `pons_exit_bundled`, `pons_exit_organic`, `pons_bundle_profiled`) with
  low-cardinality fields; carry through the trader's hot-path metrics (`gate_open_l2`,
  `fill_minus_gate_open_l2`, `unlock_ready_reason`, `rank`) on the fill event so exit rows can
  be correlated (invariant 9). Add typed config with rollback flags. Add focused tests. Update
  `03_discrepancy_log.md`. Run source gates.
- **Pattern reference:** `structlog` stable event names in `trading/coordinator.py` /
  `BagsOnchainListener`; AGENTS.md logging/metrics discipline + series `03_discrepancy_log.md`
  append template; Poetry gates in AGENTS.md Task completion verification gate.

## 8) Input / Output Contracts

### Inputs (logical)

- Fill-confirmation event from `trading/pons_vault_trader.py`: token address, pool, `wethIn`, tokenGot,
  hot-path metrics (`gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`, `rank`).
- Launch metadata from listener: creator address (from `TokenLaunched`), dev-buy WETH, logo
  presence, social count.
- Live pool state / price for exit triggers (via existing trader/listener RPC owner).
- Typed config: tier USD bands, WETH/USD reference, ATH trail %, ladder multipliers,
  graduation constant `4.2`, dump-watch topics.

### Outputs (logical)

- Persisted `TierDecision`, dump-watch arm/fire rows, exit rows, bundle profile rows.
- `vault.dump` transactions on rug/bundled/organic triggers (subject to `pons.trading.dry_run`).
- Structured logs/metrics; no high-cardinality token-address metric dimensions.

### External dependencies

- Deployed `PonsSniperVault` (`dump` selector `0x5d2d1e88`); RH WSS/HTTP owned by trader/listener.
- No new provider; no runtime import from `External_Projects_to_Reference/`.

## 9) Integration and Configuration Considerations

- SQLite (`PersistenceStore`) is durable authority for tier/exit/dump/profile rows; Redis (if
  used) is optional acceleration only — never the sole exit authority.
- Do not await RPC/WSS work inside `PersistenceStore.transactional()`.
- On-chain sells (`vault.dump`) respect the same `pons.trading.dry_run` flag as the buy path
  (default dry-run true / live trading off; `pons.trading.enabled` default false; enabling live
  trading is operator action wired in `06`).
- **Telegram / AlertWorker is always active** for Pons discoveries and exits — there is no feature
  flag to disable Pons Telegram alerts (owned by `06`; strategy emits minimal enqueue facts).
  **Routing uses `PONS_*` trigger families (prompt `12`) — not the Solana `TRADE_DECISION`
  formatter path.** Message field layouts, keyboards, PnL exit shapes, GMGN/Pons/DexScreener
  link rows, and honest execution feedback are owned by prompts `12`/`13` — not this prompt.
  This prompt may enqueue minimal durable facts (token, creator, tx hash, exit reason) via
  `enqueue_pons_alert(...)`; it must **not** call `format_*` or `send_message*` on the hot path
  (finding `PONS-LAT-01`).
- **Ledger writes:** dump-watch and exit engines **own** `mark_pons_creator_exit` /
  `pons_trade_outcomes` patches (async). Listener launch upserts and fill entry rows are owned by
  `03`/`04`+`06` per prompt `11` Change 9 ownership table — `05` does not implement schema.
- Multi-chain hygiene: Pons is Robinhood-Chain only (chain id `4663`); do not leak Pons
  constants into shared Solana/BSC helpers.
- Vault caps (`maxWethPerSnipe`, `maxWethPerBlock`) are the ceiling for tier stake sizing.

## 10) Implementation Rules

1. Tier classification and bundle profiling run **only after fire/fill** — never awaited before
   the buy. Dump-watch is armed **in parallel with** fill confirmation.
2. Sells go through `vault.dump` exclusively; never send an ERC20 `approve` (vault holds tokens).
3. Absolute package imports rooted at `degenscope_v2`; strict typing; `structlog` event names;
   Pydantic v2 for new config; `@dataclass(frozen=True, slots=True)` for value contracts.
4. Reuse existing WSS/persistence/config patterns; do not fork a parallel config or a second
   source of truth.
5. Follow the `AGENTS.md` task completion verification gate (traceability table + gates +
   focused tests). Forensic narrative in the completion chat; machine-readable JSON only under
   `playground/out/pons_strategy_spike/`.

### Ten hot-path invariants (verbatim — never violate)

1. Never compare `eth_blockNumber` (L2) to `unlock_arg` (L1).
2. Never `estimate_gas` on buy hot path — fixed `PONS_LANDING_BUY_GAS=350000`.
3. Never parallel multi-nonce buys — one in-flight buy until fill or deadline.
4. Never gate buy on logo/socials/`getTx` — hard reject dev buy only before fire.
5. Never tip-auction — RH FCFS; `tip=0`.
6. Never SwapRouter buy when vault env set — vault snipe/dump only.
7. Always dump-watch: `Approval`(any spender) + `Transfer`-from-creator → `vault.dump`.
8. Always presign buy before unlock wait; fire immediately on `l1_tick_gate`.
9. Always structured metrics: `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`,
   `rank`.
10. Competitive success = contested launch with `fill_minus_gate_open_l2 ≤ 2` — not quiet
    rank #1.
11. **Exit executability (CodeRabbit remediation, 2026-07-23):** Emergency exits
    (`DUMP_WATCH`, `TRAILING_STOP`, `MAX_HOLD_TIMEOUT`, bundled TP when
    `bundled_partial_fraction ≥ 1.0`) use `pons.exits.emergency_min_weth_wei` (default
    `0`) — executability beats slippage protection during rugs/crashes. Partial ladder sells
    scale `minWethOut` by `amount_in / entry_token_balance`. Failed `vault.dump` (`success=False`)
    must **not** call `mark_exited`, enqueue ledger/alerts, or cancel dump-watch lanes — release
    the exit lock and allow retry.
12. **`is_bundled` persistence:** Known organic (`False`) must persist as `0`, not SQL `NULL`,
    so Level 3 bundled TP is correctly bypassed.

## 11) Acceptance Criteria and Verification Plan

### Acceptance criteria

1. Tier classifier applies the §4.1 table exactly, clamps stake to `maxWethPerSnipe`, and runs
   only after fire/fill (proven by a test asserting the classifier is not on the buy path).
2. Dump-watch arms in parallel with fill confirmation and fires `vault.dump` on the first of
   `Approval(owner=creator, ANY spender)` or `Transfer(from=creator)` (BARNACLE: not
   SwapRouter-only).
3. Bundled forced TP triggers at 15–25% graduation (`pairedPrincipal / 4.2`); organic trailing
   −12/−15% ATH + 2x/5x/10x ladders execute via `vault.dump` with restart-safe state.
4. Bundle profiler runs post-fill only (first N=15 unique `value>0` senders; identical
   `tip`+`gasLimit` cluster) and never gates a buy.
5. No ERC20 `approve` is ever emitted by the sell path.
6. Structured metrics present; discrepancy log updated with rollback flags.

### Verification plan (run and paste output in completion chat)

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest tests/test_pons_strategy.py tests/test_pons_dump_watch.py tests/test_pons_exits.py tests/test_pons_remediation.py -q
```

- **Expected:** `mypy` — `Success: no issues found`; `black --check` — `All done!` / no
  reformat; `ruff check` — `All checks passed!`; `pytest` — all listed tests pass, exit `0`.
- Record every skipped/pre-existing failure with cause; do not call the change clean by
  omitting a gate.

## 12) Rollback and Deliverables

### Rollback

- Config flags to disable each new behavior independently: `pons.strategy.tiering_enabled`,
  `pons.dump_watch.enabled`, `pons.exits.bundled_enabled`, `pons.exits.organic_enabled`,
  `pons.bundle_profiler.enabled` (names must match implemented knobs).
- Dump-watch and exits default **on** for discovery/analytics, but live `vault.dump`
  broadcasts respect the global `pons.trading.dry_run` flag (default dry-run) so rollback of live selling is
  the same operator action as disabling live buys.

### Deliverables

1. Production code implementing Changes 1–7 (no MVP language; complete behavior).
2. Typed config + `config/pons/*.yaml` knobs with rollback flags.
3. Focused tests covering every acceptance criterion.
4. `03_discrepancy_log.md` entry for prompt `05`.
5. Completion chat: investigation confirmation, `AGENTS.md` requirement-traceability table,
   verification summary (commands + results), residual risks. Then proceed to
   `09_post_task_verification_general.md` before `06`.

**Downstream handoff (`12`/`13`):** Dump-watch and exit engine must enqueue exit/confirmation
alerts **after** dump broadcast is in flight — never await Telegram. Creator exit % capture
(`creator_exit_*` columns) is written by dump-watch when creator sells are observed; full
Telegram surfacing of prior launches and first-buyer census is owned by `11`/`12`.

## 13) Mandatory Claim Verification Gate

Before writing a single line of production code, confirm against live code:

1. Re-read this prompt's Findings Matrix and Spike Reference Matrix.
2. Open `contracts/PonsSniperVault.sol` and confirm `dump(address,uint256,uint256)` signature,
   `onlyOperator whenNotPaused nonReentrant` modifiers, `Dumped`/`Sniped` events, and that
   tokens are held by the vault (no ERC20 approve needed). Confirm `dump` selector `0x5d2d1e88`
   in `pons/protocol.py`.
3. Confirm the `on_fill(FillResult)` seam and `PonsRpcClient.broadcast_raw_parallel` /
   `broadcast_raw_async` / `race_send_raw_sync` signed-tx helpers exposed by prompt ``04`` exist
   and are callable off the buy path (`FillResult` carries `gate_open_l2`,
   `fill_minus_gate_open_l2`, `unlock_ready_reason`, `rank` / `our_rank_1based`, `contested`).
4. Confirm the listener (`03`) captures creator address from `TokenLaunched`, dev-buy WETH,
   logo presence, and social count.
5. Confirm the WSS log-subscription pattern in `monitoring/bags_onchain_listener.py` and the
   `PersistenceStore` / `transactional()` boundary in `persistence/store.py`.
6. Confirm vault caps `maxWethPerSnipe` / `maxWethPerBlock` are readable for stake clamping.
7. Flag any discrepancy, stale claim, or missing seam in `03_discrepancy_log.md` **before**
   implementing. Do not invent helpers, selectors, config keys, or event topics not justified
   by live code or the inlined spike facts. If a Pattern reference target does not exist or
   behaves differently, stop that slice, record it, and choose the nearest proven seam.

Every statement here is verifiable against the current repository and `contracts/PonsSniperVault.sol`.
Treat unverified assumptions as blockers, not implementation licenses.
