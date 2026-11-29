// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ISmaugStaking {
    function stakingRebateBps(address user) external view returns (uint256);
}

interface IERC20 {
    function transfer(address recipient, uint256 amount) external returns (bool);
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
}

error ZeroAddressErr();
error NotOwnerErr();
error NotAdminErr();
error NotResolverErr();
error ReentrantCallErr();
error AlreadyResolvedErr();
error AlreadyVoidedErr();
error MarketVoidedErr();
error MarketResolvedErr();
error MarketNotActiveErr();
error NoActiveProposalErr();
error ProposalAlreadyActiveErr();
error ProposalDisputedErr();
error BettingClosedErr();
error InvalidMarketErr();
error ZeroSharesErr();
error SlippageTooHighErr();
error WrongBondAmountErr();
error TransferFailedErr();
error NotResolvedNormallyErr();
error AlreadyClaimedErr();
error UseVoidRefundErr();
error NothingToClaimErr();
error NoWinningSharesErr();
error OnlySeederErr();
error ResidualClaimedErr();
error WinnerClaimsOutstandingErr();
error NoResidualErr();
error SweepWindowOpenErr();
error NotVoidedErr();
error NothingToRefundErr();
error AlreadyResolvedPlainErr();
error AbandonmentNotMetErr();
error NoBondErr();
error NoFeesErr();
error NoReferralErr();
error BelowMinBetErr();
error InsufficientSharesErr();
error NoExcessErr();
error NotResolvedErr();
error BadInputErr();
error TradesPlacedErr();
error AlreadyAdminErr();
error TooEarlyErr();
error WindowClosedErr();
error AlreadyDisputedErr();
error DisputeCapErr();
error WindowOpenErr();
error NoDisputersErr();
error BondsSettledErr();
error RescueFailedErr();

