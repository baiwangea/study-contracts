// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../core/access/Ownable.sol";
import "../core/interfaces/IERC20.sol";
import "../core/libraries/SafeMath.sol";
import "../core/libraries/TransferHelper.sol";

/**
 * @title TokenDistributor
 * @dev 代币分发合约，按照预设的时间周期和分配率分发代币
 * @notice 该合约实现了基于时间的代币分发机制，支持多个分配周期和不同的分配率
 */
contract TokenDistributor is Ownable {
    using SafeMath for uint256;

    // 状态变量
    address public recipientAddress;    // 接收代币的地址
    address public tokenAddress;        // 要分发的代币地址
    uint256 public startTime;          // 分发开始时间
    uint256 public lastDistributionTime; // 上次分发时间
    uint256 public distributionCount;   // 分发次数计数

    // 配置常量
    uint256 private constant SECONDS_PER_DAY = 86400;      // 每天的秒数
    uint256 private constant ALLOCATION_PERIOD = 5184000;  // 分配周期：60天（秒）

    // 分配率配置数组
    uint256[] public allocationRates;

    // 事件定义
    event TokensDistributed(uint256 amount, uint256 timestamp);
    event RemainingTokensWithdrawn(address indexed to, address indexed token, uint256 amount, uint256 timestamp);
    event ConfigurationUpdated(address indexed updater, uint256 timestamp);
    event AllocationRatesUpdated(address indexed updater, uint256 ratesCount, uint256 timestamp);

    /**
     * @dev 构造函数，初始化分发合约
     * @param _recipientAddress 接收代币的地址
     * @param _tokenAddress 要分发的代币地址
     * @param _startTime 分发开始时间
     */
    constructor(
        address _recipientAddress,
        address _tokenAddress,
        uint256 _startTime
    ) {
        require(_recipientAddress != address(0), "TokenDistributor: recipient address cannot be zero");
        require(_tokenAddress != address(0), "TokenDistributor: token address cannot be zero");
        require(_startTime >= block.timestamp, "TokenDistributor: start time must be in the future");

        recipientAddress = _recipientAddress;
        tokenAddress = _tokenAddress;
        startTime = _startTime;
        lastDistributionTime = _startTime;

        // 初始化分配率
        _initializeAllocationRates();
    }

    /**
     * @dev 初始化分配率数组
     * @notice 设置18个周期的分配率，每个周期60天
     */
    function _initializeAllocationRates() private {
        allocationRates = [
            15000000000,   // 第1周期
            16408950000,   // 第2周期
            17950406760,   // 第3周期
            19636667970,   // 第4周期
            21481336560,   // 第5周期
            23499293320,   // 第6周期
            25706816940,   // 第7周期
            28121715320,   // 第8周期
            30763469260,   // 第9周期
            33653389560,   // 第10周期
            36814788970,   // 第11周期
            40273170250,   // 第12周期
            44056431860,   // 第13周期
            48195093070,   // 第14周期
            52722540110,   // 第15周期
            57675295530,   // 第16周期
            63093312790,   // 第17周期
            69020298600    // 第18周期
        ];
    }

    /**
     * @dev 获取特定周期的分配率
     * @param periodIndex 周期索引（从0开始）
     * @return 该周期的分配率
     */
    function getAllocationRate(uint256 periodIndex) public view returns (uint256) {
        require(periodIndex < allocationRates.length, "TokenDistributor: period index out of bounds");
        return allocationRates[periodIndex];
    }

    /**
     * @dev 计算当前可分配的代币数量
     * @return amount 可分配的代币数量
     * @return newTime 新的分发时间戳
     */
    function calculateDistributionAmount() public view returns (uint256 amount, uint256 newTime) {
        // 如果距离开始时间不足一天，则不分配
        if (block.timestamp < startTime.add(SECONDS_PER_DAY)) {
            return (0, lastDistributionTime);
        }

        uint256 daysSinceLastDistribution = block.timestamp.sub(lastDistributionTime).div(SECONDS_PER_DAY);

        // 如果不足一天，则不分配
        if (daysSinceLastDistribution == 0) {
            return (0, lastDistributionTime);
        }

        // 计算每天的分配量
        for (uint256 i = 1; i <= daysSinceLastDistribution; i++) {
            uint256 timePoint = lastDistributionTime.add(SECONDS_PER_DAY.mul(i));
            uint256 timePassed = timePoint.sub(startTime);
            uint256 periodIndex = timePassed.div(ALLOCATION_PERIOD);

            // 如果超出预设周期，使用最后一个分配率
            if (periodIndex >= allocationRates.length) {
                periodIndex = allocationRates.length - 1;
            }

            amount = amount.add(allocationRates[periodIndex]);
        }

        newTime = lastDistributionTime.add(SECONDS_PER_DAY.mul(daysSinceLastDistribution));
        return (amount, newTime);
    }

    /**
     * @dev 执行代币分发
     * @notice 只有合约所有者可以调用此函数
     */
    function distributeTokens() external onlyOwner {
        (uint256 amount, uint256 newTime) = calculateDistributionAmount();

        if (amount > 0) {
            lastDistributionTime = newTime;

            // 检查合约余额
            uint256 contractBalance = IERC20(tokenAddress).balanceOf(address(this));
            if (amount > contractBalance) {
                amount = contractBalance;
            }

            // 确保有足够余额进行分发
            require(amount > 0, "TokenDistributor: insufficient token balance for distribution");

            // 执行转账
            TransferHelper.safeTransfer(tokenAddress, recipientAddress, amount);

            distributionCount = distributionCount.add(1);
            emit TokensDistributed(amount, block.timestamp);
        }
    }

    /**
     * @dev 更新配置参数
     * @param _recipientAddress 新的接收者地址（传入零地址则不更新）
     * @param _tokenAddress 新的代币地址（传入零地址则不更新）
     */
    function updateConfiguration(address _recipientAddress, address _tokenAddress) external onlyOwner {
        if (_recipientAddress != address(0)) {
            recipientAddress = _recipientAddress;
        }

        if (_tokenAddress != address(0)) {
            tokenAddress = _tokenAddress;
        }

        emit ConfigurationUpdated(msg.sender, block.timestamp);
    }

    /**
     * @dev 提取合约中剩余的代币
     * @param to 接收地址
     * @param token 要提取的代币地址
     */
    function withdrawRemainingTokens(address to, address token) external onlyOwner {
        require(to != address(0), "TokenDistributor: cannot withdraw to zero address");

        uint256 balance = IERC20(token).balanceOf(address(this));
        require(balance > 0, "TokenDistributor: cannot withdraw zero balance");

        TransferHelper.safeTransfer(token, to, balance);
        emit RemainingTokensWithdrawn(to, token, balance, block.timestamp);
    }

    /**
     * @dev 更新分配率数组
     * @param newRates 新的分配率数组
     */
    function updateAllocationRates(uint256[] memory newRates) external onlyOwner {
        require(newRates.length > 0, "TokenDistributor: rates array cannot be empty");
        
        delete allocationRates;
        for (uint256 i = 0; i < newRates.length; i++) {
            allocationRates.push(newRates[i]);
        }

        emit AllocationRatesUpdated(msg.sender, newRates.length, block.timestamp);
    }

    /**
     * @dev 获取分配率数组长度
     * @return 分配率数组的长度
     */
    function getAllocationRatesLength() external view returns (uint256) {
        return allocationRates.length;
    }

    /**
     * @dev 获取当前周期索引
     * @return 当前所在的分配周期索引
     */
    function getCurrentPeriodIndex() external view returns (uint256) {
        if (block.timestamp < startTime) {
            return 0;
        }
        
        uint256 timePassed = block.timestamp.sub(startTime);
        uint256 periodIndex = timePassed.div(ALLOCATION_PERIOD);
        
        if (periodIndex >= allocationRates.length) {
            return allocationRates.length - 1;
        }
        
        return periodIndex;
    }

    /**
     * @dev 获取合约中指定代币的余额
     * @param token 代币地址
     * @return 代币余额
     */
    function getTokenBalance(address token) external view returns (uint256) {
        return IERC20(token).balanceOf(address(this));
    }
}