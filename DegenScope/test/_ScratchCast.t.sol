// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "forge-std/Test.sol";
contract ScratchCast is Test {
    function testOverflowCast() public {
        uint256 over = uint256(type(int256).max) + 1;
        vm.expectRevert();
        int256(over);
    }
    function testWrapCast() public pure returns (int256) {
        uint256 over = uint256(type(int256).max) + 1;
        return int256(over);
    }
}
