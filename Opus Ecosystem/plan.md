# Opus Ecosystem Audit — Phase A: Public Attack Surface

## Goal Description
Find every way a **member of the public** can steal, freeze, dilute or grief user funds across the six Opus Ecosystem contracts, check each finding against live PulseChain state (chain 369), and prove it with a mainnet-fork Foundry PoC. Owners get the benefit of the doubt for now; the owner/admin/resolver/arbitrator analysis is **Phase B** and starts only on your go-ahead. Roles that anyone can hold (permissionless) are in Phase A. Existing token approvals (given by the public, owners or other roles) are checked as an additional risk factor.

### Progress so far (kept, not redone)
| Item | Status |
|---|---|
| `Opus Ecosystem/audit/` Foundry project; sources copied unchanged (sha256 match in `evidence/src_sha256.txt`) | ✅ |
| Compiler settings from Sourcify. `default` profile (200 runs, no viaIR): OPUS, CODA, SMAUG. `ir` profile (1 run, viaIR): Staking, ProbabilityShop, WagerMarket | ✅ |
| Bytecode check (`evidence/bytecode_check.md`): OPUS, CODA, SMAUG exact match; the other three match modulo immutables. **The source is what's deployed.** | ✅ |
| Full read of OPUS, CODA, SMAUG | ✅ (leads below are preliminary until proven) |

## User Review Required

> [!IMPORTANT]
> **Who counts as "public".** A role is in Phase A only if anyone can hold it with no owner approval.
>
> | Contract | Role | Permissionless? | Phase |
> |---|---|---|---|
> | ProbabilityShop | **Outcome proposer / disputer / finalizer** (`proposeOutcome`, `disputeProposal`, `finalizeProposal`) | ✅ Anyone who posts the bond. An undisputed proposal **settles the market after 24h**, so the public acts as the de-facto resolver. | **A** |
> | ProbabilityShop | `resolver` (settles *disputed* proposals only) | ❌ Owner-set, currently `0x4B91…ca92` (= owner) | B |
> | ProbabilityShop | Admin (`createMarket`, `voidMarket`, `resetProposal`, deadline changes) | ❌ Owner-granted | B |
> | WagerMarket | Wager creator / challenger | ✅ `publicWagering = true` live | **A** |
> | WagerMarket | Arbitrators (3 listed: `0x4B91…` = owner, `0xa0E3…71aE`, `0xB7B4…3C21`) | ❌ Owner-added | B |
> | WagerMarket | `expireArbitration` (anyone, after 14 days); `cancelWager` (creator, owner, or **anyone after `depositDeadline`**) | ✅ for the public paths | **A** |
> | WagerMarket | `voidWager` | Parties only (mutual request) | **A** (as a party) |
> | Staking | Staker, `processBurn`, `sweepAbandonedRewards`, `burnForfeitedSmaug`, `notifySmaugReward`, public `receive()` | ✅ Anyone | **A** |
> | OPUS / CODA / SMAUG | Trader / holder / anyone moving tokens | ✅ | **A** |
>
> **Edge case:** a public attack is still Phase A when it *relies* on an owner role behaving normally (e.g. "disputed markets need the resolver"). I note the dependency but grade it as public.

> [!NOTE]
> **Live state already observed (block ≈ 28.18M):**
> - ProbabilityShop holds **10,044,311 PLS** vs **10,012,022 tracked** (`totalPoolLiabilities` 9,932,900 + `totalBondLiabilities` 79,122), across 4 markets; bond floor 10 PLS. The ~32k PLS surplus must be decomposed into protocol fees / referral liabilities, **not assumed free**.
> - WagerMarket: 5 wagers, 0 active arbitrations, `ARBITRATION_THRESHOLD = 3`, `publicWagering = true`.
> - Staking: holds 39,689 PLS; `minStakeAmount` = 10,000 SMAUG.
> - CODA's token contract holds 262,285 PLS; SMAUG holds 202,965 PLS.
> - All six owners are plain EOAs (no multisig/timelock): `0x6b03…75a3` (OPUS, CODA), `0x4B91…ca92` (SMAUG, Staking, ProbabilityShop, WagerMarket). Relevant to Phase B only.

