// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.20;

import "./Base.t.sol";

interface IOPUS is IERC20Min {
    function distributor() external view returns (address);
    function swapThreshold() external view returns (uint256);
    function getUnpaidEarnings(address) external view returns (uint256);
    function getSmaugMultiplier(address) external view returns (uint256);
    function claimDividend() external;
}

interface IDistributor {
    function shares(address) external view returns (uint256 amount, uint256 totalExcluded, uint256 totalRealised);
    function totalShares() external view returns (uint256);
    function dividendsPerShare() external view returns (uint256);
    function totalDividends() external view returns (uint256);
    function getShareholderCount() external view returns (uint256);
    function claimDividend() external;
}

contract RevertingHolder {
    // Rejects all incoming PLS (simulates contract wallet without payable receive/fallback, or >30k gas)
    function doTransfer(address token, address to, uint256 amount) external {
        IERC20Min(token).transfer(to, amount);
    }
}

contract OpusCodaTest is ForkBase {
    // PUB-H-02: Contract holder whose receive() reverts loses unpaid OPUS dividends permanently
    // when setShare() runs on transfer and overwrites totalExcluded.
    function test_PUB_H02_contractHolderDividendsLost() public {
        address dist = IOPUS(OPUS).distributor();
        RevertingHolder rh = new RevertingHolder();
        address buyer = makeAddr("buyer");
        address helper = makeAddr("helper");
        vm.deal(buyer, 500_000 ether);
        vm.deal(helper, 500_000 ether);

        // 1. Buy OPUS and send to RevertingHolder
        buyToken(OPUS, buyer, 200_000 ether);
        uint256 bal = IERC20Min(OPUS).balanceOf(buyer);
        assertGt(bal, 0);
        vm.prank(buyer);
        IERC20Min(OPUS).transfer(address(rh), bal);

        // 2. Trigger swapBack once to accrue PLS dividends into OPUS distributor
        // OPUS contract already holds >545M OPUS >= swapThreshold (4,000 OPUS)
        buyToken(OPUS, helper, 10_000 ether);
        uint256 helperBal = IERC20Min(OPUS).balanceOf(helper);
        vm.prank(helper);
        IERC20Min(OPUS).transfer(buyer, 1);

        uint256 unpaidBefore = IOPUS(OPUS).getUnpaidEarnings(address(rh));
        console2.log("RevertingHolder unpaid PLS before transfer (wei):", unpaidBefore);
        assertGt(unpaidBefore, 0, "Expected accrued unpaid dividends");

        // 3. RevertingHolder transfers 1 wei of OPUS; 30k-gas push fails, totalExcluded is overwritten
        rh.doTransfer(OPUS, helper, 1);
        uint256 unpaidAfter = IOPUS(OPUS).getUnpaidEarnings(address(rh));
        (, , uint256 realised) = IDistributor(dist).shares(address(rh));
        console2.log("RevertingHolder unpaid PLS after transfer (wei):", unpaidAfter);
        console2.log("RevertingHolder realised PLS (wei):", realised);

        assertEq(unpaidAfter, 0, "Unpaid dividends wiped to 0");
        assertEq(realised, 0, "Nothing was actually paid");
        assertGt(helperBal, 0);
    }

    // PUB-M-01: swapBack() executes with amountOutMin = 0 on OPUS and CODA
    function test_PUB_M01_zeroSlippageSwapBackTriggeredByTransfer() public {
        address opusDist = IOPUS(OPUS).distributor();
        address codaDist = IOPUS(CODA).distributor();
        address attacker = makeAddr("attacker");
        vm.deal(attacker, 10_000 ether);

        // Attacker buys tiny OPUS & CODA and triggers swapBack with 1-wei self-transfer
        buyToken(OPUS, attacker, 100 ether);
        uint256 opusDistBefore = opusDist.balance;
        vm.prank(attacker);
        IERC20Min(OPUS).transfer(attacker, 1);
        uint256 opusDistAfter = opusDist.balance;
        console2.log("OPUS distributor PLS gained from single 1-wei trigger:", opusDistAfter - opusDistBefore);
        assertGt(opusDistAfter, opusDistBefore, "swapBack executed with amountOutMin=0");

        buyToken(CODA, attacker, 100 ether);
        uint256 divBefore = IDistributor(codaDist).totalDividends();
        vm.prank(attacker);
        IERC20Min(CODA).transfer(attacker, 1);
        uint256 divAfter = IDistributor(codaDist).totalDividends();
        console2.log("CODA distributor totalDividends PLSX gained from single 1-wei trigger:", (divAfter - divBefore) / 1e18);
        assertGt(divAfter, divBefore, "CODA swapBack + depositPlsx executed with amountOutMin=0");
    }

    // PUB-M-03: One >=1% SMAUG bag passed wallet-to-wallet locks 1.2x OPUS multiplier across multiple wallets
    function test_PUB_M03_smaugBagPassingBoost() public {
        address dist = IOPUS(OPUS).distributor();
        address smaugBuyer = makeAddr("smaugBuyer");
        address w1 = makeAddr("w1");
        address w2 = makeAddr("w2");
        vm.deal(smaugBuyer, 400_000_000 ether);
        vm.deal(w1, 10_000 ether);
        vm.deal(w2, 10_000 ether);

        // Buy >1% of circulating SMAUG (~6.05M SMAUG) on PulseX
        buyToken(SMAUG, smaugBuyer, 300_000_000 ether);
        uint256 smaugBal = IERC20Min(SMAUG).balanceOf(smaugBuyer);
        console2.log("Bought SMAUG:", smaugBal / 1e18);
        assertEq(IOPUS(OPUS).getSmaugMultiplier(smaugBuyer), 120, "1.20x multiplier achieved");

        // Give w1 and w2 OPUS via a single buy + split
        buyToken(OPUS, w1, 2_000 ether);
        uint256 halfOpus = IERC20Min(OPUS).balanceOf(w1) / 2;
        vm.prank(w1);
        IERC20Min(OPUS).transfer(w2, halfOpus);

        // Pass the SAME SMAUG bag: smaugBuyer -> w1 (touch OPUS) -> w2 (touch OPUS) -> smaugBuyer
        vm.prank(smaugBuyer);
        IERC20Min(SMAUG).transfer(w1, smaugBal);
        vm.prank(w1);
        IERC20Min(OPUS).transfer(w1, 1);

        vm.prank(w1);
        IERC20Min(SMAUG).transfer(w2, smaugBal);
        vm.prank(w2);
        IERC20Min(OPUS).transfer(w2, 1);

        vm.prank(w2);
        IERC20Min(SMAUG).transfer(smaugBuyer, smaugBal);

        assertEq(IERC20Min(SMAUG).balanceOf(w1), 0);
        assertEq(IERC20Min(SMAUG).balanceOf(w2), 0);

        (uint256 s1, , ) = IDistributor(dist).shares(w1);
        (uint256 s2, , ) = IDistributor(dist).shares(w2);
        uint256 b1 = IERC20Min(OPUS).balanceOf(w1);
        uint256 b2 = IERC20Min(OPUS).balanceOf(w2);

        console2.log("w1 OPUS bal:", b1 / 1e18, "weighted share:", s1 / 1e18);
        console2.log("w2 OPUS bal:", b2 / 1e18, "weighted share:", s2 / 1e18);

        assertEq(s1, (b1 * 120) / 100, "w1 locked 1.2x with 0 SMAUG left");
        assertEq(s2, (b2 * 120) / 100, "w2 locked 1.2x with 0 SMAUG left");
    }
}

