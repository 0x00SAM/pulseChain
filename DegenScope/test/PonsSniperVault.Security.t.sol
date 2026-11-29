// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../contracts/PonsSniperVault.sol";
import "./PonsSniperVault.Harness.sol";

/// @notice Adversarial / hack-registry class protection proofs for PonsSniperVault.
/// @dev These tests assert protections hold (not that exploits succeed). Naming follows
///      registry failure classes: unauth callback drain, forgeable CREATE2 auth, reentrancy.
contract PonsSniperVaultSecurityTest is Test {
    PonsSniperVault public vault;
    MockWETH public weth;
    MockToken public token;

    address public owner = address(100);
    address public operator = address(101);
    address public stranger = address(102);

    uint256 public constant MAX_SNIPE = 10 ether;
    uint256 public constant MAX_BLOCK = 20 ether;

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
        returns (MockPool)
    {
        MockPool mock = new MockPool();
        mock.setSwapOutput(outToken, outAmount);
        vm.etch(predicted, address(mock).code);
        MockPool(predicted).setSwapOutput(outToken, outAmount);
        MockPool(predicted).setLiquidity(1);
        MockPool(predicted).setSqrtPriceX96(uint160(1 << 96));
        MockFactory(vault.UNISWAP_V3_FACTORY()).setDefaultPool(predicted);
        return MockPool(predicted);
    }

    // -------------------------------------------------------------------------
    // Class: 2025-08-0x8d2e / BaseCallback / BNB48 — idle unauthenticated callback
    // -------------------------------------------------------------------------

    /// @notice Idle callback cannot drain vault inventory (0x8d2e / BNB48 class).
    function testPoC_Protected_IdleCallbackCannotDrainInventory() public {
        _fundVault(10 ether);
        address wethAddr = vault.WETH();
        uint256 beforeBal = IERC20(wethAddr).balanceOf(address(vault));

        FakePoolAttacker attacker = new FakePoolAttacker();
        vm.expectRevert(PonsSniperVault.BadCallback.selector);
        attacker.tryDrain(vault, wethAddr, beforeBal);

        assertEq(IERC20(wethAddr).balanceOf(address(vault)), beforeBal);
    }

    /// @notice Direct stranger callback with attacker-chosen payToken/amount fails.
    function testPoC_Protected_StrangerCallbackLike0x8d2e() public {
        _fundVault(5 ether);
        token.mint(address(vault), 1_000 ether);

        vm.prank(stranger);
        vm.expectRevert(PonsSniperVault.BadCallback.selector);
        vault.uniswapV3SwapCallback(
            int256(uint256(1_000 ether)),
            0,
            abi.encode(address(token))
        );

        assertEq(token.balanceOf(address(vault)), 1_000 ether);
    }

    // -------------------------------------------------------------------------
    // Class: 2025-10-BaseSwapCallback — approval / transferFrom drain
    // -------------------------------------------------------------------------

    /// @notice Vault never pulls via transferFrom; no approval surface to abuse.
    function testPoC_Protected_NoTransferFromApprovalSurface() public {
        // Inventory model: stranger cannot force vault to pull their tokens or others'.
        // Callback only `_safeTransfer`s FROM the vault TO msg.sender (pool).
        _fundVault(1 ether);
        bytes memory data = abi.encode(vault.WETH());

        vm.prank(stranger);
        vm.expectRevert(PonsSniperVault.BadCallback.selector);
        // Even if attacker pretends to be owed WETH, idle auth fails first.
        vault.uniswapV3SwapCallback(1 ether, -1, data);
    }

    // -------------------------------------------------------------------------
    // Class: 2024-07-MEVbot_0xdd7c — forgeable factory/init-hash in callback data
    // -------------------------------------------------------------------------

    /// @notice poolFor uses hardcoded factory + init hash; callback data cannot forge auth.
    function testPoC_Protected_CallbackDataCannotForgePoolAuth() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 10);
        _fundVault(5 ether);

        // Attacker-controlled data only selects payToken AFTER msg.sender==_activePool.
        // Encoding a forged "factory" blob is irrelevant — vault decodes a single address.
        vm.roll(105);
        vm.prank(operator);
        vault.snipe(address(token), 1 ether, 1, 100, 0, type(uint256).max);

        // After swap, active pool cleared — forged callback still fails.
        bytes memory forged = abi.encode(vault.UNISWAP_V3_FACTORY());
        vm.expectRevert(PonsSniperVault.BadCallback.selector);
        vault.uniswapV3SwapCallback(1 ether, 0, forged);
    }

    function testPoC_Protected_PoolForConstantsImmutable() public view {
        assertEq(
            vault.UNISWAP_V3_FACTORY(),
            0x1f7d7550B1b028f7571E69A784071F0205FD2EfA
        );
        assertEq(
            vault.POOL_INIT_CODE_HASH(),
            bytes32(0xe34f199b19b2b4f47f68442619d555527d244f78a3297ea89325f843f87b8b54)
        );
        assertEq(vault.FEE(), uint24(10000));
    }

    // -------------------------------------------------------------------------
    // Class: malicious token reentrancy during callback pay (ERC777 / pair reenter)
    // -------------------------------------------------------------------------

    function testPoC_Protected_ReentrantTokenBlockedOnDump() public {
        ReentrantToken evil = new ReentrantToken();
        evil.setVault(vault);
        evil.configureAttack(false, true);

        // Operator must be able to dump evil token — grant operator + etch pool.
        address predicted = vault.poolFor(address(evil));
        MockPool pool = _etchPool(predicted, vault.WETH(), 1 ether);

        // Fund vault with evil tokens (simulate prior snipe inventory).
        evil.mint(address(vault), 100 ether);
        _fundVault(5 ether);

        // Make operator the one dumping; reentrancy attempts dump again mid-transfer.
        vm.prank(owner);
        vault.setOperator(address(evil), false); // ensure evil is not operator — reenter uses vault.dump from token context

        // Reentrancy: evil.transfer is called FROM vault during callback with msg.sender=vault.
        // evil.attackDump calls vault.dump — requires operators[evil]==true OR will revert NotOperator.
        // Stronger case: make evil an operator so reentrancy hits nonReentrant instead.
        vm.prank(owner);
        vault.setOperator(address(evil), true);

        uint256 wethBefore = IERC20(vault.WETH()).balanceOf(address(vault));
        uint256 evilBefore = evil.balanceOf(address(vault));

        vm.prank(operator);
        // Reentrancy bubbles as SafeTransferFailed: evil.transfer reverts mid-pay when
        // nested dump hits nonReentrant (or NotOperator if not privileged).
        vm.expectRevert(PonsSniperVault.SafeTransferFailed.selector);
        vault.dump(address(evil), 50 ether, 0);

        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), wethBefore);
        assertEq(evil.balanceOf(address(vault)), evilBefore);
        pool; // etched pool retained for CREATE2 code.length check
    }

    function testPoC_Protected_DoubleCallbackCannotOverspendDeclaredInput() public {
        // If payToken (WETH) were malicious — we use ReentrantToken as the *launched* token
        // and attack on a path where transfer of launched token happens (dump). For snipe,
        // payToken is WETH (benign). Prove snipe path still nonReentrant if pool double-calls.
        address predicted = vault.poolFor(address(token));
        MockPool pool = _etchPool(predicted, address(token), 10);
        pool.setReenterCallback(true);
        _fundVault(5 ether);

        // A second callback from the active pool must not extract more than wethIn.
        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert();
        vault.snipe(address(token), 1 ether, 1, 100, 0, type(uint256).max);
        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 5 ether);
        assertEq(token.balanceOf(address(vault)), 0);
    }

    function testPoC_Protected_CallbackCannotChooseDifferentPayToken() public {
        address predicted = vault.poolFor(address(token));
        MockPool pool = _etchPool(predicted, address(token), 10);
        pool.setCallbackPayToken(address(token));
        token.mint(address(vault), 1 ether);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(operator);
        vm.expectRevert();
        vault.snipe(address(token), 1 ether, 0, 100, 0, type(uint256).max);

        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 5 ether);
        assertEq(token.balanceOf(address(vault)), 1 ether);
    }

    // -------------------------------------------------------------------------
    // Class: 2025-08-ArbitrumBaseSwapper — permissionless swap drains inventory
    // -------------------------------------------------------------------------

    function testPoC_Protected_PermissionlessSwapBlocked() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 100);
        _fundVault(5 ether);

        vm.roll(105);
        vm.prank(stranger);
        vm.expectRevert(PonsSniperVault.NotOperator.selector);
        vault.snipe(address(token), 1 ether, 0, 100, 0, type(uint256).max);

        assertEq(IERC20(vault.WETH()).balanceOf(address(vault)), 5 ether);
    }

    // -------------------------------------------------------------------------
    // Spend-limit bypass attempts
    // -------------------------------------------------------------------------

    function testPoC_Protected_CannotBypassBlockCapViaMultipleTxSameBlock() public {
        address predicted = vault.poolFor(address(token));
        _etchPool(predicted, address(token), 1);
        _fundVault(100 ether);

        vm.roll(999);
        for (uint256 i = 0; i < 2; i++) {
            vm.prank(operator);
            vault.snipe(address(token), 10 ether, 0, 100, 0, type(uint256).max);
        }
        vm.prank(operator);
        vm.expectRevert(PonsSniperVault.ExceedsBlockCap.selector);
        vault.snipe(address(token), 1 wei, 0, 100, 0, type(uint256).max);
    }

    // -------------------------------------------------------------------------
    // L-01 documentation: int256 exact-input cast footgun (not stranger-exploitable)
    // -------------------------------------------------------------------------

    function testPoC_Low_Int256ExactInputCastBecomesNegative() public pure {
        uint256 over = uint256(type(int256).max) + 1;
        assertTrue(int256(over) < 0);
    }
}