> [!NOTE]
> **Approval / allowance exposure** is analysed in Phase A for every actor as **read-only evidence** (section 4). Allowances held by privileged wallets (owner EOAs, arbitrators, admins, resolver) are measured and reported with numbers, but any resulting finding is graded in Phase B.

## Open Questions
None blocking. If a public finding needs an owner action to cause harm, it is listed under "Deferred to Phase B" without analysis.

---

## Proposed Changes
All paths are under `Opus Ecosystem/audit/` unless stated.

### 1. Live state snapshot

#### [NEW] `scripts/snapshot.sh`
Bash using only `cast call/balance/code --block $PIN --rpc-url $RPC`. `PIN` = block number at script start. RPC `https://rpc.pulsechain.com`, fallback `https://pulsechain-rpc.publicnode.com`. No `cast send`, no keys. Phase A reads only what public attacks depend on:
- **OPUS/CODA:** `pairs(i)`, `swapThreshold`, `swapEnabled`, fees. Distributor: `totalShares`, `dividendsPerShare`, `totalDividends`, `totalDistributed`, `getShareholderCount`, `minPeriod`, `minDistribution`. PLS/PLSX balances of token and distributor; LP reserves.
- **SMAUG:** `getCirculatingSupply`, `getCurrentSwapThreshold`, `balanceOf(SMAUG)`, PLS balance, pair reserves, `balanceOf(0x…369)`.
- **Staking:** `REBATES[i]`, `DURATIONS[i]`, `minStakeAmount`, `BURN_GRACE`, `BURN_PERIOD(S)`, totals, PLS/SMAUG balances.
- **ProbabilityShop:** per market: pools, deadlines, `proposalActive`, `disputed`, proposer, bond, resolved/voided. Globals: `totalPoolLiabilities`, `totalBondLiabilities`, `totalActiveProposalBonds`, fee/referral liabilities. PLS balance vs. Σ liabilities with the surplus decomposed.
- **WagerMarket:** per wager: status, deadlines. Arbitrator list, `publicWagering`, `totalStakerFees`, referral liabilities, PLS balance.

#### [NEW] `evidence/state_<PIN>.json`, `evidence/state_summary.md`
Source of the "Live / Latent" verdict for each finding.

---

### 2. Static analysis

#### [NEW] `aderyn.toml`
```toml
version = 1
root = "."
src = "src/"
exclude = ["/lib/", "/out/", "/out_ir/", "/cache/", "/cache_ir/", "/test/", "/test_ir/"]
```

#### [NEW] `reports/aderyn.md`
Generated with `aderyn . -o reports/aderyn.md`. Each hit is triaged as **public finding**, **owner-only (Phase B)**, **duplicate** or **false positive** (reason recorded).

---

### 3. Manual review — public attack checklist

#### [NEW] `notes/findings_working.md`
Working list. Fields: ID, contract, lines, actor = public, preconditions, impact, live?, PoC?

