// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.20;

import "./Base.t.sol";

interface IStaking {
    function stake(uint256 amount, uint256 duration) external;
    function unstake(uint256 stakeId) external;
    function stakingRebateBps(address u) external view returns (uint256);
    function minStakeAmount() external view returns (uint256);
    function stakeCount() external view returns (uint256);
}

interface IPSFee {
    function protocolFeeBps(address user) external view returns (uint256);
}

interface IWMFee {
    function getUserFeeInfo(address user) external view returns (uint256, uint256, uint256, uint256);
}

contract StakingTest is ForkBase {
    // PUB-M-04: Minimum stake (10,000 SMAUG, 730 days) unlocks maximum 40% protocol fee rebate
    // on unlimited betting volume in both ProbabilityShop and WagerMarket.
    function test_PUB_M04_minStakeMaxRebate() public {
        address whaleBettor = makeAddr("whaleBettor");
        vm.deal(whaleBettor, 1_000_000 ether);

        // Before staking: 0 rebate, 100 bps fee on ProbabilityShop, 50 bps on WagerMarket
        assertEq(IStaking(STAKING).stakingRebateBps(whaleBettor), 0);
        assertEq(IPSFee(PSHOP).protocolFeeBps(whaleBettor), 100);
        (, , , uint256 wmFeeBefore) = IWMFee(WAGER).getUserFeeInfo(whaleBettor);
        assertEq(wmFeeBefore, 50);

        // Buy ~11,000 SMAUG (covers 6.5% buy tax so >10,000 SMAUG received)
        buyToken(SMAUG, whaleBettor, 500_000 ether);
        uint256 minStake = IStaking(STAKING).minStakeAmount();
        uint256 bal = IERC20Min(SMAUG).balanceOf(whaleBettor);
        console2.log("whaleBettor SMAUG bal:", bal / 1e18, "minStake:", minStake / 1e18);
        assertGe(bal, minStake);

        vm.startPrank(whaleBettor);
        IERC20Min(SMAUG).approve(STAKING, minStake);
        uint256 nextId = IStaking(STAKING).stakeCount();
        IStaking(STAKING).stake(minStake, 730 days);
        vm.stopPrank();

        // Now has max 4000 bps (40%) rebate -> PS fee drops 100 -> 60 bps, WM fee drops 50 -> 30 bps
        assertEq(IStaking(STAKING).stakingRebateBps(whaleBettor), 4000);
        assertEq(IPSFee(PSHOP).protocolFeeBps(whaleBettor), 60);
        (, , , uint256 wmFeeAfter) = IWMFee(WAGER).getUserFeeInfo(whaleBettor);
        assertEq(wmFeeAfter, 30);

        // Unstake immediately: loses 20% of 10,000 SMAUG = 2,000 SMAUG (~100 PLS at current spot),
        // demonstrating how cheap temporary rebate gaming is.
        vm.prank(whaleBettor);
        IStaking(STAKING).unstake(nextId);
        uint256 balAfter = IERC20Min(SMAUG).balanceOf(whaleBettor);
        console2.log("SMAUG lost on immediate unstake:", (bal - balAfter) / 1e18);
    }
}

