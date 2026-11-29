// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title PonsSniperVault
/// @notice Production sniper vault for Robinhood Chain Uniswap V3 (Pons protocol tokens).
/// @dev Holds pre-funded WETH inventory and executes buys/sells via direct `IUniswapV3Pool.swap`
///      and callback handling, avoiding SwapRouter overhead on hot paths. Enforces unlock gate,
///      spend caps, swap-return slippage floors, hardened depth bands, fee-on-transfer token rejection,
///      and strict callback session authentication.
interface IERC20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address recipient, uint256 amount) external returns (bool);
}

interface IWETH is IERC20 {
    function deposit() external payable;
    function withdraw(uint256 amount) external;
}

interface IUniswapV3Factory {
    function getPool(address tokenA, address tokenB, uint24 fee) external view returns (address pool);
}

interface IUniswapV3Pool {
    function liquidity() external view returns (uint128);
    function swap(
        address recipient,
        bool zeroForOne,
        int256 amountSpecified,
        uint160 sqrtPriceLimitX96,
        bytes calldata data
    ) external returns (int256 amount0, int256 amount1);
}

interface IUniswapV3SwapCallback {
    function uniswapV3SwapCallback(
        int256 amount0Delta,
        int256 amount1Delta,
        bytes calldata data
    ) external;
}

