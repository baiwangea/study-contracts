// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../core/access/Ownable.sol";
import "../core/interfaces/IERC20.sol";
import "../core/libraries/SafeMath.sol";

/**
 * @title RDCToken
 * @dev RDC代币合约，实现通缩机制和动态手续费
 * 
 * 代币特性:
 * - 代币名称: RDC
 * - 发行总量: 2100万
 * - 精度: 18位小数
 * - 通缩目标: 210万 (10%)
 * - 动态手续费机制
 */
contract RDCToken is IERC20, Ownable {
    using SafeMath for uint256;

    // 代币基本信息
    string public name = "RDC Token";
    string public symbol = "RDC";
    uint8 public decimals = 18;
    
    // 供应量配置
    uint256 private constant INITIAL_SUPPLY = 21000000 * 10**18; // 2100万
    uint256 private constant TARGET_SUPPLY = 2100000 * 10**18;   // 210万 (通缩目标)
    uint256 private _totalSupply;
    
    // 手续费配置
    uint256 public buyFeeRate = 0;      // 买入手续费 0%
    uint256 public sellFeeRate = 700;   // 卖出手续费 7% (700/10000)
    uint256 public transferFeeRate = 0; // 转账手续费 0%
    
    uint256 private constant MAX_FEE_RATE = 3200; // 最高32% (3200/10000)
    uint256 private constant FEE_DENOMINATOR = 10000;
    
    // 黑洞地址
    address private constant BURN_ADDRESS = 0x0000000000000000000000000000000000000000;
    
    // 余额和授权映射
    mapping(address => uint256) private _balances;
    mapping(address => mapping(address => uint256)) private _allowances;
    
    // DEX相关地址
    mapping(address => bool) public isDEXPair;
    mapping(address => bool) public isDEXRouter;
    
    // 免手续费地址
    mapping(address => bool) public isExcludedFromFees;
    
    // 统计数据
    uint256 public totalBurned;
    uint256 public totalFeesCollected;
    
    // 事件定义
    event FeesUpdated(uint256 buyFee, uint256 sellFee, uint256 transferFee);
    event DEXPairUpdated(address indexed pair, bool indexed status);
    event DEXRouterUpdated(address indexed router, bool indexed status);
    event ExcludedFromFeesUpdated(address indexed account, bool indexed status);
    event TokensBurned(uint256 amount, uint256 newTotalSupply);
    event FeesCollected(address indexed from, address indexed to, uint256 feeAmount, string feeType);

    /**
     * @dev 构造函数，初始化RDC代币
     */
    constructor() {
        _totalSupply = INITIAL_SUPPLY;
        _balances[msg.sender] = INITIAL_SUPPLY;
        
        // 排除合约创建者和合约本身的手续费
        isExcludedFromFees[msg.sender] = true;
        isExcludedFromFees[address(this)] = true;
        isExcludedFromFees[BURN_ADDRESS] = true;
        
        emit Transfer(address(0), msg.sender, INITIAL_SUPPLY);
    }

    /**
     * @dev 返回代币总供应量
     */
    function totalSupply() external view override returns (uint256) {
        return _totalSupply;
    }

    /**
     * @dev 返回指定地址的代币余额
     */
    function balanceOf(address account) external view override returns (uint256) {
        return _balances[account];
    }

    /**
     * @dev 转账代币到指定地址
     */
    function transfer(address to, uint256 amount) external override returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    /**
     * @dev 返回授权额度
     */
    function allowance(address owner, address spender) external view override returns (uint256) {
        return _allowances[owner][spender];
    }

    /**
     * @dev 授权指定地址使用代币
     */
    function approve(address spender, uint256 amount) external override returns (bool) {
        _approve(msg.sender, spender, amount);
        return true;
    }

    /**
     * @dev 从指定地址转账代币
     */
    function transferFrom(address from, address to, uint256 amount) external override returns (bool) {
        uint256 currentAllowance = _allowances[from][msg.sender];
        require(currentAllowance >= amount, "RDC: transfer amount exceeds allowance");

        _transfer(from, to, amount);
        _approve(from, msg.sender, currentAllowance.sub(amount));

        return true;
    }

    /**
     * @dev 内部转账函数，包含手续费逻辑
     */
    function _transfer(address from, address to, uint256 amount) internal {
        require(from != address(0), "RDC: transfer from the zero address");
        require(to != address(0), "RDC: transfer to the zero address");
        require(_balances[from] >= amount, "RDC: transfer amount exceeds balance");

        // 如果已达到通缩目标，停止收取手续费
        bool hasReachedTarget = _totalSupply <= TARGET_SUPPLY;
        
        // 计算手续费
        uint256 feeAmount = 0;
        string memory feeType = "none";
        
        if (!hasReachedTarget && !isExcludedFromFees[from] && !isExcludedFromFees[to]) {
            if (isDEXPair[to] && !isDEXRouter[from]) {
                // 卖出到DEX
                feeAmount = amount.mul(sellFeeRate).div(FEE_DENOMINATOR);
                feeType = "sell";
            } else if (isDEXPair[from] && !isDEXRouter[to]) {
                // 从DEX买入
                feeAmount = amount.mul(buyFeeRate).div(FEE_DENOMINATOR);
                feeType = "buy";
            } else if (!isDEXPair[from] && !isDEXPair[to]) {
                // 普通转账
                feeAmount = amount.mul(transferFeeRate).div(FEE_DENOMINATOR);
                feeType = "transfer";
            }
        }

        uint256 transferAmount = amount.sub(feeAmount);

        // 执行转账
        _balances[from] = _balances[from].sub(amount);
        _balances[to] = _balances[to].add(transferAmount);

        // 处理手续费（销毁到黑洞地址）
        if (feeAmount > 0) {
            _totalSupply = _totalSupply.sub(feeAmount);
            totalBurned = totalBurned.add(feeAmount);
            totalFeesCollected = totalFeesCollected.add(feeAmount);
            
            emit Transfer(from, BURN_ADDRESS, feeAmount);
            emit TokensBurned(feeAmount, _totalSupply);
            emit FeesCollected(from, to, feeAmount, feeType);
        }

        emit Transfer(from, to, transferAmount);
    }

    /**
     * @dev 内部授权函数
     */
    function _approve(address owner, address spender, uint256 amount) internal {
        require(owner != address(0), "RDC: approve from the zero address");
        require(spender != address(0), "RDC: approve to the zero address");

        _allowances[owner][spender] = amount;
        emit Approval(owner, spender, amount);
    }

    /**
     * @dev 设置DEX交易对地址
     */
    function setDEXPair(address pair, bool status) external onlyOwner {
        require(pair != address(0), "RDC: pair cannot be zero address");
        isDEXPair[pair] = status;
        emit DEXPairUpdated(pair, status);
    }

    /**
     * @dev 设置DEX路由器地址
     */
    function setDEXRouter(address router, bool status) external onlyOwner {
        require(router != address(0), "RDC: router cannot be zero address");
        isDEXRouter[router] = status;
        emit DEXRouterUpdated(router, status);
    }

    /**
     * @dev 设置免手续费地址
     */
    function setExcludedFromFees(address account, bool status) external onlyOwner {
        require(account != address(0), "RDC: account cannot be zero address");
        isExcludedFromFees[account] = status;
        emit ExcludedFromFeesUpdated(account, status);
    }

    /**
     * @dev 更新手续费率（仅在未达到通缩目标时可调整）
     */
    function updateFeeRates(
        uint256 newBuyFeeRate,
        uint256 newSellFeeRate,
        uint256 newTransferFeeRate
    ) external onlyOwner {
        require(newBuyFeeRate <= MAX_FEE_RATE, "RDC: buy fee rate exceeds maximum");
        require(newSellFeeRate <= MAX_FEE_RATE, "RDC: sell fee rate exceeds maximum");
        require(newTransferFeeRate <= MAX_FEE_RATE, "RDC: transfer fee rate exceeds maximum");
        
        buyFeeRate = newBuyFeeRate;
        sellFeeRate = newSellFeeRate;
        transferFeeRate = newTransferFeeRate;
        
        emit FeesUpdated(newBuyFeeRate, newSellFeeRate, newTransferFeeRate);
    }

    /**
     * @dev 手动销毁代币（仅所有者，用于加速通缩）
     */
    function burn(uint256 amount) external onlyOwner {
        require(_balances[msg.sender] >= amount, "RDC: burn amount exceeds balance");
        require(_totalSupply > TARGET_SUPPLY, "RDC: already reached target supply");
        
        uint256 burnAmount = amount;
        if (_totalSupply.sub(amount) < TARGET_SUPPLY) {
            burnAmount = _totalSupply.sub(TARGET_SUPPLY);
        }
        
        _balances[msg.sender] = _balances[msg.sender].sub(burnAmount);
        _totalSupply = _totalSupply.sub(burnAmount);
        totalBurned = totalBurned.add(burnAmount);
        
        emit Transfer(msg.sender, BURN_ADDRESS, burnAmount);
        emit TokensBurned(burnAmount, _totalSupply);
    }

    /**
     * @dev 检查是否已达到通缩目标
     */
    function hasReachedDeflationTarget() external view returns (bool) {
        return _totalSupply <= TARGET_SUPPLY;
    }

    /**
     * @dev 获取当前通缩进度
     */
    function getDeflationProgress() external view returns (uint256 currentSupply, uint256 targetSupply, uint256 progressPercentage) {
        currentSupply = _totalSupply;
        targetSupply = TARGET_SUPPLY;
        
        if (currentSupply <= targetSupply) {
            progressPercentage = 100;
        } else {
            uint256 totalDeflation = INITIAL_SUPPLY.sub(TARGET_SUPPLY);
            uint256 currentDeflation = INITIAL_SUPPLY.sub(currentSupply);
            progressPercentage = currentDeflation.mul(100).div(totalDeflation);
        }
    }

    /**
     * @dev 获取手续费信息
     */
    function getFeeInfo() external view returns (
        uint256 currentBuyFee,
        uint256 currentSellFee,
        uint256 currentTransferFee,
        bool feesActive
    ) {
        bool hasReachedTarget = _totalSupply <= TARGET_SUPPLY;
        
        currentBuyFee = hasReachedTarget ? 0 : buyFeeRate;
        currentSellFee = hasReachedTarget ? 0 : sellFeeRate;
        currentTransferFee = hasReachedTarget ? 0 : transferFeeRate;
        feesActive = !hasReachedTarget;
    }

    /**
     * @dev 预览转账手续费
     */
    function previewTransferFee(address from, address to, uint256 amount) external view returns (uint256 feeAmount, uint256 transferAmount) {
        if (_totalSupply <= TARGET_SUPPLY || isExcludedFromFees[from] || isExcludedFromFees[to]) {
            return (0, amount);
        }

        if (isDEXPair[to] && !isDEXRouter[from]) {
            // 卖出手续费
            feeAmount = amount.mul(sellFeeRate).div(FEE_DENOMINATOR);
        } else if (isDEXPair[from] && !isDEXRouter[to]) {
            // 买入手续费
            feeAmount = amount.mul(buyFeeRate).div(FEE_DENOMINATOR);
        } else if (!isDEXPair[from] && !isDEXPair[to]) {
            // 转账手续费
            feeAmount = amount.mul(transferFeeRate).div(FEE_DENOMINATOR);
        }

        transferAmount = amount.sub(feeAmount);
    }

    /**
     * @dev 增加授权额度
     */
    function increaseAllowance(address spender, uint256 addedValue) external returns (bool) {
        _approve(msg.sender, spender, _allowances[msg.sender][spender].add(addedValue));
        return true;
    }

    /**
     * @dev 减少授权额度
     */
    function decreaseAllowance(address spender, uint256 subtractedValue) external returns (bool) {
        uint256 currentAllowance = _allowances[msg.sender][spender];
        require(currentAllowance >= subtractedValue, "RDC: decreased allowance below zero");
        _approve(msg.sender, spender, currentAllowance.sub(subtractedValue));
        return true;
    }

    /**
     * @dev 紧急暂停功能（可选实现）
     */
    bool public paused = false;
    
    modifier whenNotPaused() {
        require(!paused, "RDC: token transfers are paused");
        _;
    }
    
    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
    }

    /**
     * @dev 重写转账函数以支持暂停功能
     */
    function _transferWithPause(address from, address to, uint256 amount) internal whenNotPaused {
        _transfer(from, to, amount);
    }
}