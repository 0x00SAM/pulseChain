// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
/**
 * @notice The Wager Market. A Peer-to-peer wager escrow for PulseChain.
 *
 * Wagers are subjective bets resolved by mutual vote or admin arbitration.
 *     1. Creator proposes wager → deposits PLS → specifies challenger + event date
 *     2. Challenger deposits matching stake within 72h → wager becomes Active
 *     3. After event date, both parties submit their vote (of who won)
 *     4. Both agree → winner auto-paid, no admin needed
 *     5. Disagree, or voting deadline passes without resolution → auto-escalates to arbitration
 *     6. Admin arbitrates → winner paid
 *
 * Fee model:
 *   0.5% of each party's stake deducted at resolution (Smaug-discounted).
 *   No fee on cancellation or refund.
 *
 * Website: opuseco.com
 */
interface ISmaugStaking {
    function stakingRebateBps(address user) external view returns (uint256);
}
contract WagerMarket {
    uint256 public constant BASE_FEE_BPS         = 50;       // 0.5% per party
    uint256 public constant VOTING_WINDOW        = 48 hours; // open voting window after event date
    uint256 public constant MAX_ARBITRATORS      = 5;        // 3-of-5 arbitration panel
    uint256 public constant ARBITRATION_THRESHOLD = 3;       // votes required to resolve
    uint256 public constant ARBITRATION_WINDOW   = 14 days;  // auto-void if unresolved after this
    enum Status {
        Created,
        Active,
        Voting,
        Resolved,
        Arbitration,
        Cancelled,
        Voided
    }
    enum DepositWindow { H24, H48, W1, M1 }
    function _depositWindowSeconds(DepositWindow w) internal pure returns (uint256) {
        if (w == DepositWindow.H24) return 24 hours;
        if (w == DepositWindow.H48) return 48 hours;
        if (w == DepositWindow.W1)  return 7 days;
        return 30 days; // M1
    }
    enum Category { Crypto, Politics, Sports, Macro, PulseChain, Misc }
    struct Wager {
        Category  category;
        address   creator;
        address   challenger;
        uint256   creatorStake;        // PLS deposited by creator
        uint256   challengerStake;     // PLS required from challenger
        uint256   creatorVoteDeposit;  // 5% of creatorStake held as voting incentive
        uint256   challengerVoteDeposit; // 5% of challengerStake held as voting incentive
        string    description;
        uint256   eventDate;
        uint256   depositDeadline;
        uint256   votingDeadline;
        Status    status;
        address   creatorVote;
        address   challengerVote;
        address   winner;
    }
    ISmaugStaking public immutable smaugStaking;
    address      public owner;
    address public devRecipient;
    address public stakingRecipient;
    uint256 public stakerFeeSplitBps = 5000;
    mapping(address => bool) public isArbitrator;
    address[] public arbitratorList;
    mapping(uint256 => mapping(address => address)) public arbitratorVote;
    bool private _locked;
    /// @dev When false, only admins can create wagers.
    bool public publicWagering = true;
    uint256 public wagerCount;
    mapping(uint256 => Wager)        public wagers;
    mapping(address => uint256[])    public userWagers;
    mapping(uint256 => mapping(address => bool)) public voidRequested;
    mapping(uint256 => uint256) public arbitrationStartedAt;
    // Early resolution — each party independently nominates a winner before eventDate.
    // Resolves instantly only if both name the same winner; otherwise no effect.
    mapping(uint256 => mapping(address => address)) public earlyResolutionVote;
    uint256 public activeArbitrations;
    uint256[] public openWagerIds;
    mapping(uint256 => uint256) private _openWagerIndex; // wagerId → index+1 in openWagerIds
    struct Reputation {
        uint256 wagersCreated;
        uint256 wagersWon;
        uint256 wagersLost;
        uint256 wagersDisputed;   // times a wager went to arbitration (either party)
        uint256 correctVotes;     // times voted correctly (got vote deposit back)
        uint256 incorrectVotes;   // times voted incorrectly (lost vote deposit)
        uint256 noVotes;          // times failed to vote (forfeited deposit to staking)
    }
    mapping(address => Reputation) public reputation;
    // 5% of each party's stake held as voting incentive deposit.
    // The 5% is returned on correct vote, forfeited on incorrect vote or no-show.
    uint256 public constant VOTE_DEPOSIT_BPS      = 500;      // 5% voting incentive deposit
    uint256 public constant REFERRAL_DURATION      = 365 days; // referral active period
    uint256 public constant REFERRAL_DISCOUNT_BPS  = 2000;    // 20% off referred user's fee
    uint256 public constant REFERRAL_REWARD_BPS    = 1000;    // 10% of fee paid goes to referrer
    mapping(address => uint256) public protocolFeeAccrued;
    uint256 public totalFeeAccrued;
    uint256 public totalVolume;         // total PLS wagered (creator + challenger stakes on acceptance)
    uint256 public totalResolved;
    uint256 public totalVoided;         // total wagers voided
    uint256 public totalProtocolFees;
    uint256 public totalStakerFees;     // total PLS sent to stakers (protocol fees + forfeited vote deposits)
    uint256 public totalPayouts;        // total PLS paid to winners
    uint256 public totalStandardWagers; // total standard wagers created
    mapping(address => address) public referredBy;
    mapping(address => uint256) public referralStart;
    mapping(address => uint256) public referralRewards;
    uint256 public totalReferralLiabilities;
    mapping(address => uint256) public referralCount;
    event WagerCreated(
        uint256 indexed wagerId,
        Category        category,
        address indexed creator,
        address indexed challenger,
        uint256         creatorStake,
        uint256         challengerStake,
        string          description,
        uint256         eventDate
    );
    event VoteDepositReturned(uint256 indexed wagerId, address indexed party, uint256 amount);
    event VoteDepositForfeited(uint256 indexed wagerId, address indexed party, uint256 amount, address recipient);
    event WagerAccepted(uint256 indexed wagerId, address indexed challenger);
    event VoteSubmitted(uint256 indexed wagerId, address indexed voter, address winner);
    event WagerResolved(uint256 indexed wagerId, address indexed winner, uint256 payout);
    event WagerArbitrated(uint256 indexed wagerId, address indexed winner, uint256 payout);
    event WagerEscalated(uint256 indexed wagerId);
    event EarlyResolutionProposed(uint256 indexed wagerId, address indexed party, address indexed proposedWinner);
    event WagerResolvedEarly(uint256 indexed wagerId, address indexed winner);
    event WagerCancelled(uint256 indexed wagerId, address indexed cancelledBy, uint256 refund);
    event WagerExpired(uint256 indexed wagerId, uint256 refund);
    event WagerVoided(uint256 indexed wagerId, address indexed initiatedBy, uint256 creatorRefund, uint256 challengerRefund);
    event VoidRequested(uint256 indexed wagerId, address indexed requestedBy);
    event ProtocolFeeAccrued(uint256 indexed wagerId, uint256 stakerShare, uint256 devShare);
    event ProtocolFeesWithdrawn(address indexed recipient, uint256 amount);
    event DevRecipientChanged(address indexed oldRecipient, address indexed newRecipient);
    event StakingRecipientChanged(address indexed oldRecipient, address indexed newRecipient);
    event StakerFeeSplitUpdated(uint256 oldBps, uint256 newBps);
    event PublicWageringSet(bool enabled);
    event ArbitratorAdded(address indexed arbitrator);
    event ArbitratorRemoved(address indexed arbitrator);
    event ArbitrationVoteCast(uint256 indexed wagerId, address indexed arbitrator, address indexed proposedWinner);
    event ArbitrationAutoVoided(uint256 indexed wagerId);
    event OwnershipTransferred(address indexed oldOwner, address indexed newOwner);
    event ReferralRegistered(address indexed user, address indexed referrer);
    event ReferralRewardEarned(address indexed referrer, uint256 indexed wagerId, uint256 amount);
    event ReferralRewardClaimed(address indexed referrer, uint256 amount);
    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }
    modifier onlyArbitrator() {
        require(isArbitrator[msg.sender], "Not an arbitrator");
        _;
    }
    modifier nonReentrant() {
        require(!_locked, "Reentrant call");
        _locked = true;
        _;
        _locked = false;
    }
    constructor(address _devRecipient) {
        require(_devRecipient != address(0), "Zero address");
        smaugStaking     = ISmaugStaking(0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D);
        devRecipient     = _devRecipient;
        stakingRecipient = 0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D;
        owner            = msg.sender;
        isArbitrator[msg.sender] = true;
        arbitratorList.push(msg.sender);
    }
    function createWager(
        address       challenger,
        string        calldata description,
        uint256       eventDate,
        DepositWindow depositWindow,
        uint256       challengerStake,
        Category      category,
        address       referrer
    ) external payable nonReentrant returns (uint256 wagerId) {
        require(
            publicWagering || msg.sender == owner || isArbitrator[msg.sender],
            "Public wagering is paused"
        );
        require(challenger != msg.sender,      "Cannot wager with yourself");
        require(challengerStake > 0,           "Challenger stake must be > 0");
        require(eventDate > block.timestamp,   "Event date in past");
        require(bytes(description).length > 0, "Empty description");
        uint256 windowSeconds = _depositWindowSeconds(depositWindow);
        require(block.timestamp + windowSeconds < eventDate, "Deposit window exceeds event date");
        // msg.value must cover creatorStake + 5% vote deposit
        // creatorStake = msg.value * 10000 / 10500 (so deposit = 5% of stake)
        uint256 voteDeposit  = (msg.value * VOTE_DEPOSIT_BPS) / (10000 + VOTE_DEPOSIT_BPS);
        uint256 creatorStake = msg.value - voteDeposit;
        require(creatorStake > 0, "Stake too small");
        wagerId = wagerCount++;
        Wager storage w = wagers[wagerId];
        w.category             = category;
        w.creator              = msg.sender;
        w.challenger           = challenger;
        w.creatorStake         = creatorStake;
        w.challengerStake      = challengerStake;
        w.creatorVoteDeposit   = voteDeposit;
        w.description          = description;
        w.eventDate            = eventDate;
        w.depositDeadline      = block.timestamp + windowSeconds;
        w.votingDeadline       = eventDate + VOTING_WINDOW;
        w.status               = Status.Created;
        _addToOpenWagers(wagerId);
        reputation[msg.sender].wagersCreated++;
        userWagers[msg.sender].push(wagerId);
        totalStandardWagers++;
        _registerReferral(msg.sender, referrer);
        _emitWagerCreated(wagerId, category, msg.sender, challenger, creatorStake, challengerStake, description, eventDate);
    }
    function _emitWagerCreated(
    uint256 wagerId,
    Category cat,
    address creator,
    address challenger,
    uint256 cs,
    uint256 chs,
    string memory desc,
    uint256 eventDate
) private {
    emit WagerCreated(wagerId, cat, creator, challenger, cs, chs, desc, eventDate);
}
    function acceptWager(uint256 wagerId, address referrer) external payable nonReentrant {
        Wager storage w = wagers[wagerId];
        require(w.status == Status.Created, "Not open for acceptance");
        require(block.timestamp <= w.depositDeadline, "Deposit window expired - use cancelWager");
        require(arbitratorList.length >= ARBITRATION_THRESHOLD, "Arbitration panel not ready");
        // For open wagers (challenger == address(0)).
        if (w.challenger == address(0)) {
            require(msg.sender != w.creator, "Creator cannot accept own wager");
            w.challenger = msg.sender;
        } else {
            require(msg.sender == w.challenger, "Not the challenger");
        }
        uint256 voteDeposit       = (msg.value * VOTE_DEPOSIT_BPS) / (10000 + VOTE_DEPOSIT_BPS);
        uint256 challengerStakeIn = msg.value - voteDeposit;
        require(challengerStakeIn == w.challengerStake, "Must cover stake and vote deposit");
        w.challengerVoteDeposit = voteDeposit;
        w.status = Status.Active;
        userWagers[msg.sender].push(wagerId);
        totalVolume += w.creatorStake + w.challengerStake;
        _removeFromOpenWagers(wagerId);
        _registerReferral(msg.sender, referrer);
        emit WagerAccepted(wagerId, msg.sender);
    }
    function submitVote(uint256 wagerId, address winner) external nonReentrant {
        Wager storage w = wagers[wagerId];
        require(w.status == Status.Active || w.status == Status.Voting,  "Not in voting phase");
        require(block.timestamp >= w.eventDate,                          "Event date not reached");
        require(block.timestamp <= w.votingDeadline,                     "Voting window closed");
        require(winner == w.creator || winner == w.challenger,           "Invalid winner");
        require(msg.sender == w.creator || msg.sender == w.challenger,   "Not a party");
        if (w.status == Status.Active) w.status = Status.Voting;
        if (msg.sender == w.creator) {
            require(w.creatorVote == address(0),    "Already voted");
            w.creatorVote = winner;
        } else {
            require(w.challengerVote == address(0), "Already voted");
            w.challengerVote = winner;
        }
        emit VoteSubmitted(wagerId, msg.sender, winner);
        if (w.creatorVote != address(0) && w.challengerVote != address(0)) {
            if (w.creatorVote == w.challengerVote) {
                uint256 creatorDeposit     = w.creatorVoteDeposit;
                uint256 challengerDeposit  = w.challengerVoteDeposit;
                w.creatorVoteDeposit    = 0;
                w.challengerVoteDeposit = 0;
                _returnVoteDeposit(wagerId, w.creator,     creatorDeposit);
                _returnVoteDeposit(wagerId, w.challenger,  challengerDeposit);
                _resolve(wagerId, w.creatorVote, false);
            } else {
                _enterArbitration(wagerId);
            }
        }
    }
    /**
     * @notice Resolve a wager early, before its event date, by mutual agreement.
     *         Each party independently nominates a winner. Nothing happens unless both
     *         name the same winner — then the winner is paid immediately and both vote
     *         deposits are returned. If they disagree or one doesn't act, the wager
     *         simply continues on its normal timetable. No arbitration, no penalty.
     */
    function proposeEarlyResolution(uint256 wagerId, address winner) external nonReentrant {
        Wager storage w = wagers[wagerId];
        require(w.status == Status.Active, "Wager not active");
        require(block.timestamp < w.eventDate, "Use normal voting");
        require(msg.sender == w.creator || msg.sender == w.challenger, "Not a party");
        require(winner == w.creator || winner == w.challenger, "Invalid winner");
        earlyResolutionVote[wagerId][msg.sender] = winner;
        emit EarlyResolutionProposed(wagerId, msg.sender, winner);
        address other = msg.sender == w.creator ? w.challenger : w.creator;
        if (earlyResolutionVote[wagerId][other] == winner) {
            uint256 creatorDeposit = w.creatorVoteDeposit;
            uint256 challengerDeposit = w.challengerVoteDeposit;
            w.creatorVoteDeposit = 0;
            w.challengerVoteDeposit = 0;
            _returnVoteDeposit(wagerId, w.creator, creatorDeposit);
            _returnVoteDeposit(wagerId, w.challenger, challengerDeposit);
            _resolve(wagerId, winner, false);
            emit WagerResolvedEarly(wagerId, winner);
            }
        }
    function escalateToArbitration(uint256 wagerId) external nonReentrant {
        Wager storage w = wagers[wagerId];
        require(w.status == Status.Active || w.status == Status.Voting,  "Cannot escalate");
        require(block.timestamp > w.votingDeadline,                      "Voting window still open");
        if (w.creatorVote == address(0) && w.creatorVoteDeposit > 0) {
            reputation[w.creator].noVotes++;
            _forfeitToStaking(wagerId, w.creator, w.creatorVoteDeposit);
            w.creatorVoteDeposit = 0;
        }
        if (w.challengerVote == address(0) && w.challengerVoteDeposit > 0) {
            reputation[w.challenger].noVotes++;
            _forfeitToStaking(wagerId, w.challenger, w.challengerVoteDeposit);
            w.challengerVoteDeposit = 0;
        }
        _enterArbitration(wagerId);
    }
    function castArbitrationVote(
        uint256 wagerId,
        address winner
    ) external onlyArbitrator nonReentrant {
        Wager storage w = wagers[wagerId];
        require(w.status == Status.Arbitration,               "Not in arbitration");
        require(winner == w.creator || winner == w.challenger, "Invalid winner");
        require(arbitratorVote[wagerId][msg.sender] == address(0), "Already voted");
        require(
            arbitratorList.length >= ARBITRATION_THRESHOLD,
            "Not enough arbitrators - owner must add more before arbitration can resolve"
        );
        arbitratorVote[wagerId][msg.sender] = winner;
        emit ArbitrationVoteCast(wagerId, msg.sender, winner);
        uint256 votesForWinner = 0;
        for (uint256 i = 0; i < arbitratorList.length; i++) {
            if (arbitratorVote[wagerId][arbitratorList[i]] == winner) {
                votesForWinner++;
            }
        }
        if (votesForWinner >= ARBITRATION_THRESHOLD) {
            _resolve(wagerId, winner, true);
        }
    }
    function _resolve(
        uint256 wagerId,
        address winner,
        bool    arbitrated
    ) internal {
        Wager storage w = wagers[wagerId];
        if (w.status == Status.Arbitration) activeArbitrations--;
        w.status = Status.Resolved;
        w.winner = winner;
        address loser = winner == w.creator ? w.challenger : w.creator;
        reputation[winner].wagersWon++;
        reputation[loser].wagersLost++;
        if (arbitrated) {
            reputation[w.creator].wagersDisputed++;
            reputation[w.challenger].wagersDisputed++;
        }
        if (arbitrated) {
            bool creatorVotedCorrectly    = w.creatorVote    == winner;
            bool challengerVotedCorrectly = w.challengerVote == winner;
            if (w.creatorVoteDeposit > 0) {
                if (creatorVotedCorrectly) {
                    reputation[w.creator].correctVotes++;
                    _returnVoteDeposit(wagerId, w.creator, w.creatorVoteDeposit);
                } else {
                    reputation[w.creator].incorrectVotes++;
                    _forfeitToWinner(wagerId, w.creator, w.creatorVoteDeposit, winner);
                }
                w.creatorVoteDeposit = 0;
            }
            if (w.challengerVoteDeposit > 0) {
                if (challengerVotedCorrectly) {
                    reputation[w.challenger].correctVotes++;
                    _returnVoteDeposit(wagerId, w.challenger, w.challengerVoteDeposit);
                } else {
                    reputation[w.challenger].incorrectVotes++;
                    _forfeitToWinner(wagerId, w.challenger, w.challengerVoteDeposit, winner);
                }
                w.challengerVoteDeposit = 0;
            }
        }
        uint256 totalPot      = w.creatorStake + w.challengerStake;
        uint256 creatorFee    = (w.creatorStake    * _feeBps(w.creator))    / 10000;
        uint256 challengerFee = (w.challengerStake * _feeBps(w.challenger)) / 10000;
        uint256 totalFee      = creatorFee + challengerFee;
        uint256 payout        = totalPot - totalFee;
        if (totalFee > 0) {
            uint256 stakerShare = (totalFee * stakerFeeSplitBps) / 10000;
            uint256 devShare    = totalFee - stakerShare;
            uint256 creatorReferral    = _processReferralReward(w.creator,    creatorFee,    wagerId);
            uint256 totalReferral      = creatorReferral;
            {
                uint256 challengerReferral = _processReferralReward(w.challenger, challengerFee, wagerId);
                totalReferral += challengerReferral;
            }
            if (totalReferral > devShare) totalReferral = devShare;
            devShare -= totalReferral;
            if (stakerShare > 0) {
                (bool stakingOk, ) = payable(stakingRecipient).call{value: stakerShare}("");
                if (!stakingOk) {
                    devShare    += stakerShare;
                    stakerShare  = 0;
                } else {
                    totalStakerFees += stakerShare;
                }
            }
            if (devShare > 0) {
                protocolFeeAccrued[devRecipient] += devShare;
                totalFeeAccrued                  += devShare;
            }
            emit ProtocolFeeAccrued(wagerId, stakerShare, devShare);
        }
        (bool ok, ) = payable(winner).call{value: payout}("");
        require(ok, "Payout failed");
        totalResolved++;
        totalProtocolFees += totalFee;
        totalPayouts      += payout;
        if (arbitrated) {
            emit WagerArbitrated(wagerId, winner, payout);
        } else {
            emit WagerResolved(wagerId, winner, payout);
        }
    }
    function cancelWager(uint256 wagerId) external nonReentrant {
        Wager storage w = wagers[wagerId];
        require(w.status == Status.Created, "Wager already accepted or resolved");
        require(
            msg.sender == w.creator          ||
            msg.sender == owner              || // admin: remove spam/malicious unaccepted wagers
            block.timestamp > w.depositDeadline, // anyone: sweep expired wagers
            "Only creator, admin, or after window expiry"
        );
        w.status = Status.Cancelled;
        _removeFromOpenWagers(wagerId);
        (bool ok, ) = payable(w.creator).call{value: w.creatorStake + w.creatorVoteDeposit}("");
        require(ok, "Refund failed");
        if (block.timestamp > w.depositDeadline) {
            emit WagerExpired(wagerId, w.creatorStake);
        } else {
            emit WagerCancelled(wagerId, msg.sender, w.creatorStake);
        }
    }
    function voidWager(uint256 wagerId) external nonReentrant {
        Wager storage w = wagers[wagerId];
        require(
            w.status == Status.Active || w.status == Status.Voting,
            "Cannot void in current status"
        );
        require(msg.sender == w.creator || msg.sender == w.challenger, "Not a party");
        require(!voidRequested[wagerId][msg.sender], "Already requested");
        voidRequested[wagerId][msg.sender] = true;
        emit VoidRequested(wagerId, msg.sender);
        address other = msg.sender == w.creator ? w.challenger : w.creator;
        if (voidRequested[wagerId][other]) {
            _voidBoth(wagerId, msg.sender);
        }
    }
    function _voidBoth(uint256 wagerId, address initiatedBy) internal {
        Wager storage w = wagers[wagerId];
        if (w.status == Status.Arbitration) activeArbitrations--;
        w.status = Status.Voided;
        uint256 creatorRefund     = w.creatorStake + w.creatorVoteDeposit;
        uint256 challengerRefund  = w.challengerStake + w.challengerVoteDeposit;
        (bool ok1, ) = payable(w.creator).call{value: creatorRefund}("");
        require(ok1, "Creator refund failed");
        (bool ok2, ) = payable(w.challenger).call{value: challengerRefund}("");
        require(ok2, "Challenger refund failed");
        emit WagerVoided(wagerId, initiatedBy, creatorRefund, challengerRefund);
        totalVoided++;
    }
    function _returnVoteDeposit(uint256 wagerId, address party, uint256 amount) internal {
        if (amount == 0) return;
        (bool ok, ) = payable(party).call{value: amount}("");
        require(ok, "Vote deposit return failed");
        emit VoteDepositReturned(wagerId, party, amount);
    }
    function _forfeitToWinner(uint256 wagerId, address party, uint256 amount, address winner) internal {
        if (amount == 0) return;
        (bool ok, ) = payable(winner).call{value: amount}("");
        require(ok, "Vote deposit forfeit failed");
        emit VoteDepositForfeited(wagerId, party, amount, winner);
    }
    function _forfeitToStaking(uint256 wagerId, address party, uint256 amount) internal {
        if (amount == 0) return;
        (bool ok, ) = payable(stakingRecipient).call{value: amount}("");
        require(ok, "Vote deposit staking forfeit failed");
        totalStakerFees += amount;
        emit VoteDepositForfeited(wagerId, party, amount, stakingRecipient);
    }
    function _addToOpenWagers(uint256 wagerId) internal {
        _openWagerIndex[wagerId] = openWagerIds.length + 1;
        openWagerIds.push(wagerId);
    }
    function _enterArbitration(uint256 wagerId) internal {
        Wager storage w = wagers[wagerId];
        require(w.status != Status.Arbitration, "Already in arbitration");
        w.status = Status.Arbitration;
        arbitrationStartedAt[wagerId] = block.timestamp;
        activeArbitrations++;
        emit WagerEscalated(wagerId);
    }
    function _removeFromOpenWagers(uint256 wagerId) internal {
        uint256 idx = _openWagerIndex[wagerId];
        if (idx == 0) return; // not in open list
        uint256 arrayIdx = idx - 1;
        uint256 last = openWagerIds[openWagerIds.length - 1];
        openWagerIds[arrayIdx] = last;
        _openWagerIndex[last] = idx;
        openWagerIds.pop();
        delete _openWagerIndex[wagerId];
    }
    function withdrawFees() external nonReentrant {
        uint256 amount = protocolFeeAccrued[msg.sender];
        require(amount > 0, "Nothing to withdraw");
        protocolFeeAccrued[msg.sender] = 0;
        totalFeeAccrued               -= amount;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        require(ok, "Withdrawal failed");
        emit ProtocolFeesWithdrawn(msg.sender, amount);
    }
    // Fee Calculation — Staking Rebate + Referral Discount
    /**
     * @notice Effective fee BPS for a user after staking rebate and referral discount.
     *         Staking rebate: 0–40% off base fee (from SmaugStaking tier).
     *         Referral discount: 20% off base fee if referred, and within 12 months.
     *
     *         Hatchling   (30d)  →  5% rebate
     *         Drake       (90d)  → 10% rebate
     *         Dragon      (180d) → 20% rebate
     *         Elder Dragon (365d) → 30% rebate
     *         Smaug       (730d) → 40% rebate
     */
    function _feeBps(address user) internal view returns (uint256) {
        uint256 stakingRebate  = smaugStaking.stakingRebateBps(user); // 0–4000 (0–40%)
        uint256 referralRebate = _referralDiscountBps(user);          // 0–2000 (0–20%)
        // Both rebates are in BPS representing a % discount on BASE_FEE_BPS.
        // e.g. stakingRebate = 2000 means 20% off the base fee, not 2000 BPS off the fee amount.
        // To convert: actual discount in fee BPS = (BASE_FEE_BPS * rebate) / 10000
        uint256 stakingDiscount  = (BASE_FEE_BPS * stakingRebate)  / 10000;
        uint256 referralDiscount = (BASE_FEE_BPS * referralRebate) / 10000;
        uint256 totalDiscount    = stakingDiscount + referralDiscount;
        return BASE_FEE_BPS - totalDiscount;
    }
    function _referralDiscountBps(address user) internal view returns (uint256) {
        address referrer = referredBy[user];
        if (referrer == address(0)) return 0;
        if (block.timestamp > referralStart[user] + REFERRAL_DURATION) return 0;
        return REFERRAL_DISCOUNT_BPS; // 2000 = 20%
    }
    function _registerReferral(address user, address referrer) internal {
        if (
            referredBy[user] == address(0) &&
            referrer != address(0)         &&
            referrer != user
        ) {
            referredBy[user]    = referrer;
            referralStart[user] = block.timestamp;
            referralCount[referrer]++;
            emit ReferralRegistered(user, referrer);
        }
    }
    function _processReferralReward(
        address user,
        uint256 feePaid,
        uint256 wagerId
    ) internal returns (uint256 referralAmount) {
        address referrer = referredBy[user];
        if (referrer == address(0)) return 0;
        if (block.timestamp > referralStart[user] + REFERRAL_DURATION) return 0;
        referralAmount = (feePaid * REFERRAL_REWARD_BPS) / 10000;
        if (referralAmount == 0) return 0;
        referralRewards[referrer]  += referralAmount;
        totalReferralLiabilities   += referralAmount;
        emit ReferralRewardEarned(referrer, wagerId, referralAmount);
    }
    function getOpenWagers() external view returns (uint256[] memory) {
        return openWagerIds;
    }
    function getReputation(address user) external view returns (Reputation memory) {
        return reputation[user];
    }
    function getReferralInfo(address user) external view returns (
        address referredByAddr,
        uint256 startTime,
        bool    isActive,
        uint256 expiresAt,
        uint256 discountBps,
        uint256 pendingRewards,
        uint256 peopleReferred
    ) {
        referredByAddr = referredBy[user];
        startTime      = referralStart[user];
        if (referredByAddr != address(0)) {
            expiresAt = startTime + REFERRAL_DURATION;
            isActive  = block.timestamp <= expiresAt;
            discountBps = isActive ? REFERRAL_DISCOUNT_BPS : 0;
        }
        pendingRewards = referralRewards[user];
        peopleReferred = referralCount[user];
    }
    function claimReferralRewards() external nonReentrant {
        uint256 amount = referralRewards[msg.sender];
        require(amount > 0, "No referral rewards");
        referralRewards[msg.sender]  = 0;
        totalReferralLiabilities    -= amount;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        require(ok, "Claim failed");
        emit ReferralRewardClaimed(msg.sender, amount);
    }
    function addArbitrator(address _arbitrator) external onlyOwner {
        require(_arbitrator != address(0),               "Zero address");
        require(!isArbitrator[_arbitrator],              "Already arbitrator");
        require(arbitratorList.length < MAX_ARBITRATORS, "Max arbitrators reached");
        require(activeArbitrations == 0,                 "Active arbitration in progress");
        isArbitrator[_arbitrator] = true;
        arbitratorList.push(_arbitrator);
        emit ArbitratorAdded(_arbitrator);
    }
    function removeArbitrator(address _arbitrator) external onlyOwner {
        require(isArbitrator[_arbitrator],                      "Not an arbitrator");
        require(arbitratorList.length > ARBITRATION_THRESHOLD,  "Cannot reduce panel below threshold");
        require(activeArbitrations == 0,                        "Active arbitration in progress");
        isArbitrator[_arbitrator] = false;
        for (uint256 i = 0; i < arbitratorList.length; i++) {
            if (arbitratorList[i] == _arbitrator) {
                arbitratorList[i] = arbitratorList[arbitratorList.length - 1];
                arbitratorList.pop();
                break;
            }
        }
        emit ArbitratorRemoved(_arbitrator);
    }
    function setPublicWagering(bool enabled) external onlyOwner {
        publicWagering = enabled;
        emit PublicWageringSet(enabled);
    }
    /**
     * @notice Trigger auto-void on a wager that has been in Arbitration longer
     *         than ARBITRATION_WINDOW (14 days) without being resolved.
     *         Callable by anyone (permissionless cleanup).
     *         Both parties are then refunded and no fees taken.
     */
    function expireArbitration(uint256 wagerId) external nonReentrant {
        Wager storage w = wagers[wagerId];
        require(w.status == Status.Arbitration, "Not in arbitration");
        require(arbitrationStartedAt[wagerId] > 0, "Arbitration start not recorded");
        require(
            block.timestamp > arbitrationStartedAt[wagerId] + ARBITRATION_WINDOW,
            "Arbitration window still open"
        );
        _voidBoth(wagerId, address(0));
        emit ArbitrationAutoVoided(wagerId);
    }
    function setDevRecipient(address _devRecipient) external onlyOwner {
        require(_devRecipient != address(0), "Zero address");
        emit DevRecipientChanged(devRecipient, _devRecipient);
        devRecipient = _devRecipient;
    }
    function setStakingRecipient(address _stakingRecipient) external onlyOwner {
        require(_stakingRecipient != address(0), "Zero address");
        emit StakingRecipientChanged(stakingRecipient, _stakingRecipient);
        stakingRecipient = _stakingRecipient;
    }
    function setStakerFeeSplit(uint256 _stakerFeeSplitBps) external onlyOwner {
        require(_stakerFeeSplitBps >= 3000,  "Staker share cannot drop below 30%");
        require(_stakerFeeSplitBps <= 9000,  "Must reserve at least 10% for referrals");
        emit StakerFeeSplitUpdated(stakerFeeSplitBps, _stakerFeeSplitBps);
        stakerFeeSplitBps = _stakerFeeSplitBps;
    }
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
    function requiredAcceptanceAmount(uint256 wagerId)
        external view
        returns (uint256 stake, uint256 voteDeposit, uint256 totalRequired)
    {
        require(wagerId < wagerCount, "Invalid wager");
        Wager storage w = wagers[wagerId];
        require(w.status == Status.Created, "Wager not open");
        stake         = w.challengerStake;
        totalRequired = (stake * (10000 + VOTE_DEPOSIT_BPS)) / 10000;
        voteDeposit   = totalRequired - stake;
    }
    function getWagerDetails(uint256 wagerId)
        external view
        returns (
            Wager memory wager,
            bool creatorRequestedVoid,
            bool challengerRequestedVoid,
            uint256 arbitrationStart
        )
    {
        require(wagerId < wagerCount, "Invalid wager");
        wager = wagers[wagerId];
        creatorRequestedVoid    = voidRequested[wagerId][wager.creator];
        challengerRequestedVoid = voidRequested[wagerId][wager.challenger];
        arbitrationStart        = arbitrationStartedAt[wagerId];
    }
    function totalWagerCount() external view returns (uint256) {
        return wagerCount;
    }
    function getWagersPaginated(uint256 start, uint256 count)
        external view
        returns (uint256[] memory ids)
    {
        require(start <= wagerCount, "start out of range");
        uint256 end = start + count;
        if (end > wagerCount) end = wagerCount;
        uint256 n = end - start;
        ids = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            ids[i] = start + i;
        }
    }
    function userWagerCount(address user) external view returns (uint256) {
        return userWagers[user].length;
    }
    function getUserWagers(address user, uint256 start, uint256 count)
        external view
        returns (uint256[] memory ids)
    {
        uint256[] storage all = userWagers[user];
        require(start <= all.length, "start out of range");
        uint256 end = start + count;
        if (end > all.length) end = all.length;
        uint256 n = end - start;
        ids = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            ids[i] = all[start + i];
        }
    }
    function getArbitrationStatus(uint256 wagerId)
        external view
        returns (
            address[] memory arbitrators,
            address[] memory votes,
            uint256 creatorVotes,
            uint256 challengerVotes,
            uint256 startedAt,
            uint256 expiresAt
        )
    {
        require(wagerId < wagerCount, "Invalid wager");
        Wager storage w = wagers[wagerId];
        arbitrators = arbitratorList;
        votes = new address[](arbitratorList.length);
        for (uint256 i = 0; i < arbitratorList.length; i++) {
            address vote = arbitratorVote[wagerId][arbitratorList[i]];
            votes[i] = vote;
            if (vote == w.creator)     creatorVotes++;
            else if (vote == w.challenger) challengerVotes++;
        }
        startedAt = arbitrationStartedAt[wagerId];
        if (startedAt > 0) expiresAt = startedAt + ARBITRATION_WINDOW;
    }
    function openWagerCount() external view returns (uint256) {
        return openWagerIds.length;
    }
    function getUserFeeInfo(address user)
        external view
        returns (
            uint256 baseFeeBps,
            uint256 stakingRebate,
            uint256 referralRebate,
            uint256 effectiveFeeBps
        )
    {
        baseFeeBps      = BASE_FEE_BPS;
        stakingRebate   = smaugStaking.stakingRebateBps(user);
        referralRebate  = _referralDiscountBps(user);
        effectiveFeeBps = _feeBps(user);
    }
    function quoteWager(uint256 wagerId)
        external view
        returns (
            uint256 totalPot,
            uint256 creatorFee,
            uint256 challengerFee,
            uint256 winnerPayout
        )
    {
        require(wagerId < wagerCount, "Invalid wager");
        Wager storage w = wagers[wagerId];
        creatorFee    = (w.creatorStake    * _feeBps(w.creator))    / 10000;
        challengerFee = (w.challengerStake * _feeBps(w.challenger)) / 10000;
        totalPot      = w.creatorStake + w.challengerStake;
        winnerPayout  = totalPot - creatorFee - challengerFee;
    }
    receive() external payable {}
}