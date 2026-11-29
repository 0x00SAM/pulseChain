# TASK TITLE: Pons FCFS Vault Trader — Unlock Domain, Presign, l1_tick Gate, Single-Nonce Edge-Async Fire

> **Executor weakness header (read first).** You are a context-free executor with **zero**
> prior knowledge of the Pons lane beyond this file. **This prompt is binding.** Do **not**
> open `External_Projects_to_Reference/` — every spike fact, selector, address, threshold,
> and algorithm you need is inlined below. **Fail closed:** if any Codebase Anchor, config
> key, selector, or contract detail does not match live code, stop that slice, append a
> dated entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`, and choose
> the nearest proven seam instead of inventing one. No MVP, "placeholder until capable",
> "stub for future", or "defer to later prompt" language on the hot path — wire the
> **complete** FCFS pipeline. Follow `AGENTS.md` for Python style (Python 3.12, 88-col
> Black, strict mypy, absolute `degenscope_v2.*` imports, `structlog`, `SecretStr` secrets,
> one lifecycle owner per HTTP client, `PersistenceStore` as the SQLite boundary).

> **HARD RULE (verbatim, do not paraphrase).**
> Do **not** write ill-informed documentation or placeholder code that wrongly signals a
> **capability blocker** when the finding is only an **arbitrary measurement gap** (missing
> log fields, incomplete account census, thin live sample, absent raw payload dump, etc.).
> **Everything needed to build a production-grade Pons lane is already evidenced** in
> synthesis, spikes, spike JSON, deployed vault, and DegenScope patterns. Port **proven
> spike semantics**; do not re-litigate spike conclusions.

## 1) Task Metadata

- **Repository:** DegenScope-V2-Production
- **Prompt id:** `pons_degenscope_port_04`
- **Task Type:** `implementation` (this is the **most important prompt in the pack** — the
  FCFS landing race. Every constant, timing budget, and broadcast semantic below is already
  proven by C8E2 forensics, the V8 verdict, spike JSON, and the deployed vault. Port them;
  do not re-derive.)
- **Priority:** P0 (the buy hot path; the pack's competitive core)
- **Depends on:** `pons_degenscope_port_02` (protocol encode: `encode_snipe`/`encode_dump`,
  `is_locked_error`, constants) and `pons_degenscope_port_09` (post-task verification harness)
- **Parallel track:** runs **in parallel with `03_listener.md`**. The listener discovers,
  rejects `< 0.05 ETH`, persists, and emits `TokenLaunched` events; this trader **consumes**
  those events and executes the FCFS buy. Neither edits the other's files.
- **Consumed by:** `pons_degenscope_port_05` (strategy/dump-watch/exits) consumes this
  trader's **fill-confirmation seam** and its `eth_sendRawTransactionSync` broadcast helper;
  do not implement dump-watch or tiering here.
- **Finding coverage:** `PONS-FCFS-01`, `PONS-C8E2-01`, `PONS-UNLOCK-01`, `PONS-BROADCAST-01`,
  `PONS-NONCE-01`.
- **Owner Intent / Done-when:**
  - New `src/degenscope_v2/trading/pons_vault_trader.py` with a `PonsVaultTrader` class that,
    on a listener launch event: computes `unlock_arg`, **presigns** the `snipe` tx **before**
    the unlock wait, waits the `l1_tick` gate, then fires a **single-nonce** dual-raw-async +
    `eth_sendRawTransactionSync`-race buy the instant the gate opens.
  - `dry_run` defaults **true** (simulate, persist `TradeTaken` with `simulated_signature`,
    never broadcast); live buys require `pons.trading.enabled=True` **and** `dry_run=False`.
  - Mandatory structured metrics on every fill: `unlock_ready_reason`, `gate_open_l2`,
    `fill_minus_gate_open_l2`, `our_rank_1based`/`rank`.
  - Exposes `dump(...)` for the strategy engine (`05`) and a fill-confirmation callback seam;
    does **not** own dump-watch/tiering/exits.
  - `poetry run mypy src/`, `poetry run black src/ --check`, `poetry run ruff check src/`, and
    the trader pytest all exit `0`.
- **Allowed production change:**
  - `src/degenscope_v2/trading/pons_vault_trader.py` (new)
  - Small typed helpers under `degenscope_v2/pons/` or `degenscope_v2/trading/` **only** if an
    FCFS primitive (FeeCache, LocalNonce, l1_tick waiter) has no existing home (verify first)
  - Minimal `PersistenceStore` method additions **only if** an existing audit-row seam cannot
    represent a Pons buy/fill (verify first; log any addition)
  - Focused tests under `tests/`
  - Append an entry to `Resources/prompts/pons_degenscope_port/03_discrepancy_log.md`
- **Out of scope:** protocol math/selectors/CREATE2 (prompt `02`); WSS discovery/persist/reject
  (prompt `03`); tier classification, dump-watch subscriber, exit ladders (prompt `05`);
  process isolation / lifecycle wiring (prompt `06`); vault redeploy; any tip-auction or
  mempool-lead path (retired — see invariants).

## 2) Objective and Business Context

The Pons lane snipes Robinhood-Chain (chain_id `4663`) Uniswap-V3 launches through the
**already deployed** `PonsSniperVault` at `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`. Winning
is a **first-come-first-served landing race**: the vault refuses a snipe until an unlock gate
opens, and whoever lands the first valid `snipe` tx in the earliest post-unlock block wins.
There is **no tip auction** — a higher priority fee does **not** reorder transactions
(invariant 5). The only levers are (a) detecting the gate opening at the earliest instant and
(b) having a **presigned** tx already in flight to multiple providers the moment it opens.

The C8E2 incident (§4.6) is ground truth: our V7 misconfigured runner lost by **+20 L2 blocks**
while the winner landed at **+5** (`+4` gate-detection error, `+13` post-ready latency from a
`BUY_SYNC_ONLY=True` misconfig). The V8 verdict is settled: use `l1_tick` unlock mode, keep
`software_gain_blocks_on_chain = 0`, and define success as `fill_minus_gate_open_l2 ≤ 2` on a
**contested** launch — a quiet rank #1 is **not** competitive proof. This module is the buy hot
path only: presign before waiting, never `estimate_gas`, never more than one nonce in flight,
never block the fire on enrichment (`getTransaction`, CREATE2 verify, logo/socials all run
parallel and never gate the fire).

## 3) Investigation Findings Matrix

Treat as **already evidenced**. Re-open the cited live modules and the deployed vault before
coding. If live code disagrees, stop, record a discrepancy, and replan.

| ID | Finding | Evidence (inlined spike fact) | Production implication |
| --- | --- | --- | --- |
| `PONS-FCFS-01` | Robinhood Chain is FCFS; `tip` does not reorder txs; the earliest valid post-unlock tx wins | FCFS synthesis; C8E2 forensics | `tip = 0`; win by gate-detection + presign + multi-provider broadcast, never by fee |
| `PONS-UNLOCK-01` | Vault gate uses `block.number` (L1 scale ~25.5M); offchain unlock is detected via `l1BlockNumber` (L1). `eth_blockNumber` is L2 scale (~16.8M) and must never be compared to `unlock_arg` | unlock-domain synthesis; C8E2 winner `unlock=25591932` (U−2) | Poll `l1BlockNumber`; fire when `l1BlockNumber > unlock_arg`; prod `unlock_mode=l1_tick` skips `eth_call` on the hot path |
| `PONS-C8E2-01` | `snipe` selector `0x2587596a`; `dump` selector `0x5d2d1e88`; Locked error selector `0x0f2e5b6c`; `unlock_arg = restrictionsEndBlock - VAULT_UNLOCK_OFFSET(=2)` | vault ABI + C8E2 forensics (prompt `02` constants) | Encode against these selectors; recognize/branch on the Locked error |
| `PONS-BROADCAST-01` | Prod broadcast providers `alchemy,chainstack` (never PublicNode for signed txs); `edge_async=1` dual raw async + `eth_sendRawTransactionSync` race; `BUY_SYNC_ONLY` must be `0` | broadcast synthesis; C8E2 `sync_only=True` cost +13 blocks | Dual async broadcast + Sync race, provider-specific Sync arg quirks, 20ms receipt-poll fallback |
| `PONS-NONCE-01` | One in-flight buy per launch until fill or deadline; parallel multi-nonce buys caused double fills (`0x1a19`, `0x2c4B`) | double-fill incident | `LocalNonce` single in-flight; on revert fire the **next** nonce; on success stop |

Measurement gaps (thin sample, missing raw dumps, incomplete competitor census) do **not**
downgrade any finding to `unknown` — the HARD RULE applies.

## 4) Spike Reference Matrix (inlined facts — do not treat as path-only)

| Area | Proven fact to port (config key) | Consumer / check |
| --- | --- | --- |
| Vault / selectors | vault `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`; snipe `0x2587596a`; dump `0x5d2d1e88` (no ERC20 approve); Locked `0x0f2e5b6c` | prompt `02` encoders + `is_locked_error`; assert prefixes |
| Unlock | offset `2` (`unlock_offset`); prod mode `l1_tick` (`unlock_mode`) skips `eth_call`; poll `0.02`/armed `0.005` (`unlock_armed_poll_s`) | `effective_vault_unlock_arg` + l1_tick wait |
| Gas / fee | fixed `BUY_GAS=350000` (`depth.buy_gas`), **never** `estimate_gas`; `tip=0` (`depth.tip`); `maxFee ≈ 2 × baseFee` | FeeCache / presign |
| Broadcast | providers `alchemy,chainstack` (`rpc.broadcast_providers`) — never PublicNode; `edge_async=1`; `sync_only=0` MUST hold (C8E2 True → +13 blocks); Alchemy Sync 1-arg, Chainstack hex timeout; 20ms poll fallback | dual raw async + Sync race |
| Nonce / edge | one in-flight; next-nonce-on-revert; `edge_max_attempts=2` Locked retry; `mempool_lead=0` (V6 retired, 94-block lag) | `LocalNonce` fire pipeline |
| Depth args | `min_pool_weth=0`, `max_pool_weth=2**256-1`, `max_weth_per_snipe=max_weth_per_block=180000000000000` | `snipe` calldata (from `pons.depth`) |
| Reject / success | dev buy `< 0.05 ETH` rejected by `03` (trader may re-assert); success = contested + `fill_minus_gate_open_l2 ≤ 2` AND `rank ≤ 2` | pre-fire guard + metrics gate |

These are settled. A new spike is warranted only if a live provider behavior contradicts an
inlined quirk — stop and log a discrepancy; never silently change the broadcast contract.

## 4.5) Full FCFS algorithm — INLINE these semantics completely (port, do not re-derive)

### Unlock argument (L1 domain)

```python
def effective_vault_unlock_arg(event_restrictions_end_block: int) -> int:
    """unlock_arg is the L1-scale gate value the vault compares block.number against."""
    offset = max(0, VAULT_UNLOCK_OFFSET)  # default 2, from pons.vault.unlock_offset
    if event_restrictions_end_block <= offset:
        return 0
    return event_restrictions_end_block - offset