contract PonsSniperVault is IUniswapV3SwapCallback {
    // --- Constants ---
    address public constant WETH = 0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73;
    address public constant UNISWAP_V3_FACTORY = 0x1f7d7550B1b028f7571E69A784071F0205FD2EfA;
    bytes32 public constant POOL_INIT_CODE_HASH =
        0xe34f199b19b2b4f47f68442619d555527d244f78a3297ea89325f843f87b8b54;
    uint24 public constant FEE = 10000; // 1% pool fee tier

    /// @dev V1 production: depth bands disabled; operator filters `initialBuyAmount` offchain.
    uint256 public constant V1_MIN_POOL_WETH = 0;
    uint256 public constant V1_MAX_POOL_WETH = type(uint256).max;

    // Uniswap V3 sqrt price limit sentinels
    uint160 public constant MIN_SQRT_RATIO_PLUS = 4295128740;
    uint160 public constant MAX_SQRT_RATIO_MINUS =
        1461446703485210103287273052203988822378723970341;

    // --- State Variables ---
    address public owner;
    address public pendingOwner;

    mapping(address => bool) public operators;

    bool public paused;

    uint256 public maxWethPerSnipe;
    uint256 public maxWethPerBlock;

    uint256 public currentBlock;
    uint256 public blockWethSpent;

    // Active swap callback session state
    address private _activePool;
    address private _expectedPayToken;
    uint256 private _maxPay;
    uint256 private _cumulativePaid;

    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;
    uint256 private _status = _NOT_ENTERED;

    // --- Custom Errors ---
    error NotOwner();
    error NotPendingOwner();
    error NotOperator();
    error UnauthorizedFunding();
    error Locked();
    error TooLate();
    error Rugged();
    error BadPool();
    error BadCallback();
    error SlippageFailed();
    error ExceedsSnipeCap();
    error ExceedsBlockCap();
    error EnforcedPause();
    error ExpectedPause();
    error ReentrancyGuardReentrantCall();
    error InvalidToken();
    error InvalidAmount();
    error InvalidAddress();
    error SafeTransferFailed();

    // --- Events ---
    event OwnershipTransferStarted(address indexed previousOwner, address indexed newOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event OperatorSet(address indexed account, bool indexed allowed);
    event LimitsSet(uint256 maxWethPerSnipe, uint256 maxWethPerBlock);
    event Paused(address account);
    event Unpaused(address account);
    event WETHDeposited(address indexed sender, uint256 amount);
    event Sniped(address indexed token, address indexed pool, uint256 wethIn, uint256 tokenGot);
    event Dumped(address indexed token, address indexed pool, uint256 tokenIn, uint256 wethGot);

    // --- Modifiers ---
    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyOperator() {
        if (!operators[msg.sender]) revert NotOperator();
        _;
    }

    modifier whenNotPaused() {
        if (paused) revert EnforcedPause();
        _;
    }

    modifier nonReentrant() {
        if (_status == _ENTERED) revert ReentrancyGuardReentrantCall();
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }

    /// @notice Constructs vault setting deployer as initial owner and setting per-snipe/per-block WETH spend limits.
    /// @param _maxWethPerSnipe Maximum WETH allowed in a single snipe transaction.
    /// @param _maxWethPerBlock Cumulative WETH spend allowed per L1-scale block.
    constructor(uint256 _maxWethPerSnipe, uint256 _maxWethPerBlock) {
        if (
            _maxWethPerSnipe == 0 ||
            _maxWethPerBlock == 0 ||
            _maxWethPerSnipe > uint256(type(int256).max) ||
            _maxWethPerBlock > uint256(type(int256).max) ||
            _maxWethPerSnipe > _maxWethPerBlock
        ) revert InvalidAmount();

        owner = msg.sender;
        maxWethPerSnipe = _maxWethPerSnipe;
        maxWethPerBlock = _maxWethPerBlock;

        emit OwnershipTransferred(address(0), msg.sender);
        emit LimitsSet(_maxWethPerSnipe, _maxWethPerBlock);
    }

    // --- Admin Functions ---

    /// @notice Initiates two-step ownership transfer.
    /// @param newOwner Address of the proposed new owner.
    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert InvalidAddress();
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    /// @notice Accepts ownership transfer.
    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert NotPendingOwner();
        emit OwnershipTransferred(owner, msg.sender);
        owner = msg.sender;
        pendingOwner = address(0);
    }

    /// @notice Authorizes or revokes an operator address.
    /// @param account Operator account address.
    /// @param allowed True to grant operator permission, false to revoke.
    function setOperator(address account, bool allowed) external onlyOwner {
        if (account == address(0)) revert InvalidAddress();
        operators[account] = allowed;
        emit OperatorSet(account, allowed);
    }

    /// @notice Batch authorizes or revokes multiple operator addresses.
    /// @param ops Array of operator addresses.
    /// @param allowed True to grant operator permission, false to revoke.
    function setOperators(address[] calldata ops, bool allowed) external onlyOwner {
        for (uint256 i = 0; i < ops.length; i++) {
            if (ops[i] == address(0)) revert InvalidAddress();
            operators[ops[i]] = allowed;
            emit OperatorSet(ops[i], allowed);
        }
    }

    /// @notice Updates per-snipe and per-block WETH spend limits.
    /// @param _maxWethPerSnipe Maximum WETH per snipe call.
    /// @param _maxWethPerBlock Maximum cumulative WETH per block.
    function setLimits(uint256 _maxWethPerSnipe, uint256 _maxWethPerBlock) external onlyOwner {
        if (
            _maxWethPerSnipe == 0 ||
            _maxWethPerBlock == 0 ||
            _maxWethPerSnipe > uint256(type(int256).max) ||
            _maxWethPerBlock > uint256(type(int256).max) ||
            _maxWethPerSnipe > _maxWethPerBlock
        ) revert InvalidAmount();
        maxWethPerSnipe = _maxWethPerSnipe;
        maxWethPerBlock = _maxWethPerBlock;
        emit LimitsSet(_maxWethPerSnipe, _maxWethPerBlock);
    }

    /// @notice Pauses trading functionality (snipe and dump).
    function pause() external onlyOwner {
        if (paused) revert EnforcedPause();
        paused = true;
        emit Paused(msg.sender);
    }

    /// @notice Unpauses trading functionality.
    function unpause() external onlyOwner {
        if (!paused) revert ExpectedPause();
        paused = false;
        emit Unpaused(msg.sender);
    }

    /// @notice Emergency/admin withdrawal of WETH balance.
    /// @param amount Amount of WETH to withdraw.
    /// @param to Recipient address.
    function withdrawWETH(uint256 amount, address to) external onlyOwner nonReentrant {
        if (to == address(0)) revert InvalidAddress();
        if (amount == 0) revert InvalidAmount();
        _safeTransfer(WETH, to, amount);
    }

    /// @notice Emergency/admin withdrawal of any ERC20 token.
    /// @param token ERC20 token address.
    /// @param amount Amount of tokens to withdraw.
    /// @param to Recipient address.
    function withdrawToken(address token, uint256 amount, address to) external onlyOwner nonReentrant {
        if (to == address(0)) revert InvalidAddress();
        if (amount == 0) revert InvalidAmount();
        _safeTransfer(token, to, amount);
    }

    /// @notice Emergency/admin withdrawal of native ETH balance.
    /// @param amount Amount of ETH to withdraw.
    /// @param to Recipient address.
    function withdrawETH(uint256 amount, address to) external onlyOwner nonReentrant {
        if (to == address(0)) revert InvalidAddress();
        if (amount == 0) revert InvalidAmount();
        (bool ok, ) = to.call{value: amount}("");
        if (!ok) revert SafeTransferFailed();
    }

    // --- Funding ---

    /// @notice Wraps native ETH into WETH on this vault contract for inventory.
    /// @dev Only callable by owner or authorized operators (not strangers). Allowed while paused.
    function depositWETH() external payable {
        if (msg.sender != owner && !operators[msg.sender]) revert UnauthorizedFunding();
        if (msg.value == 0) revert InvalidAmount();
        IWETH(WETH).deposit{value: msg.value}();
        emit WETHDeposited(msg.sender, msg.value);
    }

    // --- Trading ---

    /// @notice Snipes launched token by executing direct pool swap with vault WETH inventory.
    /// @dev Slippage is calculated from both swap return deltas and vault balance deltas to prevent
    ///      hook-inflated balance games. Rejects fee-on-transfer tokens. Enforces factory pool authenticity
    ///      and composite pool liquidity depth bands (finite max band retains an FCFS donation+liquidity grief residual).
    /// @param token Launched token address.
    /// @param wethIn Exact WETH input amount to spend from vault balance.
    /// @param minTokenOut Minimum token balance increase expected (slippage check).
    /// @param restrictionsEndBlock Pons unlock block requirement (require block.number > restrictionsEndBlock).
    /// @param minPoolWeth Reverts Rugged if pool liquidity < minPoolWeth (pass 0 / `V1_MIN_POOL_WETH` to disable).
    /// @param maxPoolWeth Reverts TooLate if pool WETH balance > maxPoolWeth AND pool liquidity >= maxPoolWeth (pass `V1_MAX_POOL_WETH` to disable).
    function snipe(
        address token,
        uint256 wethIn,
        uint256 minTokenOut,
        uint256 restrictionsEndBlock,
        uint256 minPoolWeth,
        uint256 maxPoolWeth
    ) external onlyOperator whenNotPaused nonReentrant {
        // 1. Robinhood L1-scale block unlock gate
        if (!(block.number > restrictionsEndBlock)) revert Locked();

        // 2. Input validation before pool lookup
        if (wethIn == 0 || wethIn > uint256(type(int256).max)) revert InvalidAmount();

        // 3. Pre-check spend limits (headroom)
        _preCheckLimits(wethIn);

        // 4. Derive CREATE2 pool, verify factory registration, and check composite depth bands
        address pool = _validateAndCheckPool(token, minPoolWeth, maxPoolWeth);

        // 5. Record vault token balance before swap
        uint256 tokenBalBefore = IERC20(token).balanceOf(address(this));

        // 6. Swap execution: WETH -> token buy
        (uint256 wethPaid, uint256 swapReturnTokenGot) = _executeSnipeSwap(token, pool, wethIn);

        // Verify WETH callback outflow does not exceed declared input
        if (wethPaid > wethIn) revert BadCallback();

        // Commit spend cap by actual WETH paid
        _commitLimitSpend(wethPaid);

        // 7. Swap-return and balance-delta slippage checks
        uint256 tokenBalAfter = IERC20(token).balanceOf(address(this));
        if (tokenBalAfter < tokenBalBefore) revert SlippageFailed();
        uint256 balanceDeltaTokenGot = tokenBalAfter - tokenBalBefore;

        if (swapReturnTokenGot < minTokenOut || balanceDeltaTokenGot < minTokenOut) {
            revert SlippageFailed();
        }

        uint256 tokenGot = swapReturnTokenGot < balanceDeltaTokenGot ? swapReturnTokenGot : balanceDeltaTokenGot;

        // 8. Fee-on-transfer / sell-tax token rejection gate
        _verifyNotFeeOnTransfer(token, tokenGot);

        emit Sniped(token, pool, wethIn, tokenGot);
    }

    /// @notice Dumps token balance back to WETH via direct pool swap.
    /// @dev Enforces swap-return and balance-delta slippage floors.
    /// @param token Launched token address.
    /// @param amountIn Amount of tokens to swap.
    /// @param minWethOut Minimum WETH balance increase expected (slippage check).
    function dump(
        address token,
        uint256 amountIn,
        uint256 minWethOut
    ) external onlyOperator whenNotPaused nonReentrant {
        if (amountIn == 0 || amountIn > uint256(type(int256).max)) revert InvalidAmount();

        address pool = _validatePool(token);

        uint256 wethBalBefore = IERC20(WETH).balanceOf(address(this));

        uint256 swapReturnWethGot = _executeDumpSwap(token, pool, amountIn);

        uint256 wethBalAfter = IERC20(WETH).balanceOf(address(this));
        if (wethBalAfter < wethBalBefore) revert SlippageFailed();
        uint256 balanceDeltaWethGot = wethBalAfter - wethBalBefore;

        if (swapReturnWethGot < minWethOut || balanceDeltaWethGot < minWethOut) {
            revert SlippageFailed();
        }

        uint256 wethGot = swapReturnWethGot < balanceDeltaWethGot ? swapReturnWethGot : balanceDeltaWethGot;

        emit Dumped(token, pool, amountIn, wethGot);
    }

    // --- Uniswap V3 Callback ---

    /// @notice Called by Uniswap V3 Pool during swap to request payment of input token delta.
    /// @dev Authenticated strictly by `msg.sender == _activePool`, payToken match, and cumulative input spend cap.
    /// @param amount0Delta Change in pool token0 balance (> 0 means vault owes pool token0).
    /// @param amount1Delta Change in pool token1 balance (> 0 means vault owes pool token1).
    /// @param data Encoded payload containing the payToken address.
    function uniswapV3SwapCallback(
        int256 amount0Delta,
        int256 amount1Delta,
        bytes calldata data
    ) external override {
        if (msg.sender != _activePool || _activePool == address(0)) revert BadCallback();

        uint256 owed;
        if (amount0Delta > 0) {
            owed = uint256(amount0Delta);
        } else if (amount1Delta > 0) {
            owed = uint256(amount1Delta);
        } else {
            return;
        }

        address payToken = abi.decode(data, (address));
        if (payToken != _expectedPayToken || payToken == address(0)) revert BadCallback();

        uint256 newPaid = _cumulativePaid + owed;
        if (newPaid > _maxPay) revert BadCallback();
        _cumulativePaid = newPaid;

        _safeTransfer(payToken, msg.sender, owed);
    }

    // --- Views & Utility ---

    /// @notice Computes deterministic CREATE2 Uniswap V3 pool address for token / WETH (1% fee tier).
    /// @param token Launched token address.
    /// @return pool Computed pool contract address.
    function poolFor(address token) public pure returns (address pool) {
        if (token == WETH || token == address(0)) revert InvalidToken();
        (address token0, address token1) = token < WETH ? (token, WETH) : (WETH, token);
        pool = address(
            uint160(
                uint256(
                    keccak256(
                        abi.encodePacked(
                            hex"ff",
                            UNISWAP_V3_FACTORY,
                            keccak256(abi.encode(token0, token1, uint24(10000))),
                            POOL_INIT_CODE_HASH
                        )
                    )
                )
            )
        );
    }

    // --- Private Internal Helpers ---

    function _executeSnipeSwap(
        address token,
        address pool,
        uint256 wethIn
    ) private returns (uint256 wethPaid, uint256 swapReturnTokenGot) {
        _activePool = pool;
        _expectedPayToken = WETH;
        _maxPay = wethIn;
        _cumulativePaid = 0;

        bool zeroForOne = WETH < token;
        uint160 sqrtPriceLimitX96 = zeroForOne ? MIN_SQRT_RATIO_PLUS : MAX_SQRT_RATIO_MINUS;

        (int256 amount0, int256 amount1) = IUniswapV3Pool(pool).swap(
            address(this),
            zeroForOne,
            int256(wethIn),
            sqrtPriceLimitX96,
            abi.encode(WETH)
        );

        wethPaid = _cumulativePaid;

        _activePool = address(0);
        _expectedPayToken = address(0);
        _maxPay = 0;
        _cumulativePaid = 0;

        int256 tokenDelta = zeroForOne ? amount1 : amount0;
        if (tokenDelta >= 0) revert SlippageFailed();
        swapReturnTokenGot = uint256(-tokenDelta);
    }

    function _executeDumpSwap(
        address token,
        address pool,
        uint256 amountIn
    ) private returns (uint256 swapReturnWethGot) {
        _activePool = pool;
        _expectedPayToken = token;
        _maxPay = amountIn;
        _cumulativePaid = 0;

        bool zeroForOne = token < WETH;
        uint160 sqrtPriceLimitX96 = zeroForOne ? MIN_SQRT_RATIO_PLUS : MAX_SQRT_RATIO_MINUS;

        (int256 amount0, int256 amount1) = IUniswapV3Pool(pool).swap(
            address(this),
            zeroForOne,
            int256(amountIn),
            sqrtPriceLimitX96,
            abi.encode(token)
        );

        _activePool = address(0);
        _expectedPayToken = address(0);
        _maxPay = 0;
        _cumulativePaid = 0;

        int256 wethDelta = zeroForOne ? amount1 : amount0;
        if (wethDelta >= 0) revert SlippageFailed();
        swapReturnWethGot = uint256(-wethDelta);
    }

    function _verifyNotFeeOnTransfer(address token, uint256 tokenGot) private {
        uint256 testAmount = tokenGot >= 1000 ? 1000 : tokenGot;
        if (testAmount > 0) {
            uint256 bBefore = IERC20(token).balanceOf(address(this));
            _safeTransfer(token, address(this), testAmount);
            uint256 bAfter = IERC20(token).balanceOf(address(this));
            if (bAfter != bBefore) revert InvalidToken();
        }
    }

    function _validatePool(address token) private view returns (address pool) {
        pool = poolFor(token);
        if (pool.code.length == 0) revert BadPool();
        (address token0, address token1) = token < WETH ? (token, WETH) : (WETH, token);
        if (IUniswapV3Factory(UNISWAP_V3_FACTORY).getPool(token0, token1, FEE) != pool) {
            revert BadPool();
        }
    }

    function _validateAndCheckPool(
        address token,
        uint256 minPoolWeth,
        uint256 maxPoolWeth
    ) private view returns (address pool) {
        pool = _validatePool(token);

        if (minPoolWeth > 0) {
            if (uint256(IUniswapV3Pool(pool).liquidity()) < minPoolWeth) revert Rugged();
        }

        if (maxPoolWeth < type(uint256).max) {
            uint256 poolWeth = IERC20(WETH).balanceOf(pool);
            uint256 poolLiquidity = uint256(IUniswapV3Pool(pool).liquidity());
            if (poolWeth > maxPoolWeth && poolLiquidity >= maxPoolWeth) revert TooLate();
        }
    }

    function _preCheckLimits(uint256 wethIn) private view {
        if (wethIn > maxWethPerSnipe) revert ExceedsSnipeCap();

        uint256 spentInCurrentBlock = (block.number == currentBlock) ? blockWethSpent : 0;
        if (spentInCurrentBlock + wethIn > maxWethPerBlock) revert ExceedsBlockCap();
    }

    function _commitLimitSpend(uint256 wethPaid) private {
        if (block.number != currentBlock) {
            currentBlock = block.number;
            blockWethSpent = 0;
        }
        blockWethSpent += wethPaid;
    }

    function _safeTransfer(address token, address to, uint256 value) private {
        (bool success, bytes memory data) = token.call(
            abi.encodeWithSelector(IERC20.transfer.selector, to, value)
        );
        if (!success || (data.length > 0 && !abi.decode(data, (bool)))) {
            revert SafeTransferFailed();
        }
    }
}
