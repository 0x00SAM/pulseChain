// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.20;

import "./Base.t.sol";

interface IStakingPull {
    function stake(uint256 amount, uint256 duration) external;
    function notifySmaugReward(uint256 amount) external;
}

contract ApprovalsTest is ForkBase {
    // PUB-I-01 (negative control): Real holder with unlimited SMAUG allowance to SmaugStaking
    // cannot have their allowance or balance spent by a third-party attacker.
    function test_APPR_noThirdPartyPullViaStaking() public {
        address victim = 0x2a73DaA1048bd7bcE2677Ee2F9A2f8AF54429Eef;
        address attacker = makeAddr("attacker");

        uint256 allowBefore = IERC20Min(SMAUG).allowance(victim, STAKING);
        uint256 balBefore   = IERC20Min(SMAUG).balanceOf(victim);
        console2.log("Victim SMAUG allowance to Staking:", allowBefore);
        console2.log("Victim SMAUG balance (tokens):", balBefore / 1e18);
        assertEq(allowBefore, type(uint256).max, "Victim has unlimited allowance");
        assertGt(balBefore, 10_000 ether, "Victim holds > minStake");

        // Attacker tries to call stake() and notifySmaugReward() with 0 balance -> reverts (cannot pull victim's tokens)
        vm.startPrank(attacker);
        vm.expectRevert();
        IStakingPull(STAKING).stake(10_000 ether, 30 days);
        vm.expectRevert();
        IStakingPull(STAKING).notifySmaugReward(10_000 ether);
        vm.stopPrank();

        assertEq(IERC20Min(SMAUG).balanceOf(victim), balBefore, "Victim balance unchanged");
        assertEq(IERC20Min(SMAUG).allowance(victim, STAKING), allowBefore, "Victim allowance unchanged");
    }
}
