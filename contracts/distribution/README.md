# 代币分发模块 (Distribution Module)

## 概述

代币分发模块实现了基于时间的代币分发机制，支持多个分配周期和不同的分配率。

## 合约列表

### TokenDistributor.sol
- **功能**: 按照预设的时间周期和分配率分发代币
- **特性**: 
  - 支持18个分配周期，每个周期60天
  - 每日自动计算分配量
  - 支持动态调整分配率
  - 完善的权限管理

## 核心功能

### 分发机制
- **分发周期**: 每24小时执行一次分发
- **分配周期**: 每60天为一个分配周期，共18个周期
- **分配率**: 每个周期有不同的分配率，呈递增趋势

### 分配率配置
```
周期1: 15,000,000,000
周期2: 16,408,950,000
周期3: 17,950,406,760
...
周期18: 69,020,298,600
```

## 部署指南

### 构造函数参数
```javascript
constructor(
    address _recipientAddress,  // 接收代币的地址
    address _tokenAddress,      // 要分发的代币地址
    uint256 _startTime         // 分发开始时间（Unix时间戳）
)
```

### 部署示例
```javascript
const TokenDistributor = await ethers.getContractFactory("TokenDistributor");
const distributor = await TokenDistributor.deploy(
    recipientAddress,
    tokenAddress,
    startTime
);
await distributor.deployed();
console.log("TokenDistributor deployed to:", distributor.address);
```

## 使用示例

### 基本操作

```javascript
// 查看当前可分配数量
const [amount, newTime] = await distributor.calculateDistributionAmount();

// 执行分发（仅所有者）
await distributor.distributeTokens();

// 查看当前周期
const currentPeriod = await distributor.getCurrentPeriodIndex();

// 查看特定周期的分配率
const rate = await distributor.getAllocationRate(periodIndex);
```

### 管理员操作

```javascript
// 更新配置
await distributor.updateConfiguration(newRecipient, newToken);

// 更新分配率
const newRates = [15000000000, 16000000000, ...];
await distributor.updateAllocationRates(newRates);

// 提取剩余代币
await distributor.withdrawRemainingTokens(toAddress, tokenAddress);
```

### 查询功能

```javascript
// 获取合约代币余额
const balance = await distributor.getTokenBalance(tokenAddress);

// 获取分配率数组长度
const length = await distributor.getAllocationRatesLength();

// 查看分发统计
const count = await distributor.distributionCount();
const lastTime = await distributor.lastDistributionTime();
```

## 事件说明

- `TokensDistributed(uint256 amount, uint256 timestamp)`: 代币分发事件
- `RemainingTokensWithdrawn(address indexed to, address indexed token, uint256 amount, uint256 timestamp)`: 剩余代币提取事件
- `ConfigurationUpdated(address indexed updater, uint256 timestamp)`: 配置更新事件
- `AllocationRatesUpdated(address indexed updater, uint256 ratesCount, uint256 timestamp)`: 分配率更新事件

## 安全考虑

1. **时间验证**: 开始时间必须在未来，防止立即分发
2. **余额检查**: 分发前检查合约余额，防止分发失败
3. **权限控制**: 关键操作仅限合约所有者
4. **零地址检查**: 防止向零地址分发或配置

## 分发流程

1. **初始化**: 部署合约时设置接收地址、代币地址和开始时间
2. **资金注入**: 向合约转入要分发的代币
3. **自动分发**: 每24小时后可调用分发函数
4. **周期更新**: 每60天自动切换到下一个分配周期

## 注意事项

1. 合约部署后需要向合约地址转入足够的代币用于分发
2. 分发函数需要手动调用，建议设置定时任务
3. 分配率可以动态调整，但建议谨慎操作
4. 建议在测试网充分测试后再部署到主网
5. 确保开始时间设置正确，避免立即触发分发