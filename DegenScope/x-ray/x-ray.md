# X-Ray Report

> PonsSniperVault | 273 nSLOC | `dbfdd00` (`main`) | foundry | 22/07/26

---

## 1. Protocol Overview

**What it does:** Non-custodial (owner-operated) Robinhood Chain UniV3 sniper vault that holds pre-funded WETH and executes unlock-gated buys / sells via direct `IUniswapV3Pool.swap` + authenticated callback pay.

- **Users**: Owner (treasury) funds/withdraws; Operator (hot session key) calls `snipe`/`dump`
- **Core flow**: `depositWETH` → wait L1-scale unlock → `snipe` → `dump` → owner `withdrawWETH`
- **Key mechanism**: CREATE2 pool address + exact-input swap; balance-delta minOut; depth band; spend caps
- **Token model**: WETH inventory + ephemeral launched-token balances between snipe and dump
- **Admin model**: Two-step ownership; operator ACL; pause trading (withdraws remain)

For a visual overview of the protocol's architecture, see the [architecture diagram](architecture.svg).

### Contracts in Scope

| Subsystem | Key Contracts | nSLOC | Role |
|-----------|--------------|------:|------|
| Sniper vault | PonsSniperVault | 273 | Inventory custody + UniV3 swap muscle |

### How It Fits Together

The core trick: pre-wrap WETH on the vault, gate buys with `block.number > restrictionsEndBlock`, then pay the pool in `uniswapV3SwapCallback` without SwapRouter.

### Buy

```text
Operator.snipe
 ├─ unlock / spend caps / poolFor / depth band
 ├─ _activePool = pool
 ├─ pool.swap(exact WETH in)  ←── callback pays WETH
 ├─ _activePool = 0
 └─ require tokenΔ ≥ minTokenOut
```

### Sell

```text
Operator.dump
 ├─ poolFor / code.length
 ├─ _activePool = pool
 ├─ pool.swap(exact token in)  ←── callback pays token
 ├─ _activePool = 0
 └─ require wethΔ ≥ minWethOut
```

### Fund / Sweep

```text
Owner|Operator.depositWETH → WETH.deposit
Owner.withdrawWETH|Token|ETH → sweep inventory
```

---

## 2. Threat & Trust Model

### Protocol Threat Profile

> Protocol classified as: **Yield Aggregator / Inventory Vault** with **DEX/AMM consumer** characteristics

Single-contract custody vault that initiates UniV3 swaps (not an AMM itself). Primary risks are callback auth, operator spend, and admin drain — not LP share inflation or curve math.

### Actors & Adversary Model

| Actor | Trust Level | Capabilities |
|-------|-------------|-------------|
| Owner | Trusted | Instant: setOperator/Limits, pause/unpause, all withdraws, start ownership transfer. Two-step accept required for seat transfer. Withdraws **not** paused. |
| Operator | Bounded (spend caps + pause) | Instant: `snipe`/`dump`/`depositWETH`. Loss on buys capped by `maxWethPerBlock` / `maxWethPerSnipe`. Not subject to withdraw rights. |
| UniV3 Pool | Bounded (CREATE2 + `_activePool`) | Only callable callback path during in-flight swap |
| Stranger | Untrusted | No deposit/trade/withdraw; idle callback rejected |

**Adversary Ranking:**

1. **Compromised operator** — Hot key can burn WETH into junk within on-chain caps if `minOut`/depth params are weak.
2. **Compromised owner** — Instant full inventory sweep via withdraw*; no operational timelock.
3. **Unauthenticated callback attacker** — Historical UniV3 bot drain class (0x8d2e / BaseSwapCallback / BNB48); relevant because vault holds inventory.
4. **MEV / sandwich on FCFS** — RH is FCFS (no tip reordering), but inclusion timing still allows adverse pool state vs depth/slippage params.
5. **Malicious launched token** — FoT / transfer hooks during dump pay path.

See [entry-points.md](entry-points.md) for the full permissionless entry point map.

### Trust Boundaries

