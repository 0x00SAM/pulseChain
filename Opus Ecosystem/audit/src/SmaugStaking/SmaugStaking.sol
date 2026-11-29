// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
interface IERC20 {
    function balanceOf(address) external view returns (uint256);
    function transfer(address, uint256) external returns (bool);
    function transferFrom(address, address, uint256) external returns (bool);
}
contract Staking {
    uint256 public constant PRECISION             = 1e18;
    uint256 public constant BURN_GRACE            = 4 weeks;
    uint256 public constant BURN_PERIOD           = 10 days;
    uint256 public constant BURN_PERIODS          = 20;      // 20 × 10 days = 200 days
    uint256 public constant BURN_PCT_PER_PERIOD   = 5;       // 5% per period
    uint256 public constant MIN_KEEP_PCT          = 80;
    uint256 public constant TIER_COUNT            = 5;
    address public constant DEAD_ADDRESS          = 0x0000000000000000000000000000000000000369;
    uint256[5] public DURATIONS = [30 days, 90 days, 180 days, 365 days, 730 days];
    uint256[5] public REBATES   = [500, 1000, 2000, 3000, 4000];
    string[5]  public TIER_NAMES = ["Hatchling", "Drake", "Dragon", "Elder Dragon", "Smaug"];
    // Smooth interpolated multiplier (BPS: 100 = 1x, 500 = 5x)
    // Smaug tier is flat at 5x — max duration is 730 days.
    function multiplierForDuration(uint256 d) public view returns (uint256) {
        require(d >= DURATIONS[0], "Too short");
        require(d <= DURATIONS[4], "Too long");
        if (d >= DURATIONS[4]) return 500;
        if (d >= DURATIONS[3]) return _interpolate(d, DURATIONS[3], DURATIONS[4], 300, 500);
        if (d >= DURATIONS[2]) return _interpolate(d, DURATIONS[2], DURATIONS[3], 200, 300);
        if (d >= DURATIONS[1]) return _interpolate(d, DURATIONS[1], DURATIONS[2], 150, 200);
        return _interpolate(d, DURATIONS[0], DURATIONS[1], 100, 150);
    }
    function _interpolate(uint256 d, uint256 d0, uint256 d1, uint256 m0, uint256 m1) internal pure returns (uint256) {
        return m0 + ((d - d0) * (m1 - m0)) / (d1 - d0);
    }
    IERC20  public immutable smaug;
    address public owner;
    address public penaltyRecipient;
    uint256 public minStakeAmount;
    uint256 public minBurnThreshold;
    uint256 public totalStaked;
    uint256 public totalWeightedStake;
    uint256 public stakeCount;
    uint256 public totalStakers;
    uint256 public smaugBurnReserve;
    uint256 public plsAccPerWeightedShare;
    uint256 public plsTotalPending;
    uint256 public plsTotalDistributed;
    uint256 public plsUndistributed;
    mapping(uint256 => uint256) public plsRewardDebt;
    mapping(uint256 => uint256) public plsRewardPending;
    // ─── Weighted Smaug reward pool
    // Receives redistributed abandoned principal and notified Smaug rewards.
    uint256 public smaugAccPerWeightedShare;
    uint256 public smaugTotalPending;
    uint256 public smaugTotalDistributed;
    uint256 public smaugUndistributed;
    mapping(uint256 => uint256) public smaugRewardDebt;
    mapping(uint256 => uint256) public smaugRewardPending;
    // ─── Smaug reflection pool (1x, principal-proportional)
    uint256 public totalReflectionPrincipal;
    uint256 public accSmaugReflectionPerStaked;
    uint256 public totalSmaugReflectionPending;
    mapping(uint256 => uint256) public smaugReflectionDebt;
    mapping(uint256 => uint256) public smaugReflectionPending;
    // ─── Lifetime reward accounting (kept & forfeited), PLS & SMAUG.
    //     SMAUG figures bake reward + reflection into a single number.
    mapping(uint256 => uint256) public claimedPLSByStake;
    mapping(uint256 => uint256) public claimedSmaugByStake;
    mapping(uint256 => uint256) public forfeitedPLSByStake;
    mapping(uint256 => uint256) public forfeitedSmaugByStake;
    mapping(address => uint256) public claimedPLSByUser;
    mapping(address => uint256) public claimedSmaugByUser;
    mapping(address => uint256) public forfeitedPLSByUser;
    mapping(address => uint256) public forfeitedSmaugByUser;
    // Lifetime total of rewards reclaimed from abandoned stakes and handed
    // back to active stakers.
    uint256 public plsSweptFromAbandoned;
    uint256 public smaugSweptFromAbandoned;
    // ─── Stake data
    struct StakeInfo {
        address owner;
        uint256 amountStaked;
        uint256 stakeStartTime;
        uint256 endTime;
        uint256 tierIndex;
        uint256 weightedAmount;
    }
    mapping(uint256 => StakeInfo) public stakes;
    // Internal — external access is via getUserStakeIds() / userStakeCount() below.
    mapping(address => uint256[]) internal userStakeIds;
    mapping(uint256 => uint256) public amountForfeited;
    // Events
    event Staked(address indexed user, uint256 indexed stakeId, uint256 amount, uint256 duration, string tier);
    event Unstaked(address indexed user, uint256 indexed stakeId, uint256 principal, uint256 smaugRewards);
    event RewardClaimed(address indexed user, uint256 indexed stakeId, uint256 plsKept, uint256 plsForfeited, uint256 smaugKept, uint256 smaugForfeited, uint256 reflectionKept, uint256 reflectionForfeited);
    event PLSDistributed(uint256 amount);
    event SmaugDistributed(uint256 amount);
    event SmaugReflectionSwept(uint256 amount);
    event ForfeitureProcessed(uint256 indexed stakeId, uint256 newlyForfeited, uint256 sentToBurnReserve, uint256 redistributed, uint256 principalRemaining);
    event SmaugBurned(uint256 amount);
    event AbandonedRewardsSwept(uint256 indexed stakeId, address indexed stakeOwner, uint256 plsRedistributed, uint256 smaugRedistributed);
    event MinBurnThresholdUpdated(uint256 oldThreshold, uint256 newThreshold);
    event MinStakeAmountUpdated(uint256 oldAmount, uint256 newAmount);
    event PenaltyRecipientUpdated(address indexed newRecipient);
    event OwnershipTransferred(address indexed from, address indexed to);
    modifier onlyOwner()    { require(msg.sender == owner, "Not owner"); _; }
    modifier nonReentrant() { require(!_locked, "Reentrant"); _locked = true; _; _locked = false; }
    bool private _locked;
    constructor() {
        smaug            = IERC20(0xf4754Aa585caBf38537A68660469A17E203D8632);
        owner            = msg.sender;
        penaltyRecipient = msg.sender;
        minStakeAmount   = 10_000 * 1e18;
        minBurnThreshold = 100_000 * 1e18;
    }
    // Stake
    function stake(uint256 amount, uint256 duration) external nonReentrant {
        require(amount >= minStakeAmount, "Below min");
        require(duration <= DURATIONS[4], "Too long");
        uint256 tier = _matchTier(duration);
        _sweepReflections();
        uint256 beforeBal = smaug.balanceOf(address(this));
        require(smaug.transferFrom(msg.sender, address(this), amount), "Fail");
        uint256 received = smaug.balanceOf(address(this)) - beforeBal;
        require(received >= minStakeAmount, "Below min after tax");
        uint256 weighted = (received * multiplierForDuration(duration)) / 100;
        totalStaked              += received;
        totalWeightedStake       += weighted;
        totalReflectionPrincipal += received;
        uint256 stakeId = stakeCount++;
        stakes[stakeId] = StakeInfo({
            owner:          msg.sender,
            amountStaked:   received,
            stakeStartTime: block.timestamp,
            endTime:        block.timestamp + duration,
            tierIndex:      tier,
            weightedAmount: weighted
        });
        _initDebts(stakeId, weighted, received);
        _releaseUndistributed();
        if (userStakeIds[msg.sender].length == 0) totalStakers++;
        userStakeIds[msg.sender].push(stakeId);
        emit Staked(msg.sender, stakeId, received, duration, TIER_NAMES[tier]);
    }
    // Claim rewards
    function claimRewards(uint256 stakeId) external nonReentrant {
        StakeInfo storage s = stakes[stakeId];
        require(s.owner == msg.sender && s.amountStaked > 0, "Invalid");
        require(
            s.weightedAmount > 0 &&
            block.timestamp < s.endTime + BURN_GRACE,
            "Stake in burn phase"
        );
        _sweepReflections();
        _settle(stakeId, s.weightedAmount, s.amountStaked);
        bool isMature = block.timestamp >= s.endTime;
        // claimRewards() is gated to before endTime + BURN_GRACE, so the burn
        // schedule has not started and nothing is forfeited to it here.
        (uint256 plsKeep, uint256 plsForfeit)   = _resolvePending(stakeId, true,  isMature, 100);
        (uint256 smKeep,  uint256 smForfeit)    = _resolvePending(stakeId, false, isMature, 100);
        (uint256 rfKeep,  uint256 rfForfeit)    = _resolveReflection(stakeId, isMature, 100);
        _recordRewardOutcome(
            stakeId, msg.sender,
            plsKeep, plsForfeit,
            smKeep + rfKeep, smForfeit + rfForfeit
        );
        if (plsForfeit > 0)  { _sendPLS(penaltyRecipient, plsForfeit); }
        if (smForfeit  > 0)  { require(smaug.transfer(penaltyRecipient, smForfeit), "Fail"); }
        if (rfForfeit  > 0)  { require(smaug.transfer(penaltyRecipient, rfForfeit), "Fail"); }
        if (plsKeep    > 0)  { _sendPLS(msg.sender, plsKeep); }
        uint256 totalSmaugOut = smKeep + rfKeep;
        if (totalSmaugOut > 0) { require(smaug.transfer(msg.sender, totalSmaugOut), "Fail"); }
        emit RewardClaimed(msg.sender, stakeId, plsKeep, plsForfeit, smKeep, smForfeit, rfKeep, rfForfeit);
    }
    // Unstake
    function unstake(uint256 stakeId) external nonReentrant {
        StakeInfo storage s = stakes[stakeId];
        require(s.owner == msg.sender && s.amountStaked > 0, "Invalid");
        // Ordering matters for reflections. If the stake is past grace, it removes
        // from reflection eligibility (via burn processing) before sweeping, so a
        // final sweep doesn't credit the expiring stake. Otherwise, it can be swept then
        // settled as normal.
        bool inBurnPhase = block.timestamp >= s.endTime + BURN_GRACE;
        if (inBurnPhase) {
            _processBurnInternal(stakeId);   // settles + removes from pools internally
            _sweepReflections();
        } else {
            _sweepReflections();
            // no reflection accrual if already zero-weighted
            uint256 reflPrincipal = s.weightedAmount > 0 ? s.amountStaked : 0;
            _settle(stakeId, s.weightedAmount, reflPrincipal);
        }
        bool isMature = block.timestamp >= s.endTime;

        uint256 principal = s.amountStaked - amountForfeited[stakeId];
        if (!isMature) {
            (principal,) = _penaltyAmount(stakeId, s.amountStaked);
            totalStaked -= s.amountStaked;
        } else {
            totalStaked -= principal;
        }

        // Remove from active pools (if not already removed by burn phase).
        if (s.weightedAmount > 0) {
            totalWeightedStake       -= s.weightedAmount;
            totalReflectionPrincipal -= s.amountStaked;
        }

        // Pool removal above prevents the exiting stake from sharing in its own
        // redistributed forfeiture.
        if (!isMature) {
            _routeEarlyPrincipalForfeiture(
                stakeId,
                s.amountStaked - principal,
                principal
            );
        }

        // Rewards forfeited during the burn phase mirror the principal schedule
        // (5% per 10-day period) and are redistributed to remaining stakers,
        uint256 burnKeepPct = _burnPhaseKeepPct(stakeId);
        (uint256 plsKeep, uint256 plsForfeit) = _resolvePending(stakeId, true,  isMature, burnKeepPct);
        (uint256 smKeep,  uint256 smForfeit)  = _resolvePending(stakeId, false, isMature, burnKeepPct);
        (uint256 rfKeep,  uint256 rfForfeit)  = _resolveReflection(stakeId, isMature, burnKeepPct);
        bool burnForfeit = burnKeepPct < 100;
        // Record reward outcome before deleting stake state below.
        // Per-stake tallies are intentionally NOT deleted, so history survives.
        _recordRewardOutcome(
            stakeId, msg.sender,
            plsKeep, plsForfeit,
            smKeep + rfKeep, smForfeit + rfForfeit
        );
        if (burnForfeit) {
            _redistributePLS(plsForfeit);
            _redistributeSmaug(smForfeit + rfForfeit);
        } else {
            // Pre-maturity early-exit penalty keeps its existing destination.
            if (plsForfeit > 0) { _sendPLS(penaltyRecipient, plsForfeit); }
            if (smForfeit  > 0) { require(smaug.transfer(penaltyRecipient, smForfeit), "Fail"); }
            if (rfForfeit  > 0) { require(smaug.transfer(penaltyRecipient, rfForfeit), "Fail"); }
        }
        if (plsKeep    > 0) { _sendPLS(msg.sender, plsKeep); }
        uint256 totalSmaugOut = principal + smKeep + rfKeep;
        if (totalSmaugOut > 0) { require(smaug.transfer(msg.sender, totalSmaugOut), "Fail"); }
        emit RewardClaimed(msg.sender, stakeId, plsKeep, plsForfeit, smKeep, smForfeit, rfKeep, rfForfeit);
        emit Unstaked(msg.sender, stakeId, principal, smKeep + rfKeep);
        _removeUserStake(msg.sender, stakeId);
        if (userStakeIds[msg.sender].length == 0) totalStakers--;
        delete stakes[stakeId];
        delete amountForfeited[stakeId];
        delete plsRewardDebt[stakeId];
        delete plsRewardPending[stakeId];
        delete smaugRewardDebt[stakeId];
        delete smaugRewardPending[stakeId];
        delete smaugReflectionDebt[stakeId];
        delete smaugReflectionPending[stakeId];
    }
    // Routes pre-maturity principal forfeiture with the same 50/50 model used
    // by the post-grace abandonment burn schedule.
    function _routeEarlyPrincipalForfeiture(
        uint256 stakeId,
        uint256 forfeited,
        uint256 remainingPrincipal
    ) internal {
        if (forfeited == 0) return;
        uint256 toBurn    = forfeited / 2;
        uint256 toRewards = forfeited - toBurn;
        smaugBurnReserve += toBurn;
        _distributeSmaugReward(toRewards);
        emit ForfeitureProcessed(
            stakeId,
            forfeited,
            toBurn,
            toRewards,
            remainingPrincipal
        );
    }

    // Burn mechanics
    function processBurn(uint256 stakeId) external nonReentrant {
        StakeInfo storage s = stakes[stakeId];
        require(s.amountStaked > 0, "Invalid");
        require(block.timestamp >= s.endTime + BURN_GRACE, "Grace period active");
        _processBurnInternal(stakeId);
        _sweepReflections();
    }
    function _processBurnInternal(uint256 stakeId) internal {
        StakeInfo storage s = stakes[stakeId];
        uint256 scheduleStart = s.endTime + BURN_GRACE;
        if (block.timestamp < scheduleStart) return;
        if (s.weightedAmount > 0) {
            _settle(stakeId, s.weightedAmount, s.amountStaked);
            totalWeightedStake       -= s.weightedAmount;
            totalReflectionPrincipal -= s.amountStaked;
            s.weightedAmount = 0;
        }
        uint256 elapsed          = block.timestamp - scheduleStart;
        uint256 periods          = elapsed / BURN_PERIOD;
        if (periods == 0) return;
        if (periods > BURN_PERIODS) periods = BURN_PERIODS;
        uint256 totalDue      = (s.amountStaked * BURN_PCT_PER_PERIOD * periods) / 100;
        if (totalDue > s.amountStaked) totalDue = s.amountStaked;
        uint256 alreadyForfeited = amountForfeited[stakeId];
        uint256 newForfeiture    = totalDue > alreadyForfeited ? totalDue - alreadyForfeited : 0;
        if (newForfeiture == 0) return;
        amountForfeited[stakeId] += newForfeiture;
        totalStaked              -= newForfeiture;
        uint256 toBurn    = newForfeiture / 2;
        uint256 toRewards = newForfeiture - toBurn;
        smaugBurnReserve += toBurn;
        if (toRewards > 0) _distributeSmaugReward(toRewards);
        uint256 remaining = s.amountStaked - amountForfeited[stakeId];
        emit ForfeitureProcessed(stakeId, newForfeiture, toBurn, toRewards, remaining);
    }

    function sweepAbandonedRewards(uint256 stakeId) external nonReentrant {
        StakeInfo storage s = stakes[stakeId];
        require(s.amountStaked > 0, "Invalid");
        require(
            block.timestamp >= s.endTime + BURN_GRACE + (BURN_PERIOD * BURN_PERIODS),
            "Burn schedule not complete"
        );
        // Finish forfeiture and remove the stake from the pools, then sweep
        // reflections so nothing further is credited to it. Same ordering as
        // processBurn().
        _processBurnInternal(stakeId);
        _sweepReflections();
        uint256 pls   = plsRewardPending[stakeId];
        uint256 smRew = smaugRewardPending[stakeId];
        uint256 smRfl = smaugReflectionPending[stakeId];
        uint256 smaugTotal = smRew + smRfl;
        require(pls > 0 || smaugTotal > 0, "Nothing to sweep");
        plsRewardPending[stakeId]       = 0;
        smaugRewardPending[stakeId]     = 0;
        smaugReflectionPending[stakeId] = 0;
        plsTotalPending             -= pls;
        smaugTotalPending           -= smRew;
        totalSmaugReflectionPending -= smRfl;
        plsSweptFromAbandoned   += pls;
        smaugSweptFromAbandoned += smaugTotal;
        _redistributePLS(pls);
        _redistributeSmaug(smaugTotal);
        emit AbandonedRewardsSwept(stakeId, s.owner, pls, smaugTotal);
    }
    function isSweepable(uint256 stakeId) public view returns (bool) {
        StakeInfo storage s = stakes[stakeId];
        if (s.amountStaked == 0) return false;
        if (block.timestamp < s.endTime + BURN_GRACE + (BURN_PERIOD * BURN_PERIODS)) return false;
        return plsRewardPending[stakeId] > 0
            || smaugRewardPending[stakeId] > 0
            || smaugReflectionPending[stakeId] > 0;
    }
    function getSweepableStakes(uint256 start, uint256 count)
        external view
        returns (uint256[] memory ids)
    {
        if (start >= stakeCount || count == 0) {
            return new uint256[](0);
        }
        uint256 remaining = stakeCount - start;
        uint256 nToScan   = count < remaining ? count : remaining;
        uint256 end       = start + nToScan;
        uint256 n = 0;
        for (uint256 i = start; i < end; i++) {
            if (isSweepable(i)) n++;
        }
        ids = new uint256[](n);
        uint256 j = 0;
        for (uint256 i = start; i < end; i++) {
            if (isSweepable(i)) ids[j++] = i;
        }
    }
    function burnForfeitedSmaug() external nonReentrant {
        uint256 amount = smaugBurnReserve;
        require(amount >= minBurnThreshold, "Below threshold");
        smaugBurnReserve = 0;
        require(smaug.transfer(DEAD_ADDRESS, amount), "Fail");
        emit SmaugBurned(amount);
    }
    // Reward distribution
    receive() external payable {
        if (msg.value == 0) return;
        _distributePLS(msg.value);
    }
    function notifySmaugReward(uint256 amount) external nonReentrant {
        require(amount > 0, "Zero");
        uint256 beforeBal = smaug.balanceOf(address(this));
        require(smaug.transferFrom(msg.sender, address(this), amount), "Fail");
        uint256 received = smaug.balanceOf(address(this)) - beforeBal;
        require(received > 0, "Nothing received after tax");
        _distributeSmaugReward(received);
    }
    // Admin
    function setMinStakeAmount(uint256 amount) external onlyOwner {
        emit MinStakeAmountUpdated(minStakeAmount, amount);
        minStakeAmount = amount;
    }
    function setMinBurnThreshold(uint256 amount) external onlyOwner {
        require(amount >= 100 * 1e18, "Threshold too low");
        emit MinBurnThresholdUpdated(minBurnThreshold, amount);
        minBurnThreshold = amount;
    }
    function setPenaltyRecipient(address recipient) external onlyOwner {
        require(recipient != address(0), "Zero address");
        penaltyRecipient = recipient;
        emit PenaltyRecipientUpdated(recipient);
    }
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
    function rescueExcessSmaug(address to) external onlyOwner nonReentrant {
        require(to != address(0), "Zero address");
        _sweepReflections();
        uint256 bal      = smaug.balanceOf(address(this));
        uint256 reserved = totalStaked
                         + smaugTotalPending
                         + totalSmaugReflectionPending
                         + smaugUndistributed
                         + smaugBurnReserve;
        require(bal > reserved, "No excess");
        require(smaug.transfer(to, bal - reserved), "Fail");
    }
    // Internal: reward accounting
    function _recordRewardOutcome(
        uint256 stakeId,
        address user,
        uint256 plsKeep,
        uint256 plsForfeit,
        uint256 smaugKeep,   // reward + reflection, kept
        uint256 smaugForfeit // reward + reflection, forfeited
    ) internal {
        if (plsKeep > 0)      { claimedPLSByStake[stakeId]     += plsKeep;      claimedPLSByUser[user]     += plsKeep; }
        if (smaugKeep > 0)    { claimedSmaugByStake[stakeId]   += smaugKeep;    claimedSmaugByUser[user]   += smaugKeep; }
        if (plsForfeit > 0)   { forfeitedPLSByStake[stakeId]   += plsForfeit;   forfeitedPLSByUser[user]   += plsForfeit; }
        if (smaugForfeit > 0) { forfeitedSmaugByStake[stakeId] += smaugForfeit; forfeitedSmaugByUser[user] += smaugForfeit; }
    }
    // Internal: pools
    function _sweepReflections() internal {
        uint256 bal      = smaug.balanceOf(address(this));
        uint256 reserved = totalStaked
                         + smaugTotalPending
                         + totalSmaugReflectionPending
                         + smaugUndistributed
                         + smaugBurnReserve;
        if (bal <= reserved || totalReflectionPrincipal == 0) return;
        uint256 excess = bal - reserved;
        accSmaugReflectionPerStaked += (excess * PRECISION) / totalReflectionPrincipal;
        totalSmaugReflectionPending += excess;
        emit SmaugReflectionSwept(excess);
    }
    function _distributePLS(uint256 a) internal {
        if (a == 0) return;
        if (totalWeightedStake == 0) { plsUndistributed += a; return; }
        uint256 amount = a + plsUndistributed;
        plsUndistributed = 0;
        plsAccPerWeightedShare += (amount * PRECISION) / totalWeightedStake;
        plsTotalPending        += amount;
        plsTotalDistributed    += amount;
        emit PLSDistributed(amount);
    }
    function _distributeSmaugReward(uint256 a) internal {
        if (a == 0) return;
        if (totalWeightedStake == 0) { smaugUndistributed += a; return; }
        uint256 amount = a + smaugUndistributed;
        smaugUndistributed = 0;
        smaugAccPerWeightedShare += (amount * PRECISION) / totalWeightedStake;
        smaugTotalPending        += amount;
        smaugTotalDistributed    += amount;
        emit SmaugDistributed(amount);
    }
    function _redistributePLS(uint256 a) internal {
        if (a == 0) return;
        if (totalWeightedStake == 0) { plsUndistributed += a; return; }
        plsAccPerWeightedShare += (a * PRECISION) / totalWeightedStake;
        plsTotalPending        += a;
        emit PLSDistributed(a);
    }
    function _redistributeSmaug(uint256 a) internal {
        if (a == 0) return;
        if (totalWeightedStake == 0) { smaugUndistributed += a; return; }
        smaugAccPerWeightedShare += (a * PRECISION) / totalWeightedStake;
        smaugTotalPending        += a;
        emit SmaugDistributed(a);
    }
    function _releaseUndistributed() internal {
        if (totalWeightedStake == 0) return;
        if (plsUndistributed > 0) {
            uint256 a = plsUndistributed;
            plsUndistributed = 0;
            plsAccPerWeightedShare += (a * PRECISION) / totalWeightedStake;
            plsTotalPending        += a;
            plsTotalDistributed    += a;
            emit PLSDistributed(a);
        }
        if (smaugUndistributed > 0) {
            uint256 a = smaugUndistributed;
            smaugUndistributed = 0;
            smaugAccPerWeightedShare += (a * PRECISION) / totalWeightedStake;
            smaugTotalPending        += a;
            smaugTotalDistributed    += a;
            emit SmaugDistributed(a);
        }
    }
    function _settle(uint256 sid, uint256 w, uint256 principal) internal {
        if (w > 0) {
            uint256 plsAcc  = (w * plsAccPerWeightedShare)   / PRECISION;
            uint256 smAcc   = (w * smaugAccPerWeightedShare)  / PRECISION;
            if (plsAcc > plsRewardDebt[sid])   plsRewardPending[sid]   += plsAcc - plsRewardDebt[sid];
            if (smAcc  > smaugRewardDebt[sid])  smaugRewardPending[sid] += smAcc  - smaugRewardDebt[sid];
            plsRewardDebt[sid]   = plsAcc;
            smaugRewardDebt[sid] = smAcc;
        }
        // Smaug reflections — principal-proportional, 1x, excludes burn-phase stakes
        if (principal > 0) {
            uint256 rfAcc = (principal * accSmaugReflectionPerStaked) / PRECISION;
            if (rfAcc > smaugReflectionDebt[sid]) smaugReflectionPending[sid] += rfAcc - smaugReflectionDebt[sid];
            smaugReflectionDebt[sid] = rfAcc;
        }
    }
    function _initDebts(uint256 sid, uint256 w, uint256 principal) internal {
        plsRewardDebt[sid]        = (w       * plsAccPerWeightedShare)   / PRECISION;
        smaugRewardDebt[sid]      = (w       * smaugAccPerWeightedShare)  / PRECISION;
        smaugReflectionDebt[sid]  = (principal * accSmaugReflectionPerStaked) / PRECISION;
    }
    // burnKeepPct is only consulted once the stake is mature. Before maturity
    // the quadratic early-exit curve (_penaltyAmount) applies as before.
    function _resolvePending(uint256 sid, bool isPLS, bool isMature, uint256 burnKeepPct)
        internal returns (uint256 keep, uint256 forfeit)
    {
        uint256 pending = isPLS ? plsRewardPending[sid] : smaugRewardPending[sid];
        if (pending == 0) return (0, 0);
        if (isMature) {
            keep    = (pending * burnKeepPct) / 100;
            forfeit = pending - keep;
        } else {
            (keep, forfeit) = _penaltyAmount(sid, pending);
        }
        if (isPLS) {
            plsRewardPending[sid]  = 0;
            plsTotalPending       -= pending;
        } else {
            smaugRewardPending[sid] = 0;
            smaugTotalPending      -= pending;
        }
    }
    function _resolveReflection(uint256 sid, bool isMature, uint256 burnKeepPct)
        internal returns (uint256 keep, uint256 forfeit)
    {
        uint256 pending = smaugReflectionPending[sid];
        if (pending == 0) return (0, 0);
        if (isMature) {
            keep    = (pending * burnKeepPct) / 100;
            forfeit = pending - keep;
        } else {
            (keep, forfeit) = _penaltyAmount(sid, pending);
        }
        smaugReflectionPending[sid]  = 0;
        totalSmaugReflectionPending -= pending;
    }
    function _penaltyAmount(uint256 sid, uint256 a) internal view returns (uint256 k, uint256 f) {
        StakeInfo storage s = stakes[sid];
        if (block.timestamp >= s.endTime) return (a, 0);
        uint256 elapsed  = block.timestamp - s.stakeStartTime;
        uint256 duration = s.endTime - s.stakeStartTime;
        uint256 t        = (elapsed * PRECISION) / duration;
        uint256 tSquared = (t * t) / PRECISION;
        uint256 keepPct  = MIN_KEEP_PCT + ((100 - MIN_KEEP_PCT) * tSquared) / PRECISION;
        if (keepPct > 100) keepPct = 100;
        k = (a * keepPct) / 100;
        f = a - k;
    }
    // Reward keep-percentage during the burn phase, mirroring the principal
    // forfeiture schedule exactly: 5% of rewards forfeited per completed
    // 10-day period, reaching 0% kept after 20 periods (200 days).
    // Before the grace period ends this returns 100 — matured stakes that are
    // still within grace keep everything.
    function _burnPhaseKeepPct(uint256 sid) internal view returns (uint256) {
        StakeInfo storage s = stakes[sid];
        uint256 scheduleStart = s.endTime + BURN_GRACE;
        if (block.timestamp < scheduleStart) return 100;
        uint256 periods = (block.timestamp - scheduleStart) / BURN_PERIOD;
        if (periods >= BURN_PERIODS) return 0;
        return 100 - (periods * BURN_PCT_PER_PERIOD);
    }
    function _matchTier(uint256 d) internal view returns (uint256) {
        for (uint256 i = TIER_COUNT - 1; ; i--) {
            if (d >= DURATIONS[i]) return i;
            if (i == 0) break;
        }
        revert("Short");
    }
    function _sendPLS(address to, uint256 a) internal {
        if (a == 0) return;
        (bool ok,) = payable(to).call{value: a}("");
        require(ok, "PLS transfer failed");
    }
    function _removeUserStake(address u, uint256 sid) internal {
        uint256[] storage ids = userStakeIds[u];
        for (uint256 i = 0; i < ids.length; i++) {
            if (ids[i] == sid) { ids[i] = ids[ids.length - 1]; ids.pop(); return; }
        }
    }
    // View functions
    function pendingPLS(uint256 sid) public view returns (uint256) {
        StakeInfo storage s = stakes[sid];
        if (s.amountStaked == 0 || s.weightedAmount == 0) return plsRewardPending[sid];
        uint256 acc = (s.weightedAmount * plsAccPerWeightedShare) / PRECISION;
        return plsRewardPending[sid] + (acc > plsRewardDebt[sid] ? acc - plsRewardDebt[sid] : 0);
    }
    function pendingSmaugReward(uint256 sid) public view returns (uint256) {
        StakeInfo storage s = stakes[sid];
        if (s.amountStaked == 0 || s.weightedAmount == 0) return smaugRewardPending[sid];
        uint256 acc = (s.weightedAmount * smaugAccPerWeightedShare) / PRECISION;
        return smaugRewardPending[sid] + (acc > smaugRewardDebt[sid] ? acc - smaugRewardDebt[sid] : 0);
    }
    function pendingSmaugReflection(uint256 sid) public view returns (uint256) {
        StakeInfo storage s = stakes[sid];
        if (s.amountStaked == 0) return 0;
        if (s.weightedAmount == 0) return smaugReflectionPending[sid]; // burn-phase: no new accrual
        uint256 acc = (s.amountStaked * accSmaugReflectionPerStaked) / PRECISION;
        return smaugReflectionPending[sid] + (acc > smaugReflectionDebt[sid] ? acc - smaugReflectionDebt[sid] : 0);
    }
    // Combined pending SMAUG (reward + reflection) for one stake.
    function pendingSmaugTotal(uint256 sid) public view returns (uint256) {
        return pendingSmaugReward(sid) + pendingSmaugReflection(sid);
    }
    // All active (non-unstaked) stake IDs for a user, in one call.
    function getUserStakeIds(address user) external view returns (uint256[] memory) {
        return userStakeIds[user];
    }
    function userStakeCount(address user) external view returns (uint256) {
        return userStakeIds[user].length;
    }
    function _isProcessable(uint256 stakeId) internal view returns (bool) {
        StakeInfo storage s = stakes[stakeId];
        if (s.amountStaked == 0) return false;
        uint256 scheduleStart = s.endTime + BURN_GRACE;
        if (block.timestamp < scheduleStart) return false;
        // First processing removes the stake from reward eligibility.
        if (s.weightedAmount > 0) return true;
        uint256 elapsed = block.timestamp - scheduleStart;
        uint256 periods = elapsed / BURN_PERIOD;
        if (periods == 0) return false;
        if (periods > BURN_PERIODS) periods = BURN_PERIODS;
        uint256 totalDue = (s.amountStaked * BURN_PCT_PER_PERIOD * periods) / 100;
        if (totalDue > s.amountStaked) totalDue = s.amountStaked;
        return totalDue > amountForfeited[stakeId];
    }
    // Scans stake IDs [start, start+count) and returns those where processBurn()
    // would do real work. Bounded by `count` so gas stays safe — a keeper pages
    // through in chunks. The returned array is trimmed to the matches found.
    function getProcessableStakes(uint256 start, uint256 count)
        external view
        returns (uint256[] memory ids)
    {
        if (start >= stakeCount || count == 0) {
            return new uint256[](0);
        }
        uint256 remaining = stakeCount - start;
        uint256 nToScan   = count < remaining ? count : remaining;
        uint256 end       = start + nToScan;
        // First pass: count matches so we can size the array exactly.
        uint256 n = 0;
        for (uint256 i = start; i < end; i++) {
            if (_isProcessable(i)) n++;
        }
        // Second pass: collect the matching IDs.
        ids = new uint256[](n);
        uint256 j = 0;
        for (uint256 i = start; i < end; i++) {
            if (_isProcessable(i)) ids[j++] = i;
        }
    }
    // Live pending across every active stake a user holds.
    function totalPendingByUser(address user)
        external view
        returns (uint256 plsPending, uint256 smaugPending)
    {
        uint256[] storage ids = userStakeIds[user];
        for (uint256 i = 0; i < ids.length; i++) {
            uint256 sid = ids[i];
            plsPending   += pendingPLS(sid);
            smaugPending += pendingSmaugReward(sid) + pendingSmaugReflection(sid);
        }
    }
    // One-call rollup of a user's lifetime kept & forfeited totals.
    function rewardTotalsByUser(address user)
        external view
        returns (
            uint256 plsClaimed,
            uint256 smaugClaimed,
            uint256 plsForfeited,
            uint256 smaugForfeited
        )
    {
        plsClaimed     = claimedPLSByUser[user];
        smaugClaimed   = claimedSmaugByUser[user];
        plsForfeited   = forfeitedPLSByUser[user];
        smaugForfeited = forfeitedSmaugByUser[user];
    }
    // One-call rollup of a single stake's lifetime kept & forfeited totals.
    function rewardTotalsByStake(uint256 sid)
        external view
        returns (
            uint256 plsClaimed,
            uint256 smaugClaimed,
            uint256 plsForfeited,
            uint256 smaugForfeited
        )
    {
        plsClaimed     = claimedPLSByStake[sid];
        smaugClaimed   = claimedSmaugByStake[sid];
        plsForfeited   = forfeitedPLSByStake[sid];
        smaugForfeited = forfeitedSmaugByStake[sid];
    }
    function principalRemaining(uint256 sid) external view returns (uint256) {
        StakeInfo storage s = stakes[sid];
        if (s.amountStaked == 0) return 0;
        uint256 forfeited = amountForfeited[sid];
        uint256 scheduleStart = s.endTime + BURN_GRACE;
        if (block.timestamp >= scheduleStart) {
            uint256 elapsed  = block.timestamp - scheduleStart;
            uint256 periods  = elapsed / BURN_PERIOD;
            if (periods > BURN_PERIODS) periods = BURN_PERIODS;
            uint256 totalDue = (s.amountStaked * BURN_PCT_PER_PERIOD * periods) / 100;
            if (totalDue > s.amountStaked) totalDue = s.amountStaked;
            if (totalDue > forfeited) forfeited = totalDue;
        }
        return s.amountStaked > forfeited ? s.amountStaked - forfeited : 0;
    }
    function estimateClaimPenalty(uint256 sid) external view returns (uint256 keepPct, uint256 timeRemaining) {
        StakeInfo storage s = stakes[sid];
        if (block.timestamp >= s.endTime) return (100, 0);
        uint256 elapsed  = block.timestamp - s.stakeStartTime;
        uint256 duration = s.endTime - s.stakeStartTime;
        uint256 t        = (elapsed * PRECISION) / duration;
        uint256 tSquared = (t * t) / PRECISION;
        keepPct = MIN_KEEP_PCT + ((100 - MIN_KEEP_PCT) * tSquared) / PRECISION;
        if (keepPct > 100) keepPct = 100;
        timeRemaining = s.endTime - block.timestamp;
    }
    // Preview what a unstake() right now would return vs. forfeit in principal.
    // Pre-maturity: applies the 80% + 20%*t^2 early-exit curve.
    // In grace (matured, pre-burn): full principal, nothing forfeited.
    // Burn phase: mirrors the 5% per 10 day post grace schedule.
    function previewUnstakePrincipal(uint256 sid)
        external view returns (uint256 returned, uint256 forfeited)
    {
        StakeInfo storage s = stakes[sid];
        if (s.amountStaked == 0) return (0, 0);

        // Pre-maturity: quadratic early-exit curve on the full deposit.
        if (block.timestamp < s.endTime) {
            return _penaltyAmount(sid, s.amountStaked);
        }

        // Matured. Compute total principal forfeited to the burn schedule so far,
        // matching principalRemaining()'s logic.
        uint256 alreadyForfeited = amountForfeited[sid];
        uint256 scheduleStart = s.endTime + BURN_GRACE;
        if (block.timestamp >= scheduleStart) {
            uint256 elapsed  = block.timestamp - scheduleStart;
            uint256 periods  = elapsed / BURN_PERIOD;
            if (periods > BURN_PERIODS) periods = BURN_PERIODS;
            uint256 totalDue = (s.amountStaked * BURN_PCT_PER_PERIOD * periods) / 100;
            if (totalDue > s.amountStaked) totalDue = s.amountStaked;
            if (totalDue > alreadyForfeited) alreadyForfeited = totalDue;
        }

        returned  = s.amountStaked > alreadyForfeited ? s.amountStaked - alreadyForfeited : 0;
        forfeited = s.amountStaked - returned;
    }
    function stakingRebateBps(address u) external view returns (uint256 max) {
        uint256[] storage ids = userStakeIds[u];
        for (uint256 i = 0; i < ids.length; i++) {
            StakeInfo storage s = stakes[ids[i]];
            if (s.amountStaked > 0 && block.timestamp < s.endTime + BURN_GRACE) {
                uint256 r = REBATES[s.tierIndex];
                if (r > max) max = r;
            }
        }
    }
    function rescueERC20(address token, address to, uint256 amount) external onlyOwner {
        require(token != address(smaug), "Use rescueExcessSmaug for SMAUG");
        require(IERC20(token).transfer(to, amount), "Fail");
    }
}