# Opus Ecosystem Security Audit — Phase A: Public Attack Surface

**Audit Scope:** Six deployed contracts on PulseChain Mainnet (Chain ID `369`), evaluated strictly against **public / permissionless attackers**.  
**Pinned Block:** `28182196`  
**Phase B (Deferred):** Owner, Admin, Resolver, and Arbitrator attack vectors are excluded from grading here and listed by title only in [Section 4](#4-deferred-to-phase-b-privileged-roles--titles-only), awaiting user go-ahead.

---

## 1. Investor Summary (Public Attack Surface)

### Per-Contract Public-Risk Verdict

| Contract | Deployed Address | Live Assets at Block `28182196` | Public-Risk Verdict | Primary Public Risk |
|---|---|---|---|---|
| **OPUS** (+ Distributor) | [`0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a`](https://scan.pulsechain.com/address/0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a) | Distributor: **21,264,396 PLS** (373 shareholders); Token self-bal: 545.4M OPUS | **Caution / Medium-High** | Contract holders lose dividends on `process()`/`setShare()` push failure (`PUB-H-02`); 1.2× SMAUG multiplier can be farmed across unlimited wallets with one bag (`PUB-M-03`); `swapBack()` has `amountOutMin = 0` (`PUB-M-01`). |
| **CODA** (+ Distributor) | [`0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28`](https://scan.pulsechain.com/address/0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28) | Token: **262,285 PLS**; Distributor: **7,830,161 PLSX** (293 shareholders) | **Caution / Medium-High** | Balance-capped PLSX claims mark full `totalExcluded` (`PUB-H-02`); double zero-slippage swap (`swapBack` + `depositPlsx`, `PUB-M-01`); SMAUG bag-passing boost (`PUB-M-03`). |
| **SMAUG** | [`0xf4754Aa585caBf38537A68660469A17E203D8632`](https://scan.pulsechain.com/address/0xf4754Aa585caBf38537A68660469A17E203D8632) | Token: **202,965 PLS**; 15,235 SMAUG (threshold: 60,493) | **Caution** | Three-leg zero-slippage sell swap (`swapTokensForPLS` + `buybackBurnSMAUG` + `addLiquidityToDeadAddress`) sweeps the entire `address(this).balance` (`PUB-M-02`). |
| **SmaugStaking** | [`0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D`](https://scan.pulsechain.com/address/0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D) | **39,689 PLS**; **34,859,049 SMAUG** (34.45M staked, 31 stakers) | **Low-Medium** | Minimum stake (10,000 SMAUG, 730d) unlocks max 40% fee discount on unlimited betting volume in both markets (`PUB-M-04`). Core staking principal accounting is sound against public attackers. |
| **ProbabilityShop** (`PredictionMarket`) | [`0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392`](https://scan.pulsechain.com/address/0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392) | **10,044,311.84 PLS** (Market 0 active: **8.62M PLS**) | **High Risk** | Anyone can propose a false outcome after `resolutionDeadline` with a 1% bond (~70k PLS on Market 0) and settle the market after 24h if undisputed (`PUB-H-01`); a single 1% bond dispute vetoes any honest proposal (`PUB-M-05`). |
| **WagerMarket** | [`0x6FaE169714ba3BE839332785291f798d627BCE8c`](https://scan.pulsechain.com/address/0x6FaE169714ba3BE839332785291f798d627BCE8c) | **1,275 PLS** (5 wagers, 0 active arbitrations) | **High Risk** | A counterparty using a smart contract that rejects PLS permanently bricks mutual resolution, early resolution, and void refunds for the honest party (`PUB-H-03`). |

### Top Risks in Plain Language

1. **Uncontested False Outcomes on ProbabilityShop (`PUB-H-01`):** ProbabilityShop holds **10.04M PLS** (8.62M PLS in active Market 0). Once the resolution deadline passes, anyone can post a 1% bond (~70k PLS) and propose the **wrong** outcome. If no one spots and disputes it within 24 hours, the attacker's proposal becomes final and they can claim millions of PLS (proven on fork: 5,000 PLS bet → **3.94M PLS** payout).
2. **Dividend Loss for Contract Holders & Underfunded Claims (`PUB-H-02`):** In OPUS and CODA, `DividendDistributor` updates a holder's "already paid" watermark (`totalExcluded`) even when the payout failed (30k-gas `call` limit on OPUS) or was capped by available balance (CODA), or during `process()` balance/multiplier re-syncs. Unpaid dividends are permanently wiped for that holder.
3. **WagerMarket Push-Payment Bricking (`PUB-H-03`):** Every payout and refund in `WagerMarket` sends PLS via `.call` with `require(ok)`. If your counterparty is a contract that rejects incoming PLS, they can block mutual resolution and block `expireArbitration()` void refunds, trapping your stake forever.
4. **Zero-Slippage Protocol Swaps (`PUB-M-01`, `PUB-M-02`):** OPUS `swapBack`, CODA `swapBack` + `depositPlsx`, and SMAUG's 3-leg sell swap all execute with `amountOutMin = 0` and `deadline = block.timestamp`. Furthermore, SMAUG splits its **entire** contract PLS balance (currently 202,965 PLS) on the next threshold sell.
5. **Cross-Contract Economic Gaming (`PUB-M-03`, `PUB-M-04`):** Because SMAUG wallet-to-wallet transfers have 0% tax, one ≥1% SMAUG bag (~6.05M SMAUG) can be passed wallet-to-wallet to lock in the 1.2× OPUS/CODA dividend multiplier across multiple wallets. Separately, staking the minimum 10,000 SMAUG in the 730-day tier unlocks the maximum 40% fee rebate on unlimited betting volume.

### What a Random Attacker Can Do to Your Money Today

| Attacker Action | Target | Can Steal Principal? | Can Freeze Principal? | Can Dilute / Extract Value? | Live Status (Block `28182196`) |
|---|---|---|---|---|---|
| Propose false outcome & wait 24h (`PUB-H-01`) | ProbabilityShop | **Yes** (if undisputed) | No | Yes | **Latent on Market 0** (active after `resolutionDeadline` `1796083200`) |
| Hold/use a reverting contract (`PUB-H-02`, `PUB-H-03`) | OPUS / WagerMarket | No | **Yes** (WagerMarket counterparty escrow) | Wipes own OPUS/CODA dividends | **Live** (`publicWagering = true`) |
| Pass 1% SMAUG bag across wallets (`PUB-M-03`) | OPUS / CODA | No | No | **Yes** (inflates share weight to 1.2×) | **Live** (373 OPUS / 293 CODA holders) |
| Trigger/sandwich `amountOutMin = 0` swaps (`PUB-M-01`, `PUB-M-02`) | OPUS / CODA / SMAUG | No | No | **Yes** (MEV on protocol swaps) | **Live** (OPUS/CODA above threshold; SMAUG holds 202,965 PLS) |
| Minimum 10k SMAUG stake for 40% fee rebate (`PUB-M-04`) | SmaugStaking → Markets | No | No | **Yes** (reduces protocol/staker fee revenue) | **Live** |
| Single-bond dispute veto (`PUB-M-05`) | ProbabilityShop | No | **Delays** up to 90d if resolver inactive | Forces resolver dependency | **Live** |

### Approval Exposure ("Can anyone spend the approvals you've already given?")

- **Source-level finding (`PUB-I-01`):** Across all six contracts, the **only** `transferFrom` calls are `SmaugStaking.stake()` and `SmaugStaking.notifySmaugReward()`, both hardcoded to pull from `msg.sender`. **No arbitrary-`from` pull, `permit`, or proxy exists.** Neither a public attacker nor an owner can spend a user's token approval through contract code.
- **On-chain scan (`evidence/approvals_28182196.json`):** Scanned all `Approval` events from deployment through block `28182196` across OPUS, CODA, SMAUG, PLSX, and WPLS for all privileged wallets (2 owner EOAs, 2 additional arbitrators, 1 ProbabilityShop admin `0x886b…eef6`, and resolver) and all 8 protocol/distributor addresses:
  - **Privileged EOAs (owners/admins/resolver/arbitrators):** **0** live third-party allowances found.
  - **Protocol contracts (positive control):** **155** SMAUG `Approval` events to `SmaugStaking` from **41** distinct owners; **3** live non-zero allowances remain (`1` unlimited: `0x2a73…9eef` holding `3,069,422.14 SMAUG`; total live exposure `4,269,422.14 SMAUG`). Verified via negative-control fork PoC (`test_APPR_noThirdPartyPullViaStaking`) that a third party cannot spend these allowances.

---

## 2. Scope and Method

### Target Registry & Bytecode Verification

All six sources in `Opus Ecosystem/audit/src/` were verified byte-identical to the originals (`evidence/src_sha256.txt`) and compiled with `solc 0.8.20` matching Sourcify metadata:

| Contract | Source File | Deployed Address | Compiler Profile | Bytecode Check (`evidence/bytecode_check.md`) |
|---|---|---|---|---|
| OPUS | [OPUS.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol) | `0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a` | `default` (200 runs, no viaIR) | **match** (8,770 bytes) |
| CODA | [CODA.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol) | `0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28` | `default` (200 runs, no viaIR) | **match** (8,381 bytes) |
| SMAUG | [Smaug.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol) (+6 libs) | `0xf4754Aa585caBf38537A68660469A17E203D8632` | `default` (200 runs, no viaIR) | **match** (9,618 bytes) |
| SmaugStaking | [SmaugStaking.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug%20Staking/SmaugStaking.sol) | `0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D` | `ir` (1 run, viaIR) | **match-modulo-immutables** (16,796 bytes) |
| ProbabilityShop | [ProbabilityShop.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Probability%20Shop/ProbabilityShop.sol) | `0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392` | `ir` (1 run, viaIR) | **match-modulo-immutables** (22,613 bytes) |
| WagerMarket | [WagerMarket.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Outcome%20Exchange/WagerMarket.sol) | `0x6FaE169714ba3BE839332785291f798d627BCE8c` | `ir` (1 run, viaIR) | **match-modulo-immutables** (20,096 bytes) |

**Tools Used:** `aderyn 0.6.8`, `forge 1.7.1`, `cast 1.7.1`, `anvil 1.7.1` (forked at block `28182196`).

### Phase A Role Boundary

| Contract | Role | Permissionless? | Phase |
|---|---|---|---|
| ProbabilityShop | Outcome proposer / disputer / finalizer (`proposeOutcome`, `disputeProposal`, `finalizeProposal`) | Yes (bond required) | **A** |
| ProbabilityShop | `resolver` (disputed markets only), `admin`, `owner` | No (`0x4B91…ca92`, `0x886b…eef6`) | B |
| WagerMarket | Wager creator / challenger (`publicWagering = true`), `expireArbitration`, `cancelWager` (post-deadline) | Yes | **A** |
| WagerMarket | Arbitrators (`0x4B91…`, `0xa0E3…`, `0xB7B4…`), `owner` | No | B |
| SmaugStaking | Staker, `processBurn`, `sweepAbandonedRewards`, `burnForfeitedSmaug`, `notifySmaugReward`, `receive()` | Yes | **A** |
| OPUS / CODA / SMAUG | Trader / holder / caller | Yes | **A** |

---

## 3. Findings (Ordered by Severity)

> **Critical Findings:** **0** confirmed public exploits that unconditionally steal or freeze live funds in a single step without preconditions.

---

### High Severity

#### [PUB-H-01] Undisputed False Outcome Settlement on ProbabilityShop
- **Contract:** ProbabilityShop ([ProbabilityShop.sol#L569-L624](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Probability%20Shop/ProbabilityShop.sol#L569-L624))
- **Status:** **Latent** (Active Market 0 holds `remainingMarketBalance = 8,616,673 PLS`; `resolutionDeadline = 1796083200`; `bondFloor = 10 PLS` in `evidence/state_28182196.json`)
- **Actor:** Public (any address posting `requiredBond`)
- **Impact:** Theft of up to the entire `settlementPool` of an active market (millions of PLS).
- **Description:** Once `block.timestamp >= m.resolutionDeadline`, any address can call `proposeOutcome(marketId, outcome)` by posting `requiredBond = max((yesPool + noPool) * 100 / 10000, bondFloor)` (1% of pool). If no address calls `disputeProposal(marketId)` within `CHALLENGE_WINDOW` (24 hours), anyone can call `finalizeProposal(marketId)` to permanently resolve the market to `m.proposedOutcome` and reclaim their bond. An attacker can buy cheap shares on the losing/underdog side before `bettingDeadline`, propose the false outcome after `resolutionDeadline`, and claim the settlement pool if no watcher disputes within 24 hours.
- **PoC:** `test_PUB_H01_undisputedFalseOutcome` ([ProbabilityShop.t.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/audit/test_ir/ProbabilityShop.t.sol)) — **PASSED**. On forked Market 0 (`8,616,673 PLS` balance, `70,470 PLS` required bond), betting `5,000 PLS` on the underdog side and finalizing an undisputed proposal yielded **`3,936,951 PLS`** payout.
- **Recommended Fix:** Require off-chain keeper/bot monitoring with automated dispute alerts, or lengthen `CHALLENGE_WINDOW` and require a higher bond for outcomes that contradict the market-implied probability by a large margin.

---

#### [PUB-H-02] DividendDistributor Permanently Wipes Unpaid Dividends on Push Failure, Underfunded Claim, or `process()` Re-Sync
- **Contracts:** OPUS ([OPUS.sol#L204-L250](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L204-L250)), CODA ([CODA.sol#L232-L280](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol#L232-L280))
- **Status:** **Live** (OPUS distributor holds `21,264,396 PLS` across `373` shareholders; CODA distributor holds `7,830,161 PLSX` across `293` shareholders in `evidence/state_28182196.json`)
- **Actor:** Public (any contract holder or any transfer triggering `process()`)
- **Impact:** Permanent forfeiture of accrued PLS/PLSX dividends for affected holders (funds remain stranded in the distributor).
- **Description:** Three paths overwrite `shares[shareholder].totalExcluded = getCumulativeDividends(effectiveAmount)` without preserving unpaid earnings:
  1. **OPUS 30k-gas push failure (`OPUS.sol:215-221`):** `distributeDividend` sends PLS with `gas: 30000`. If the recipient is a smart contract without `receive()` or needing >30k gas, `success` is `false` and `totalRealised` is not updated—yet `setShare` immediately overwrites `totalExcluded` at line 193, wiping `getUnpaidEarnings(shareholder)` to `0`.
  2. **OPUS/CODA `process()` re-sync (`OPUS.sol:242-246`, `CODA.sol:271-275`):** When `effectiveAmount != shares[shareholder].amount` (e.g., because the holder's SMAUG balance changed), `process()` updates `amount` and overwrites `totalExcluded` **before** calling `shouldDistribute`/`distributeDividend`, forfeiting all unpaid dividends accrued since the last sync.
  3. **CODA balance-capped payout (`CODA.sol:238-246`):** If `PLSX.balanceOf(this) < amount`, `distributeDividend` caps `amount` to `available`, yet sets `totalExcluded` to full `getCumulativeDividends(...)`, forfeiting the shortfall.
- **PoC:** `test_PUB_H02_contractHolderDividendsLost` ([OpusCoda.t.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/audit/test/OpusCoda.t.sol)) — **PASSED**. A contract holder accrued `859,977,935,456,021,850 wei` (`~0.86 PLS`) in OPUS dividends; transferring 1 wei wiped `getUnpaidEarnings` to `0` while `totalRealised` remained `0`.
- **Recommended Fix:** Move unpaid earnings into a `pendingRewards[shareholder]` mapping before updating `shares[shareholder].amount` or `totalExcluded`, and use pull-based `claimDividend` without gas-limited push failures overwriting state.

---

#### [PUB-H-03] WagerMarket Push-Payment `require(ok)` Allows a Reverting Contract Party to Brick Counterparty Funds
- **Contract:** WagerMarket ([WagerMarket.sol#L276-L277,L305-L306,L422-L423,L473-L476,L482-L489](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Outcome%20Exchange/WagerMarket.sol#L473-L476))
- **Status:** **Live** (`publicWagering = true`, `wagerCount = 5`, `plsBalance = 1,275 PLS` in `evidence/state_28182196.json`)
- **Actor:** Public (any wager `creator` or `challenger` using a smart contract)
- **Impact:** Permanent freeze of the honest counterparty's staked PLS and vote deposit.
- **Description:** `WagerMarket` pushes PLS directly to `w.creator`, `w.challenger`, and `winner` with `require(ok, "...")` in `_returnVoteDeposit`, `_forfeitToWinner`, `_voidBoth`, `cancelWager`, and `_resolve`. If one party is a smart contract that reverts on receiving PLS:
  - Mutual agreement in `submitVote` or `proposeEarlyResolution` reverts in `_returnVoteDeposit`, blocking resolution even when both parties agree the honest party won.
  - `voidWager` and `expireArbitration` (after 14 days in arbitration) revert in `_voidBoth`, permanently trapping the honest party's stake and vote deposit.
- **PoC:** `test_PUB_H03_revertingPartyBricksRefundAndResolution` ([WagerMarket.t.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/audit/test_ir/WagerMarket.t.sol)) — **PASSED**. Both `submitVote` (mutual agreement) and `expireArbitration` reverted (`"Vote deposit return failed"` / `"Creator refund failed"`), locking the honest challenger's `1,050 PLS`.
- **Recommended Fix:** Replace push `.call{value: ...}` with pull-based `claimable[user]` balances for all payouts, refunds, and vote deposits.

---

### Medium Severity

#### [PUB-M-01] Zero-Slippage `swapBack()` and `depositPlsx()` Vulnerable to Sandwich / MEV Extraction
- **Contracts:** OPUS ([OPUS.sol#L454-L495](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L454-L495)), CODA ([CODA.sol#L207-L226,L488-L517](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol#L207-L226))
- **Status:** **Live** (OPUS holds `545,411,078 OPUS` vs `swapThreshold = 4,000`; CODA holds `246,546,618 CODA` vs `swapThreshold = 4,000` in `evidence/state_28182196.json`)
- **Actor:** Public (MEV searcher / any sender)
- **Impact:** Value extraction from protocol fee swaps, reducing PLS/PLSX dividends distributed to holders.
- **Description:** `shouldSwapBack()` triggers whenever `msg.sender != pair` (e.g., any router sell or plain token transfer) and contract balance `>= swapThreshold`. Both OPUS and CODA swap `swapThreshold` tokens for PLS with `amountOutMin = 0` and `deadline = block.timestamp`. CODA then performs a second `amountOutMin = 0` swap (`PLS -> PLSX`) inside `depositPlsx()`. Because both contracts hold hundreds of millions of tokens above `swapThreshold`, anyone can trigger a swapBack at will with a 1-wei transfer.
- **PoC:** `test_PUB_M01_zeroSlippageSwapBackTriggeredByTransfer` ([OpusCoda.t.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/audit/test/OpusCoda.t.sol)) — **PASSED**. A single 1-wei transfer triggered `swapBack()` on OPUS (`13,115.94 PLS` swapped with `0` minOut) and `swapBack() + depositPlsx()` on CODA (`29,371 PLSX` swapped with `0` minOut).
- **Recommended Fix:** Compute a TWAP or reserve-quoted `amountOutMin` with bounded slippage tolerance, or restrict `swapBack` triggering.

---

#### [PUB-M-02] SMAUG Three-Leg Sell Swap Uses `amountOutMin = 0` and Sweeps Entire Contract PLS Balance
- **Contract:** SMAUG ([Smaug.sol#L206-L237,L363-L413](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol#L206-L237))
- **Status:** **Live** (SMAUG holds `202,965 PLS` and `15,235 SMAUG` vs `currentSwapThreshold = 60,493 SMAUG` in `evidence/state_28182196.json`)
- **Actor:** Public (any seller / MEV searcher)
- **Impact:** MEV extraction across three `amountOutMin = 0` legs (`swapTokensForPLS`, `buybackBurnSMAUG`, `addLiquidityToDeadAddress`), plus uncontrolled sweeping of accumulated contract PLS (`202,965 PLS`).
- **Description:** When a sell pushes SMAUG's balance to `currentSwapThreshold`, `_transfer` swaps `currentThreshold` SMAUG for PLS (`amountOutMin = 0`), then splits **all** `address(this).balance` (including leftover PLS from prior failed/refunded LP adds) into 70% `buybackBurnSMAUG` (`amountOutMin = 0`), 20% `vaultWallet`, and 10% `addLiquidityToDeadAddress` (`0, 0` min amounts). Note also that `swapTokensForPLS` is not wrapped in `try/catch`, though standard PulseX pool operations succeed.
- **PoC:** `test_PUB_M02_sellDrainsAccumulatedPlsWithZeroSlippage` ([Smaug.t.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/audit/test/Smaug.t.sol)) — **PASSED**. Crossing threshold and selling swept the `202,965 PLS` contract balance, sending `497,713 PLS` to `vaultWallet` and leaving `166,691 PLS` unconsumed from mismatched LP ratios.
- **Recommended Fix:** Track `plsFromSwap` locally rather than reading `address(this).balance`, and enforce slippage bounds on all three legs.

---

#### [PUB-M-03] SMAUG Bag-Passing Unlocks 1.2× Dividend Multiplier Across Unlimited OPUS/CODA Wallets
- **Contracts:** OPUS ([OPUS.sol#L102-L122,L187-L193,L238-L246](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L102-L122)), CODA ([CODA.sol#L107-L127](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol#L107-L127)), SMAUG ([Smaug.sol#L245-L248](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol#L245-L248))
- **Status:** **Live** (SMAUG circulating supply = `604.93M`, `1% ≈ 6.05M SMAUG`; OPUS has `373` shareholders, CODA has `293` shareholders in `evidence/state_28182196.json`)
- **Actor:** Public (any ≥1% SMAUG holder)
- **Impact:** Dilutes honest OPUS/CODA holders by inflating attackers' `totalShares` by 20% across arbitrary wallets with zero SMAUG transfer tax.
- **Description:** `DividendDistributor.setShare()` snapshots `getSmaugMultiplier(shareholder)` using the instantaneous `smaugToken.balanceOf(shareholder)` at the moment of an OPUS/CODA transfer. Because SMAUG wallet-to-wallet transfers incur `0%` fee, a single ≥1% SMAUG bag can be passed `A → B → C → ...`, with each wallet executing a 1-wei OPUS/CODA transfer to lock in `1.20×` weighted shares. The inflated `1.20×` weight persists until `process(500000)` cycles through all 373/293 shareholders back to each wallet.
- **PoC:** `test_PUB_M03_smaugBagPassingBoost` ([OpusCoda.t.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/audit/test/OpusCoda.t.sol)) — **PASSED**. Passing `6,477,814 SMAUG` from `smaugBuyer → w1 → w2 → smaugBuyer` left `w1` and `w2` with `0 SMAUG` yet locked `1.20×` weighted shares (`318` vs `265` OPUS) in the OPUS distributor.
- **Recommended Fix:** Query SmaugStaking locked balances or require a minimum SMAUG holding duration / continuous sync on claim.

---

#### [PUB-M-04] Minimum 10,000 SMAUG Stake Unlocks Maximum 40% Protocol Fee Rebate on Unlimited Volume
- **Contracts:** SmaugStaking ([SmaugStaking.sol#L17-L18,L112,L774-L783](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug%20Staking/SmaugStaking.sol#L774-L783)), ProbabilityShop ([ProbabilityShop.sol#L942-L948](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Probability%20Shop/ProbabilityShop.sol#L942-L948)), WagerMarket ([WagerMarket.sol#L542-L552](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Outcome%20Exchange/WagerMarket.sol#L542-L552))
- **Status:** **Live** (`minStakeAmount = 10,000 SMAUG`, `REBATES[4] = 4000` in `evidence/state_28182196.json`)
- **Actor:** Public (any bettor)
- **Impact:** Allows any whale bettor to reduce protocol fees by 40% (100→60 bps on ProbabilityShop, 50→30 bps on WagerMarket) on unlimited volume for the cost of `10,000 SMAUG` (or `2,000 SMAUG` early-unstake penalty), reducing staker/dev fee revenue.
- **Description:** `stakingRebateBps(user)` returns the maximum tier rebate (`4000 bps = 40%`) for any active stake with `amountStaked >= minStakeAmount` (`10,000 SMAUG`), regardless of stake size. A bettor can stake `10,000 SMAUG` for `730 days`, claim winnings/settle wagers at 40% discount, and immediately `unstake()` with only a 20% (`2,000 SMAUG`) penalty.
- **PoC:** `test_PUB_M04_minStakeMaxRebate` ([Staking.t.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/audit/test_ir/Staking.t.sol)) — **PASSED**. Staking `10,000 SMAUG` for `730 days` dropped ProbabilityShop fee from `100` to `60 bps` and WagerMarket fee from `50` to `30 bps`; immediate unstake forfeited only `2,000 SMAUG`.
- **Recommended Fix:** Scale fee rebates by staked SMAUG amount or weighted stake rather than a flat `minStakeAmount` threshold.

---

#### [PUB-M-05] Single Bond-Sized Dispute Vetoes Optimistic Resolution and Forces Resolver Dependency
- **Contract:** ProbabilityShop ([ProbabilityShop.sol#L589-L604,L627-L631](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Probability%20Shop/ProbabilityShop.sol#L589-L604))
- **Status:** **Live** (Active Market 0 `requiredBond = 70,470 PLS` vs `8.62M PLS` pool; `DISPUTE_TIMEOUT = 90 days` in `evidence/state_28182196.json`)
- **Actor:** Public (any disputer posting `1×` bond)
- **Impact:** Any single losing bettor can block optimistic settlement for `1%` bond, forcing reliance on the centralized `resolver` EOA (or a 90-day delay to `claimAbandoned`).
- **Description:** `disputeProposal` sets `m.disputed = true` on the very first dispute, permanently disabling `finalizeProposal`. Settlement then depends entirely on `resolverSettle` (Phase B). If the resolver is inactive, funds remain locked until `CHALLENGE_WINDOW + DISPUTE_TIMEOUT` (24h + 90 days).
- **PoC:** `test_PUB_M05_singleDisputeVetoesOptimistic` ([ProbabilityShop.t.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/audit/test_ir/ProbabilityShop.t.sol)) — **PASSED**. Posting a single `1×` bond caused `finalizeProposal` to revert after `CHALLENGE_WINDOW`.
- **Recommended Fix:** Expected design for optimistic oracle + fallback resolver; ensure resolver SLA monitoring and consider shorter `DISPUTE_TIMEOUT`.

---

### Low Severity

- **[PUB-L-01] `DISPUTE_CAP = 50` Allows Bond-Share Dilution on Wrong Proposals** ([ProbabilityShop.sol#L597,L652-L660](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Probability%20Shop/ProbabilityShop.sol#L597)) — *Source-confirmed.* A malicious proposer (or accomplice) can fill up to 50 dispute slots with Sybil addresses to dilute honest disputers' share of the forfeited proposer bond when `proposerCorrect == false`. (Does not block escalation, which already triggers on 1 dispute.)
- **[PUB-L-02] Dust Shareholder Proliferation Slows `process()` Rotation** ([OPUS.sol#L224-L257](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L224-L257), [CODA.sol#L253-L286](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol#L253-L286)) — *Source-confirmed.* Anyone can create arbitrary dust-holding addresses (currently `373` OPUS / `293` CODA shareholders), increasing the number of transactions needed for `process(500000)` to complete one full cycle.
- **[PUB-L-03] Constant-Product AMM Rounding Slightly Favors Traders** ([ProbabilityShop.sol#L386-L428](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Probability%20Shop/ProbabilityShop.sol#L386-L428)) — *Source-confirmed.* Floor division in `newCounter = k / newInput` and `newInput = k / newCounter` can yield ~1 wei favorable rounding on a zero-fee buy/sell round-trip; far below gas cost (`minimumBet = 5,000 PLS`).
- **[PUB-L-04] Self-Referral via Second Wallet Grants 20% Fee Discount + 10% Kickback** ([ProbabilityShop.sol#L959-L970](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Probability%20Shop/ProbabilityShop.sol#L959-L970), [WagerMarket.sol#L559-L570](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Outcome%20Exchange/WagerMarket.sol#L559-L570)) — *Source-confirmed.* `_registerReferral` only checks `referrer != user`, so any user can pass a second address they control as `referrer` to capture both the 20% fee discount and 10% referral reward.

---

### Informational

- **[PUB-I-01] Approval & Allowance Exposure — No Arbitrary-`from` Pull Exists** ([SmaugStaking.sol#L122,L387](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug%20Staking/SmaugStaking.sol#L122)) — *PoC verified:* `test_APPR_noThirdPartyPullViaStaking` ([Approvals.t.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/audit/test_ir/Approvals.t.sol)) **PASSED** against live unlimited holder `0x2a73…9eef` (`3,069,422 SMAUG`). **0** live third-party allowances exist to privileged EOAs. Users with standing approvals to `SmaugStaking` (`3` live accounts totaling `4,269,422.14 SMAUG`) may still wish to revoke unused approvals as general hygiene.
- **[PUB-I-02] Classic ERC-20 `approve()` Front-Run Race & Missing Zero-Address Check** ([OPUS.sol#L379-L383](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L379-L383), [CODA.sol#L412-L416](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol#L412-L416)) — Standard ERC-20 `approve` behavior; `transferFrom` handles `~uint256(0)` as infinite allowance.
- **[PUB-I-03] SMAUG `totalSupply()` Constant While Burns Go to `0x…369`** ([Smaug.sol#L80-L95](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol#L80-L95)) — Consistent with `getCirculatingSupply()` (`604.93M` circulating vs `395.07M` burned at `0x…369`).
- **[PUB-I-04] Stranded 262,285 PLS in CODA Token Contract** ([CODA.sol](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol), `evidence/state_28182196.json`) — CODA token contract holds `262,285.09 PLS` (likely from failed `try distributor.depositPlsx` calls or direct transfers); no public path can drain or misroute it (owner `rescuePLS` is Phase B).
- **[PUB-I-05] ProbabilityShop Live Solvency Reconciled to the Wei** — Verified by `test_PUB_solvencyInvariantLive`: `PSHOP.balance == 10,044,311,843,259,286,253,275,033 wei == totalPoolLiabilities + totalBondLiabilities + totalProtocolFees + totalReferralLiabilities`.

---

## 4. Deferred to Phase B (Privileged Roles — Titles Only)

These owner / admin / resolver / arbitrator powers were observed during source review and are **not graded** in Phase A:

- **OPUS / CODA (`owner = 0x6b03…75a3`):** `setFees` (up to 10%), `setIsFeeExempt`, `setIsDividendExempt`, `addPair` / `removeLastPair`, `rescuePLS` / `rescueERC20`, `setSwapBackSettings`, `setDistributorGas` / `setDistributionCriteria`.
- **SMAUG (`owner = 0x4B91…ca92`):** `setReflectionExempt` / `includeInReflection` (re-inclusion resets `tOwned = 0` and falls back to stale `rOwned`), `feeExcluded`, `setVaultWallet`, `updateSwapThresholdPercent`.
- **SmaugStaking (`owner = 0x4B91…ca92`):** `setMinStakeAmount`, `setMinBurnThreshold`, `setPenaltyRecipient`, `rescueExcessSmaug`, `rescueERC20`.
- **ProbabilityShop (`owner/resolver = 0x4B91…ca92`, `admin = 0x886b…eef6`):** `resolverSettle` (arbitrary outcome & bond allocation), `voidMarket`, `resetProposal`, `extendBettingDeadline` / `changeResolutionDeadline`, `sweepUnclaimed`, `setResolver` / `setDevRecipient` / `setStakingRecipient` / `setProtocolFeeSplits`, `setBondFloor` / `setMinimumBet`, `rescuePLS` / `rescueERC20`.
- **WagerMarket (`owner = 0x4B91…ca92`, arbitrators `0x4B91…`, `0xa0E3…`, `0xB7B4…`):** `castArbitrationVote` (3-of-3 panel), `addArbitrator` / `removeArbitrator`, `setPublicWagering`, `setDevRecipient` / `setStakingRecipient` / `setStakerFeeSplit`.

---

## 5. Appendices

### Appendix A: Aderyn Triage (`aderyn 0.6.8`)

Full output: `reports/aderyn.md` (12 `.sol` files, 4,076 nSLOC, 88 detectors: 5 High, 23 Low categories).

| Detector | Hits | Disposition | Notes |
|---|---:|---|---|
| H-1 `abi.encodePacked()` Hash Collision | 2 | **False Positive** | Event string formatting only (`SwapBackFailed`). |
| H-2 Contract locks Ether | 1 | **False Positive** | `CODA.DividendDistributor` forwards PLS in `depositPlsx()`. |
| H-3 ETH transferred without address checks | 8 | **False Positive** | User self-withdrawals or permissionless `expireArbitration`. |
| H-4 Reentrancy: State change after external call | 15 | **False Positive / Mitigated** | Constructors, `nonReentrant`, or `onlyToken`; non-reentrancy dividend accounting bug tracked in `PUB-H-02`. |
| H-5 Contract Name Reused | 21 | **Informational** | Duplicate `Context`/`Ownable`/`IERC20` across standalone files. |
| L-1 `block.timestamp` swap deadline | 3 | **Merged → `PUB-M-01`** | Combined with `amountOutMin = 0`. |
| L-2 Centralization Risk | 59 | **Deferred → Phase B** | Out of Phase A scope. |
| L-3 Costly operations inside loop | 9 | **Merged → `PUB-L-02`** | `OPUS/CODA.process()` loop. |
| L-4 to L-23 | 298 | **Informational / FP** | Code quality, gas, and compiler pragma notes. |

### Appendix B: Live State Snapshot Summary (`evidence/state_28182196.json`)

- **OPUS:** `0.00 PLS` | Self-bal: `545,411,078.05 OPUS` | SwapThreshold: `4,000` | Distributor: `21,264,396.28 PLS` | Shareholders: `373`
- **CODA:** `262,285.09 PLS` | Self-bal: `246,546,617.89 CODA` | SwapThreshold: `4,000` | Distributor: `7,830,161.38 PLSX` | Shareholders: `293`
- **SMAUG:** `202,965.15 PLS` | Self-bal: `15,235.06 SMAUG` | Threshold: `60,493.13` | Burned (`0x…369`): `395,068,676.08` | Circulating: `604,931,323.92`
- **SmaugStaking:** `39,689.33 PLS` | `34,859,049.41 SMAUG` | Staked: `34,445,825.88` | Weighted: `137,246,738.86` | MinStake: `10,000`
- **ProbabilityShop:** `10,044,311.84 PLS` | PoolLiab: `9,932,900.00` | BondLiab: `79,121.79` | ProtocolFees: `32,290.05` | Markets: `4` (Market 0 active: `8,616,673 PLS`)
- **WagerMarket:** `1,275.00 PLS` | Wagers: `5` | ActiveArbitrations: `0` | PublicWagering: `true`

### Appendix C: Approval Exposure Table (`evidence/approvals_28182196.json`)

Privileged third-party live non-zero allowances found: **0**

| Token | Spender | Kind | Events | Distinct Owners | Live Non-Zero | Unlimited | Total Exposure |
|---|---|---|---:|---:|---:|---:|---:|
| SMAUG | SmaugStaking (`0x8Fa4a2…`) | protocol | 155 | 41 | 3 | 1 | 4,269,422.14 SMAUG |

### Appendix D: Cross-Contract Dependency Graph

```mermaid
flowchart LR
  SMAUG["SMAUG (0% p2p tax)"] -->|balanceOf / circulating| OPUS_D["OPUS DividendDistributor"]
  SMAUG -->|balanceOf / circulating| CODA_D["CODA DividendDistributor"]
  OPUS -->|swapBack PLS| OPUS_D
  CODA -->|swapBack PLS -> PLSX| CODA_D
  STK["SmaugStaking"] -->|stakingRebateBps| PS["ProbabilityShop"]
  STK -->|stakingRebateBps| WM["WagerMarket"]
  PS -->|staker fee share PLS| STK
  WM -->|staker fee share + forfeits PLS| STK
```