- **Owner seat** — two-step transfer protects accidental loss of `owner`; operational withdraws remain instant once seated.
- **Operator ACL** — `setOperator` instant; spend caps are the only on-chain loss bound for trading.
- **Pool callback** — trust is `_activePool` set only inside `snipe`/`dump`, plus hardcoded factory/init hash (not from `data`).
- **External UniV3 / WETH** — assumed standard; FoT handled by minOut fail-closed.

### Key Attack Surfaces

- **Operator compromise within caps** &nbsp;[[I-2](invariants.md#i-2), [E-1](invariants.md#e-1)] — `snipe`/`dump` L252-344; worth confirming offchain always sets non-zero minOut and tight depth bands.

- **Owner instant withdraw surface** — `withdrawWETH|Token|ETH` L206-230; worth confirming key custody / multisig ops (no on-chain delay).

- **Callback auth window** &nbsp;[[I-3](invariants.md#i-3), [X-1](invariants.md#x-1), [G-14](invariants.md#g-14)] — `_activePool` L279-293 / L322-336 / L358; worth tracing idle vs in-flight paths against 0x8d2e/0xdd7c classes.

- **int256 exact-input cast** &nbsp;[[I-5](invariants.md#i-5)] — L288/L331 + `setLimits` allowing huge values; worth confirming SafeCast / limit caps before mainnet funding.

- **payToken from callback data** &nbsp;[[X-2](invariants.md#x-2)] — L369-370; worth adding equality assert to expected WETH/token as defense-in-depth.

- **Pause asymmetry** — `whenNotPaused` on trade only; withdraw + deposit remain; worth confirming this is intentional for incident recovery.

### Protocol-Type Concerns

**As an inventory vault:**
- No ERC4626 shares — donation of tokens does not mint claims; operator can dump donated tokens into vault WETH (benefits owner).

**As a DEX consumer:**
- Slippage is balance-delta based (L296-298, L339-341); `minOut=0` remains an operator footgun.

### Temporal Risk Profile

**Deployment & Initialization:**
- Constructor sets owner=`msg.sender` and non-zero limits (L128-134); no `initialize` front-run surface (non-proxy).
- Operators start empty — trading inert until `setOperator`.

**Market Stress:**
- Depth band TOCTOU before `swap` (L271-273) under delayed inclusion — accepted sniper race on FCFS.

### Composability & Dependency Risks

**Dependency Risk Map:**

> **WETH `0x0Bd7…AD73`** — via `depositWETH` / callback pay / withdraw
> - Assumes: standard deposit/transfer
> - Validates: `_safeTransfer` success/bool
> - Mutability: chain-canonical constant
> - On failure: revert `SafeTransferFailed`

> **UniV3 Factory / Pool** — via `poolFor` + `pool.swap`
> - Assumes: init hash `0xe34f…`, fee `uint24(10000)`, CREATE2 layout
> - Validates: `pool.code.length > 0`; callback `msg.sender == _activePool`
> - Mutability: factory immutable address in bytecode
> - On failure: `BadPool` / swap revert / `BadCallback`

> **Launched Pons ERC20** — via dump pay / snipe receive
> - Assumes: transferable; FoT fails minOut
> - Validates: balance-delta floors
> - Mutability: untrusted per launch
> - On failure: `SlippageFailed` / `SafeTransferFailed`

**Token Assumptions** *(unvalidated only)*:
- Arbitrary launched token: may hook on transfer — mitigated by `nonReentrant` on trade entrypoints
- `int256` width for amounts: not capped at limits setter (see I-5)

---

## 3. Invariants

> ### Full invariant map: **[invariants.md](invariants.md)**
>
> - **14 Enforced Guards** (`G-1` … `G-14`)
> - **6 Single-Contract Invariants** (`I-1` … `I-6`)
> - **2 Cross-Contract Invariants** (`X-1` … `X-2`)
> - **1 Economic Invariant** (`E-1`)
>
> High-signal On-chain=**No**: `I-5` (int256 cast). Attack-surface bullets cross-link into these blocks.

---

## 4. Documentation Quality

| Aspect | Status | Notes |
|--------|--------|-------|
| README | Present | Monorepo README — not vault-specific |
| NatSpec | ~present | Public/external functions documented on vault |
| Spec/Whitepaper | Present (local) | Authoring task + Pons synthesis under Pump-Tires Resources (gitignored External_Projects) |
| Inline Comments | Adequate | Unlock polarity, depth band, callback pay notes |

---

## 5. Test Analysis

| Metric | Value | Source |
|--------|-------|--------|
| Test files | 2 vault suites (+ harness) | File scan under `test/PonsSniperVault*` |
| Test functions | 40 | File scan |
| Line coverage | 92.80% (116/125) on vault | `forge coverage --match-contract PonsSniperVault` |
| Branch coverage | 46.34% (19/41) on vault | same |

> Monorepo-wide enumerate inflated `test_files`/`fork`/`halmos` counts from Python/JS trees; vault-scoped Foundry figures above are authoritative for this contract.

### Test Depth

| Category | Count | Contracts Covered |
|----------|-------|-------------------|
| Unit | 40 | PonsSniperVault (coverage + security PoCs) |
| Integration | mock UniV3 | MockPool etch (not live fork) |
| Fork | 0 | none for RH |
| Stateless Fuzz | 0 | — |
| Stateful Fuzz (Foundry) | 0 | — |
| Stateful Fuzz (Echidna) | 0 | — |
| Stateful Fuzz (Medusa) | 0 | — |
| Formal Verification | 0 | — |

### Gaps

- No Foundry invariant / Echidna / Medusa suite for spend-cap and callback auth properties (fizz candidate).
- No Robinhood fork tests against live UniV3 pools.
- Branch coverage ~46% — edge paths (both deltas zero early return, etc.) under-exercised.

---

## 6. Developer & Git History

> Repo shape: squashed_import / monorepo — `contracts/` has **0 source-touching commits** on `main` at analysis time (vault appears uncommitted relative to git history). Analyzed branch: `main` @ `dbfdd00`.

### Contributors

| Author | Commits | Source Lines (+/-) | % of Source Changes |
|--------|--------:|--------------------|--------------------:|
| 0xSam | 347 (repo) | n/a for contracts/ | Single-dev monorepo |

### Review & Process Signals

| Signal | Value | Assessment |
|--------|-------|------------|
| Unique contributors | 1 | Single-dev |
| Merge commits | 0 of 347 | No merge-based peer review signal |
| Repo age | 2025-09-21 → 2026-07-21 | ~10 months |
| Recent source activity (30d) | 0 on `contracts/` | Vault not yet in git history |
| Test co-change rate | 0.0 for contracts/ | N/A until vault committed |

### File Hotspots

| File | Modifications | Note |
|------|-------------:|------|
| contracts/PonsSniperVault.sol | 0 in git | New / untracked relative to HEAD analysis |

### Security Observations

- **Vault not in git history yet** — treat as greenfield review; no fix-commit archaeology on Solidity.
- **Single-developer monorepo** — peer review process not evidenced by merges.
- **Strong local test suite** — 40 Foundry tests + Aderyn scan already run offline.
- **Prior manual audit** — `Resources/audits/PonsSniperVault_Security_Audit.md` aligns with I-5/X-2 lows.

### Cross-Reference Synthesis

- **I-5 matches manual audit L-01 and Aderyn-unrelated cast risk** — highest actionable on-chain=No item before funding.
- **Callback surfaces (I-3/X-1) match hack-registry Protected classes** — idle drain PoCs already green in Security.t.sol.
- **Operator/Owner centralization is by design** — E-1 documents residual trust, not a stranger bug.

---

## X-Ray Verdict

**ADEQUATE** — Clear owner/operator boundaries + pause + spend caps + solid unit/security tests (40) and ~93% line coverage; lacks fuzz/invariants/fork and has no operational timelock on owner withdraws.

**Structural facts:**
1. 273 nSLOC, single in-scope contract (`PonsSniperVault`).
2. 0 true permissionless fund-moving entry points; callback is pool-gated.
3. 40 Foundry tests; vault line coverage 92.80% / branch 46.34%.
4. Non-upgradeable; two-step ownership; trading pause does not block owner withdraw.
5. `contracts/` has no git evolution on analyzed `main` HEAD — treat as new deployment candidate.