```

- Vault on-chain gate: fires when `block.number > unlock_arg` (block.number is **L1 scale**).
- Offchain `l1_tick`: fire when `l1BlockNumber > unlock_arg`. **Never** compare `unlock_arg` to
  `eth_blockNumber` (L2 scale) — that is invariant 1.

### build_vault_snipe / build_vault_dump (encode via prompt `02`; do not re-encode ad hoc)

- `snipe(token, wethIn, minTokenOut, unlock_arg, minPoolWeth=0, maxPoolWeth=2**256-1)` selector
  `0x2587596a`, `to = 0x738A0F600df4A767F9DC92e83EC1b13c409a3648`. `wethIn`/`minTokenOut` come
  from the strategy stake (default depth envelope until `05` sizes it); `minPoolWeth`/
  `maxPoolWeth` are the disabled V1 depth band (`0` / `2**256-1`).
- `dump(token, amountIn, minWethOut)` selector `0x5d2d1e88`; **no ERC20 approve** (vault holds
  the tokens). Exposed for `05`; this prompt wires only the encode + broadcast seam.

### l1_tick wait (`_wait_vault_unlocked_l1_tick`)

- Poll `_l1_head_block(w3)` → `(l1, l2)`; while `last_l1 < unlock_arg` sleep
  `VAULT_UNLOCK_POLL_S = 0.02`; at `last_l1 >= unlock_arg` set `armed = True` and sleep
  `ARMED_POLL_S = 0.005`; when `last_l1 > unlock_arg` return `ready=True,
  reason="l1_tick_gate", gate_open_l2_block=last_l2` plus `wait_ms`/`polls`/`armed_polls`.
- Prod `PONS_VAULT_UNLOCK_MODE=l1_tick` (`pons.vault.unlock_mode`) **skips the `eth_call`
  unlock probe on the hot path** — the `l1_tick` gate is the single source of truth.
- Locked error `0x0f2e5b6c`; `VAULT_EDGE_MAX_ATTEMPTS=2` allows an early-by-one-block retry.

### FeeCache / gas

- Fixed `BUY_GAS = 350000` — **never** `estimate_gas` on the buy hot path. `tip = 0` (FCFS).
  `maxFeePerGas ≈ 2 × baseFee` from a cached baseFee (FeeCache) refreshed off the hot path.

### LocalNonce — single in-flight

- Exactly **one** in-flight buy per launch until fill or deadline. On revert: fire the **next**
  nonce immediately. On success: stop. **NEVER** parallel multi-nonce buys — that caused double
  fills (`0x1a19`, `0x2c4B`).

### Broadcast

- `ROBINHOOD_BROADCAST_PROVIDERS = alchemy,chainstack` (`pons.rpc.broadcast_providers`) —
  **never PublicNode for signed txs**. `edge_async = 1`: spam-ack raw dual broadcast
  (`eth_sendRawTransaction` to both, non-blocking) **plus** race `eth_sendRawTransactionSync`.
- `BUY_SYNC_ONLY` must be `0` (`pons.vault.landing_buy_sync_only`; C8E2 True cost +13 blocks).
  Alchemy Sync: **1-arg only** (timeout arg rejected). Chainstack Sync: **hex timeout** arg.
  Fallback: if Sync does not return, poll the receipt every **20 ms**.

### Fire sequence (locked)

1. Receive `TokenLaunched` from the listener (`03`): `token`, `creator`, `pool`,
   `initialBuyAmount`, `restrictionsEndBlock`.
2. Hard reject `initialBuyAmount < 0.05` ETH (already done by `03`; trader **may re-assert** as
   a fail-closed guard).
3. Compute `unlock_arg = effective_vault_unlock_arg(restrictionsEndBlock)`.
4. **Encode + PRESIGN** the `snipe` tx **before** the unlock wait (FeeCache `tip=0`, `gas=350000`).
5. Wait `l1_tick` until `unlock_ready_reason == "l1_tick_gate"`.
6. Fire **immediately**: dual raw async + Sync race; **single nonce**.
7. On fill: record metrics (`gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`,
   `rank`); notify the fill seam so `05` starts dump-watch. The trader exposes `dump()` but does
   **not** own dump-watch.
8. Parallel tasks that **NEVER** block the fire: `getTransaction`, CREATE2 verify, logo/socials.

### dry_run

- Mirror `TradingCoordinator`: when `dry_run` is true, **simulate** the buy/sell, persist a
  `TradeTaken` row with signature `simulated_signature`, and **never** broadcast. `dry_run`
  defaults **true**; a live buy requires `pons.trading.enabled=True` **and** `dry_run=False`.

### Metrics (mandatory structured fields on every fill)

- `unlock_ready_reason` (must be `l1_tick_gate` when `unlock_mode == l1_tick`); `gate_open_l2`
  (L2 block at gate open); `fill_minus_gate_open_l2` (fill L2 − `gate_open_l2`);
  `our_rank_1based`/`rank` (landing rank in the fill block).
- **Contested success** = `fill_minus_gate_open_l2 ≤ 2` AND `rank ≤ 2`. A quiet rank #1 (no
  competitors) is **NOT** competitive proof — record `contested=False`.

## 4.6) C8E2 evidence to inline (verbatim forensic anchor)

- Token `0xC8E2634A2f6268764223d7BEf78574f72Ce2c22c`. Winner buy at **+5 L2** block `16866620`
  via competitor vault `0xc46Da8c6F27328eAAE18052B196396266Ec1Ae64`, operator
  `0x37B3ccE810d956BA82Dbd5080875bD83881536C1`. Our V7 misconfig landed at **+20** at `16866635`.
- Gate theoretical `~16866618`; `l1_tick` and `eth_call` unlock detection align to the **same
  L2 block**. Loss decomposition: gate detection `+4` blocks; post-ready `+13` blocks from
  Sync-first + RTT under `BUY_SYNC_ONLY=True`.
- **V8 verdict:** recommend `l1_tick`; `software_gain_blocks_on_chain = 0` (do not fabricate a
  lead); success = `fill_minus_gate_open_l2 ≤ 2`. `MEMPOOL_LEAD` must be `0` — the V6
  mempool-lead path is **retired** (unicorn 94-block lag); never fire before the gate opens.

## 5) Codebase Anchors

Re-open before editing; module/symbol names are the anchors.

- `src/degenscope_v2/pons/protocol.py` (prompt `02`) — `encode_snipe`, `encode_dump`,
  `is_locked_error`, `SNIPE_SELECTOR`/`DUMP_SELECTOR`/`LOCKED_ERROR_SELECTOR`, and the vault
  address constant. **Reuse** these; do not re-encode calldata here.
- `monitoring/pons_listener.py` (prompt `03`) — emits **`PonsLaunchNotification`** via required
  injectable `on_launch` (wired in prompt ``06``). Trader entry:
  `handle_launch(notification: PonsLaunchNotification)` — fields include `event` (`LaunchedTokenEvent`:
  `token`, `creator`, `pool`, `initial_buy_amount`, `restrictions_end_block` verbatim L1),
  `lane_id`, `endpoint_host`, `source_received_at`, `tx_hash`, `log_index`. Discovery durable
  row: `append_event(event_type="pons_token_launched")` (not Solana `upsert_token_discovered`).
  Dedupe claim is retained after successful persist even if `on_launch` fails — replay/recovery
  from durable `pons_token_launched` rows is owned by ``04``/``06``, not a second listener emit.
- `src/degenscope_v2/trading/coordinator.py` — the `dry_run` gating + `TradeTaken` durable audit
  pattern to mirror (simulate → persist `simulated_signature` → never broadcast).
- `src/degenscope_v2/core/config.py` — `EffectiveConfig.pons` (prompt `01`): `pons.vault.*`
  (`unlock_offset`, `unlock_mode`, `mempool_lead`, `unlock_armed_poll_s`, `edge_max_attempts`,
  `landing_buy_edge_async`, `landing_buy_sync_only`, `sniper_vault_address`), `pons.depth.*`
  (`buy_gas`, `tip`, `max_weth_per_snipe`, `min_pool_weth`, `max_pool_weth`), `pons.trading.*`
  (`enabled`, `dry_run`, `trading_private_key: SecretStr`), `pons.rpc.*` (`broadcast_providers`,
  rotation pools, legacy HTTP/WSS overrides, chainstack basic-auth `SecretStr`).
- `src/degenscope_v2/pons/rpc_client.py` — `PonsRpcClient` with Alchemy/Chainstack round-robin
  on HTTP 429 (pattern: `monitoring/rpc_client.py` `SolanaRPCClient`). Prompt `04` uses this for
  **read/receipt** JSON-RPC and non-broadcast calls; signed-tx broadcast follows spike
  **parallel race** semantics (`broadcast_parallel` / `race_send_sync` in
  `spike_pons_tx_landing.py`), not sequential rotation alone. Never PublicNode for signed txs.
  **JSON-RPC contract (spike `_rpc()` parity, locked):** treat `"error" in body` as failure;
  treat `"result" in body` as success even when the value is JSON `null` (pending receipt polls);
  never use `result is not None` as the rotation success signal. Log non-dict `error` payloads
  safely (`error_type=non_dict`). Vault unlock `eth_call` Locked probes use web3 `.call()` +
  `is_locked_error` — do not route Locked detection through blind provider rotation.
- `src/degenscope_v2/persistence/store.py` + `persistence/models.py` — `PersistenceStore`,
  `TradeTaken`/audit-row seam, `transactional()`. Reuse; add a method only if a Pons buy/fill
  row cannot be represented (log it).
- An existing web3/`httpx.AsyncClient` owner pattern (Bags/Solana RPC client) — one
  lifecycle-owned client, injected/reused, awaited close on `stop()`; never per fire/retry.
- `AGENTS.md` / `CLAUDE.md` — typing, resource-session ownership, SQLite boundary, structlog,
  safety defaults (trading disabled unless explicitly enabled).

> **Module-path lock (do not re-open):** Implement at
> `src/degenscope_v2/trading/pons_vault_trader.py`. Expose a stable public surface that prompt
> `05` consumes (fill-confirmation seam + `dump()` + broadcast helper). The series discrepancy
> log entry **2026-07-23 — Locked Pons module layout** is authoritative; do not place the trader
> under `pons/vault_trader.py`.

## 6) Scope Contract

### In scope

1. `PonsVaultTrader` with `start()`/`stop()` owning HTTP/web3 clients + FeeCache + LocalNonce,
   and a `handle_launch(notification: PonsLaunchNotification)` entry running the §4.5 fire sequence.
2. `effective_vault_unlock_arg` + strict L1/L2 domain separation.
3. Presign the `snipe` tx **before** the unlock wait (`tip=0`, `gas=350000`, no `estimate_gas`).
4. `_wait_vault_unlocked_l1_tick` gate waiter (exact poll cadence + armed state).
5. `LocalNonce` single-in-flight `edge_async` fire pipeline (dual raw async + Sync race,
   next-nonce-on-revert, stop-on-success, early-by-one-block Locked retry `edge_max_attempts=2`).
6. Provider-quirk Sync branches (Alchemy 1-arg, Chainstack hex timeout) + 20ms fallback;
   providers restricted to `alchemy,chainstack`.
7. Fill metrics + `dry_run` simulate-and-persist + `PersistenceStore` audit rows.
8. A `dump(token, amount_in, min_weth_out)` method + a fill-confirmation callback seam for `05`
   (no dump-watch/tiering here).

### Out of scope / non-goals

- Calldata encoding/CREATE2 (`02`); WSS discovery/persist/reject (`03`); dump-watch, tier
  classifier, exit ladders (`05`); process isolation (`06`).
- Any tip-auction, mempool-lead (`>0`), multi-nonce parallel buys, or `estimate_gas` on the buy
  path; broadcasting signed txs via PublicNode; blocking the fire on `getTransaction`/CREATE2/
  logo/socials.

## 7) Behavior Contract

Each Change cites a **Pattern reference** and inlines the **spike facts** it depends on.
Implement exactly; do not widen scope.

### Change 1: Module skeleton + lifecycle (start/stop, HTTP client ownership)

- **Current:** none.
- **Required:** `PonsVaultTrader.__init__(self, config: EffectiveConfig, store: PersistenceStore,
  rpc_client, *, on_fill: Callable[[FillResult], Awaitable[None]] | None = None)`. `start()`
  constructs/owns the FeeCache and LocalNonce, resolves broadcast providers from
  `pons.rpc.broadcast_providers`, and registers the HTTP/web3 client(s) with the lifecycle
  manager. `stop()` awaits close of every owned client and cancels in-flight fires, preserving
  `asyncio.CancelledError`. `handle_launch(notification: PonsLaunchNotification)` is the per-launch
  entry running §4.5 (unwrap `notification.event` for decoded log fields; apply unlock offset here only).
- **Spike facts inlined:** providers `alchemy,chainstack`; one lifecycle-owned client (no
  per-fire client); `dry_run` default true; live buy requires `enabled=True` and `dry_run=False`.
- **Pattern reference:** existing RPC-client lifecycle owner (Bags/Solana) + `TradingCoordinator`
  `dry_run` gating; `AGENTS.md` resource-session ownership.
- **Risk:** a per-fire/retry client adds RTT and loses the race; fail closed if `enabled=True`
  with an empty signing key (re-assert `01`'s validation rather than broadcast keyless).

### Change 2: Unlock arg + L1/L2 domain separation

- **Current:** none.
- **Required:** implement `effective_vault_unlock_arg` (§4.5) and a `_l1_head_block(w3) ->
  tuple[int, int]` returning `(l1BlockNumber, eth_blockNumber)`. All gate comparisons use the
  **L1** value. Never compare `unlock_arg` to `eth_blockNumber`. The listener passes
  `restrictions_end_block` **verbatim** (L1 scale); the trader applies the offset.
- **Spike facts inlined:** `VAULT_UNLOCK_OFFSET=2`; C8E2 winner `unlock=25591932` (U−2);
  `block.number`/`restrictionsEndBlock` L1 ~25.5M, `eth_blockNumber` L2 ~16.8M.
- **Pattern reference:** prompt `01` `PonsVaultConfig.unlock_mode` docstring; `PONS-UNLOCK-01`.
- **Risk:** mixing scales fires the gate ~8.7M blocks early or never — the single most dangerous
  bug; test the offset math and that no path compares `unlock_arg` to an L2 block.

### Change 3: `build_vault_snipe` / `dump` encode (via prompt `02`)

- **Current:** none.
- **Required:** build the `snipe` calldata through prompt `02`'s `encode_snipe(token, weth_in,
  min_token_out, unlock_arg, min_pool_weth=0, max_pool_weth=2**256-1)` and assert the 4-byte
  prefix `== 0x2587596a`. Expose `dump(...)` building calldata via `encode_dump(token,
  amount_in, min_weth_out)` (prefix `== 0x5d2d1e88`); **no ERC20 approve** tx. `to` is the vault
  address for both.
- **Spike facts inlined:** vault `0x738A0F600df4A767F9DC92e83EC1b13c409a3648`; snipe
  `0x2587596a`; dump `0x5d2d1e88`; depth args `0` / `2**256-1`; caps `180000000000000`.
- **Pattern reference:** prompt `02` encoders; `PONS-C8E2-01`.
- **Risk:** re-encoding locally risks selector drift; a wrong `to`/selector is silent
  capital loss — reuse `02` and assert prefixes in tests.

### Change 4: FeeCache + presign (before the unlock wait)

- **Current:** none.
- **Required:** `FeeCache` caches `baseFee` off the hot path and yields `maxFeePerGas ≈ 2 ×
  baseFee` with `maxPriorityFeePerGas = 0`. **Presign** the full EIP-1559 `snipe` tx (chainId
  `4663`, `gas=350000`, `tip=0`, nonce from `LocalNonce`, cached fees) **before** entering the
  unlock wait, so the signed raw bytes are ready to broadcast the instant the gate opens.
  **Never** call `estimate_gas` on the buy path.
- **Spike facts inlined:** `BUY_GAS=350000`; `tip=0`; `maxFee ≈ 2 × baseFee`; presign is
  step 4 (before step 5 wait).
- **Pattern reference:** existing EIP-1559 tx build/sign seam; `PONS-FCFS-01`.
- **Risk:** signing after the gate opens burns the edge; a grep guard must show **no**
  `estimate_gas` on the buy path.

### Change 5: `l1_tick` wait loop

- **Current:** none.
- **Required:** `_wait_vault_unlocked_l1_tick(unlock_arg) -> UnlockReady` implementing §4.5:
  poll `_l1_head_block`, sleep `VAULT_UNLOCK_POLL_S=0.02` while below, arm at `>= unlock_arg`
  with `ARMED_POLL_S=0.005`, and return `ready=True, reason="l1_tick_gate",
  gate_open_l2_block=last_l2, wait_ms, polls, armed_polls` when `last_l1 > unlock_arg`. When
  `unlock_mode == "l1_tick"` (prod), **skip** any `eth_call` unlock probe on the hot path.
  `mempool_lead` must be `0` — never return ready before the gate.
- **Spike facts inlined:** poll `0.02`/armed `0.005`; `reason=l1_tick_gate`; prod skips
  `eth_call`; `MEMPOOL_LEAD=0` (V6 retired, 94-block lag).
- **Pattern reference:** `pons.vault.unlock_armed_poll_s`/`unlock_mode` (prompt `01`);
  `PONS-UNLOCK-01`.
- **Code block:**

```python
async def _wait_vault_unlocked_l1_tick(self, unlock_arg: int) -> UnlockReady:
    armed = False
    polls = armed_polls = 0
    start = time.monotonic()
    while True:
        last_l1, last_l2 = await self._l1_head_block()
        polls += 1
        if last_l1 > unlock_arg:
            return UnlockReady(
                ready=True,
                reason="l1_tick_gate",
                gate_open_l2_block=last_l2,
                wait_ms=(time.monotonic() - start) * 1000.0,
                polls=polls,
                armed_polls=armed_polls,
            )
        if last_l1 >= unlock_arg:
            armed = True
        if armed:
            armed_polls += 1
            await asyncio.sleep(ARMED_POLL_S)      # 0.005
        else:
            await asyncio.sleep(VAULT_UNLOCK_POLL_S)  # 0.02