**OPUS / CODA**
- *Swap trigger.* `swapBack` runs when `msg.sender != pair && !inSwap && swapEnabled && balance ≥ swapThreshold` ([OPUS.sol#L455](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L455)). It tests the **caller**, not the sender: router-routed sells and plain transfers trigger it; buys from the primary pair do not; only the primary `pair` is excluded, not secondary pairs. The swap uses **`amountOutMin = 0`** ([OPUS.sol#L479-L481](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L479-L481)), so an attacker can force and sandwich it (thresholds: OPUS 2,000 / CODA 4,000 tokens).
- *CODA double sandwich.* The distributor's PLS→PLSX swap also has `0` minimum out ([CODA.sol#L216-L218](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol#L216-L218)), so one trigger exposes two swaps.
- *SMAUG bag-passing boost.* SMAUG wallet-to-wallet transfers are fee-free ([Smaug.sol#L245-L248](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol#L245-L248)), and the OPUS/CODA multiplier is snapshotted at `setShare` time. One ≥1% SMAUG bag can be passed A→B→C, each wallet touching OPUS/CODA to lock in 1.2× weight, with no fees and no flash loan. The weight lasts until `process()` re-syncs that wallet. Measure how long that takes using the live shareholder count and `distributorGas` = 500k. Secondary (costlier) variant: buy SMAUG through the pair (6.5% fee) or flash-borrow it.
- *Lost dividends on re-sync (source-confirmed; PoC to quantify).* `setShare`/`process` overwrite `totalExcluded` with `getCumulativeDividends(newAmount)` without paying first. In OPUS the 30k-gas push can fail for contract holders ([OPUS.sol#L215-L221](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L215-L221)); `process()` resets without paying ([OPUS.sol#L242-L246](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L242-L246)). Determine whether unpaid earnings are lost, stuck in the distributor, or re-claimable by others.
- *Underfunding (CODA, source-confirmed).* `distributeDividend` caps the payout at the PLSX balance but marks the **full** amount as realised ([CODA.sol#L238-L245](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol#L238-L245)). Check whether the shortfall is lost for that holder.
- `process()` gas griefing via many dust shareholder addresses (array growth, cost per iteration).
- `setShare` is wrapped in `try/catch` in the transfer path, so failures silently desync shares.
- OPUS `claimDividend()` wrapper calls the distributor with the token as `msg.sender` (Info/Low; confirm).
- `transferFrom` allowance handling: 0.8 checked arithmetic makes it safe; record as Info.
- Why CODA's **token** contract holds 262k PLS (failed `depositPlsx`?). Check whether any public path can drain or misroute it.

**SMAUG**
- *Swap trigger.* Every sell (`to` is a pair) swaps `currentThreshold` tokens with `amountOutMin = 0`, buys back with min-out `0`, then adds LP with mins `0/0` ([Smaug.sol#L363-L412](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol#L363-L412)): three sandwichable legs per trigger.
- *Wrong amounts.* `swapTokensForPLS` sells only `currentThreshold`, but the 350/100/50 split afterwards uses the **entire** `address(this).balance` ([Smaug.sol#L214-L220](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol#L214-L220)). That includes residual PLS from failed (`try/catch`) buybacks, failed vault calls, and failed or refunded LP adds, which likely explains the ~203k PLS SMAUG holds. `addLiquidityToDeadAddress` also uses `contractSMAUGBalance * 50/500`. Measure the waste and whether an attacker can donate PLS to skew it.
- *Sell-revert DoS lead.* `swapTokensForPLS` is **not** in a `try`; only buyback and LP add are. Test whether a manipulated pool state makes every sell revert.
- Reflection edge cases: `_getCurrentSupply` fallback when excluded balances exceed supply; `tokenFromReflection` rounding; any public path that inflates the rate.
- `totalSupply()` is constant while burns go to `0x…369`; this affects OPUS/CODA multiplier denominators (Info: claim vs. code).

**SmaugStaking**
- *Rebate economics.* Minimum stake is 10,000 SMAUG ([SmaugStaking.sol#L112](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug%20Staking/SmaugStaking.sol#L112)). The rebate is **flat by tier**: DURATIONS 30/90/180/365/730 days → REBATES 500/1000/2000/3000/4000 bps of the protocol fee ([L17-L18](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug%20Staking/SmaugStaking.sol#L17-L18)). It does not scale with stake size and stays active through `BURN_GRACE` (4 weeks) after `endTime`. Test: does the minimum stake in the top tier unlock the max discount on **unlimited** volume in ProbabilityShop (`_protocolFeeBps`) **and** WagerMarket ([WagerMarket.sol#L543](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Outcome%20Exchange/WagerMarket.sol#L543), L780)? Compare with the early-unstake penalty cost.
- *Public `receive()`.* It calls `_distributePLS` ([L380-L383](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug%20Staking/SmaugStaking.sol#L380-L383)). Check whether it can revert (e.g. zero total weight): that would make WagerMarket's staking forfeits and fee pushes revert.
- Reward accounting (`_settle`, `_initDebts`, accumulators): first-staker / zero-weight division, reward capture by staking just before `notifySmaugReward` or a PLS inflow, `_sweepReflections` timing.
- Public cleanup (`processBurn`, `sweepAbandonedRewards`, `burnForfeitedSmaug`): can a third party trigger them early, against a user's interest, or to redirect funds?
- Unbounded `userStakeIds` loops (`stakingRebateBps`, `totalPendingByUser`): self-DoS only, or griefable by others?

**ProbabilityShop** (largest balance, ~10M PLS)
- **Optimistic-resolution attack.** Propose a false outcome with the minimum bond (`max(1% of pool, 10 PLS)`) and hope nobody disputes within 24h. Quantify cost vs. profit with the live pools.
- **Single-dispute veto.** One bond-sized dispute vetoes any optimistic proposal and pushes settlement to the privileged resolver. Forced void via `claimAbandoned` requires resolver inaction for `CHALLENGE_WINDOW + DISPUTE_TIMEOUT` (24h + 90 days, [ProbabilityShop.sol#L855](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Probability%20Shop/ProbabilityShop.sol#L855)); that resolver dependency is **Phase B**. Phase A grades the public veto and the dependency it creates.
- Front-running `proposeOutcome`; timing edges at `resolutionDeadline` and `CHALLENGE_WINDOW`.
- AMM maths (`_quoteBuy`/`_quoteSell`, `buyShares`/`sellShares`): rounding extraction via buy/sell loops, slippage parameters, selling after `bettingDeadline`, rebate ≤ fee.
- Payouts (`claim`, `_calculatePayout`, `claimResidualLiquidity`, `claimVoidRefund`, `claimAbandoned`, `claimBond`, `claimReferralRewards`): double-claim, rounding drain across claimants, reentrancy (cross-function and cross-contract), solvency (`balance ≥ Σ liabilities` at every step).
- Referral self-referral farming.
- *Low lead:* `DISPUTE_CAP = 50`. Filling the 50 slots only dilutes honest disputers' share of a wrong proposer's bond, since one dispute already escalates.

**WagerMarket**
- State machine: Created → Active → Voting → Arbitration → Resolved/Voided; `cancelWager`, `voidWager`, `expireArbitration`. Look for double refunds, stuck funds, vote-deposit accounting.
- Griefing a counterparty: never vote → forced arbitration and vote-deposit forfeits; whether a losing party benefits from `expireArbitration` voids (arbitrators silent for 14 days → full refund, a dependency on Phase B roles).
- *Push-payment bricking.* Winner payout, `_voidBoth` creator/challenger refunds, `_returnVoteDeposit`, `_forfeitToWinner`, `_forfeitToStaking` and the `cancelWager` refund all `require(ok)`. A contract party that rejects PLS can brick the counterparty's payout/refund. Also check `stakingRecipient` (the Staking contract's `receive()`) and referrers.
- Open wagers (`challenger == 0`): front-running acceptance.
- Self-referral farming (`_registerReferral`, `REFERRAL_DURATION`).
- `openWagerIds` growth (spam creation): view-function impact only?

**Cross-contract (public)**
- Staking rebate → ProbabilityShop/WagerMarket fee rebates: cheapest way to hold the max rebate.
- SMAUG balance → OPUS/CODA multipliers (bag-passing, flash); SMAUG burn-wallet balance → multiplier denominator.

---

### 4. Approval / allowance exposure
Question: *can anyone spend approvals that owners, resolvers or the public have already granted?*

**Source-level facts (all six contracts, grep + read):**
- The only `transferFrom` pulls are SmaugStaking `stake()` ([SmaugStaking.sol#L122](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug%20Staking/SmaugStaking.sol#L122)) and `notifySmaugReward()` ([L387](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug%20Staking/SmaugStaking.sol#L387)). Both are `smaug.transferFrom(msg.sender, …)`, so **there is no arbitrary-`from` pull anywhere**.
- ProbabilityShop and WagerMarket are PLS-only (ProbabilityShop declares `transferFrom` in its `IERC20` interface but never calls it).
- No proxies, `delegatecall` or `permit`: the contracts are not upgradeable and have no signature-based approvals.
- Outgoing approvals by protocol contracts: OPUS/CODA set `_allowances[address(this)][router] = max` in the constructor ([OPUS.sol#L350](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Opus/OPUS.sol#L350), [CODA.sol#L383](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Coda/CODA.sol#L383)) to the fixed PulseX V2 router, so only the token itself can make the router pull; SMAUG approves the exact swap/LP amount each time ([Smaug.sol#L368](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol#L368), [L398](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol#L398)).
- **Preliminary conclusion (to be confirmed by PoC):** a user's standing approval (even unlimited) to any Opus contract can only be spent by that same user's own `stake` / `notifySmaugReward` call. Neither the public nor the owner can redirect it through contract code.

**Checklist (Info-level unless something surprising appears):**
- Confirm no arbitrary-`from` pull, no `permit`, no proxy/`delegatecall`.
- OPUS/CODA `approve` has no zero-address check and has the classic approve front-run race (Info).
- `transferFrom` infinite-allowance semantics (`~uint256(0)` is not decremented) (Info).

**Owner-side "moves balances without approval" items, recorded as titles only under *Deferred to Phase B*:**
- SMAUG `setReflectionExempt` / `includeInReflection`: re-inclusion sets `tOwned = 0` and falls back to a stale `rOwned`, which can change an account's balance ([Smaug.sol#L421-L440](file:///home/sam-g/CODING/2026/PulseChain/Opus%20Ecosystem/Smaug/Smaug.sol#L421-L440)).
- Staking `rescueExcessSmaug` / `rescueERC20`, and the `rescue*` scope of ProbabilityShop, OPUS and CODA.
- Owner-changeable recipients that receive pushed funds.

#### [NEW] `scripts/approvals_scan.sh` (+ optional `scripts/approvals_scan.py` for aggregation)
Read-only `cast logs --json` for the `Approval(address,address,uint256)` topic `0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925`. It runs in chunks if the RPC errors (e.g. 500k-block windows), from each token's deployment block to `PIN`.
- **Deployment blocks** (Sourcify): SMAUG 25,770,869; OPUS 26,584,534; CODA 26,674,993; Staking 27,271,528; WagerMarket 27,271,653; ProbabilityShop 27,276,678. For PLSX/WPLS start at 25,000,000.
- **Tokens:** OPUS, CODA, SMAUG, PLSX `0x95B303987A60C71504D99Aa1b13B4DA07b0790ab`, WPLS `0xA1077a294dDE1B09bB078844df40758a5D0f9a27`.
- **Spenders (topic2):**
  - owner EOAs `0x6b03b895f0CF0f109e701204Aa89346E295075a3` and `0x4B91FD8Acd49163Cf9Ecd68962c72415Dc6eca92`;
  - arbitrators `0xa0E34a5b47Eb051179b9B98ff9E32153394071aE` and `0xB7B4a555eEb5A2ffcBc130B718884e885C0C3C21`;
  - ProbabilityShop admins (enumerate from `AdminAdded`/`AdminRemoved` events, then confirm with `isAdmin`) and the resolver;
  - the six protocol contracts and the OPUS/CODA distributors (read `distributor()`).
- For every distinct (owner, spender, token) pair, read **current** state at `PIN`: `allowance(owner, spender)` and `balanceOf(owner)`. Exposure = `min(allowance, balance)`.
- **Outputs:** `evidence/approvals_<PIN>.json` and `evidence/approvals_summary.md` (counts, distinct holders, total exposure per spender and token, number of unlimited allowances).
- **Positive control (recorded):** a preliminary scan found 155 SMAUG `Approval` events with spender = Staking from 41 distinct owners since block 27,271,528, so scanning works over full ranges. A first look found 0 `Approval` events with spender `0x4B91…ca92` on SMAUG or PLSX since block 25,000,000. That zero only counts if the positive control is re-run in the same scan.

**Grading guidance:**
- Allowances to protocol contracts with no arbitrary-`from` path → **Info** (residual hygiene; recommend revoking after staking).
- A live non-zero allowance from third-party users to a privileged EOA → listed with numbers under *Deferred to Phase B* (an EOA spender can `transferFrom` at will), but **surfaced to you immediately**.
- Any arbitrary-`from` path discovered → re-plan trigger.

---

### 5. Mainnet-fork PoCs
`test/` (default profile) for token PoCs; `test_ir/` (ir profile) for Staking/ProbabilityShop/WagerMarket PoCs. Tests talk to the **deployed** contracts through minimal local interfaces, so target sources are not compiled into tests and naming collisions don't arise.

#### [NEW] `test/Base.t.sol` (copied to `test_ir/Base.t.sol`)
```solidity
// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.20;
import "forge-std/Test.sol";

interface IRouter {
    function WPLS() external view returns (address);
    function swapExactETHForTokensSupportingFeeOnTransferTokens(uint, address[] calldata, address, uint) external payable;
    function swapExactTokensForETHSupportingFeeOnTransferTokens(uint, uint, address[] calldata, address, uint) external;
}

abstract contract ForkBase is Test {
    uint256 constant PIN = /* block from evidence/state_<PIN>.json */ 0;
    address constant ROUTER = 0x165C3410fC91EF562C50559f7d2289fEbed552d9;
    address constant WPLS   = 0xA1077a294dDE1B09bB078844df40758a5D0f9a27;
    address constant OPUS   = 0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a;
    address constant CODA   = 0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28;
    address constant SMAUG  = 0xf4754Aa585caBf38537A68660469A17E203D8632;
    address constant STAKING= 0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D;
    address constant PSHOP  = 0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392;
    address constant WAGER  = 0x6FaE169714ba3BE839332785291f798d627BCE8c;
    function setUp() public virtual { vm.createSelectFork("pulse", PIN); }
    function buy(address token, address who, uint256 pls) internal { /* router swap via vm.prank(who) */ }
    function sell(address token, address who, uint256 amt) internal { /* approve + swap */ }
}
```
Attackers are fresh `makeAddr("attacker")` accounts funded with `vm.deal`. **No `vm.prank` of owner, resolver, admin or arbitrator in Phase A**; only time warps may simulate their *absence*.

#### [NEW] PoC files
One test per confirmed Critical/High/Medium finding; names are provisional.

| File | Example tests |
|---|---|
| `test/OpusCoda.t.sol` | `test_<ID>_sandwichSwapBack` (attacker profit vs. distributor loss); `test_<ID>_smaugBagPassingBoost` (boost persists across passed bag; dilution of others measured); `test_<ID>_contractHolderDividendsLost` |
| `test/Smaug.t.sol` | `test_<ID>_sandwichSellTriggeredSwap` (three-leg sandwich); `test_<ID>_sellRevertDoS` (if confirmed) |
| `test_ir/Staking.t.sol` | `test_<ID>_minStakeMaxRebate`; reward-capture timing test |
| `test_ir/ProbabilityShop.t.sol` | `test_<ID>_undisputedFalseOutcome` (cost/profit at live pools); `test_<ID>_singleDisputeVetoesOptimistic` (may warp to show the 90-day outcome, labelled as a resolver-inaction scenario); payout/solvency invariant across all live markets |
| `test_ir/Approvals.t.sol` | `test_APPR_noThirdPartyPullViaStaking` (negative control): pick a real holder with a live unlimited SMAUG allowance to Staking (from the scan); a fresh attacker calls `stake` / `notifySmaugReward`; assert the victim's SMAUG balance and allowance are unchanged, i.e. the attacker can only spend their own tokens |
| `test_ir/WagerMarket.t.sol` | `test_<ID>_revertingWinnerBricksPayout`; state-machine double-refund attempts |

Every test **asserts the damage** (`assertGt(attackerProfit, 0)`, `assertEq(victimClaim, 0)`, or `vm.expectRevert` on the victim's action) and logs PLS amounts with `console2`.

#### [NEW] `reports/forge_test_output.txt`
```bash
cd "Opus Ecosystem/audit"
forge test -vv 2>&1 | tee reports/forge_test_output.txt
FOUNDRY_PROFILE=ir forge test -vv 2>&1 | tee -a reports/forge_test_output.txt
```

---

### 6. Report

#### [NEW] `AUDIT_REPORT.md` (also copied to the artifacts directory)
1. **Investor summary (public attack surface):** per-contract verdict (Safe / Caution / High-risk against public attackers); top risks in plain language; "what a random attacker can do to your money today" table; **"Approval exposure"** subsection answering "can anyone spend the approvals you've already given?"
2. **Scope and method:** pinned block, file hashes, bytecode verdicts, compiler profiles, tool versions (`aderyn --version`, `forge --version`), Phase A boundary and the role table above.
3. **Findings**, ordered Critical → High → Medium → Low → Informational, IDs `PUB-C-01`, `PUB-H-01`, … Each has: contract, `file:line` links, Live/Latent (citing a state-JSON field), preconditions, impact (PLS-denominated where possible), description, PoC test + result (or "source-confirmed because …"), recommended fix.
4. **Deferred to Phase B:** owner-, resolver-, admin- and arbitrator-only issues spotted in passing; titles only, not graded.
5. **Appendices:** aderyn triage, state summary, approval-exposure table (from `approvals_summary.md`), cross-contract dependency graph (mermaid), method notes.

**Severity rubric (public attacker):**

| Severity | Definition |
|---|---|
| Critical | Any address can, now and in a few txs, steal or permanently freeze user principal (escrow, stake, holder balances, ability to sell) |
| High | Principal theft/freeze needing realistic preconditions (timing, no disputer, capital), or theft of most of the yield/fees |
| Medium | Bounded value extraction (sandwich/MEV on protocol swaps, boost gaming, rebate gaming), or griefing/DoS of core flows |
| Low | Minor loss, edge cases, self-harm-only issues |
| Info | Code quality, gas, gaps between product claims and code |

---

### 7. Wrap-up
- `git status` shows only `Opus Ecosystem/audit/**` (plus this plan file) changes; `lib/ out*/ cache*/` ignored; no secrets.
- `git commit -m "audit(phase A): Opus Ecosystem public attack surface + fork PoCs"`, no push.
- Write `walkthrough.md`.
- Stop and wait for your Phase B go-ahead.

```mermaid
flowchart LR
  S[snapshot.sh @PIN] --> M[Manual review]
  A[aderyn] --> M
  AP[approvals_scan.sh] --> M
  M --> F[findings_working.md]
  F --> P[Fork PoCs test/ + test_ir/]
  P --> R[AUDIT_REPORT.md Phase A]
  R --> G{User go-ahead}
  G -->|later| B[Phase B: owner / admin / resolver / arbitrator]
```

## Verification Plan

### Automated Tests
```bash
cd "Opus Ecosystem/audit"
# sources identical to originals
diff <(cd .. && sha256sum Opus/OPUS.sol Coda/CODA.sol Smaug/*.sol "Smaug Staking/SmaugStaking.sol" "Probability Shop/ProbabilityShop.sol" "Outcome Exchange/WagerMarket.sol" | awk '{print $1}' | sort) <(awk '{print $1}' evidence/src_sha256.txt | sort)
forge build && FOUNDRY_PROFILE=ir forge build
python3 scripts/bytecode_check.py          # expect no MISMATCH
forge test -vv && FOUNDRY_PROFILE=ir forge test -vv   # every PoC passes on the fork at PIN
jq . evidence/state_<PIN>.json > /dev/null
bash scripts/approvals_scan.sh
jq . evidence/approvals_<PIN>.json > /dev/null
grep -rn "prank" test test_ir              # review: no owner/admin/resolver/arbitrator pranks
```

### Manual Verification
- Every report finding has a source line link plus a passing PoC or an explicit "source-confirmed because …".
- Every "Live" label cites a field in the state JSON.
- Approval scan: the positive control (SMAUG → Staking events) is present in the output, and each privileged-spender row is re-checked with a direct `cast call <token> "allowance(address,address)(uint256)" <owner> <spender> --block <PIN>`.
- Spot-check two PoCs by re-running them on a different RPC to confirm they are not provider-specific.

## Re-plan triggers
- A **Critical public exploit against live funds** is confirmed: stop and report before continuing.
- The RPC cannot serve fork state at `PIN` and the fallback also fails.
- An arbitrary-`from` token pull or approval-spending path is found in any contract.
- A third-party user has a live non-zero allowance to a privileged EOA (Phase B grading, but report to you immediately).
- A role classified as permissionless turns out to be gated (or the reverse) in a way that changes scope.
