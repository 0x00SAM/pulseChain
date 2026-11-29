// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../contracts/PonsSniperVault.sol";

/// @dev Shared mocks for PonsSniperVault Foundry suites.
contract MockWETH is IWETH {
    mapping(address => uint256) public override balanceOf;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function deposit() external payable override {
        balanceOf[msg.sender] += msg.value;
    }

    function withdraw(uint256 amount) external override {
        require(balanceOf[msg.sender] >= amount, "Insufficient balance");
        balanceOf[msg.sender] -= amount;
        payable(msg.sender).transfer(amount);
    }

    function transfer(address recipient, uint256 amount) external override returns (bool) {
        require(balanceOf[msg.sender] >= amount, "Insufficient balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[recipient] += amount;
        return true;
    }
}

contract MockToken is IERC20 {
    mapping(address => uint256) public override balanceOf;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function transfer(address recipient, uint256 amount) external virtual override returns (bool) {
        require(balanceOf[msg.sender] >= amount, "Insufficient balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[recipient] += amount;
        return true;
    }
}

/// @dev Token that taxes every outbound transfer, including callback payments.
contract FeeOnTransferToken is MockToken {
    uint256 public constant FEE_BPS = 100;

    function transfer(address recipient, uint256 amount) external override returns (bool) {
        require(balanceOf[msg.sender] >= amount, "Insufficient balance");
        uint256 fee = (amount * FEE_BPS) / 10_000;
        balanceOf[msg.sender] -= amount;
        balanceOf[recipient] += amount - fee;
        return true;
    }
}

/// @dev Token that reports an artificial balance increase without changing swap deltas.
contract BalanceInflatingToken is IERC20 {
    mapping(address => uint256) private _balances;
    address public inflatedAccount;
    uint256 public inflation;

    function setInflation(address account, uint256 amount) external {
        inflatedAccount = account;
        inflation = amount;
    }

    function mint(address to, uint256 amount) external {
        _balances[to] += amount;
    }

    function balanceOf(address account) external view override returns (uint256) {
        return _balances[account] + (account == inflatedAccount ? inflation : 0);
    }

    function transfer(address recipient, uint256 amount) external override returns (bool) {
        require(_balances[msg.sender] >= amount, "Insufficient balance");
        _balances[msg.sender] -= amount;
        _balances[recipient] += amount;
        return true;
    }
}

/// @dev Minimal factory mock; tests etch its code at the immutable factory address.
contract MockFactory {
    address public defaultPool;

    function setDefaultPool(address pool) external {
        defaultPool = pool;
    }

    function getPool(address, address, uint24) external view returns (address) {
        return defaultPool;
    }
}

/// @dev Malicious ERC20 that attempts to reenter vault.snipe/dump during transfer.
contract ReentrantToken is MockToken {
    PonsSniperVault public vault;
    bool public attackSnipe;
    bool public attackDump;
    bool public attacked;

    function setVault(PonsSniperVault vault_) external {
        vault = vault_;
    }

    function configureAttack(bool snipe_, bool dump_) external {
        attackSnipe = snipe_;
        attackDump = dump_;
    }

    function transfer(address recipient, uint256 amount) external override returns (bool) {
        require(balanceOf[msg.sender] >= amount, "Insufficient balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[recipient] += amount;

        if (!attacked && address(vault) != address(0)) {
            attacked = true;
            if (attackSnipe) {
                vault.snipe(address(this), 1 ether, 0, 0, 0, type(uint256).max);
            }
            if (attackDump) {
                vault.dump(address(this), 1, 0);
            }
        }
        return true;
    }
}

/// @dev Minimal UniV3-style pool mock that pulls input via callback and credits output.
contract MockPool is IUniswapV3Pool {
    address public outputToken;
    uint256 public outputAmount;
    bool public reenterCallback;
    address public callbackPayToken;
    uint256 public callbackAmount;
    uint128 private _liquidity;
    uint160 private _sqrtPriceX96;
    bool public useCustomReturnDeltas;
    int256 public customAmount0;
    int256 public customAmount1;

    function setSwapOutput(address _outputToken, uint256 _outputAmount) external {
        outputToken = _outputToken;
        outputAmount = _outputAmount;
    }

    function setReenterCallback(bool enabled) external {
        reenterCallback = enabled;
    }

    function setCallbackPayToken(address token) external {
        callbackPayToken = token;
    }

    function setCallbackAmount(uint256 amount) external {
        callbackAmount = amount;
    }

    function setLiquidity(uint128 value) external {
        _liquidity = value;
    }

    function liquidity() external view returns (uint128) {
        return _liquidity;
    }

    function setSqrtPriceX96(uint160 value) external {
        _sqrtPriceX96 = value;
    }

    function slot0()
        external
        view
        returns (uint160, int24, uint16, uint16, uint16, uint8, bool)
    {
        return (_sqrtPriceX96, 0, 0, 0, 0, 0, true);
    }

    function setReturnDeltas(int256 amount0, int256 amount1) external {
        useCustomReturnDeltas = true;
        customAmount0 = amount0;
        customAmount1 = amount1;
    }

    function swap(
        address recipient,
        bool zeroForOne,
        int256 amountSpecified,
        uint160 /* sqrtPriceLimitX96 */,
        bytes calldata data
    ) external override returns (int256 amount0, int256 amount1) {
        require(amountSpecified > 0, "exact-input-only-mock");
        uint256 amountIn = uint256(amountSpecified);
        uint256 owed = callbackAmount == 0 ? amountIn : callbackAmount;
        bytes memory callbackData = callbackPayToken == address(0)
            ? data
            : abi.encode(callbackPayToken);

        if (zeroForOne) {
            IUniswapV3SwapCallback(msg.sender).uniswapV3SwapCallback(
                int256(owed),
                0,
                callbackData
            );
        } else {
            IUniswapV3SwapCallback(msg.sender).uniswapV3SwapCallback(
                0,
                int256(owed),
                callbackData
            );
        }

        if (reenterCallback) {
            // Second unsolicited callback mid-swap; the vault must cap cumulative input.
            if (zeroForOne) {
                IUniswapV3SwapCallback(msg.sender).uniswapV3SwapCallback(
                    int256(owed),
                    0,
                    callbackData
                );
            } else {
                IUniswapV3SwapCallback(msg.sender).uniswapV3SwapCallback(
                    0,
                    int256(owed),
                    callbackData
                );
            }
        }

        // Credit output: support both MockToken.mint and MockWETH.mint.
        (bool ok, ) = outputToken.call(
            abi.encodeWithSignature("mint(address,uint256)", recipient, outputAmount)
        );
        require(ok, "mint-failed");

        if (useCustomReturnDeltas) {
            return (customAmount0, customAmount1);
        }

        if (zeroForOne) {
            return (int256(owed), -int256(outputAmount));
        }
        return (-int256(outputAmount), int256(owed));
    }
}

/// @dev Owner-recipient mock used to prove withdraw paths reject reentrant callbacks.
contract ReentrantWithdrawRecipient {
    PonsSniperVault public vault;
    uint256 public reenterAmount;
    bool public attempted;

    function configure(PonsSniperVault vault_, uint256 amount) external {
        vault = vault_;
        reenterAmount = amount;
    }

    receive() external payable {
        if (!attempted) {
            attempted = true;
            vault.withdrawETH(reenterAmount, address(this));
        }
    }
}

/// @dev Fake pool used for idle callback drain attempts (0x8d2e / BNB48 class).
contract FakePoolAttacker {
    function tryDrain(
        PonsSniperVault vault,
        address token,
        uint256 amount
    ) external {
        vault.uniswapV3SwapCallback(int256(amount), 0, abi.encode(token));
    }
}