```

- **Risk:** an `eth_call` on the hot path in `l1_tick` mode reintroduces the C8E2 gate-detection
  loss; a non-zero `mempool_lead` fires early → Locked revert storms.

### Change 6: `LocalNonce` + FCFS fire pipeline (`edge_async`)

- **Current:** none.
- **Required:** on gate-ready, fire a **single** presigned tx via `edge_async`: spam-ack raw
  dual broadcast (`eth_sendRawTransaction` to both providers, non-blocking) **and** race
  `eth_sendRawTransactionSync`. Exactly **one** nonce in flight. On revert, immediately
  build+sign+fire the **next** nonce (reusing cached fees). On success, stop. **Never** parallel
  multi-nonce buys.
- **Spike facts inlined:** `edge_async=1`; single in-flight; next-nonce-on-revert;
  stop-on-success; double-fill incidents `0x1a19`, `0x2c4B`; `BUY_SYNC_ONLY=0`.
- **Pattern reference:** `LocalNonce` single-in-flight; broadcast seam consumed by `05`;
  `PONS-NONCE-01`.
- **Risk:** parallel nonces double-fill (real incident) → wasted capital + tangled exits; test
  one in-flight buy and that a revert advances exactly one nonce.

### Change 7: Sync race provider quirks + Locked retry

- **Current:** none.
- **Required:** `eth_sendRawTransactionSync` branches per provider: **Alchemy** accepts **1 arg
  only** (a timeout arg is rejected); **Chainstack** accepts a **hex timeout** arg. Restrict
  signed-tx broadcast to `alchemy,chainstack` (never PublicNode). If Sync does not return, fall
  back to a **20ms** receipt poll. If the first fire reverts **Locked** `0x0f2e5b6c` (via
  `is_locked_error`) because we were early by one block, retry up to `VAULT_EDGE_MAX_ATTEMPTS=2`.
- **Spike facts inlined:** Alchemy 1-arg; Chainstack hex timeout; 20ms fallback; Locked
  `0x0f2e5b6c`; `edge_max_attempts=2`; `sync_only=0` (C8E2 True cost +13 blocks).
- **Pattern reference:** `pons.rpc.broadcast_providers` (prompt `01`); prompt `02`
  `is_locked_error`; `PONS-BROADCAST-01`.
- **Risk:** a wrong Sync arg to Alchemy silently fails the fastest path; treating Locked as
  terminal drops a winnable early-by-one launch; keep `landing_buy_sync_only` false by default.

### Change 8: Metrics + `dry_run` + `PersistenceStore` audit rows

- **Current:** none.
- **Required:** on every fill emit a structured event with `unlock_ready_reason` (must be
  `l1_tick_gate` in `l1_tick` mode), `gate_open_l2`, `fill_minus_gate_open_l2`,
  `our_rank_1based`/`rank`, `contested`. Persist a `TradeTaken`/Pons-buy audit row via
  `PersistenceStore` (`transactional()` for multi-statement writes). When `dry_run` is true
  (default), **simulate** the fire and persist with signature `simulated_signature` — **never**
  broadcast. Invoke `on_fill` so `05` can arm dump-watch. Enrichment (`getTransaction`, CREATE2
  verify, logo/socials) runs as parallel tasks that **never** block the fire, joined only after
  the fire path returns.
- **Spike facts inlined:** contested success = `fill_minus_gate_open_l2 ≤ 2` AND `rank ≤ 2`;
  quiet #1 is not proof; `simulated_signature` on dry_run; parallel enrichment never blocks.
- **Pattern reference:** `TradingCoordinator` `dry_run`/`TradeTaken` persistence; `AGENTS.md`
  low-cardinality metrics; `PersistenceStore` boundary.
- **Risk:** address-level metric dimensions explode cardinality; a write-only fill event breaks
  the `05` handoff — ensure `on_fill` has a live consumer (`05` dump-watch / alert lane).

## 8) Input / Output Contracts

- **Inputs:** listener launch event (`token`, `creator`, `pool`, `initial_buy_amount`,
  `restrictions_end_block` L1 scale, `source_received_at`, delivering endpoint); `pons.*`
  config (vault/depth/trading/rpc); the lifecycle-owned RPC client(s); the operator signing key
  (`SecretStr`, `get_secret_value()` only at the narrow sign site).
- **Outputs:** a broadcast (or simulated) `snipe` tx; a persisted buy/fill audit row; a
  structured fill metric event; an `on_fill(FillResult)` callback for `05`; an exposed
  `dump(...)` for `05`.
- **Failure modes (fail closed):** empty signing key while `enabled=True` → raise (never
  broadcast keyless); Locked revert → bounded retry then explicit failure (not a reported
  success); Sync error → try the other provider + 20ms fallback then log an explicit miss;
  persistence contention → `PersistenceStore` centralized retry then propagate. Never report a
  fill that did not persist; `unknown`/`stale`/`failed` are distinct — never coerce a non-fill
  into a "filled" row.
- **Latency:** carry `source_received_at` so discovery→fill is measured separately from
  gate-open→fill (`AGENTS.md` latency discipline).

## 9) Implementation Rules

1. Absolute `degenscope_v2.*` imports; Python 3.12 typing (`X | Y`, built-in generics);
   `@dataclass(frozen=True, slots=True)` for `UnlockReady`/`FillResult`; no `Any` leakage.
2. One lifecycle owner per HTTP/web3 client; awaited close on `stop()`; preserve
   `CancelledError`; never a client per fire/retry.
3. Reuse prompt `02` encoders/`is_locked_error` and `pons.*` config (prompt `01`); do not
   re-encode calldata or scatter magic numbers.
4. `PersistenceStore` is the only SQLite boundary; `transactional()` for multi-statement writes;
   no ad-hoc `aiosqlite`. Secrets as `SecretStr`; `get_secret_value()` only at the sign site.
5. `structlog.get_logger(__name__)`; stable event names (`pons_buy_presigned`, `pons_unlock_ready`,
   `pons_buy_fired`, `pons_buy_filled`, `pons_buy_locked_retry`, `pons_buy_reverted`);
   low-cardinality fields; no address-level aggregate dimensions.
6. Follow the `AGENTS.md` task-completion verification gate (traceability + gates + tests).

### Ten hot-path invariants (verbatim — never violate)

1. Never compare `eth_blockNumber` (L2) to `unlock_arg` (L1).
2. Never `estimate_gas` on buy hot path — fixed `PONS_LANDING_BUY_GAS=350000`.
3. Never parallel multi-nonce buys — one in-flight buy until fill or deadline.
4. Never gate buy on logo/socials/`getTx` — hard reject dev buy only before fire.
5. Never tip-auction — RH FCFS; `tip=0`.
6. Never SwapRouter buy when vault env set — vault snipe/dump only.
7. Always dump-watch: `Approval`(any spender) + `Transfer`-from-creator → `vault.dump` (owned
   by `05`; the trader exposes `dump()` and the fill seam that arms it).
8. Always presign buy before unlock wait; fire immediately on `l1_tick_gate`.
9. Always structured metrics: `gate_open_l2`, `fill_minus_gate_open_l2`, `unlock_ready_reason`,
   `rank`.
10. Competitive success = contested launch with `fill_minus_gate_open_l2 ≤ 2` — not quiet
    rank #1.

## 10) Verification Plan

Run from repo root through Poetry. Expected exit code `0` for each:

```bash
poetry run mypy src/
poetry run black src/ --check
poetry run ruff check src/
poetry run pytest -q tests/test_pons_vault_trader*.py
```

Focused tests must assert:

1. `effective_vault_unlock_arg(restrictionsEndBlock) == restrictionsEndBlock - 2`; `<= offset` → `0`.
2. Gate fires when `l1BlockNumber > unlock_arg` and **never** compares `eth_blockNumber` (L1/L2
   split fixture where the L2 head alone would misfire).
3. The `snipe` tx is **presigned before** the unlock wait with `gas == 350000`, `tip == 0`,
   `maxFee ≈ 2 × baseFee`, and **no** `estimate_gas` call.
4. Single-nonce: one in-flight buy; a revert advances exactly one nonce; success stops; no
   parallel multi-nonce fire.
5. Broadcast quirks: Alchemy Sync **1 arg**, Chainstack **hex timeout**; PublicNode never used
   for a signed tx; 20ms receipt-poll fallback triggers when Sync does not return.
6. Locked retry: `0x0f2e5b6c` (via `is_locked_error`) retries up to `edge_max_attempts=2`; a
   non-Locked revert does not.
7. `dry_run` (default) simulates + persists `TradeTaken` with `simulated_signature` and never
   broadcasts; a live buy requires `enabled=True` and `dry_run=False`.
8. Fill metrics present: `unlock_ready_reason == l1_tick_gate`, `gate_open_l2`,
   `fill_minus_gate_open_l2`, `rank`; `contested` false on a quiet #1.

**Grep guard (must all hold):**

- No `External_Projects_to_Reference` import anywhere in the module.
- No `estimate_gas` on the buy hot path.
- `tip == 0` (no priority-fee auction).
- `mempool_lead`/`MEMPOOL_LEAD` effectively `0` by default; no fire before the gate.
- `landing_buy_sync_only` false by default (no Sync-only regression).

Record every skipped or pre-existing failure with its cause; do not call the change clean by
omitting a gate.

## 11) Acceptance Evidence

- Gate outputs (mypy/black/ruff/pytest) with exit codes; test output for the L1/L2-domain,
  presign-before-wait, single-nonce, and dry_run cases.
- Grep-guard results (no `External_Projects` import, no `estimate_gas` on buy, `tip==0`,
  `mempool_lead==0`, `sync_only==False`) + confirmation the `on_fill` seam has a live consumer.
- Requirement traceability table (§12) + discrepancy-log link (with the `05` module-path
  reconciliation).

## 12) Deliverables & Requirement Traceability

Deliverables:

1. `src/degenscope_v2/trading/pons_vault_trader.py` implementing Changes 1–8 (complete FCFS
   pipeline; no MVP language), plus any minimal FCFS helper (FeeCache/LocalNonce/l1_tick waiter)
   in its proven home and minimal `PersistenceStore` additions only if required (documented).
2. Focused tests under `tests/test_pons_vault_trader*.py`.
3. `03_discrepancy_log.md` entry (module-path reconciliation + provider-quirk deviations +
   rollback path); completion chat with traceability table + final verification summary.

Requirement traceability (fill in during implementation):

| Requirement | Implemented (fn/class) | Verified (test) | Gaps / follow-up |
| --- | --- | --- | --- |
| Lifecycle + client ownership | `PonsVaultTrader.start/stop` | lifecycle test | — |
| Unlock arg + L1/L2 separation | `effective_vault_unlock_arg`/`_l1_head_block` | domain test | — |
| snipe/dump encode (via `02`) | `handle_launch`/`dump` | selector-prefix test | consumes `02` |
| FeeCache + presign | `FeeCache`/presign step | presign-before-wait test | — |
| l1_tick wait | `_wait_vault_unlocked_l1_tick` | gate test | — |
| LocalNonce + edge_async fire | `LocalNonce`/fire pipeline | single-nonce test | broadcast seam for `05` |
| Sync quirks + Locked retry | broadcast branch | provider/Locked test | — |
| Metrics + dry_run + audit rows | fill handler | metrics/dry_run test | `on_fill` consumed by `05` |

**After Done-when, run `Resources/prompts/pons_degenscope_port/09_post_task_verification_general.md`
before starting `05`.**

## 13) Mandatory Claim Verification Gate

Before writing a single line of production code, confirm against live code:

1. Re-read this prompt's Findings Matrix, Spike Reference Matrix, §4.5 FCFS algorithm, §4.6 C8E2
   evidence, and the ten invariants.
2. Open `src/degenscope_v2/pons/protocol.py` (prompt `02`) and confirm `encode_snipe`,
   `encode_dump`, `is_locked_error`, and the vault-address/selector constants exist and match
   `0x2587596a` / `0x5d2d1e88` / `0x0f2e5b6c`.
3. Open `src/degenscope_v2/core/config.py` and confirm the `pons.vault.*`, `pons.depth.*`,
   `pons.trading.*`, and `pons.rpc.*` fields (prompt `01`) exist with the inlined defaults
   (`unlock_offset=2`, `buy_gas=350000`, `tip=0`, `mempool_lead=0`, `landing_buy_sync_only=0`,
   `landing_buy_edge_async=1`, `broadcast_providers=alchemy,chainstack`).
4. Open the listener (prompt `03`) and confirm the launch-event field set and emit seam this
   trader consumes (`restrictions_end_block` verbatim, L1 scale).
5. Confirm the `TradingCoordinator` `dry_run`/`TradeTaken` pattern and the `PersistenceStore`
   audit-row + `transactional()` boundary you will mirror.
6. Confirm the RPC-client lifecycle-owner pattern (one owned client, awaited close) and the
   `eth_sendRawTransaction`/`eth_sendRawTransactionSync` call sites the broadcast seam will use.
7. Confirm the module path is `trading/pons_vault_trader.py` per the locked layout in
   `03_discrepancy_log.md` (2026-07-23 module-layout entry); do not invent a second trader path.
8. If any Pattern reference is missing or behaves differently, stop that slice, record it in
   `03_discrepancy_log.md`, and choose the nearest proven seam. Do not invent helpers, selectors,
   config keys, provider args, or event topics not justified by live code or the inlined facts.

Every statement here is verifiable against the current repository, the inlined spike facts, and
`contracts/PonsSniperVault.sol`. Treat unverified assumptions as blockers, not implementation
licenses.
