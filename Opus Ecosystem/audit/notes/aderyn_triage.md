# Aderyn Static Analysis Triage (`aderyn 0.6.8`)

Source: `reports/aderyn.md` (12 `.sol` files, 4,076 nSLOC, 88 detectors: 5 High categories, 23 Low categories).

## High Detectors Triage

| Aderyn ID | Title | Instances | Phase A Verdict | Rationale |
|---|---|---:|---|---|
| **H-1** | `abi.encodePacked()` Hash Collision | 2 (`OPUS.sol:491`, `CODA.sol:515`) | **False Positive** | Used to format an event string (`SwapBackFailed(string(abi.encodePacked("SwapBack failed: ", e)))`), not passed to `keccak256()` or any signature/hash check. |
| **H-2** | Contract locks Ether without a withdraw function | 1 (`CODA.sol:92` `DividendDistributor`) | **False Positive** | `DividendDistributor` has `receive() external payable {}` and forwards incoming PLS in `depositPlsx()` via `router.swapExactETHForTokensSupportingFeeOnTransferTokens`. It intentionally holds no PLS. (Note: `CODA` token contract itself holds 262,285 PLS, tracked separately as `PUB-I-04`.) |
| **H-3** | ETH transferred without address checks | 8 (`OPUS.sol:264`, `ProbabilityShop.sol:512,911,921,931`, `WagerMarket.sol:521,610,652`) | **False Positive** | Static heuristic flagging functions that send ETH without checking `msg.sender` against a stored owner. All 8 are either user-self-withdrawals (`sellShares`, `claimBond`, `withdrawProtocolFees`, `claimReferralRewards`, `withdrawFees`, `claimDividend`) or permissionless cleanup (`expireArbitration`, which refunds `w.creator` and `w.challenger` rather than `msg.sender`). |
| **H-4** | Reentrancy: State change after external call | 15 (CODA, OPUS, ProbabilityShop, Smaug, SmaugStaking) | **False Positive / Mitigated** | Constructors (`createPair` before state init) are single-run; `ProbabilityShop` and `SmaugStaking` functions are `nonReentrant`; `CODA.depositPlsx` is `onlyToken` (called inside `swapping`); `OPUS/CODA.process` calls `balanceOf` on its own immutable token. Note: `OPUS/CODA.distributeDividend` has a real non-reentrancy accounting bug (`totalExcluded` overwritten on failure), tracked in `PUB-H-02`. |
| **H-5** | Contract Name Reused in Different Files | 21 (`Context`, `Ownable`, `IERC20`, `IDEXRouter`, `IDEXFactory`, `IDividendDistributor`, `DividendDistributor`) | **Informational / False Positive** | Multi-contract repo artifact; each deployed contract was compiled in isolation. No runtime impact. |

## Low Detectors Triage (Summary)

| Aderyn ID | Title | Instances | Triage |
|---|---|---:|---|
| **L-1** | Using `block.timestamp` for swap deadline offers no protection | 3 (`OPUS.sol:480`, `CODA.sol:217,504`) | **Confirmed → Merged into `PUB-M-01`** (combined with `amountOutMin = 0` on `swapBack` / `depositPlsx`). |
| **L-2** | Centralization Risk (`onlyOwner`, `onlyAdmin`, `onlyResolver`, `onlyArbitrator`) | 59 | **Deferred to Phase B** (out of Phase A public-attacker scope). |
| **L-3** | Costly operations inside loop | 9 | **Confirmed (Low) → `PUB-L-02`** (`OPUS/CODA.process` loop over `shareholders[]`); `SmaugStaking` `userStakeIds` loops are self-bounded. |
| **L-4** | Dead Code | 2 | **Informational** (cleanup). |
| **L-5** | Empty Block | 2 (`OPUS.sol:298`, `CODA.sol:335`) | **False Positive** (`receive() external payable {}` intentionally empty). |
| **L-6** | Empty `require()` / `revert()` Statement | 4 | **Informational** (gas/readability). |
| **L-7** – **L-19** | Code quality / gas (`Internal Function Used Only Once`, `Large Numeric Literal`, `Literal Instead of Constant`, `Local Variable Shadows`, `Missing Inheritance`, `Modifier Invoked Only Once`, `nonReentrant` order, `PUSH0`, `State Change Without Event`, `Address Set Without Checks`, `Constant`, `Immutable`, `Storage Array Length`) | 247 | **Informational / Phase B** (`Address State Variable Set Without Checks` in `L-16` is owner-only). |
| **L-20** | Unchecked Return | 4 (`OPUS.sol`, `CODA.sol` router/token calls) | **Informational** (wrapped in `try/catch` or standard return). |
| **L-21** | Unsafe ERC20 Operation (`transfer`/`transferFrom` without SafeERC20) | 15 | **Informational** (all target tokens are standard 0.8.20 ERC20s returning `bool`; `SmaugStaking` checks `require(transfer(...))`). |
| **L-22** | Unspecific Solidity Pragma (`^0.8.20`) | 10 | **Informational** (deployed with `0.8.20+commit.a1b79de6`). |
| **L-23** | Public Function Not Used Internally | 21 | **Informational** (gas optimization). |

