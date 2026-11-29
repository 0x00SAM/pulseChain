pragma solidity 0.8.20;

// SPDX-License-Identifier: Unlicensed

import "./Ownable.sol";
import "./ERC20.sol";
import "./IPulseX.sol";

contract SMAUG is Ownable, ERC20 {
	
    uint256 private constant MAX = ~uint256(0);
    uint256 private constant _tTotal = 1000000000 * (10**18);
	
    uint256 private _rTotal = (MAX - (MAX % _tTotal));
	
	uint256 public constant reflectionFee = 150;
	uint256 public constant buyBurnFee = 350;
	uint256 public constant vaultFee = 100;
	uint256 public constant LPaddFee = 50;
	
	uint256 private _reflectionFee;
	uint256 private _buyBurnFee;
	uint256 private _vaultFee;
	uint256 private _LPaddFee;
	
	uint256 public swapThresholdPercent; // Percentage of circulating supply (10 = 0.01%)
	
	IPulseXRouter public pulseXRouter;
	
	address private burnWallet = address(0x0000000000000000000000000000000000000369);
	address public vaultWallet;
	
	address public pair;
	
	bool private swapping;
	address[] private _excluded;
	
	mapping(address => uint256) public rOwned;
    mapping(address => uint256) public tOwned;
	mapping(address => uint256) public totalSend;
    mapping(address => uint256) public totalReceived;
    mapping(address => bool) public isFeeExempt;
    mapping(address => bool) public isReflectionExempt;
	mapping(address => bool) public isliquidityPair;
	
	event SwapThresholdUpdated(uint256 newPercent, uint256 newThreshold);
	event AccountFeeExcluded(address account, bool status);
    event AccountIncludeInReflection(address account);
    event AccountSetReflectionExempt(address account);
	event VaultWalletUpdated(address newVault);
	event VaultPLSTransferred(uint256 amount, bool success);
	event LPAdded(uint256 amountSMAUG, uint256 amountPLS);
	
	constructor(address owner) ERC20("SMAUG", "SMAUG") {
	    require(address(owner) != address(0), "Zero address");
		
		rOwned[address(owner)] = _rTotal;
		pulseXRouter = IPulseXRouter(0x165C3410fC91EF562C50559f7d2289fEbed552d9);
		
		pair = IPulseXFactory(pulseXRouter.factory()).createPair(address(this), address(0xA1077a294dDE1B09bB078844df40758a5D0f9a27)); //WPLS

		_setReflectionExempt(address(burnWallet));
		_setReflectionExempt(address(this));
		_setReflectionExempt(address(owner));
		
		_setLiquidityPair(pair);
		
		vaultWallet = address(owner);
		
		swapThresholdPercent = 10; // 0.01% of circulating supply
		
		restoreAllFee();
		
		totalReceived[address(owner)] +=_tTotal;
		emit Transfer(address(0), address(owner), _tTotal);
    }
	
	receive() external payable {}

    function totalSupply() public override pure returns (uint256) {
        return _tTotal;
    }
	
    function balanceOf(address account) public override view returns (uint256) {
        if (isReflectionExempt[account]) return tOwned[account];
        return tokenFromReflection(rOwned[account]);
    }

	function totalBurned() public view returns (uint256) {
    	return balanceOf(burnWallet);
	}

	function burnedPercentageBP() public view returns (uint256) {
    	return balanceOf(burnWallet) * 10000 / _tTotal;
	}

    function tokenFromReflection(uint256 rAmount) public view returns(uint256) {
        require(rAmount <= _rTotal, "Amount must be less than total reflections");
        uint256 currentRate =  _getRate();
        return rAmount / currentRate;
    }
	
	function _setReflectionExempt(address account) internal {
        if(rOwned[account] > 0) {
            tOwned[account] = tokenFromReflection(rOwned[account]);
        }
        isReflectionExempt[account] = true;
        _excluded.push(account);
    }
	
    function _setLiquidityPair(address newPair) internal {
    isliquidityPair[address(newPair)] = true;
    _setReflectionExempt(address(newPair));
	}
	
	function _feeExcluded(address account, bool value) internal {
        isFeeExempt[account] = value;
    }
	
    function _reflectFee(uint256 rFee) internal {
        _rTotal = _rTotal - rFee;
    }
	
	function _contractFee(uint256 tContract) internal {
        uint256 currentRate =  _getRate();
        uint256 rContract = tContract * currentRate;
        rOwned[address(this)] = rOwned[address(this)] + rContract;
        if(isReflectionExempt[address(this)])
            tOwned[address(this)] = tOwned[address(this)] + tContract;
    }
	
    function _getValues(uint256 tAmount) internal view returns (uint256, uint256, uint256, uint256, uint256) {
        (uint256 tTransferAmount, uint256 tFee, uint256 tContract) = _getTValues(tAmount);
        (uint256 rAmount, uint256 rTransferAmount, uint256 rFee) = _getRValues(tAmount, tFee, tContract, _getRate());
        return (rAmount, rTransferAmount, rFee, tTransferAmount, tContract);
    }
	
    function _getTValues(uint256 tAmount) internal view returns (uint256, uint256, uint256) {
		uint256 tFee = calculateReflectionFee(tAmount);
        uint256 tContract = calculateContractFee(tAmount);
		
		uint256 tTransferAmount = tAmount - tFee - tContract;
        return (tTransferAmount, tFee, tContract);
    }
	
    function _getRValues(uint256 tAmount, uint256 tFee, uint256 tContract, uint256 currentRate) internal pure returns (uint256, uint256, uint256) {
        uint256 rAmount = tAmount * currentRate;
        uint256 rFee = tFee * currentRate;
        uint256 rContract = tContract * currentRate;
		
		uint256 rTransferAmount = rAmount - rFee - rContract;
        return (rAmount, rTransferAmount, rFee);
    }

    function _getRate() internal view returns(uint256) {
        (uint256 rSupply, uint256 tSupply) = _getCurrentSupply();
        return rSupply / tSupply;
    }
	
    function _getCurrentSupply() internal view returns(uint256, uint256) {
        uint256 rSupply = _rTotal;
        uint256 tSupply = _tTotal;      
        for (uint256 i = 0; i < _excluded.length; i++) {
            if (rOwned[_excluded[i]] > rSupply || tOwned[_excluded[i]] > tSupply) return (_rTotal, _tTotal);
            rSupply = rSupply - rOwned[_excluded[i]];
            tSupply = tSupply - tOwned[_excluded[i]];
        }
        if (rSupply < _rTotal / _tTotal) return (_rTotal, _tTotal);
        return (rSupply, tSupply);
    }
    
    function calculateReflectionFee(uint256 _amount) internal view returns (uint256) {
        return _amount * _reflectionFee / 10000;
    }
	
    function calculateContractFee(uint256 _amount) internal view returns (uint256) {
        return _amount * (_buyBurnFee + _vaultFee + _LPaddFee) / 10000;
    }
	
    function removeAllFee() internal {
	   _reflectionFee = 0;
	   _buyBurnFee = 0;
	   _vaultFee = 0;
	   _LPaddFee = 0;
    }
	
    function restoreAllFee() internal {
	   _reflectionFee = reflectionFee;
	   _buyBurnFee = buyBurnFee;
	   _vaultFee = vaultFee;
	   _LPaddFee = LPaddFee;
    }
	
	function getCirculatingSupply() public view returns (uint256) {
		return _tTotal - balanceOf(burnWallet);
	}
	
	function getCurrentSwapThreshold() public view returns (uint256) {
		return getCirculatingSupply() * swapThresholdPercent / 100000;
	}
	
    function _transfer(address from, address to, uint256 amount) internal override {
        require(from != address(0), "ERC20: transfer from the zero address");
        require(to != address(0), "ERC20: transfer to the zero address");
		
        uint256 contractTokenBalance = balanceOf(address(this));
		uint256 currentThreshold = getCurrentSwapThreshold();
		bool canSwap = contractTokenBalance >= currentThreshold;
		
        if(canSwap && !swapping && isliquidityPair[to] && from != address(this)) 
		{
			swapping = true;
			swapTokensForPLS(currentThreshold);
			uint256 PLSBalance = address(this).balance;
			uint256 allFee = buyBurnFee + vaultFee + LPaddFee;
			
			if(allFee > 0) {
				uint256 buyBurnPart = PLSBalance * buyBurnFee / allFee;
				uint256 vaultPart = PLSBalance * vaultFee / allFee;
				uint256 LPaddPart = PLSBalance * LPaddFee / allFee;
				
				if(buyBurnPart > 0)
				{
					buybackBurnSMAUG(buyBurnPart);
				}
				if(vaultPart > 0)
				{
					(bool success, ) = payable(vaultWallet).call{value: vaultPart}("");
					emit VaultPLSTransferred(vaultPart, success);
				}
				if(LPaddPart > 0)
				{
					addLiquidityToDeadAddress(LPaddPart);
				}
			}
			swapping = false;
        }
		
        bool takeFee = true;

		if(isFeeExempt[from] || isFeeExempt[to]) 
		{
 	 	 	takeFee = false;
		}
		else if(!isliquidityPair[from] && !isliquidityPair[to])
		{
  	 		takeFee = false;  // 0% transfer tax
		}
        _tokenTransfer(from, to, amount, takeFee);
    }
	
    function _tokenTransfer(address sender, address recipient, uint256 amount, bool takeFee) internal {
	    totalSend[sender] += amount;
		if(!takeFee)
		{
		   removeAllFee();
		}
		
		uint256 _totalFee = _reflectionFee + _buyBurnFee + _vaultFee + _LPaddFee;
		if(_totalFee > 0)
		{
		    uint256 _feeAmount = amount * _totalFee / 10000;
		    totalReceived[recipient] += amount - _feeAmount;
		}
		else
		{
		    totalReceived[recipient] += amount;
		}
        if (isReflectionExempt[sender] && !isReflectionExempt[recipient]) 
		{
            _transferFromExcluded(sender, recipient, amount);
        } 
		else if (!isReflectionExempt[sender] && isReflectionExempt[recipient]) 
		{
            _transferToExcluded(sender, recipient, amount);
        } 
		else if (!isReflectionExempt[sender] && !isReflectionExempt[recipient]) 
		{
            _transferStandard(sender, recipient, amount);
        } 
		else if (isReflectionExempt[sender] && isReflectionExempt[recipient]) 
		{
            _transferBothExcluded(sender, recipient, amount);
        } 
		else 
		{
            _transferStandard(sender, recipient, amount);
        }
		if(!takeFee) 
		{
		   restoreAllFee();
		}
    }
	
    function _transferStandard(address sender, address recipient, uint256 tAmount) internal {
        (uint256 rAmount, uint256 rTransferAmount, uint256 rFee, uint256 tTransferAmount, uint256 tContract) = _getValues(tAmount);
        
		rOwned[sender] = rOwned[sender] - rAmount;
        rOwned[recipient] = rOwned[recipient] + rTransferAmount;
		
        _contractFee(tContract);
        _reflectFee(rFee);
		
		if(tContract > 0)
		{
		   emit Transfer(sender, address(this), tContract);
		}
        emit Transfer(sender, recipient, tTransferAmount);
    }
	
    function _transferToExcluded(address sender, address recipient, uint256 tAmount) internal {
        (uint256 rAmount, uint256 rTransferAmount, uint256 rFee, uint256 tTransferAmount, uint256 tContract) = _getValues(tAmount);
        
		rOwned[sender] = rOwned[sender] - rAmount;
        tOwned[recipient] = tOwned[recipient] + tTransferAmount;
        rOwned[recipient] = rOwned[recipient] + rTransferAmount;  
		
        _contractFee(tContract);
        _reflectFee(rFee);
		
		if(tContract > 0)
		{
		   emit Transfer(sender, address(this), tContract);
		}
        emit Transfer(sender, recipient, tTransferAmount);
    }

    function _transferFromExcluded(address sender, address recipient, uint256 tAmount) internal {
        (uint256 rAmount, uint256 rTransferAmount, uint256 rFee, uint256 tTransferAmount, uint256 tContract) = _getValues(tAmount);
        
		tOwned[sender] = tOwned[sender] - tAmount;
        rOwned[sender] = rOwned[sender] - rAmount;
        rOwned[recipient] = rOwned[recipient] + rTransferAmount; 
		
        _contractFee(tContract);
        _reflectFee(rFee);
		
		if(tContract > 0)
		{
		   emit Transfer(sender, address(this), tContract);
		}
        emit Transfer(sender, recipient, tTransferAmount);
    }
	
	function _transferBothExcluded(address sender, address recipient, uint256 tAmount) internal {
        (uint256 rAmount, uint256 rTransferAmount, uint256 rFee, uint256 tTransferAmount, uint256 tContract) = _getValues(tAmount);
		
		tOwned[sender] = tOwned[sender] - tAmount;
        rOwned[sender] = rOwned[sender] - rAmount;
        tOwned[recipient] = tOwned[recipient] + tTransferAmount;
        rOwned[recipient] = rOwned[recipient] + rTransferAmount;   
		
        _contractFee(tContract);
        _reflectFee(rFee);
		
		if(tContract > 0)
		{
		   emit Transfer(sender, address(this), tContract);
		}
        emit Transfer(sender, recipient, tTransferAmount);
    }
	
	function swapTokensForPLS(uint256 tokenAmount) internal {
        address[] memory path = new address[](2);
        path[0] = address(this);
        path[1] = pulseXRouter.WPLS();
		
        _approve(address(this), address(pulseXRouter), tokenAmount);
        pulseXRouter.swapExactTokensForETHSupportingFeeOnTransferTokens(
            tokenAmount,
            0,
            path,
            address(this),
            block.timestamp
        );
    }
	
	function buybackBurnSMAUG(uint256 PLSAmount) internal {
        address[] memory path = new address[](2);
        path[0] = pulseXRouter.WPLS();
        path[1] = address(this);
		
        try pulseXRouter.swapExactETHForTokensSupportingFeeOnTransferTokens{value: PLSAmount}(
            0,
            path,
            address(burnWallet),
            block.timestamp
        ) {} catch {
        }
    }
	
	function addLiquidityToDeadAddress(uint256 PLSAmount) internal {
		uint256 contractSMAUGBalance = balanceOf(address(this));
		uint256 totalSwappableFees = buyBurnFee + vaultFee + LPaddFee;
		uint256 SMAUGAmount = contractSMAUGBalance * LPaddFee / totalSwappableFees;
		
		if(SMAUGAmount > 0 && PLSAmount > 0) {
			_approve(address(this), address(pulseXRouter), SMAUGAmount);
			
			try pulseXRouter.addLiquidityETH{value: PLSAmount}(
				address(this),
				SMAUGAmount,
				0,
				0,
				burnWallet,
				block.timestamp
			) {
				emit LPAdded(SMAUGAmount, PLSAmount);
			} catch {
				emit LPAdded(0, 0);
			}
		}
	}
	
	function updateSwapThresholdPercent(uint256 newPercent) external onlyOwner {
		require(newPercent >= 1 && newPercent <= 100, "Percent must be between 0.001% and 0.1%");
		swapThresholdPercent = newPercent;
		emit SwapThresholdUpdated(newPercent, getCurrentSwapThreshold());
	}
	
	function setReflectionExempt(address account) public onlyOwner() {
       require(!isReflectionExempt[account], "Account is already exempt");
	   
	   _setReflectionExempt(account);
	   emit AccountSetReflectionExempt(account);
    }
	
    function includeInReflection(address account) external onlyOwner() {
        require(isReflectionExempt[account], "Account is already included");
        for (uint256 i = 0; i < _excluded.length; i++) {
            if (_excluded[i] == account) {
                _excluded[i] = _excluded[_excluded.length - 1];
                tOwned[account] = 0;
                isReflectionExempt[account] = false;
                _excluded.pop();
                break;
            }
        }
		emit AccountIncludeInReflection(account);
    }
	
	function feeExcluded(address account, bool status) external onlyOwner {
        require(account != address(0), "Invalid address");
		
		_feeExcluded(account, status);
		emit AccountFeeExcluded(account, status);
    }
	
	function setVaultWallet(address newVault) external onlyOwner {
		require(newVault != address(0), "Invalid address");
		
		vaultWallet = newVault;
		_feeExcluded(newVault, true);
		emit VaultWalletUpdated(newVault);
	}
}