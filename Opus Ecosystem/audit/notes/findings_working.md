# Working Findings — Phase A (Public Attack Surface)

Pinned Block: `28182196` (PulseChain Mainnet, Chain ID 369)
Threat Model: Public / permissionless actors only. Privileged roles (owner, admin, resolver, arbitrator) are deferred to Phase B.

## Confirmed / Candidate Findings

### High
- **PUB-H-01** (`ProbabilityShop.sol#L569-L624`): **Optimistic resolution allows anyone to settle a market to a false outcome with a 1% bond if undisputed for 24h.**
  - Live: Market 0 holds 8,616,673 PLS (`remainingMarketBalance`), `bondFloor = 10 PLS`, `BOND_SCALE_BPS = 100` (1% of `yesPool + noPool`). Anyone can post `requiredBond(0)` after `resolutionDeadline`, propose false outcome, and call `finalizeProposal` after 24h if no disputer acts.
  - PoC: `test_PUB_H01_undisputedFalseOutcome`
- **PUB-H-02** (`OPUS.sol#L204-L222,L242-L246`, `CODA.sol#L232-L247,L271-L275`): **DividendDistributor overwrites `totalExcluded` without paying unpaid earnings on `process()` re-sync, 30k-gas push failure (OPUS), or balance-capped payout (CODA) — permanently forfeiting holder dividends.**
  - Live: OPUS distributor holds 21,264,396 PLS (373 shareholders); CODA distributor holds 7,830,161 PLSX (293 shareholders).
  - PoC: `test_PUB_H02_dividendForfeitedOnResync` & `test_PUB_H02_contractHolderDividendsLost`
- **PUB-H-03** (`WagerMarket.sol#L276-L277,L305-L306,L422-L423,L473-L476,L482-L489`): **Push-payment `require(ok)` to counterparty allows a reverting contract party to permanently brick mutual resolution, early resolution, and void refunds.**
  - Live: `publicWagering = true`, 5 wagers created so far, 1,275 PLS balance.
  - PoC: `test_PUB_H03_revertingPartyBricksRefundAndResolution`

### Medium
- **PUB-M-01** (`OPUS.sol#L455,L479-L481`, `CODA.sol#L488,L503-L505`): **Zero-slippage `swapBack()` (`amountOutMin = 0`) and CODA `depositPlsx()` (`amountOutMin = 0`) can be triggered and sandwiched by any user.**
  - Live: OPUS holds 545.4M OPUS (`swapThreshold = 4,000`), CODA holds 246.5M CODA (`swapThreshold = 4,000`). Any router sell or transfer triggers `swapBack` (4,000 tokens per tx).
  - PoC: `test_PUB_M01_sandwichSwapBack`
- **PUB-M-02** (`Smaug.sol#L206-L237,L363-L412`): **SMAUG sell-triggered `swapTokensForPLS` + `buybackBurnSMAUG` + `addLiquidityToDeadAddress` use `amountOutMin = 0` (3 sandwichable legs) and split the entire `address(this).balance`.**
  - Live: SMAUG holds 202,965 PLS and 15,235 SMAUG (`currentSwapThreshold = 60,493`). When contract SMAUG reaches threshold, a single sell triggers all 3 zero-slippage legs + drains accumulated 202,965 PLS.
  - PoC: `test_PUB_M02_sandwichSmaugThreeLegs`
- **PUB-M-03** (`OPUS.sol#L102-L122,L187-L193,L238-L246`, `CODA.sol#L107-L127`, `Smaug.sol#L245-L248`): **SMAUG bag-passing boost allows one ≥1% SMAUG bag to grant 1.2× dividend weight to unlimited OPUS/CODA wallets with zero transfer fees.**
  - Live: Circulating SMAUG = 604.93M (`1% ≈ 6.05M SMAUG`). OPUS has 373 shareholders, `distributorGas = 500,000`.
  - PoC: `test_PUB_M03_smaugBagPassingBoost`
