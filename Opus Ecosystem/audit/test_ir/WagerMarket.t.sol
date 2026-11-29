// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.20;

import "./Base.t.sol";

interface IWagerMarket {
    function createWager(
        address challenger,
        string calldata description,
        uint256 eventDate,
        uint8 depositWindow,
        uint256 challengerStake,
        uint8 category,
        address referrer
    ) external payable returns (uint256);
    function acceptWager(uint256 wagerId, address referrer) external payable;
    function submitVote(uint256 wagerId, address winner) external;
    function proposeEarlyResolution(uint256 wagerId, address winner) external;
    function escalateToArbitration(uint256 wagerId) external;
    function expireArbitration(uint256 wagerId) external;
    function voidWager(uint256 wagerId) external;
    function requiredAcceptanceAmount(uint256 wagerId) external view returns (uint256, uint256, uint256);
}

contract RevertingParty {
    // Rejects all incoming PLS
    function create(address wm, address challenger, uint256 eventDate, uint256 chStake) external payable returns (uint256) {
        return IWagerMarket(wm).createWager{value: msg.value}(
            challenger, "test", eventDate, 0, chStake, 0, address(0)
        );
    }
    function vote(address wm, uint256 wid, address winner) external {
        IWagerMarket(wm).submitVote(wid, winner);
    }
    function reqVoid(address wm, uint256 wid) external {
        IWagerMarket(wm).voidWager(wid);
    }
}

contract WagerMarketTest is ForkBase {
    // PUB-H-03: A reverting contract party permanently bricks mutual vote payout and arbitration-expiry void refund
    // for the honest counterparty due to push-payment require(ok).
    function test_PUB_H03_revertingPartyBricksRefundAndResolution() public {
        IWagerMarket wm = IWagerMarket(WAGER);
        RevertingParty badCreator = new RevertingParty();
        address honestChallenger = makeAddr("honestChallenger");
        vm.deal(address(badCreator), 1050 ether);
        vm.deal(honestChallenger, 1050 ether);

        uint256 eventDate = block.timestamp + 2 days;
        uint256 wid = badCreator.create{value: 1050 ether}(WAGER, honestChallenger, eventDate, 1000 ether);

        (, , uint256 totalReq) = wm.requiredAcceptanceAmount(wid);
        vm.prank(honestChallenger);
        wm.acceptWager{value: totalReq}(wid, address(0));

        // Scenario A: Both parties agree honestChallenger won!
        // submitVote tries to return badCreator's vote deposit via push call -> REVERTS!
        vm.warp(eventDate + 1);
        badCreator.vote(WAGER, wid, honestChallenger);
        vm.prank(honestChallenger);
        vm.expectRevert("Vote deposit return failed");
        wm.submitVote(wid, honestChallenger);

        // Scenario B: Voting window passes -> escalateToArbitration -> 14d passes -> expireArbitration
        // _voidBoth pushes refund to badCreator first -> REVERTS! honestChallenger's 1,050 PLS is stuck!
        vm.warp(eventDate + 48 hours + 1);
        wm.escalateToArbitration(wid);
        vm.warp(block.timestamp + 14 days + 1);
        vm.expectRevert("Creator refund failed");
        wm.expireArbitration(wid);
    }
}

