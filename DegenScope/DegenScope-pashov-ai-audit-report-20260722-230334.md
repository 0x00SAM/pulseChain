# 🔐 Security Review — PonsSniperVault

---

## Scope

|                                  |                                                        |
| -------------------------------- | ------------------------------------------------------ |
| **Mode**                         | `contracts/PonsSniperVault.sol`                        |
| **Files reviewed**               | `contracts/PonsSniperVault.sol`                        |
| **Confidence threshold (1-100)** | 80                                                     |
| **Agents**                       | 12 specialty agents (math, access, economic, execution, invariant, periphery, first-principles, asymmetry, boundary, numerical-gap, trust-gap, flow-gap) |

---

## Findings

[82] **1. Malicious launch token can inflate `minTokenOut` via transfer hook**

`PonsSniperVault.snipe` · Confidence: 82 · [agents: 7, 3, 10, 12]

**Description**
Balance-delta slippage counts any vault token balance increase during the swap window, so a launch-token deployer can mint or credit extra tokens in `_transfer` and pass `minTokenOut` while the pool delivered far less than the operator intended.

**Fix**

```diff
- uint256 tokenBalAfter = IERC20(token).balanceOf(address(this));
- uint256 tokenGot = tokenBalAfter - tokenBalBefore;
- if (tokenGot < minTokenOut) revert SlippageFailed();
+ (int256 amount0, int256 amount1) = IUniswapV3Pool(pool).swap(
+     address(this), zeroForOne, int256(wethIn), sqrtPriceLimitX96, abi.encode(WETH)
+ );
+ uint256 tokenGot = zeroForOne
+     ? uint256(-amount1)
+     : uint256(-amount0);
+ if (tokenGot < minTokenOut) revert SlippageFailed();
```

---

[80] **2. Fee-on-transfer / sell-tax tokens trap inventory after snipe**

`PonsSniperVault.snipe` · `PonsSniperVault.dump` · Confidence: 80 · [agents: 12, 6, 3]

**Description**
Snipe slippage uses balance-delta on receive, but dump pays exact `owed` in the callback; tokens that tax outbound transfers under-deliver to the pool and revert the sell path, leaving sniped WETH in the AMM with no operator exit except owner `withdrawToken`.

**Fix**

```diff
+ function _isStandardToken(address token) private returns (bool) {
+     uint256 bal = IERC20(token).balanceOf(address(this));
+     if (bal == 0) return true;
+     uint256 probe = bal > 1e18 ? 1e18 : bal;
+     uint256 before = IERC20(token).balanceOf(address(this));
+     _safeTransfer(token, address(this), probe);
+     return IERC20(token).balanceOf(address(this)) - before == probe;
+ }
  function snipe(...) external onlyOperator whenNotPaused nonReentrant {
+     if (!_isStandardToken(token)) revert InvalidToken();
      ...
  }
```

---

[75] **3. Pool WETH `balanceOf` depth bands are donation-manipulable**

`PonsSniperVault.snipe` · Confidence: 75 · [agents: 3, 8, 1, 10, 11, 12, 9, 4, 5, 6]

**Description**
`minPoolWeth` / `maxPoolWeth` read raw `IERC20(WETH).balanceOf(pool)`, which strangers can inflate or deflate via naked transfers, bypassing the Rugged gate before an operator snipe or griefing finite `maxPoolWeth` snipes with `TooLate`.

---

Findings List

| # | Confidence | Title |
|---|---|---|
| 1 | [82] | Malicious launch token can inflate `minTokenOut` via transfer hook |
| 2 | [80] | Fee-on-transfer / sell-tax tokens trap inventory after snipe |
| 3 | [75] | Pool WETH `balanceOf` depth bands are donation-manipulable |

---

## Leads

_Vulnerability trails with concrete code smells where the full exploit path could not be completed in one analysis pass. These are not false positives — they are high-signal leads for manual review. Not scored._

- **`uint256` → `int256` exact-output flip** — `PonsSniperVault.snipe` / `dump` — Code smells: bare `int256(wethIn)` / `int256(amountIn)` without `<= type(int256).max`; `setLimits` allows values ≥ 2^255 — Values above `type(int256).max` wrap negative and flip UniV3 to exact-output mode while caps accrue the uint256 magnitude; requires owner misconfiguration plus `onlyOperator` caller ([math](1d5929cd-8ea8-429d-ba04-5bda90306a71), [boundary](8d6936b5-28e0-4076-8953-87971634558a), [invariant](9308f067-9418-400a-8a1b-6fc61cec230b), [execution](2c39e347-1c32-4e04-9117-b9ca880ea4b6)).

- **Multi-callback WETH overspend vs spend caps** — `PonsSniperVault.uniswapV3SwapCallback` / `snipe` — Code smells: `_activePool` auth without single-shot guard; `blockWethSpent += wethIn` before swap; mock double-callback pays 2× WETH for `wethIn=1 ether` — Canonical UniV3 pools call once; exploitability hinges on non-standard bytecode at CREATE2 `poolFor` address ([access](86a700f2-a90e-4b98-82f8-d7d2ee780cdd), [periphery](5d6bfc71-0cc4-4250-96f0-8739685ba60f), [flow-gap](71513a2c-1eae-4864-aa6c-ab153b5f7373)).

