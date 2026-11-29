// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../contracts/PonsSniperVault.sol";
import "./PonsSniperVault.Harness.sol";

contract PonsSniperVaultTest is Test {
    PonsSniperVault public vault;
    MockWETH public weth;
    MockToken public token;

    address public owner = address(100);
    address public operator = address(101);
    address public stranger = address(102);
    address public operator2 = address(103);

    uint256 public constant MAX_SNIPE = 10 ether;
    uint256 public constant MAX_BLOCK = 20 ether;

    // Golden CREATE2 vector: token = address(1) < WETH ⇒ token0=token, token1=WETH, fee=10000
    address public constant GOLDEN_TOKEN = address(1);
    address public constant GOLDEN_POOL = 0xB2896BCfd262547B5E2e9879d53E6051823F96ef;

    function setUp() public {
        vm.prank(owner);
        vault = new PonsSniperVault(MAX_SNIPE, MAX_BLOCK);

        vm.prank(owner);
        vault.setOperator(operator, true);

        weth = new MockWETH();
        vm.etch(vault.WETH(), address(weth).code);

        MockFactory factory = new MockFactory();
        vm.etch(vault.UNISWAP_V3_FACTORY(), address(factory).code);

        token = new MockToken();
    }

    function _fundVault(uint256 amount) internal {
        vm.deal(owner, amount);
        vm.prank(owner);
        vault.depositWETH{value: amount}();
    }

    function _etchPool(address predicted, address outToken, uint256 outAmount)
        internal
        returns (MockPool mock)
    {
        mock = new MockPool();
        mock.setSwapOutput(outToken, outAmount);
        vm.etch(predicted, address(mock).code);
        MockPool(predicted).setSwapOutput(outToken, outAmount);
        MockPool(predicted).setLiquidity(1);
        MockPool(predicted).setSqrtPriceX96(uint160(1 << 96));
        MockFactory(vault.UNISWAP_V3_FACTORY()).setDefaultPool(predicted);
    }

    function _setPoolWeth(address pool, uint256 amount) internal {
        // Credit WETH balance at the etched WETH code storage for `pool`.
        MockWETH(payable(vault.WETH())).mint(pool, amount);
    }

    // --- Baseline ---

    function test_InitialState() public view {
        assertEq(vault.owner(), owner);
        assertEq(vault.maxWethPerSnipe(), MAX_SNIPE);
        assertEq(vault.maxWethPerBlock(), MAX_BLOCK);
        assertTrue(vault.operators(operator));
        assertFalse(vault.paused());
    }

    function test_RevertWhen_StrangerCallsSnipeOrDump() public {
        vm.startPrank(stranger);

        vm.expectRevert(PonsSniperVault.NotOperator.selector);
        vault.snipe(address(token), 1 ether, 0, 0, 0, type(uint256).max);

        vm.expectRevert(PonsSniperVault.NotOperator.selector);
        vault.dump(address(token), 100, 0);

        vm.stopPrank();
    }

    function test_RevertWhen_StrangerCallsDepositWETH() public {
        vm.deal(stranger, 5 ether);
        vm.prank(stranger);
        vm.expectRevert(PonsSniperVault.UnauthorizedFunding.selector);
        vault.depositWETH{value: 1 ether}();
    }

    function test_RevertWhen_StrangerWithdraws() public {
        _fundVault(3 ether);

        vm.startPrank(stranger);
        vm.expectRevert(PonsSniperVault.NotOwner.selector);
        vault.withdrawWETH(1 ether, stranger);

        vm.expectRevert(PonsSniperVault.NotOwner.selector);
        vault.withdrawToken(address(token), 1, stranger);

        vm.expectRevert(PonsSniperVault.NotOwner.selector);
        vault.withdrawETH(1, stranger);
        vm.stopPrank();
    }

    function test_DepositWETH_ByOwnerAndOperator() public {
        vm.deal(owner, 5 ether);
        vm.prank(owner);
        vault.depositWETH{value: 2 ether}();
        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 2 ether);

        vm.deal(operator, 5 ether);
        vm.prank(operator);
        vault.depositWETH{value: 1 ether}();
        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 3 ether);
    }

    function test_TwoStepOwnershipTransfer() public {
        address newOwner = address(200);

        vm.prank(owner);
        vault.transferOwnership(newOwner);
        assertEq(vault.pendingOwner(), newOwner);

        vm.prank(stranger);
        vm.expectRevert(PonsSniperVault.NotPendingOwner.selector);
        vault.acceptOwnership();

        vm.prank(newOwner);
        vault.acceptOwnership();
        assertEq(vault.owner(), newOwner);
        assertEq(vault.pendingOwner(), address(0));
    }

    function test_SetOperators_Batch() public {
        address[] memory ops = new address[](2);
        ops[0] = address(201);
        ops[1] = address(202);

        vm.prank(owner);
        vault.setOperators(ops, true);

        assertTrue(vault.operators(ops[0]));
        assertTrue(vault.operators(ops[1]));
    }

    function test_PauseAndUnpause() public {
        vm.prank(owner);
        vault.pause();
        assertTrue(vault.paused());

        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.EnforcedPause.selector);
        vault.snipe(address(token), 1 ether, 0, 0, 0, type(uint256).max);

        vm.prank(owner);
        vault.unpause();
        assertFalse(vault.paused());
    }

    function test_Pause_AllowsWithdrawAndDeposit() public {
        _fundVault(5 ether);

        vm.prank(owner);
        vault.pause();

        address recipient = address(300);
        vm.prank(owner);
        vault.withdrawWETH(1 ether, recipient);
        assertEq(IERC20(vault.WETH()).balanceOf(recipient), 1 ether);

        vm.deal(owner, 2 ether);
        vm.prank(owner);
        vault.depositWETH{value: 1 ether}();
        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 5 ether);

        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.EnforcedPause.selector);
        vault.dump(address(token), 1, 0);
    }

    function test_RevertWhen_BlockNumberLessThanRestrictionsEndBlock() public {
        vm.roll(100);
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.Locked.selector);
        vault.snipe(address(token), 1 ether, 0, 100, 0, type(uint256).max);
    }

    function test_Unlock_AllowsWhenBlockNumberStrictlyGreater() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 100 ether);
        _fundVault(5 ether);

        vm.roll(101);
        vm.prank(operator);
        vault.snipe(address(token), 1 ether, 1, 100, 0, type(uint256).max);
        assertEq(token.balanceOf(address(vault)), 100 ether);
    }

    function test_Snipe_EnforcesSpendCaps() public {
        vm.roll(101);

        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.ExceedsSnipeCap.selector);
        vault.snipe(address(token), 11 ether, 0, 100, 0, type(uint256).max);
    }

    function test_Snipe_RevertsZeroInputBeforePoolLookup() public {
        vm.roll(101);
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.InvalidAmount.selector);
        vault.snipe(address(token), 0, 0, 100, 0, type(uint256).max);
    }

    function test_Dump_RevertsAmountAboveInt256MaxBeforePoolLookup() public {
        uint256 over = uint256(type(int256).max) + 1;
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.InvalidAmount.selector);
        vault.dump(address(token), over, 0);
    }

    function test_Snipe_EnforcesBlockCap_AcrossCalls() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1);
        _fundVault(50 ether);

        vm.roll(200);
        vm.prank(operator);
        vault.snipe(address(token), 10 ether, 0, 100, 0, type(uint256).max);

        // Same block: 10 + 10 = 20 OK (hits exact block cap)
        vm.prank(operator);
        vault.snipe(address(token), 10 ether, 0, 100, 0, type(uint256).max);

        // Same block: any further spend exceeds block cap
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.ExceedsBlockCap.selector);
        vault.snipe(address(token), 1 ether, 0, 100, 0, type(uint256).max);
    }

    function test_Snipe_BlockCapResetsNextBlock() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1);
        _fundVault(50 ether);

        vm.roll(200);
        vm.prank(operator);
        vault.snipe(address(token), 10 ether, 0, 100, 0, type(uint256).max);
        vm.prank(operator);
        vault.snipe(address(token), 10 ether, 0, 100, 0, type(uint256).max);

        vm.roll(201);
        vm.prank(operator);
        vault.snipe(address(token), 10 ether, 0, 100, 0, type(uint256).max);
        assertEq(vault.blockWethSpent(), 10 ether);
        assertEq(vault.currentBlock(), 201);
    }

    function test_Snipe_BlockCapSharedAcrossOperators() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1);
        _fundVault(50 ether);

        vm.prank(owner);
        vault.setOperator(operator2, true);

        vm.roll(300);
        vm.prank(operator);
        vault.snipe(address(token), 10 ether, 0, 100, 0, type(uint256).max);

        vm.prank(operator2);
        vault.snipe(address(token), 10 ether, 0, 100, 0, type(uint256).max);

        vm.prank(operator2);
        vm.expectRevert(PonsSniperVault.ExceedsBlockCap.selector);
        vault.snipe(address(token), 1, 0, 100, 0, type(uint256).max);
    }

    function test_Snipe_DepthBand_Rugged() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1);
        _fundVault(5 ether);
        _setPoolWeth(predicted, 0.5 ether);
        MockPool(predicted).setLiquidity(0.5 ether);

        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.Rugged.selector);
        vault.snipe(address(token), 1 ether, 0, 100, 1 ether, type(uint256).max);
    }

    function test_Snipe_DepthBand_TooLate() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1);
        _fundVault(5 ether);
        _setPoolWeth(predicted, 50 ether);
        MockPool(predicted).setLiquidity(50 ether);

        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.TooLate.selector);
        vault.snipe(address(token), 1 ether, 0, 100, 0, 10 ether);
    }

    function test_Snipe_DepthBand_EqualityPasses() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 100);
        _fundVault(5 ether);
        _setPoolWeth(predicted, 5 ether);
        MockPool(predicted).setLiquidity(5 ether);

        vm.roll(105);
        vm.prank(operator);
        // min == poolWeth and max == poolWeth must pass (equalities allowed)
        vault.snipe(address(token), 1 ether, 1, 100, 5 ether, 5 ether);
        assertEq(token.balanceOf(address(vault)), 100);
    }

    function test_Snipe_DepthBand_DonationCannotSatisfyRuggedWithoutLiquidity() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 100);
        MockPool(predicted).setLiquidity(0.5 ether);
        _fundVault(5 ether);
        _setPoolWeth(predicted, 5 ether);

        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.Rugged.selector);
        vault.snipe(address(token), 1 ether, 1, 100, 5 ether, type(uint256).max);
    }

    function test_Snipe_DepthBand_DonationCannotForceTooLate() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 100);
        MockPool(predicted).setLiquidity(5 ether);
        _fundVault(5 ether);
        _setPoolWeth(predicted, 50 ether);

        vm.roll(105);
        vm.prank(operator);
        vault.snipe(address(token), 1 ether, 1, 100, 0, 10 ether);
    }

    function test_Snipe_RevertSlippage() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 10);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.SlippageFailed.selector);
        vault.snipe(address(token), 1 ether, 11, 100, 0, type(uint256).max);
    }

    function test_Snipe_RevertBadPool() public {
        // token has no etched pool at CREATE2 address
        _fundVault(5 ether);
        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.BadPool.selector);
        vault.snipe(address(token), 1 ether, 0, 100, 0, type(uint256).max);
    }

    function test_Snipe_RevertWhenFactoryDoesNotRecognizePool() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1);
        MockFactory(vault.UNISWAP_V3_FACTORY()).setDefaultPool(address(0xBEEF));
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.BadPool.selector);
        vault.snipe(address(token), 1 ether, 0, 100, 0, type(uint256).max);
    }

    function test_Snipe_RevertsWhenHookInflatesBalanceBeyondSwapReturn() public {
        BalanceInflatingToken hookToken = new BalanceInflatingToken();
        hookToken.setInflation(address(vault), 100 ether);
        address predicted = vault.poolFor(address(hookToken));
        _etchPool(predicted, address(hookToken), 1 ether);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.SlippageFailed.selector);
        vault.snipe(address(hookToken), 1 ether, 2 ether, 100, 0, type(uint256).max);
    }

    function test_Snipe_RevertsFeeOnTransferTokenWithoutPersistingWeth() public {
        FeeOnTransferToken feeToken = new FeeOnTransferToken();
        address predicted = vault.poolFor(address(feeToken));
        _etchPool(predicted, address(feeToken), 10 ether);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert();
        vault.snipe(address(feeToken), 1 ether, 1, 100, 0, type(uint256).max);

        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 5 ether);
    }

    function test_Snipe_RecordsActualPartialWethOutflow() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1 ether);
        MockPool(predicted).setCallbackAmount(0.4 ether);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vault.snipe(address(token), 1 ether, 1, 100, 0, type(uint256).max);

        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 4.6 ether);
        assertEq(vault.blockWethSpent(), 0.4 ether);
    }

    function test_Dump_SuccessFlow() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1000 ether);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vault.snipe(address(token), 1 ether, 1, 100, 0, type(uint256).max);

        // Reconfigure pool to pay WETH out on dump
        MockPool(predicted).setSwapOutput(vault.WETH(), 2 ether);

        uint256 wethBefore = IERC20(vault.WETH()).balanceOf(address(vault));
        vm.prank(operator);
        vault.dump(address(token), 500 ether, 2 ether);
        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), wethBefore + 2 ether);
    }

    function test_Dump_RevertSlippage() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1000 ether);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vault.snipe(address(token), 1 ether, 1, 100, 0, type(uint256).max);

        MockPool(predicted).setSwapOutput(vault.WETH(), 1 ether);

        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.SlippageFailed.selector);
        vault.dump(address(token), 500 ether, 2 ether);
    }

    function test_Dump_RevertsWhenBalanceIncreaseExceedsSwapReturn() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1_000 ether);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vault.snipe(address(token), 1 ether, 1, 100, 0, type(uint256).max);

        MockPool(predicted).setSwapOutput(vault.WETH(), 10 ether);
        MockPool(predicted).setReturnDeltas(-1 ether, 500 ether);

        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.SlippageFailed.selector);
        vault.dump(address(token), 500 ether, 2 ether);
    }

    function test_PoolFor_Derivation() public view {
        address predicted = vault.poolFor(address(token));
        assertTrue(predicted != address(0));
        assertTrue(predicted != address(token));
        assertTrue(predicted != vault.WETH());
    }

    function test_PoolFor_GoldenVector_AddressOne() public view {
        assertEq(vault.poolFor(GOLDEN_TOKEN), GOLDEN_POOL);
    }

    function test_PoolFor_RevertsInvalidToken() public {
        address vaultWeth = vault.WETH();

        vm.expectRevert(PonsSniperVault.InvalidToken.selector);
        vault.poolFor(vaultWeth);

        vm.expectRevert(PonsSniperVault.InvalidToken.selector);
        vault.poolFor(address(0));
    }

    function test_Callback_RevertsIfNotActivePool() public {
        address vaultWeth = vault.WETH();

        vm.expectRevert(PonsSniperVault.BadCallback.selector);
        vault.uniswapV3SwapCallback(100, 0, abi.encode(vaultWeth));
    }

    function test_Snipe_SuccessFlow() public {
        address predictedPool = vault.poolFor(address(token));
        _etchPool(predictedPool, address(token), 1000 * 10 ** 18);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vault.snipe(address(token), 1 ether, 500 * 10 ** 18, 100, 0, type(uint256).max);

        assertEq(token.balanceOf(address(vault)), 1000 * 10 ** 18);
        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 4 ether);
    }

    function test_Withdraw_ByOwner() public {
        _fundVault(5 ether);

        address recipient = address(300);
        vm.prank(owner);
        vault.withdrawWETH(2 ether, recipient);

        assertEq(IERC20(vault.WETH()).balanceOf(recipient), 2 ether);
        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 3 ether);
    }

    function test_WithdrawETH_RevertsOnOwnerRecipientReentrancy() public {
        ReentrantWithdrawRecipient recipient = new ReentrantWithdrawRecipient();
        vm.etch(owner, address(recipient).code);
        ReentrantWithdrawRecipient(payable(owner)).configure(vault, 1 ether);
        vm.deal(address(vault), 2 ether);

        vm.prank(owner);
        vm.expectRevert(PonsSniperVault.SafeTransferFailed.selector);
        vault.withdrawETH(1 ether, owner);

        assertEq(address(vault).balance, 2 ether);
    }

    function test_NoReceive_RejectsPlainETH() public {
        vm.deal(stranger, 1 ether);
        vm.prank(stranger);
        (bool ok, ) = address(vault).call{value: 1 ether}("");
        assertFalse(ok);
    }

    function test_LimitsRejectValuesAboveInt256Max() public {
        uint256 huge = uint256(type(int256).max) + 1;
        vm.prank(owner);
        vm.expectRevert(PonsSniperVault.InvalidAmount.selector);
        vault.setLimits(huge, huge);

        vm.expectRevert(PonsSniperVault.InvalidAmount.selector);
        new PonsSniperVault(huge, huge);
    }
}