contract PredictionMarket {
    // ── Constants
    uint256 public constant PROTOCOL_FEE_BPS       = 100;       // 1% base fee on winnings
    uint256 public constant CHALLENGE_WINDOW       = 24 hours;  // dispute window after a proposal
    uint256 public constant MIN_MINIMUM_BET        = 1 ether;   // floor for owner-set minimumBet
    uint256 public constant MIN_LIQUIDITY_PER_SIDE = 100 ether; // floor for market seed per side
    uint256 public constant BOND_SCALE_BPS         = 100;       // proposal bond = 1% of total pool
    uint256 public constant DISPUTE_CAP            = 50;        // max disputers per proposal
    uint256 public constant ABANDONMENT_WINDOW     = 30 days;   // after resolutionDeadline → refunds
    uint256 public constant DISPUTE_TIMEOUT        = 90 days;   // stuck-dispute → abandonment refunds
    uint256 public constant UNCLAIMED_SWEEP_WINDOW = 90 days;   // owner may sweep unclaimed funds after this
    uint256 public constant REFERRAL_DURATION      = 365 days;  // referral active period
    uint256 public constant REFERRAL_DISCOUNT_BPS  = 2000;      // 20% off referred user's fee
    uint256 public constant REFERRAL_REWARD_BPS    = 1000;      // 10% of fee paid to referrer

    enum Category { Crypto, PulseChain, Politics, Sports, Macro, Misc }

    enum Status {
        Betting,
        AwaitingResolution,
        ChallengeWindow,
        Resolved,
        Voided
    }

    struct Market {
        string   question;
        string   resolutionCriteria;
        string   source;
        Category category;
        address  creator;
        uint256  bettingDeadline;
        uint256  resolutionDeadline;
        bool     resolved;
        bool     outcome;
        bool     voided;
        uint256  resolvedAt;
        uint256  yesPool;
        uint256  noPool;
        uint256  seedLiquidity;
        uint256  totalYesShares;
        uint256  totalNoShares;
        uint256  totalVolume;
        uint256  uniqueTraders;
        address  proposer;
        bool     proposedOutcome;
        uint256  proposalTime;
        uint256  proposalBond;
        bool     proposalActive;
        bool     disputed;
        uint256  proposalId;
        bool     seedRecouped;
        uint256  totalNetCollateral;        // outstanding trader principal for void/abandonment
        uint256  settlementPool;            // amount reserved for winners at resolution
        uint256  remainingSettlementPool;   // settlementPool minus what winners have claimed
        uint256  remainingMarketBalance;
        uint256  claimedWinningShares;      // winning shares that have been claimed so far
        bool     residualClaimed;
    }

    struct UserPosition {
        uint256 yesShares;
        uint256 noShares;
        uint256 netCollateral;
        uint256 yesCostBasis;
        uint256 noCostBasis;
        bool hasTraded;
        bool claimed;
        bool voidRefundClaimed;
        uint256 estimatedGrossPayout;
        uint256 estimatedFee;
        uint256 estimatedNetPayout;
        bool canClaimWinnings;
        bool canClaimVoidRefund;
        bool canClaimAbandoned;
        bool canClaimResidual;
        uint256 claimableAmount;
    }

    ISmaugStaking public immutable smaugStaking;
    address public owner;
    address public resolver;
    // Default protocol-fee split: stakers / dev / market seeder
    address public devRecipient;
    address public stakingRecipient;          // SmaugStaking contract — receives via receive()
    uint256 public stakerFeeSplitBps = 5000;  // staker share of protocol fee
    uint256 public seederFeeSplitBps = 2000;  // market-creator share of protocol fee
    // dev share (covers monthly costs) is the remainder: 10_000 - stakerFeeSplitBps - seederFeeSplitBps
    uint256 public bondFloor  = 10 ether;
    uint256 public minimumBet = 5000 ether;
    bool private _locked;

    mapping(address => bool) public isAdmin;
    uint256 public marketCount;
    mapping(uint256 => Market)                       public markets;
    mapping(uint256 => mapping(address => uint256))  public yesShares;
    mapping(uint256 => mapping(address => uint256))  public noShares;
    mapping(uint256 => mapping(address => bool))     public hasTraded;
    mapping(uint256 => mapping(address => bool))     public claimed;
    mapping(uint256 => mapping(address => bool))     public voidRefundClaimed;
    mapping(uint256 => mapping(uint256 => bool))     public proposalBondSettled;
    mapping(uint256 => address[])                    public disputers;
    mapping(uint256 => mapping(address => bool))     public hasDisputed;
    mapping(uint256 => mapping(address => uint256))  public netCollateral;
    mapping(uint256 => mapping(address => uint256))  public yesCostBasis;
    mapping(uint256 => mapping(address => uint256))  public noCostBasis;

    mapping(address => uint256) public bondClaimable;
    uint256 public totalBondLiabilities;
    uint256 public totalActiveProposalBonds;
    mapping(address => uint256) public protocolFeeAccrued;
    uint256 public totalProtocolFees;

    uint256 public totalPoolLiabilities;

    uint256 public cumulativeVolume;
    uint256 public totalTrades;
    uint256 public resolvedMarketCount;
    uint256 public voidedMarketCount;

    mapping(address => address) public referredBy;
    mapping(address => uint256) public referralStart;
    mapping(address => uint256) public referralRewards;
    uint256 public totalReferralLiabilities;

    mapping(address => uint256) public referralCount;

    event AdminAdded(address indexed account);
    event AdminRemoved(address indexed account);
    event BondFloorChanged(uint256 oldAmount, uint256 newAmount);
    event MinimumBetChanged(uint256 oldAmount, uint256 newAmount);
    event ResolverChanged(address indexed oldResolver, address indexed newResolver);
    event DevRecipientChanged(address indexed oldRecipient, address indexed newRecipient);
    event StakingRecipientChanged(address indexed oldRecipient, address indexed newRecipient);
    event ProtocolFeeSplitsUpdated(
        uint256 oldStakerBps,
        uint256 oldSeederBps,
        uint256 newStakerBps,
        uint256 newSeederBps,
        uint256 newDevBps
    );
    event MarketCreated(uint256 indexed marketId, address indexed creator, Category category, string question, uint256 seedPerSide);
    event MarketVoided(uint256 indexed marketId, address indexed admin);
    event ProposalReset(uint256 indexed marketId, address indexed admin, uint256 proposalId);
    event BettingDeadlineExtended(uint256 indexed marketId, uint256 oldDeadline, uint256 newDeadline);
    event ResolutionDeadlineChanged(uint256 indexed marketId, uint256 oldDeadline, uint256 newDeadline);
    event SharesBought(uint256 indexed marketId, address indexed trader, bool side, uint256 plsIn, uint256 sharesOut, uint256 newYesPool, uint256 newNoPool);
    event SharesSold(uint256 indexed marketId, address indexed trader, bool side, uint256 sharesIn, uint256 plsOut, uint256 fee, uint256 newYesPool, uint256 newNoPool);
    event OutcomeProposed(uint256 indexed marketId, address indexed proposer, bool outcome, uint256 bond);
    event ProposalDisputed(uint256 indexed marketId, address indexed disputer, uint256 disputerCount);
    event MarketResolved(uint256 indexed marketId, bool outcome, bool optimistic);
    event BondsAllocated(uint256 indexed marketId, uint256 indexed proposalId, address indexed recipient, uint256 amount);
    event BondClaimed(address indexed claimant, uint256 amount);
    event WinningsClaimed(uint256 indexed marketId, address indexed winner, uint256 payout);
    event VoidRefundClaimed(uint256 indexed marketId, address indexed trader, uint256 amount);
    event SeederResidualClaimed(uint256 indexed marketId, address indexed seeder, uint256 amount);
    event UnclaimedSwept(uint256 indexed marketId, uint256 stakerShare, uint256 devShare);
    event ProtocolFeeAccrued(
        uint256 indexed marketId,
        address indexed seeder,
        uint256 stakerShare,
        uint256 seederShare,
        uint256 devShare
    );
    event ProtocolFeesWithdrawn(address indexed recipient, uint256 amount);
    event ReferralRegistered(address indexed user, address indexed referrer);
    event ReferralRewardEarned(address indexed referrer, uint256 indexed marketId, uint256 amount);
    event ReferralRewardClaimed(address indexed referrer, uint256 amount);
    event OwnershipTransferred(address indexed oldOwner, address indexed newOwner);

    modifier onlyOwner() { if (msg.sender != owner) revert NotOwnerErr(); _; }
    modifier onlyAdmin()  { if (!isAdmin[msg.sender] && msg.sender != owner) revert NotAdminErr(); _; }
    modifier onlyResolver() { if (msg.sender != resolver) revert NotResolverErr(); _; }
    modifier nonReentrant() {
        if (_locked) revert ReentrantCallErr();
        _locked = true;
        _;
        _locked = false;
    }

    constructor(
        address _smaugStaking,
        address _resolver,
        address _devRecipient
    ) {
        if (_smaugStaking == address(0)) revert ZeroAddressErr();
        if (_resolver == address(0)) revert ZeroAddressErr();
        if (_devRecipient == address(0)) revert ZeroAddressErr();
        smaugStaking     = ISmaugStaking(_smaugStaking);
        resolver         = _resolver;
        devRecipient     = _devRecipient;
        stakingRecipient = _smaugStaking;
        owner            = msg.sender;
    }

    // Admin management
    function addAdmin(address account) external onlyOwner {
        if (isAdmin[account]) revert AlreadyAdminErr();
        isAdmin[account] = true;
        emit AdminAdded(account);
    }

    function removeAdmin(address account) external onlyOwner {
        if (!isAdmin[account]) revert NotAdminErr();
        isAdmin[account] = false;
        emit AdminRemoved(account);
    }

    // Market lifecycle
    function createMarket(
        string   calldata question,
        string   calldata resolutionCriteria,
        string   calldata source,
        Category category,
        uint256  bettingDeadline,
        uint256  resolutionDeadline,
        uint256  seedPerSide
    ) external payable onlyAdmin returns (uint256 marketId) {
        if (bettingDeadline <= block.timestamp) revert BadInputErr();
        if (resolutionDeadline <= bettingDeadline) revert BadInputErr();
        if (bytes(question).length == 0) revert BadInputErr();
        if (seedPerSide < MIN_LIQUIDITY_PER_SIDE) revert BadInputErr();
        if (msg.value != seedPerSide * 2) revert BadInputErr();  // fund both sides equally
        marketId = marketCount++;
        Market storage m = markets[marketId];
        m.question           = question;
        m.resolutionCriteria = resolutionCriteria;
        m.source             = source;
        m.category           = category;
        m.creator            = msg.sender;
        m.bettingDeadline    = bettingDeadline;
        m.resolutionDeadline = resolutionDeadline;
        m.yesPool            = seedPerSide;
        m.noPool             = seedPerSide;
        m.seedLiquidity      = seedPerSide;
        m.remainingMarketBalance = msg.value;
        totalPoolLiabilities += msg.value;
        emit MarketCreated(marketId, msg.sender, category, question, seedPerSide);
    }

    function voidMarket(uint256 marketId) external onlyAdmin nonReentrant {
        Market storage m = markets[marketId];
        if (m.resolved) revert AlreadyResolvedErr();
        if (m.voided) revert AlreadyVoidedErr();
        m.voided         = true;
        m.proposalActive = false;
        voidedMarketCount++;
        emit MarketVoided(marketId, msg.sender);

        // Refund any active proposal + disputer bonds.
        uint256 pId = m.proposalId;
        if (m.proposer != address(0) && !proposalBondSettled[marketId][pId]) {
            proposalBondSettled[marketId][pId] = true;
            uint256 disputerCount = disputers[marketId].length;
            uint256 totalBondsForProposal = m.proposalBond * (disputerCount + 1);
            totalActiveProposalBonds -= totalBondsForProposal;
            // Refund proposer
            bondClaimable[m.proposer] += m.proposalBond;
            // Refund disputers
            for (uint256 i = 0; i < disputerCount; i++) {
                bondClaimable[disputers[marketId][i]] += m.proposalBond;
            }
        }
        delete disputers[marketId];
    }

    function resetProposal(uint256 marketId) external onlyAdmin {
        Market storage m = markets[marketId];
        if (m.resolved) revert AlreadyResolvedErr();
        if (m.voided) revert MarketVoidedErr();
        if (!m.proposalActive) revert NoActiveProposalErr();
        address[] storage ds = disputers[marketId];
        uint256 disputerCountAtReset = ds.length;

        address proposer = m.proposer;
        uint256 bond     = m.proposalBond;
        uint256 pId      = m.proposalId;
        m.proposalActive = false;
        m.proposer       = address(0);
        m.proposalBond   = 0;
        m.proposalTime   = 0;
        m.disputed       = false;
        m.proposalId++;
        emit ProposalReset(marketId, msg.sender, pId);
        if (proposer != address(0) && bond > 0 && !proposalBondSettled[marketId][pId]) {
            proposalBondSettled[marketId][pId] = true;
            uint256 totalBondsForProposal = bond * (disputerCountAtReset + 1);
            totalActiveProposalBonds -= totalBondsForProposal;
            // Return proposer bond
            bondClaimable[proposer] += bond;
            // Return disputer bonds
            for (uint256 i = 0; i < disputerCountAtReset; i++) {
                bondClaimable[ds[i]] += bond;
                hasDisputed[marketId][ds[i]] = false;
            }
        }
        delete disputers[marketId];
    }

    // Deadlines can only be adjusted before any trading has happened.
    function extendBettingDeadline(uint256 marketId, uint256 newDeadline) external onlyAdmin {
        Market storage m = markets[marketId];
        if (m.resolved || m.voided) revert MarketNotActiveErr();
        if (m.totalVolume != 0) revert TradesPlacedErr();
        if (newDeadline <= m.bettingDeadline) revert BadInputErr();     // can only extend
        if (newDeadline >= m.resolutionDeadline) revert BadInputErr();  // cannot exceed resolution
        emit BettingDeadlineExtended(marketId, m.bettingDeadline, newDeadline);
        m.bettingDeadline = newDeadline;
    }

    function changeResolutionDeadline(uint256 marketId, uint256 newDeadline) external onlyAdmin {
        Market storage m = markets[marketId];
        if (m.resolved || m.voided) revert MarketNotActiveErr();
        if (m.totalVolume != 0) revert TradesPlacedErr();
        if (newDeadline <= m.bettingDeadline) revert BadInputErr();
        if (newDeadline <= block.timestamp) revert BadInputErr();
        emit ResolutionDeadlineChanged(marketId, m.resolutionDeadline, newDeadline);
        m.resolutionDeadline = newDeadline;
    }

    // ── AMM quoting (constant-product)
    function _quoteBuy(
        uint256 yesPool, uint256 noPool, bool side, uint256 plsIn
    ) internal pure returns (
        uint256 sharesOut, uint256 newYesPool, uint256 newNoPool,
        uint256 pricePerShare, uint256 priceImpactBps
    ) {
        uint256 inputPool   = side ? yesPool : noPool;
        uint256 counterPool = side ? noPool  : yesPool;
        uint256 k           = inputPool * counterPool;
        uint256 newInput    = inputPool + plsIn;
        uint256 newCounter  = k / newInput;
        sharesOut           = counterPool - newCounter;
        if (sharesOut == 0) revert ZeroSharesErr();
        if (side) { newYesPool = newInput; newNoPool = newCounter; }
        else       { newNoPool = newInput; newYesPool = newCounter; }
        pricePerShare = (plsIn * 1e18) / sharesOut;
        uint256 spotBefore = (counterPool * 1e18) / (inputPool + counterPool);
        uint256 spotAfter  = (newCounter  * 1e18) / (newInput  + newCounter);
        if (spotBefore > 0 && spotAfter < spotBefore)
            priceImpactBps = ((spotBefore - spotAfter) * 10000) / spotBefore;
    }

    function _quoteSell(
        uint256 yesPool, uint256 noPool, bool side, uint256 sharesIn
    ) internal pure returns (
        uint256 plsOut, uint256 newYesPool, uint256 newNoPool,
        uint256 pricePerShare, uint256 priceImpactBps
    ) {
        uint256 inputPool   = side ? yesPool : noPool;
        uint256 counterPool = side ? noPool  : yesPool;
        uint256 k           = inputPool * counterPool;
        uint256 newCounter  = counterPool + sharesIn;
        uint256 newInput    = k / newCounter;
        plsOut              = inputPool - newInput;
        if (plsOut == 0) revert ZeroSharesErr();
        if (side) { newYesPool = newInput; newNoPool = newCounter; }
        else       { newNoPool = newInput; newYesPool = newCounter; }
        pricePerShare = (plsOut * 1e18) / sharesIn;
        uint256 spotBefore = (inputPool * 1e18) / (inputPool + counterPool);
        uint256 spotAfter  = (newInput  * 1e18) / (newInput  + newCounter);
        if (spotBefore > 0 && spotAfter < spotBefore)
            priceImpactBps = ((spotBefore - spotAfter) * 10000) / spotBefore;
    }

    function quoteBuy(uint256 marketId, bool side, uint256 plsIn) external view returns (
        uint256 sharesOut, uint256 pricePerShare, uint256 spotPrice,
        uint256 newSpotPrice, uint256 priceImpactBps
    ) {
        Market storage m = markets[marketId];
        if (m.resolved || m.voided) revert MarketNotActiveErr();
        if (block.timestamp >= m.bettingDeadline) revert BettingClosedErr();
        if (plsIn < minimumBet) revert BelowMinBetErr();
        uint256 newYes; uint256 newNo;
        (sharesOut, newYes, newNo, pricePerShare, priceImpactBps) =
            _quoteBuy(m.yesPool, m.noPool, side, plsIn);
        uint256 total    = m.yesPool + m.noPool;
        uint256 newTotal = newYes + newNo;
        spotPrice    = total    > 0 ? (m.yesPool * 1e18) / total    : 0.5e18;
        newSpotPrice = newTotal > 0 ? (newYes    * 1e18) / newTotal : 0.5e18;
        if (!side) { spotPrice = 1e18 - spotPrice; newSpotPrice = 1e18 - newSpotPrice; }
    }

    function quoteSell(uint256 marketId, bool side, uint256 sharesIn) external view returns (
        uint256 plsOut, uint256 pricePerShare, uint256 priceImpactBps
    ) {
        Market storage m = markets[marketId];
        if (m.resolved || m.voided) revert MarketNotActiveErr();
        if (block.timestamp >= m.bettingDeadline) revert BettingClosedErr();
        if (sharesIn == 0) revert ZeroSharesErr();
        (plsOut, , , pricePerShare, priceImpactBps) =
            _quoteSell(m.yesPool, m.noPool, side, sharesIn);
    }

    function spotPrices(uint256 marketId) external view returns (
        uint256 yesProbBps, uint256 noProbBps, uint256 yesPrice, uint256 noPrice
    ) {
        Market storage m = markets[marketId];
        uint256 total = m.yesPool + m.noPool;
        if (total == 0) return (5000, 5000, 0.5e18, 0.5e18);
        yesProbBps = (m.yesPool * 10000) / total;
        noProbBps  = 10000 - yesProbBps;
        yesPrice   = (m.yesPool * 1e18) / total;
        noPrice    = (m.noPool  * 1e18) / total;
    }

    // Trading
    function buyShares(
        uint256 marketId,
        bool    side,
        uint256 minSharesOut,
        address referrer
    ) external payable nonReentrant {
        Market storage m = markets[marketId];
        if (m.resolved) revert MarketResolvedErr();
        if (m.voided) revert MarketVoidedErr();
        if (block.timestamp >= m.bettingDeadline) revert BettingClosedErr();
        if (msg.value < minimumBet) revert BelowMinBetErr();
        _registerReferral(msg.sender, referrer);
        if (!hasTraded[marketId][msg.sender]) {
            hasTraded[marketId][msg.sender] = true;
            m.uniqueTraders++;
        }
        (uint256 sharesOut, uint256 newYes, uint256 newNo, ,) =
            _quoteBuy(m.yesPool, m.noPool, side, msg.value);
        if (sharesOut < minSharesOut) revert SlippageTooHighErr();
        m.yesPool            = newYes;
        m.noPool             = newNo;
        m.totalVolume       += msg.value;
        cumulativeVolume    += msg.value;
        totalTrades++;
        totalPoolLiabilities += msg.value;
        m.remainingMarketBalance += msg.value;
        netCollateral[marketId][msg.sender] += msg.value;
        m.totalNetCollateral += msg.value;
        if (side) {
            yesShares[marketId][msg.sender] += sharesOut;
            m.totalYesShares               += sharesOut;
            yesCostBasis[marketId][msg.sender] += msg.value;
        } else {
            noShares[marketId][msg.sender]  += sharesOut;
            m.totalNoShares                += sharesOut;
            noCostBasis[marketId][msg.sender] += msg.value;
        }
        emit SharesBought(marketId, msg.sender, side, msg.value, sharesOut, newYes, newNo);
    }

    function sellShares(
        uint256 marketId,
        bool    side,
        uint256 sharesIn,
        uint256 minPlsOut
    ) external nonReentrant {
        Market storage m = markets[marketId];
        if (m.resolved) revert MarketResolvedErr();
        if (m.voided) revert MarketVoidedErr();
        if (block.timestamp >= m.bettingDeadline) revert BettingClosedErr();
        if (sharesIn == 0) revert ZeroSharesErr();
        uint256 sharesHeld = side
            ? yesShares[marketId][msg.sender]
            : noShares[marketId][msg.sender];
        if (sharesHeld < sharesIn) revert InsufficientSharesErr();
        (uint256 plsOut, uint256 newYes, uint256 newNo, ,) =
            _quoteSell(m.yesPool, m.noPool, side, sharesIn);
        if (plsOut < minPlsOut) revert SlippageTooHighErr();
        m.yesPool     = newYes;
        m.noPool      = newNo;
        m.totalVolume    += plsOut;
        cumulativeVolume += plsOut;
        totalTrades++;
        // Reduce cost basis pro-rata to shares sold.
        if (side) {
            uint256 basis = yesCostBasis[marketId][msg.sender];
            yesCostBasis[marketId][msg.sender] = basis - (sharesHeld > 0 ? (basis * sharesIn) / sharesHeld : 0);
            yesShares[marketId][msg.sender] -= sharesIn;
            m.totalYesShares -= sharesIn;
        } else {
            uint256 basis = noCostBasis[marketId][msg.sender];
            noCostBasis[marketId][msg.sender] = basis - (sharesHeld > 0 ? (basis * sharesIn) / sharesHeld : 0);
            noShares[marketId][msg.sender]  -= sharesIn;
            m.totalNoShares  -= sharesIn;
        }
        // Reduce tracked principal by the proceeds (capped at remaining principal).
        uint256 principalReduction = plsOut < netCollateral[marketId][msg.sender]
            ? plsOut
            : netCollateral[marketId][msg.sender];
        if (principalReduction > 0) {
            netCollateral[marketId][msg.sender] -= principalReduction;
            m.totalNetCollateral -= principalReduction;
        }
        totalPoolLiabilities -= plsOut;
        m.remainingMarketBalance -= plsOut;
        (bool ok, ) = payable(msg.sender).call{value: plsOut}("");
        if (!ok) revert TransferFailedErr();
        emit SharesSold(marketId, msg.sender, side, sharesIn, plsOut, 0, newYes, newNo);
    }

    // Optimistic resolution: propose / dispute / finalize
    function requiredBond(uint256 marketId) public view returns (uint256) {
        Market storage m   = markets[marketId];
        uint256 scaledBond = ((m.yesPool + m.noPool) * BOND_SCALE_BPS) / 10000;
        return scaledBond > bondFloor ? scaledBond : bondFloor;
    }

    function proposeOutcome(uint256 marketId, bool outcome) external payable nonReentrant {
        Market storage m = markets[marketId];
        if (m.resolved) revert AlreadyResolvedErr();
        if (m.voided) revert MarketVoidedErr();
        if (block.timestamp < m.resolutionDeadline) revert TooEarlyErr();
        if (m.proposalActive) revert ProposalAlreadyActiveErr();
        uint256 bond = requiredBond(marketId);
        if (msg.value != bond) revert WrongBondAmountErr();
        m.proposalId++;
        m.proposer        = msg.sender;
        m.proposedOutcome = outcome;
        m.proposalTime    = block.timestamp;
        m.proposalBond    = bond;
        m.proposalActive  = true;
        m.disputed        = false;
        totalBondLiabilities     += bond;
        totalActiveProposalBonds += bond;
        emit OutcomeProposed(marketId, msg.sender, outcome, bond);
    }

    function disputeProposal(uint256 marketId) external payable nonReentrant {
        Market storage m = markets[marketId];
        if (m.resolved) revert AlreadyResolvedErr();
        if (m.voided) revert MarketVoidedErr();
        if (!m.proposalActive) revert NoActiveProposalErr();
        if (block.timestamp >= m.proposalTime + CHALLENGE_WINDOW) revert WindowClosedErr();
        if (msg.value != m.proposalBond) revert WrongBondAmountErr();
        if (hasDisputed[marketId][msg.sender]) revert AlreadyDisputedErr();
        if (disputers[marketId].length >= DISPUTE_CAP) revert DisputeCapErr();
        hasDisputed[marketId][msg.sender] = true;
        disputers[marketId].push(msg.sender);
        m.disputed = true;
        totalBondLiabilities     += msg.value;
        totalActiveProposalBonds += msg.value;
        emit ProposalDisputed(marketId, msg.sender, disputers[marketId].length);
    }

    // Undisputed proposal past its window → resolves optimistically; proposer bond returned.
    function finalizeProposal(uint256 marketId) external nonReentrant {
        Market storage m = markets[marketId];
        if (m.resolved) revert AlreadyResolvedErr();
        if (m.voided) revert MarketVoidedErr();
        if (!m.proposalActive) revert NoActiveProposalErr();
        if (m.disputed) revert ProposalDisputedErr();
        if (block.timestamp < m.proposalTime + CHALLENGE_WINDOW) revert WindowOpenErr();
        address proposer = m.proposer;
        uint256 bond     = m.proposalBond;
        uint256 pId      = m.proposalId;
        _resolveMarket(marketId, m.proposedOutcome, true);
        if (!proposalBondSettled[marketId][pId]) {
            proposalBondSettled[marketId][pId] = true;
            totalActiveProposalBonds           -= bond;
            bondClaimable[proposer]            += bond;
        }
        delete disputers[marketId];
    }

    // Disputed proposal → resolver decides outcome and allocates bonds.
    function resolverSettle(
        uint256 marketId,
        bool    outcome,
        bool    proposerCorrect
    ) external onlyResolver nonReentrant {
        Market storage m = markets[marketId];
        if (m.resolved) revert AlreadyResolvedErr();
        if (m.voided) revert MarketVoidedErr();
        if (!m.proposalActive) revert NoActiveProposalErr();
        address[] storage ds  = disputers[marketId];
        uint256 disputerCount = ds.length;
        if (disputerCount == 0) revert NoDisputersErr();
        uint256 bond     = m.proposalBond;
        uint256 totalPot = bond * (disputerCount + 1);
        uint256 pId      = m.proposalId;
        _resolveMarket(marketId, outcome, false);
        if (proposalBondSettled[marketId][pId]) revert BondsSettledErr();
        proposalBondSettled[marketId][pId] = true;
        totalActiveProposalBonds          -= totalPot;
        if (proposerCorrect) {
            // Proposer was right: they take the whole pot (their bond + all disputer bonds).
            bondClaimable[m.proposer] += totalPot;
            emit BondsAllocated(marketId, pId, m.proposer, totalPot);
        } else {
            // Proposer was wrong: disputers get their bond back plus a share of the proposer's bond.
            uint256 remainingProposerBond = bond;
            uint256 sharePerDisputer      = bond / disputerCount;
            for (uint256 i = 0; i < disputerCount; i++) {
                uint256 proposerShare = sharePerDisputer;
                if (i == disputerCount - 1) proposerShare = remainingProposerBond;  // last taker gets the dust
                else remainingProposerBond -= sharePerDisputer;
                bondClaimable[ds[i]] += bond + proposerShare;
                emit BondsAllocated(marketId, pId, ds[i], bond + proposerShare);
            }
        }
        delete disputers[marketId];
    }

    // Sets outcome and reserves the winner settlement pool. The LP residual
    // reserve (min of seed and losing pool) is held back for the seeder.
    function _resolveMarket(uint256 marketId, bool outcome, bool optimistic) internal {
        Market storage m = markets[marketId];
        m.resolved       = true;
        m.outcome        = outcome;
        m.proposalActive = false;
        m.resolvedAt     = block.timestamp;
        resolvedMarketCount++;
        uint256 marketBalance = m.remainingMarketBalance;
        uint256 totalWinningShares = outcome ? m.totalYesShares : m.totalNoShares;
        if (totalWinningShares > 0) {
            uint256 losingPool = outcome ? m.noPool : m.yesPool;
            uint256 lpResidualReserve = m.seedLiquidity < losingPool
                ? m.seedLiquidity
                : losingPool;
            if (lpResidualReserve > marketBalance) {
                lpResidualReserve = marketBalance;
            }
            m.settlementPool = marketBalance - lpResidualReserve;
            m.remainingSettlementPool = m.settlementPool;
        }
        emit MarketResolved(marketId, outcome, optimistic);
    }

    // Claims
    function claim(uint256 marketId) external nonReentrant {
        Market storage m = markets[marketId];
        if (!m.resolved) revert NotResolvedErr();
        if (m.voided) revert UseVoidRefundErr();
        if (claimed[marketId][msg.sender]) revert AlreadyClaimedErr();
        claimed[marketId][msg.sender] = true;

        uint256 finalPayout = _calculatePayout(marketId, msg.sender);
        if (finalPayout == 0) revert NothingToClaimErr();
        (bool ok, ) = payable(msg.sender).call{value: finalPayout}("");
        if (!ok) revert TransferFailedErr();
        emit WinningsClaimed(marketId, msg.sender, finalPayout);
    }

    // Pays a winner their pro-rata share of the settlement pool, net of fee,
    // and splits the protocol fee across stakers / seeder / dev (+ referral).
    function _calculatePayout(uint256 marketId, address user)
        internal returns (uint256 finalPayout)
    {
        Market storage m = markets[marketId];
        uint256 userShares;
        uint256 totalWinningShares;
        if (m.outcome) {
            userShares         = yesShares[marketId][user];
            totalWinningShares = m.totalYesShares;
        } else {
            userShares         = noShares[marketId][user];
            totalWinningShares = m.totalNoShares;
        }
        if (userShares == 0) revert NoWinningSharesErr();
        if (totalWinningShares == 0) revert NoWinningSharesErr();
        uint256 grossPayout = (m.settlementPool * userShares) / totalWinningShares;
        uint256 protocolFee = (grossPayout * _protocolFeeBps(user)) / 10000;
        if (protocolFee > grossPayout) protocolFee = grossPayout;
        finalPayout = grossPayout - protocolFee;
        totalPoolLiabilities -= grossPayout;
        m.remainingSettlementPool -= grossPayout;
        m.remainingMarketBalance -= grossPayout;
        m.claimedWinningShares += userShares;
        if (protocolFee > 0) {
            uint256 stakerShare = (protocolFee * stakerFeeSplitBps) / 10000;
            uint256 seederShare = (protocolFee * seederFeeSplitBps) / 10000;
            uint256 devShare    = protocolFee - stakerShare - seederShare;
            // Referral reward is carved out of the dev share.
            uint256 referralAmount = _processReferralReward(
                user,
                protocolFee,
                marketId,
                devShare
            );
            devShare -= referralAmount;
            if (stakerShare > 0) {
                (bool stakingOk, ) = payable(stakingRecipient).call{value: stakerShare}("");
                if (!stakingOk) {
                    devShare += stakerShare;
                    stakerShare = 0;
                }
            }
            if (seederShare > 0) {
                protocolFeeAccrued[m.creator] += seederShare;
                totalProtocolFees            += seederShare;
            }
            if (devShare > 0) {
                protocolFeeAccrued[devRecipient] += devShare;
                totalProtocolFees               += devShare;
            }
            emit ProtocolFeeAccrued(marketId, m.creator, stakerShare, seederShare, devShare);
        }
    }

    // Seeder reclaims leftover market balance after all winners have claimed.
    function claimResidualLiquidity(uint256 marketId) external nonReentrant {
        Market storage m = markets[marketId];
        if (!m.resolved || m.voided) revert NotResolvedNormallyErr();
        if (msg.sender != m.creator) revert OnlySeederErr();
        if (m.residualClaimed) revert ResidualClaimedErr();
        uint256 totalWinningShares = m.outcome ? m.totalYesShares : m.totalNoShares;
        if (totalWinningShares > 0) {
            if (m.claimedWinningShares != totalWinningShares) revert WinnerClaimsOutstandingErr();
        }
        m.residualClaimed = true;
        m.seedRecouped = true;
        uint256 residual = m.remainingMarketBalance;
        if (residual == 0) revert NoResidualErr();
        m.remainingMarketBalance = 0;
        m.remainingSettlementPool = 0;
        totalPoolLiabilities -= residual;
        (bool ok, ) = payable(m.creator).call{value: residual}("");
        if (!ok) revert TransferFailedErr();
        emit SeederResidualClaimed(marketId, m.creator, residual);
    }

    // Fallback for stuck markets: after UNCLAIMED_SWEEP_WINDOW (90 days) from
    // resolution, the owner may sweep the market's remaining balance —
    // unclaimed winnings plus any seeder residual. Winners who did not claim in
    // time forfeit. Split 50% stakers / 50% market seeds. Scoped to ONE market only:
    // never touches other markets' funds, bonds, fees, or referral liabilities.
    // Mutually exclusive with claimResidualLiquidity via the residualClaimed flag.
    function sweepUnclaimed(uint256 marketId) external onlyOwner nonReentrant {
        Market storage m = markets[marketId];
        if (!m.resolved || m.voided) revert NotResolvedNormallyErr();
        if (block.timestamp < m.resolvedAt + UNCLAIMED_SWEEP_WINDOW) revert SweepWindowOpenErr();
        if (m.residualClaimed) revert ResidualClaimedErr();
        m.residualClaimed = true;
        m.seedRecouped = true;
        uint256 amount = m.remainingMarketBalance;
        if (amount == 0) revert NoResidualErr();
        m.remainingMarketBalance  = 0;
        m.remainingSettlementPool = 0;
        totalPoolLiabilities     -= amount;
        uint256 stakerShare = amount / 2;
        uint256 devShare    = amount - stakerShare;
        if (stakerShare > 0) {
            (bool sOk, ) = payable(stakingRecipient).call{value: stakerShare}("");
            if (!sOk) { devShare += stakerShare; stakerShare = 0; }
        }
        if (devShare > 0) {
            protocolFeeAccrued[devRecipient] += devShare;
            totalProtocolFees               += devShare;
        }
        emit UnclaimedSwept(marketId, stakerShare, devShare);
    }

    // Voided market: traders recover remaining net principal; creator recovers
    // the seed portion (balance beyond outstanding trader principal).
    function claimVoidRefund(uint256 marketId) external nonReentrant {
        Market storage m = markets[marketId];
        if (!m.voided) revert NotVoidedErr();
        uint256 refund;
        // Traders recover only their remaining net principal: buys minus sale
        // proceeds already received. This avoids treating AMM shares as 1:1 PLS.
        uint256 traderRefund = netCollateral[marketId][msg.sender];
        if (traderRefund > 0 && !voidRefundClaimed[marketId][msg.sender]) {
            voidRefundClaimed[marketId][msg.sender] = true;
            netCollateral[marketId][msg.sender] = 0;
            m.totalNetCollateral -= traderRefund;
            m.remainingMarketBalance -= traderRefund;
            refund += traderRefund;
        }
        if (msg.sender == m.creator && !m.seedRecouped) {
            uint256 creatorRefund = m.remainingMarketBalance > m.totalNetCollateral
                ? m.remainingMarketBalance - m.totalNetCollateral
                : 0;
            if (creatorRefund > 0) {
                m.seedRecouped = true;
                m.remainingMarketBalance -= creatorRefund;
                refund += creatorRefund;
            }
        }
        if (refund == 0) revert NothingToRefundErr();
        totalPoolLiabilities -= refund;
        (bool ok, ) = payable(msg.sender).call{value: refund}("");
        if (!ok) revert TransferFailedErr();
        emit VoidRefundClaimed(marketId, msg.sender, refund);
    }

    // Abandoned market (never resolved within the window): same refund shape as void.
    function claimAbandoned(uint256 marketId) external nonReentrant {
        Market storage m = markets[marketId];
        if (m.resolved) revert AlreadyResolvedPlainErr();
        if (m.voided) revert UseVoidRefundErr();
        bool normalAbandonment = !m.proposalActive &&
            block.timestamp >= m.resolutionDeadline + ABANDONMENT_WINDOW;
        bool disputeTimeout = m.proposalActive && m.disputed &&
            block.timestamp >= m.proposalTime + CHALLENGE_WINDOW + DISPUTE_TIMEOUT;
        if (!normalAbandonment && !disputeTimeout) revert AbandonmentNotMetErr();

        // The first abandonment claim permanently voids the market. Without
        // this, the market stays resolvable while trader refunds drain
        // remainingMarketBalance, so winners claiming later would be paid from
        // a depleted settlement pool. Abandonment is terminal: all subsequent
        // claimants go through claimVoidRefund().
        // (m.voided is guaranteed false here by the check at the top.)
        m.voided = true;
        voidedMarketCount++;
        emit MarketVoided(marketId, msg.sender);
        // Abandonment via disputeTimeout leaves a live proposal with outstanding
        // bonds. Once voided, no resolution path can credit them, so refund the
        // proposer and disputers here — same as voidMarket() does.
        {
            uint256 pId = m.proposalId;
            if (m.proposer != address(0) && !proposalBondSettled[marketId][pId]) {
                proposalBondSettled[marketId][pId] = true;
                uint256 disputerCount = disputers[marketId].length;
                totalActiveProposalBonds -= m.proposalBond * (disputerCount + 1);
                bondClaimable[m.proposer] += m.proposalBond;
                for (uint256 i = 0; i < disputerCount; i++) {
                    bondClaimable[disputers[marketId][i]] += m.proposalBond;
                }
            }
            delete disputers[marketId];
        }
        m.proposalActive = false;
        uint256 refund;
        uint256 traderRefund = netCollateral[marketId][msg.sender];
        if (traderRefund > 0 && !claimed[marketId][msg.sender]) {
            claimed[marketId][msg.sender] = true;
            netCollateral[marketId][msg.sender] = 0;
            m.totalNetCollateral -= traderRefund;
            m.remainingMarketBalance -= traderRefund;
            refund += traderRefund;
        }
        if (msg.sender == m.creator && !m.seedRecouped) {
            uint256 creatorRefund = m.remainingMarketBalance > m.totalNetCollateral
                ? m.remainingMarketBalance - m.totalNetCollateral
                : 0;
            if (creatorRefund > 0) {
                m.seedRecouped = true;
                m.remainingMarketBalance -= creatorRefund;
                refund += creatorRefund;
            }
        }
        if (refund == 0) revert NothingToRefundErr();
        totalPoolLiabilities -= refund;
        (bool ok, ) = payable(msg.sender).call{value: refund}("");
        if (!ok) revert TransferFailedErr();
        emit VoidRefundClaimed(marketId, msg.sender, refund);
    }

    // Pull-based withdrawals
    function claimBond() external nonReentrant {
        uint256 amount = bondClaimable[msg.sender];
        if (amount == 0) revert NoBondErr();
        bondClaimable[msg.sender] = 0;
        totalBondLiabilities     -= amount;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        if (!ok) revert TransferFailedErr();
        emit BondClaimed(msg.sender, amount);
    }

    function withdrawProtocolFees() external nonReentrant {
        uint256 amount = protocolFeeAccrued[msg.sender];
        if (amount == 0) revert NoFeesErr();
        protocolFeeAccrued[msg.sender] = 0;
        totalProtocolFees             -= amount;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        if (!ok) revert TransferFailedErr();
        emit ProtocolFeesWithdrawn(msg.sender, amount);
    }

    function claimReferralRewards() external nonReentrant {
        uint256 amount = referralRewards[msg.sender];
        if (amount == 0) revert NoReferralErr();
        referralRewards[msg.sender]  = 0;
        totalReferralLiabilities    -= amount;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        if (!ok) revert TransferFailedErr();
        emit ReferralRewardClaimed(msg.sender, amount);
    }

    // Fee / referral helpers
    function _protocolFeeBps(address user) internal view returns (uint256) {
        uint256 stakingRebate   = smaugStaking.stakingRebateBps(user);
        uint256 stakingDiscount  = (PROTOCOL_FEE_BPS * stakingRebate) / 10000;
        uint256 referralDiscount = _referralDiscountBps(user, PROTOCOL_FEE_BPS);
        uint256 totalDiscount = stakingDiscount + referralDiscount;
        return PROTOCOL_FEE_BPS > totalDiscount ? PROTOCOL_FEE_BPS - totalDiscount : 0;
    }

    function _referralDiscountBps(address user, uint256 baseFee)
        internal view returns (uint256)
    {
        address referrer = referredBy[user];
        if (referrer == address(0)) return 0;
        if (block.timestamp > referralStart[user] + REFERRAL_DURATION) return 0;
        return (baseFee * REFERRAL_DISCOUNT_BPS) / 10000;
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
        uint256 marketId,
        uint256 maxAmount
    ) internal returns (uint256 referralAmount) {
        address referrer = referredBy[user];
        if (referrer == address(0)) return 0;
        if (block.timestamp > referralStart[user] + REFERRAL_DURATION) return 0;
        referralAmount = (feePaid * REFERRAL_REWARD_BPS) / 10000;
        if (referralAmount > maxAmount) referralAmount = maxAmount;
        if (referralAmount == 0) return 0;
        referralRewards[referrer]      += referralAmount;
        totalReferralLiabilities       += referralAmount;
        emit ReferralRewardEarned(referrer, marketId, referralAmount);
    }

    // Views
    function protocolFeeBps(address user) external view returns (uint256) {
        return _protocolFeeBps(user);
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

    function getMarket(uint256 marketId) external view returns (Market memory) {
        if (marketId >= marketCount) revert InvalidMarketErr();
        return markets[marketId];
    }

    function getStatus(uint256 marketId) public view returns (Status) {
        if (marketId >= marketCount) revert InvalidMarketErr();
        Market storage m = markets[marketId];
        if (m.voided)         return Status.Voided;
        if (m.resolved)       return Status.Resolved;
        if (m.proposalActive) return Status.ChallengeWindow;
        if (block.timestamp >= m.bettingDeadline) return Status.AwaitingResolution;
        return Status.Betting;
    }

    function previewClaim(uint256 marketId, address user)
        public view returns (uint256 grossPayout, uint256 protocolFee, uint256 netPayout)
    {
        if (marketId >= marketCount) revert InvalidMarketErr();
        Market storage m = markets[marketId];
        if (!m.resolved || m.voided || claimed[marketId][user]) return (0, 0, 0);
        uint256 userShares = m.outcome
            ? yesShares[marketId][user]
            : noShares[marketId][user];
        uint256 totalWinningShares = m.outcome
            ? m.totalYesShares
            : m.totalNoShares;
        if (userShares == 0 || totalWinningShares == 0) return (0, 0, 0);
        grossPayout = (m.settlementPool * userShares) / totalWinningShares;
        protocolFee = (grossPayout * _protocolFeeBps(user)) / 10000;
        if (protocolFee > grossPayout) protocolFee = grossPayout;
        netPayout = grossPayout - protocolFee;
    }

    function _claimState(uint256 marketId, address user)
        internal view returns (
            bool canClaimWinnings,
            bool canClaimVoidRefund,
            bool canClaimAbandoned,
            bool canClaimResidual,
            uint256 claimableAmount
        )
    {
        Market storage m = markets[marketId];
        (, , uint256 netPayout) = previewClaim(marketId, user);
        canClaimWinnings = netPayout > 0;
        uint256 traderPrincipal = netCollateral[marketId][user];
        uint256 creatorResidual;
        if (user == m.creator && !m.seedRecouped) {
            creatorResidual = m.remainingMarketBalance > m.totalNetCollateral
                ? m.remainingMarketBalance - m.totalNetCollateral
                : 0;
        }
        canClaimVoidRefund = m.voided && (
            (traderPrincipal > 0 && !voidRefundClaimed[marketId][user]) ||
            creatorResidual > 0
        );
        bool normalAbandonment = !m.resolved && !m.voided && !m.proposalActive &&
            block.timestamp >= m.resolutionDeadline + ABANDONMENT_WINDOW;
        bool disputeTimeout = !m.resolved && !m.voided && m.proposalActive && m.disputed &&
            block.timestamp >= m.proposalTime + CHALLENGE_WINDOW + DISPUTE_TIMEOUT;
        canClaimAbandoned = (normalAbandonment || disputeTimeout) && (
            (traderPrincipal > 0 && !claimed[marketId][user]) || creatorResidual > 0
        );
        uint256 totalWinningShares = m.outcome ? m.totalYesShares : m.totalNoShares;
        bool winnerClaimsComplete = totalWinningShares == 0 ||
            m.claimedWinningShares == totalWinningShares;
        canClaimResidual = m.resolved && !m.voided && user == m.creator &&
            !m.residualClaimed && winnerClaimsComplete && m.remainingMarketBalance > 0;
        if (canClaimWinnings) claimableAmount = netPayout;
        else if (canClaimVoidRefund || canClaimAbandoned) {
            claimableAmount = traderPrincipal + creatorResidual;
        } else if (canClaimResidual) {
            claimableAmount = m.remainingMarketBalance;
        }
    }

    function getUserPosition(uint256 marketId, address user)
        external view returns (UserPosition memory position)
    {
        if (marketId >= marketCount) revert InvalidMarketErr();
        position.yesShares = yesShares[marketId][user];
        position.noShares = noShares[marketId][user];
        position.netCollateral = netCollateral[marketId][user];
        position.yesCostBasis = yesCostBasis[marketId][user];
        position.noCostBasis = noCostBasis[marketId][user];
        position.hasTraded = hasTraded[marketId][user];
        position.claimed = claimed[marketId][user];
        position.voidRefundClaimed = voidRefundClaimed[marketId][user];
        (
            position.estimatedGrossPayout,
            position.estimatedFee,
            position.estimatedNetPayout
        ) = previewClaim(marketId, user);
        (
            position.canClaimWinnings,
            position.canClaimVoidRefund,
            position.canClaimAbandoned,
            position.canClaimResidual,
            position.claimableAmount
        ) = _claimState(marketId, user);
    }

    function getSettlementInfo(uint256 marketId) external view returns (
        uint256 settlementPool,
        uint256 remainingSettlementPool,
        uint256 totalWinningShares,
        uint256 claimedWinningShares,
        uint256 remainingMarketBalance,
        bool residualClaimable,
        bool residualClaimed
    ) {
        if (marketId >= marketCount) revert InvalidMarketErr();
        Market storage m = markets[marketId];
        totalWinningShares = m.outcome ? m.totalYesShares : m.totalNoShares;
        bool complete = totalWinningShares == 0 || m.claimedWinningShares == totalWinningShares;
        return (
            m.settlementPool,
            m.remainingSettlementPool,
            totalWinningShares,
            m.claimedWinningShares,
            m.remainingMarketBalance,
            m.resolved && !m.voided && !m.residualClaimed && complete && m.remainingMarketBalance > 0,
            m.residualClaimed
        );
    }

    function getProposal(uint256 marketId) external view returns (
        address proposer, bool proposedOutcome, uint256 proposalTime,
        uint256 expiresAt, bool disputed, uint256 disputerCount,
        uint256 totalBondsAtStake
    ) {
        if (marketId >= marketCount) revert InvalidMarketErr();
        Market storage m = markets[marketId];
        uint256 count    = disputers[marketId].length;
        uint256 bond     = m.proposalBond;
        return (
            m.proposer, m.proposedOutcome, m.proposalTime,
            m.proposalTime + CHALLENGE_WINDOW,
            m.disputed, count, bond * (count + 1)
        );
    }

    // Solvency / rescue
    function _totalLiabilities() internal view returns (uint256) {
        return totalPoolLiabilities
             + totalBondLiabilities
             + totalProtocolFees
             + totalReferralLiabilities;
    }

    // Owner may withdraw only PLS in excess of all tracked liabilities.
    function rescuePLS() external onlyOwner nonReentrant {
        uint256 liabilities = _totalLiabilities();
        uint256 balance     = address(this).balance;
        if (balance <= liabilities) revert NoExcessErr();
        uint256 excess = balance - liabilities;
        (bool ok, ) = payable(owner).call{value: excess}("");
        if (!ok) revert TransferFailedErr();
    }

    // Recover ERC20 tokens sent to the contract by mistake.
    function rescueERC20(address token, uint256 amount) external onlyOwner {
        if (token == address(0)) revert ZeroAddressErr();
        if (!IERC20(token).transfer(owner, amount)) revert RescueFailedErr();
    }

    // Owner setters
    function setBondFloor(uint256 newAmount) external onlyOwner {
        emit BondFloorChanged(bondFloor, newAmount);
        bondFloor = newAmount;
    }

    function setMinimumBet(uint256 newAmount) external onlyOwner {
        if (newAmount < MIN_MINIMUM_BET) revert BadInputErr();
        emit MinimumBetChanged(minimumBet, newAmount);
        minimumBet = newAmount;
    }

    function setResolver(address _resolver) external onlyOwner {
        if (_resolver == address(0)) revert ZeroAddressErr();
        emit ResolverChanged(resolver, _resolver);
        resolver = _resolver;
    }

    function setDevRecipient(address _devRecipient) external onlyOwner {
        if (_devRecipient == address(0)) revert ZeroAddressErr();
        emit DevRecipientChanged(devRecipient, _devRecipient);
        devRecipient = _devRecipient;
    }

    function setStakingRecipient(address _stakingRecipient) external onlyOwner {
        if (_stakingRecipient == address(0)) revert ZeroAddressErr();
        emit StakingRecipientChanged(stakingRecipient, _stakingRecipient);
        stakingRecipient = _stakingRecipient;
    }

    function setProtocolFeeSplits(uint256 newStakerBps, uint256 newSeederBps)
        external onlyOwner
    {
        if (newStakerBps + newSeederBps > 10000 - REFERRAL_REWARD_BPS) revert BadInputErr();
        uint256 oldStakerBps = stakerFeeSplitBps;
        uint256 oldSeederBps = seederFeeSplitBps;
        stakerFeeSplitBps = newStakerBps;
        seederFeeSplitBps = newSeederBps;
        emit ProtocolFeeSplitsUpdated(
            oldStakerBps,
            oldSeederBps,
            newStakerBps,
            newSeederBps,
            10000 - newStakerBps - newSeederBps
        );
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddressErr();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    receive() external payable {}
}