- **Callback `payToken` not bound to swap deltas** — `PonsSniperVault.uniswapV3SwapCallback` — Code smells: `owed` from deltas, `payToken` from `abi.decode(data)` with no equality assert — Safe with vault-encoded data and authentic UniV3 pools; defense-in-depth gap if `_activePool` is non-canonical ([boundary](8d6936b5-28e0-4076-8953-87971634558a), [access](86a700f2-a90e-4b98-82f8-d7d2ee780cdd)).

- **Block cap tracks `wethIn` not actual WETH outflow** — `PonsSniperVault._updateAndCheckLimits` / `snipe` — Code smells: partial UniV3 fills or multi-callback pay can make actual spend ≠ accounted spend — Operator grief / cap exhaustion, not stranger vault drain ([num-gap](cb022e32-73d3-4d16-a62a-62ffb4e6ebd8), [economic](9696634c-3c2c-4967-a75c-d2f41bf00fef)).

- **Dump slippage inflatable via mid-swap WETH credit** — `PonsSniperVault.dump` — Code smells: `wethGot` from vault balance delta, not swap return values — Hook/reentrant WETH donation during callback could satisfy `minWethOut` while pool output is worse; needs concrete Robinhood token/hook proof ([economic](9696634c-3c2c-4967-a75c-d2f41bf00fef), [math](1d5929cd-8ea8-429d-ba04-5bda90306a71)).

- **Snipe/dump guard asymmetry** — `PonsSniperVault.snipe` / `dump` — Code smells: unlock gate, depth bands, and spend caps on buy only; dump accepts `minWethOut=0` with no sell-side caps — Operational/trusted-operator scope; not a stranger drain ([asymmetry](98f18d6e-3cd3-4fe9-957d-cd67aa0b9b96), [invariant](9308f067-9418-400a-8a1b-6fc61cec230b)).

- **Operator-supplied unlock block** — `PonsSniperVault.snipe` — Code smells: `restrictionsEndBlock` is calldata, not read from token/pool — Misconfigured operator can pass `0`; on-chain Pons enforcement on transfers remains unverified ([execution](2c39e347-1c32-4e04-9117-b9ca880ea4b6), [trust-gap](a26129b9-ffec-4f1c-a302-a5ef23f6bba7)).

- **Depth-band TOCTOU** — `PonsSniperVault.snipe` — Code smells: `balanceOf(pool)` snapshot before external `swap` — Same-block pool WETH moves can change band outcome between check and execution ([boundary](8d6936b5-28e0-4076-8953-87971634558a), [execution](2c39e347-1c32-4e04-9117-b9ca880ea4b6)).

- **Pool identity = `code.length` only** — `PonsSniperVault.snipe` / `poolFor` — Code smells: no `factory.getPool` or bytecode hash check beyond CREATE2 constants — Mitigated by immutable factory/init-hash; breaks if constants wrong ([periphery](5d6bfc71-0cc4-4250-96f0-8739685ba60f), [access](86a700f2-a90e-4b98-82f8-d7d2ee780cdd)).

- **Withdraw paths lack `nonReentrant`** — `PonsSniperVault.withdrawWETH` / `withdrawToken` / `withdrawETH` — Code smells: only `snipe`/`dump` guarded; `withdrawETH` uses raw `.call` — Owner-trusted recipient scope only ([boundary](8d6936b5-28e0-4076-8953-87971634558a), [access](86a700f2-a90e-4b98-82f8-d7d2ee780cdd)).

- **`setLimits` mid-block cap shrink DoS** — `PonsSniperVault.setLimits` / `_updateAndCheckLimits` — Code smells: lowering `maxWethPerBlock` does not reset `blockWethSpent` — Owner action blocks remaining snipes until next block ([num-gap](cb022e32-73d3-4d16-a62a-62ffb4e6ebd8)).

- **Missing `wethIn > 0` on snipe** — `PonsSniperVault.snipe` — Code smells: asymmetric with `dump`'s `amountIn` check — Operator self-grief only ([boundary](8d6936b5-28e0-4076-8953-87971634558a), [first-principles](dde2c556-c119-49b8-982b-993b158120db)).

---

**Gate summary (rejected agent FINDINGs):** Owner/operator custody asymmetry, pause+withdraw inventory seizure, operator-nullified policy rails, and operator `minOut=0` sandwich paths from [trust-gap](a26129b9-ffec-4f1c-a302-a5ef23f6bba7) **fail Gate 3** (trusted roles by design; no unprivileged amplifier). Stranger idle-callback drain, permissionless swap, and block-cap bypass **fail Gate 1** across [access](86a700f2-a90e-4b98-82f8-d7d2ee780cdd), [boundary](8d6936b5-28e0-4076-8953-87971634558a), [execution](2c39e347-1c32-4e04-9117-b9ca880ea4b6), [invariant](9308f067-9418-400a-8a1b-6fc61cec230b).

**Completeness:** 14 unique `(Contract, function)` clusters in raw agent output → 14 covered (3 findings + 11 lead clusters).

---

> ⚠️ This review was performed by an AI assistant. AI analysis can never verify the complete absence of vulnerabilities and no guarantee of security is given. Team security reviews, bug bounty programs, and on-chain monitoring are strongly recommended. For a consultation regarding your projects' security, visit [https://www.pashov.com](https://www.pashov.com)
