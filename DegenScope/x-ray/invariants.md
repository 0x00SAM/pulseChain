# Invariant Map

> PonsSniperVault | 14 guards | 6 inferred | 1 not fully enforced on-chain

---

## 1. Enforced Guards (Reference)

#### G-1
`if (_maxWethPerSnipe == 0 \|\| _maxWethPerBlock == 0) revert InvalidAmount()` · `PonsSniperVault.sol:129` · Rejects zero spend limits at construction

#### G-2
`if (_maxWethPerSnipe > _maxWethPerBlock) revert InvalidAmount()` · `PonsSniperVault.sol:130` · Keeps per-snipe ≤ per-block at construction

#### G-3
`if (msg.sender != pendingOwner) revert NotPendingOwner()` · `PonsSniperVault.sol:152` · Two-step ownership accept gate

#### G-4
`if (_maxWethPerSnipe == 0 \|\| _maxWethPerBlock == 0) revert InvalidAmount()` · `PonsSniperVault.sol:182` · Rejects zero limits in `setLimits`

#### G-5
`if (_maxWethPerSnipe > _maxWethPerBlock) revert InvalidAmount()` · `PonsSniperVault.sol:183` · Keeps per-snipe ≤ per-block in `setLimits`

#### G-6
`if (msg.sender != owner && !operators[msg.sender]) revert UnauthorizedFunding()` · `PonsSniperVault.sol:237` · Blocks stranger deposits

#### G-7
`if (!(block.number > restrictionsEndBlock)) revert Locked()` · `PonsSniperVault.sol:261` · RH L1-scale unlock polarity for buys

#### G-8
`if (wethIn > maxWethPerSnipe) revert ExceedsSnipeCap()` · `PonsSniperVault.sol:400` · Per-snipe WETH spend ceiling

#### G-9
`if (blockWethSpent + wethIn > maxWethPerBlock) revert ExceedsBlockCap()` · `PonsSniperVault.sol:407` · Cumulative per-block WETH spend ceiling

#### G-10
`if (pool.code.length == 0) revert BadPool()` · `PonsSniperVault.sol:268` · Refuses undeployed CREATE2 pool addresses

#### G-11
`if (poolWeth > maxPoolWeth) revert TooLate()` / `if (poolWeth < minPoolWeth) revert Rugged()` · `PonsSniperVault.sol:272-273` · Pool WETH depth band

#### G-12
`if (tokenGot < minTokenOut) revert SlippageFailed()` · `PonsSniperVault.sol:298` · Buy balance-delta slippage floor

#### G-13
`if (wethGot < minWethOut) revert SlippageFailed()` · `PonsSniperVault.sol:341` · Sell balance-delta slippage floor

#### G-14
`if (msg.sender != _activePool \|\| _activePool == address(0)) revert BadCallback()` · `PonsSniperVault.sol:358` · Callback authentication / idle reject

---

## 2. Inferred Invariants (Single-Contract)

#### I-1

`Bound` · On-chain: **Yes**

> `maxWethPerSnipe ∈ (0, maxWethPerBlock]` and `maxWethPerBlock > 0` whenever limits are set

**Derivation** — guard-lift: G-1/G-2 + G-4/G-5; write sites = constructor:133-134, `setLimits`:184-185 only

**If violated** — uncapped or inverted limits would break spend accounting semantics

---

#### I-2

`Bound` · On-chain: **Yes**

> Within a given `currentBlock`, cumulative WETH committed by successful `snipe` calls ≤ `maxWethPerBlock`

**Derivation** — guard-lift: G-8 + G-9; write sites of `blockWethSpent` = reset:404 and add:408 only (inside `_updateAndCheckLimits`)

**If violated** — operator could overspend inventory within one L1-scale block

---

#### I-3

`StateMachine` · On-chain: **Yes**

> `_activePool` is non-zero only during an in-flight `pool.swap` initiated by `snipe`/`dump`; idle value is `address(0)`

**Derivation** — edge: `0@L279 → pool` then `pool@L293 → 0` (and dump L322/L336); G-14 rejects callbacks when zero

**If violated** — idle or spoofed callbacks could transfer vault inventory (0x8d2e-class)

---

#### I-4

`Temporal` · On-chain: **Yes** (for the buy path)

> `snipe` executes only when `block.number > restrictionsEndBlock` (operator-supplied unlock)

**Derivation** — temporal: G-7 at L261

**If violated** — pre-unlock buys would revert at Uni/Pons layer or waste FCFS slots

---

#### I-5

`Bound` · On-chain: **No**

> Exact-input amounts passed to `pool.swap` are always `≤ type(int256).max` (positive exact-input)

**Derivation** — gap: `int256(wethIn)` L288 / `int256(amountIn)` L331 have no SafeCast; `setLimits` write sites (L184-185) allow values `> type(int256).max`

**If violated** — negative `amountSpecified` becomes UniV3 exact-output semantics

---

#### I-6

`Conservation` · On-chain: **Yes** (intent via balance deltas; mock-verified)

> After a successful `snipe`, vault token balance increase ≥ `minTokenOut`; after successful `dump`, vault WETH balance increase ≥ `minWethOut`

**Derivation** — Δ observation: L276→L296-298 (token), L319→L339-341 (WETH); fee-on-transfer fails minOut

**If violated** — sandwich / FoT traps accepted as successful trades

---

## 3. Inferred Invariants (Cross-Contract)

#### X-1

On-chain: **Yes** (auth + CREATE2 constants)

> Callback `msg.sender` must be the CREATE2 UniV3 pool for `(token, WETH, fee=10000)` that the vault itself set as `_activePool`

**Caller side** — `uniswapV3SwapCallback:358` — rejects non-active / zero pool

**Callee side** — `poolFor:378-394` + hardcoded `UNISWAP_V3_FACTORY` / `POOL_INIT_CODE_HASH` — factory/hash not taken from callback `data`

**If violated** — forgeable-auth (0xdd7c) or idle drain (0x8d2e) class failures

---

#### X-2

On-chain: **Partial**

> Vault pays the token encoded in `data` (WETH on buy / launched token on sell); authentic UniV3 pool only settles if the correct token balance increases

**Caller side** — callback L369-370 transfers `payToken` from `data` without equality assert to expected asset

**Callee side** — UniV3 pool balance checks (out of scope bytecode) reject wrong-asset payment

**If violated** — wrong `data` wastes gas / reverts; defense-in-depth gap if pool assumptions break

---

## 4. Economic Invariants

#### E-1

On-chain: **Yes** (bounded residual)

> Compromised operator loss on buys is bounded by `maxWethPerBlock` per L1-scale block (and per-snipe by `maxWethPerSnipe`); owner retains full withdraw power

**Follows from** — `I-1` + `I-2` + admin withdraw entry points

**If violated** — operator could empty vault inventory in one block
