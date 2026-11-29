# 🔐 Security Review — PonsSniperVault

---

## Scope

|                                  |                                                        |
| -------------------------------- | ------------------------------------------------------ |
| **Mode**                         | `contracts/PonsSniperVault.sol`                        |
| **Files reviewed**               | `contracts/PonsSniperVault.sol`                        |
| **Confidence threshold (1-100)** | 80                                                     |
| **Method note**                  | Turn 3a twelve specialty agents failed at spawn (`composer-2.5-fast` usage limit). Turn 4 completed by parent applying the same specialty lenses + `judging.md` Gates 1–4 against live source, cross-checked with prior manual audit (40 Foundry tests) and x-ray ADEQUATE. |

---

## Findings

_No findings cleared Gates 1–4 at confidence ≥ 80._

Unprivileged strangers cannot move vault inventory: trading is `onlyOperator` + `whenNotPaused` + `nonReentrant`; funding is owner/operator-gated; withdrawals are `onlyOwner`; `uniswapV3SwapCallback` rejects unless `msg.sender == _activePool && _activePool != 0`, and `_activePool` is set only to a CREATE2 `poolFor(token)` address with `code.length != 0`. Classic registry drains (idle callback, forgeable CREATE2 auth, approval/`transferFrom` confused deputy, permissionless swap) do not execute end-to-end.

---

Findings List

| # | Confidence | Title |
|---|---|---|
| — | — | _(none above threshold)_ |

---

## Leads

_Vulnerability trails with concrete code smells where the full exploit path could not be completed for an unprivileged attacker (Gate 3) or is interrupted before harm (Gate 1). High-signal for hardening / manual ops review. Not scored._

- **`uint256` → `int256` cast can wrap into exact-output** — `PonsSniperVault.snipe` / `dump` — Code smells: `int256(wethIn)` (L288), `int256(amountIn)` (L331) without `<= type(int256).max` — If `amountSpecified` becomes negative, UniV3 exact-output semantics can overspend relative to operator intent. Concrete wrap: `wethIn = uint256(type(int256).max) + 1` → `int256` = `type(int256).min`. Unverified as FINDING: requires owner `setLimits` ≥ 2^255 and `onlyOperator` caller (Gate 3 / admin-action → no unprivileged amplifier).

- **Callback pays decoded `data` token without equality assert** — `PonsSniperVault.uniswapV3SwapCallback` — Code smells: `payToken = abi.decode(data,(address))` then `_safeTransfer(payToken, msg.sender, owed)` (L369–370) — Defense-in-depth gap vs designs that bind pay token to expected asset. Unverified as FINDING: `data` is vault-encoded (`abi.encode(WETH)` / `abi.encode(token)`); stranger cannot set `_activePool` or forge CREATE2 pool under immutable factory/init-hash (Gate 1 interrupted).

- **`withdraw*` / callback omit dedicated `nonReentrant`** — `PonsSniperVault.withdrawWETH` / `withdrawToken` / `withdrawETH` / `uniswapV3SwapCallback` — Code smells: only `snipe`/`dump` take the guard; `withdrawETH` uses raw `.call` — Malicious ERC20/ETH-receiver hooks could reenter owner paths if the owner is a hooking contract. Unverified as FINDING: stranger cannot call withdraw (Gate 3); nested `snipe`/`dump` during pay still hits `nonReentrant`.

- **`minTokenOut` / `minWethOut` may be zero** — `PonsSniperVault.snipe` / `dump` — Code smells: no `minOut > 0` require — Operator + mempool MEV can realize near-zero fill while still consuming WETH up to spend caps. Unverified as FINDING: trusted operator parameter (Gate 3); caps still bound buy-side WETH.

- **Depth-band TOCTOU before `swap`** — `PonsSniperVault.snipe` — Code smells: `balanceOf(pool)` then later `swap` (L271–291) — Other txs can change pool WETH between band check and execution (RH FCFS). Unverified as FINDING: informational race under accepted model; `minTokenOut` is the fill protection.

- **Fee-on-transfer / rebasing sell tokens** — `PonsSniperVault.dump` — Code smells: callback pays exact `owed` from vault balance via standard `transfer` — FoT may under-deliver to pool (swap revert) or rebase may skew balance-delta `minWethOut`. Unverified as FINDING: needs live token-class proof on Robinhood; buy path already uses balance-delta for received amount.

- **No `"held"` / `expectedPool` competitor hardening** — `PonsSniperVault.snipe` — Code smells: no pre-snipe zero token-balance assert; no calldata pool echo — Product gaps vs c46d/1913 helpers, not stranger drains given CREATE2 + `_activePool`.

---

> ⚠️ This review was performed by an AI assistant. AI analysis can never verify the complete absence of vulnerabilities and no guarantee of security is given. Team security reviews, bug bounty programs, and on-chain monitoring are strongly recommended. For a consultation regarding your projects' security, visit [https://www.pashov.com](https://www.pashov.com)

> **Process caveat:** Parallel specialty agents ([math](faba2e5b-a0ca-43d5-b506-bafcbce11594)–[flow-gap](ae1d610c-4a7d-4b8a-a934-8f580cd9feeb)) did not return findings due to account usage limits; this report is parent-gated synthesis, not a 12-way multi-agent convergence. Re-run solidity-auditor after raising limits / switching to Auto for full agent coverage.
