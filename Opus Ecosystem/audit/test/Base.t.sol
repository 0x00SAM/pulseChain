// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.20;

import "forge-std/Test.sol";

interface IRouter {
    function WPLS() external view returns (address);
    function swapExactETHForTokensSupportingFeeOnTransferTokens(
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external payable;
    function swapExactTokensForETHSupportingFeeOnTransferTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external;
}

interface IERC20Min {
    function balanceOf(address) external view returns (uint256);
    function allowance(address, address) external view returns (uint256);
    function approve(address, uint256) external returns (bool);
    function transfer(address, uint256) external returns (bool);
}

abstract contract ForkBase is Test {
    uint256 constant PIN = 28182196;
    address constant ROUTER  = 0x165C3410fC91EF562C50559f7d2289fEbed552d9;
    address constant WPLS    = 0xA1077a294dDE1B09bB078844df40758a5D0f9a27;
    address constant PLSX    = 0x95B303987A60C71504D99Aa1b13B4DA07b0790ab;
    address constant OPUS    = 0x9B5a65E37f338ADD1263530DDac8CEc56204bB3a;
    address constant CODA    = 0x9F8d74dF6DD3145e858578B0bE1d9B11f41E0A28;
    address constant SMAUG   = 0xf4754Aa585caBf38537A68660469A17E203D8632;
    address constant STAKING = 0x8Fa4a2f0E465d63C287d4147638d5514bDE2f38D;
    address constant PSHOP   = 0xBeE9e50cF2b522D225b2B2115C0c0F2ce2aFE392;
    address constant WAGER   = 0x6FaE169714ba3BE839332785291f798d627BCE8c;

    function setUp() public virtual {
        string memory url = vm.envOr("FORK_URL", string("pulse"));
        vm.createSelectFork(url, PIN);
    }

    function buyToken(address token, address who, uint256 plsAmount) internal {
        address[] memory path = new address[](2);
        path[0] = WPLS;
        path[1] = token;
        vm.prank(who);
        IRouter(ROUTER).swapExactETHForTokensSupportingFeeOnTransferTokens{value: plsAmount}(
            0, path, who, block.timestamp
        );
    }

    function sellToken(address token, address who, uint256 tokenAmount) internal {
        address[] memory path = new address[](2);
        path[0] = token;
        path[1] = WPLS;
        vm.startPrank(who);
        IERC20Min(token).approve(ROUTER, tokenAmount);
        IRouter(ROUTER).swapExactTokensForETHSupportingFeeOnTransferTokens(
            tokenAmount, 0, path, who, block.timestamp
        );
        vm.stopPrank();
    }
}