- **PUB-M-04** (`SmaugStaking.sol#L774-L783`, `ProbabilityShop.sol#L942-L948`, `WagerMarket.sol#L542-L552`): **Minimum stake (10,000 SMAUG, 730d tier) unlocks maximum 40% protocol fee rebate on unlimited betting volume.**
  - Live: `minStakeAmount = 10,000 SMAUG`, `REBATES[4] = 4000` (40%).
  - PoC: `test_PUB_M04_minStakeMaxRebate`
- **PUB-M-05** (`ProbabilityShop.sol#L589-L604`): **Single bond-sized dispute (`1%` of pool) vetoes any optimistic proposal and forces settlement onto the privileged resolver (and 90-day abandonment if resolver is inactive).**
  - Live: Market 0 bond is ~1% of pool (~86k PLS vs 8.6M pool).
  - PoC: `test_PUB_M05_singleDisputeVetoesOptimistic`

### Low
- **PUB-L-01** (`ProbabilityShop.sol#L597,L652-L660`): **`DISPUTE_CAP = 50` allows a Sybil proposer/attacker to dilute honest disputers' share of the forfeited proposer bond.**
- **PUB-L-02** (`OPUS.sol#L224-L257`, `CODA.sol#L253-L286`): **Permissionless dust-holder proliferation increases `shareholders.length`, slowing `process()` rotation (currently 373 / 293 shareholders).**
- **PUB-L-03** (`ProbabilityShop.sol#L386-L428`): **Constant-product AMM rounding in `_quoteBuy`/`_quoteSell` favors traders by ~1 wei per buy-sell round-trip (non-profitable after gas).**
- **PUB-L-04** (`ProbabilityShop.sol#L959-L970`, `WagerMarket.sol#L559-L570`): **Self-referral via a Sybil second wallet grants 20% fee discount + 10% referral kickback.**

### Informational
- **PUB-I-01** (`SmaugStaking.sol#L122,L387`, `OPUS.sol#L379-L394`, `CODA.sol#L412-L427`): **Approval / allowance exposure: no arbitrary-`from` pull exists in any contract; standing approvals to SmaugStaking can only be spent by the approver's own call.** (Negative control PoC: `test_APPR_noThirdPartyPullViaStaking`).
- **PUB-I-02** (`OPUS.sol#L379-L383`, `CODA.sol#L412-L416`): **Classic ERC-20 `approve()` front-run race and missing zero-address check.**
- **PUB-I-03** (`Smaug.sol#L80-L95`): **`totalSupply()` stays constant at 1B while burns go to `0x...369` (consistent with `getCirculatingSupply()`).**
- **PUB-I-04** (`CODA.sol` balance): **CODA token contract holds 262,285 PLS (stranded swap/fallback PLS); no public drain path exists.**

## Deferred to Phase B (Owner / Admin / Resolver / Arbitrator — Titles Only)
- OPUS/CODA: `setFees` up to 10%, `setIsFeeExempt`, `setIsDividendExempt`, `addPair`/`removeLastPair`, `rescuePLS`/`rescueERC20`, `setSwapBackSettings`.
- SMAUG: `setReflectionExempt`/`includeInReflection` (stale `rOwned` balance shift), `feeExcluded`, `setVaultWallet`, `updateSwapThresholdPercent`.
- SmaugStaking: `setMinStakeAmount`, `setPenaltyRecipient`, `rescueExcessSmaug`, `rescueERC20`.
- ProbabilityShop: `resolverSettle` arbitrary outcome & bond allocation, `voidMarket`, `resetProposal`, `extendBettingDeadline`/`changeResolutionDeadline`, `sweepUnclaimed`, `setResolver`/`setDevRecipient`/`setStakingRecipient`/`setProtocolFeeSplits`, `rescuePLS`/`rescueERC20`.
- WagerMarket: `castArbitrationVote` (3-of-3/5 collusion), `addArbitrator`/`removeArbitrator`, `setPublicWagering`, `setDevRecipient`/`setStakingRecipient`/`setStakerFeeSplit`.

