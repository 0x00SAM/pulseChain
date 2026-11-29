// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.20;

import "./Base.t.sol";

interface ISmaug is IERC20Min {
    function getCurrentSwapThreshold() external view returns (uint256);
    function vaultWallet() external view returns (address);
}

contract SmaugTest is ForkBase {
    // PUB-M-02: Selling SMAUG when contract balance >= threshold triggers 3 zero-slippage legs
    // and splits the ENTIRE accumulated contract PLS balance (202,965 PLS at block 28182196).
    function test_PUB_M02_sellDrainsAccumulatedPlsWithZeroSlippage() public {
        address attacker = makeAddr("attacker");
        vm.deal(attacker, 50_000_000 ether);

        uint256 smaugPlsBefore = SMAUG.balance;
        uint256 thresh = ISmaug(SMAUG).getCurrentSwapThreshold();
        uint256 selfBalBefore = IERC20Min(SMAUG).balanceOf(SMAUG);
        console2.log("SMAUG contract PLS before:", smaugPlsBefore / 1e18);
        console2.log("SMAUG contract token bal before:", selfBalBefore / 1e18);
        console2.log("SMAUG currentSwapThreshold:", thresh / 1e18);

        // Buy enough SMAUG so 5% contract fee pushes SMAUG contract balance >= threshold
        buyToken(SMAUG, attacker, 50_000_000 ether);
        uint256 attBal = IERC20Min(SMAUG).balanceOf(attacker);
        uint256 selfBalMid = IERC20Min(SMAUG).balanceOf(SMAUG);
        console2.log("SMAUG contract token bal after buy:", selfBalMid / 1e18);
        assertGe(selfBalMid, thresh, "Threshold reached");

        address vault = ISmaug(SMAUG).vaultWallet();
        uint256 vaultBefore = vault.balance;

        // Sell SMAUG: triggers swapTokensForPLS + buybackBurnSMAUG + vault transfer + addLiquidityToDeadAddress
        sellToken(SMAUG, attacker, attBal);

        uint256 smaugPlsAfter = SMAUG.balance;
        uint256 vaultAfter = vault.balance;
        console2.log("SMAUG contract PLS after sell:", smaugPlsAfter / 1e18);
        console2.log("Vault PLS gained:", (vaultAfter - vaultBefore) / 1e18);

        assertLt(smaugPlsAfter, smaugPlsBefore, "Accumulated 202k PLS was swept in single sell");
        assertGt(vaultAfter, vaultBefore, "Vault received 20% of swept PLS");
    }
}

