# RDC代币使用指南

## 🪙 代币概述

RDC是一个具有通缩机制和动态手续费的ERC20代币，具有以下特性：

### 基本信息
- **代币名称**: RDC Token
- **代币符号**: RDC  
- **发行总量**: 21,000,000 RDC
- **精度**: 18位小数
- **通缩目标**: 2,100,000 RDC (10%)
- **黑洞地址**: 0x0000000000000000000000000000000000000000

### 手续费机制
- **买入手续费**: 0% (通缩至210万前，可调最高32%)
- **卖出手续费**: 7% (通缩至210万前，可调最高32%)  
- **转账手续费**: 0% (通缩至210万前)
- **手续费去向**: 直接销毁到黑洞地址，实现通缩

### 通缩机制
- 所有手续费都会被销毁，减少总供应量
- 当总供应量达到210万时，手续费自动停止收取
- 合约所有者可以手动销毁代币加速通缩进程

## 🚀 部署和配置

### 1. 部署RDC代币
```bash
# 部署到本地网络
npm run deploy:rdc --network localhost

# 部署到BSC测试网
npm run deploy:rdc --network bscTestnet

# 部署到BSC主网
npm run deploy:rdc --network bsc
```

### 2. 基本配置

#### 设置DEX交易对地址
```bash
# 设置Uniswap/PancakeSwap交易对
RDC_ACTION=setPair RDC_ADDRESS=0x交易对地址 RDC_STATUS=true \
npx hardhat run scripts/commands/rdc-manage.js --network localhost
```

#### 设置DEX路由器地址
```bash
# 设置Uniswap/PancakeSwap路由器
RDC_ACTION=setRouter RDC_ADDRESS=0x路由器地址 RDC_STATUS=true \
npx hardhat run scripts/commands/rdc-manage.js --network localhost
```

#### 设置免手续费地址
```bash
# 排除某个地址的手续费（如团队地址、合约地址等）
RDC_ACTION=excludeFees RDC_ADDRESS=0x地址 RDC_STATUS=true \
npx hardhat run scripts/commands/rdc-manage.js --network localhost
```

## 📊 查看和管理

### 查看代币信息
```bash
# 查看完整的代币信息
npm run rdc:info --network localhost

# 输出示例：
# 📍 合约地址: 0x...
# 🪙 代币名称: RDC Token (RDC)
# 📊 当前供应量: 21000000.0 RDC
# 🎯 目标供应量: 2100000.0 RDC
# 📈 通缩进度: 0%
# 🔥 已销毁总量: 0.0 RDC
# 💸 手续费配置: 买入0% | 卖出7% | 转账0%
```

### 调整手续费率
```bash
# 更新手续费率 (单位: 基点，100 = 1%)
RDC_ACTION=updateFees RDC_BUY=0 RDC_SELL=1000 RDC_TRANSFER=0 \
npx hardhat run scripts/commands/rdc-manage.js --network localhost

# 示例：设置买入2%，卖出10%，转账1%
RDC_ACTION=updateFees RDC_BUY=200 RDC_SELL=1000 RDC_TRANSFER=100 \
npx hardhat run scripts/commands/rdc-manage.js --network localhost
```

### 手动销毁代币
```bash
# 销毁1000个RDC代币加速通缩
RDC_ACTION=burn RDC_AMOUNT=1000 \
npx hardhat run scripts/commands/rdc-manage.js --network localhost
```

### 预览转账手续费
```bash
# 预览从地址A向地址B转账100 RDC的手续费
RDC_ACTION=preview RDC_FROM=0x发送地址 RDC_TO=0x接收地址 RDC_AMOUNT=100 \
npx hardhat run scripts/commands/rdc-manage.js --network localhost
```

## 🔧 常见配置示例

### PancakeSwap (BSC) 配置
```bash
# PancakeSwap V2 路由器地址
ROUTER_ADDRESS="0x10ED43C718714eb63d5aA57B78B54704E256024E"

# 设置路由器
RDC_ACTION=setRouter RDC_ADDRESS=$ROUTER_ADDRESS RDC_STATUS=true \
npx hardhat run scripts/commands/rdc-manage.js --network bsc

# 设置交易对（需要先创建流动性池）
PAIR_ADDRESS="0x你的RDC-BNB交易对地址"
RDC_ACTION=setPair RDC_ADDRESS=$PAIR_ADDRESS RDC_STATUS=true \
npx hardhat run scripts/commands/rdc-manage.js --network bsc
```

### Uniswap (Ethereum) 配置
```bash
# Uniswap V2 路由器地址
ROUTER_ADDRESS="0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D"

# 设置路由器
RDC_ACTION=setRouter RDC_ADDRESS=$ROUTER_ADDRESS RDC_STATUS=true \
npx hardhat run scripts/commands/rdc-manage.js --network mainnet

# 设置交易对
PAIR_ADDRESS="0x你的RDC-ETH交易对地址"
RDC_ACTION=setPair RDC_ADDRESS=$PAIR_ADDRESS RDC_STATUS=true \
npx hardhat run scripts/commands/rdc-manage.js --network mainnet
```

## 💡 智能合约接口

### 主要函数

#### 查询函数
```solidity
// 查看代币基本信息
function name() external view returns (string memory);
function symbol() external view returns (string memory);
function decimals() external view returns (uint8);
function totalSupply() external view returns (uint256);

// 查看通缩进度
function getDeflationProgress() external view returns (uint256 currentSupply, uint256 targetSupply, uint256 progressPercentage);
function hasReachedDeflationTarget() external view returns (bool);

// 查看手续费信息
function getFeeInfo() external view returns (uint256 currentBuyFee, uint256 currentSellFee, uint256 currentTransferFee, bool feesActive);

// 预览转账手续费
function previewTransferFee(address from, address to, uint256 amount) external view returns (uint256 feeAmount, uint256 transferAmount);
```

#### 管理函数（仅所有者）
```solidity
// 设置DEX相关地址
function setDEXPair(address pair, bool status) external onlyOwner;
function setDEXRouter(address router, bool status) external onlyOwner;

// 设置免手续费地址
function setExcludedFromFees(address account, bool status) external onlyOwner;

// 更新手续费率
function updateFeeRates(uint256 newBuyFeeRate, uint256 newSellFeeRate, uint256 newTransferFeeRate) external onlyOwner;

// 手动销毁代币
function burn(uint256 amount) external onlyOwner;
```

## 📈 通缩机制详解

### 自动通缩
1. **交易手续费销毁**: 每次DEX交易都会收取手续费并销毁
2. **渐进式通缩**: 随着交易量增加，代币供应量逐渐减少
3. **自动停止**: 达到210万供应量时，手续费自动停止

### 手动通缩
1. **所有者销毁**: 合约所有者可以手动销毁代币
2. **加速通缩**: 在市场条件合适时加速达到通缩目标
3. **透明记录**: 所有销毁操作都有链上记录

### 通缩进度计算
```
通缩进度 = (初始供应量 - 当前供应量) / (初始供应量 - 目标供应量) × 100%
```

## ⚠️ 重要注意事项

### 安全考虑
1. **合约所有权**: 妥善保管合约所有者私钥
2. **手续费上限**: 手续费率最高不能超过32%
3. **DEX配置**: 确保正确配置DEX地址，避免手续费逻辑错误
4. **免费地址**: 谨慎设置免手续费地址，避免被滥用

### 经济模型
1. **通缩压力**: 卖出手续费会产生抛压，需要平衡
2. **流动性影响**: 手续费可能影响交易流动性
3. **价格发现**: 通缩机制可能影响代币价格发现
4. **长期可持续性**: 考虑达到通缩目标后的经济模型

### 合规考虑
1. **法律合规**: 确保代币发行符合当地法律法规
2. **税务处理**: 手续费销毁可能涉及税务问题
3. **披露义务**: 向用户充分披露手续费和通缩机制
4. **审计建议**: 建议进行专业的智能合约安全审计

## 🛠️ 开发集成

### Web3.js 示例
```javascript
const Web3 = require('web3');
const web3 = new Web3('https://bsc-dataseed1.binance.org/');

// 合约ABI（简化版）
const rdcABI = [
  // ... RDC合约ABI
];

const rdcContract = new web3.eth.Contract(rdcABI, 'RDC合约地址');

// 查看通缩进度
async function getDeflationProgress() {
  const progress = await rdcContract.methods.getDeflationProgress().call();
  console.log(`通缩进度: ${progress.progressPercentage}%`);
}

// 预览转账手续费
async function previewFee(from, to, amount) {
  const result = await rdcContract.methods.previewTransferFee(from, to, amount).call();
  console.log(`手续费: ${web3.utils.fromWei(result.feeAmount)} RDC`);
  console.log(`实际到账: ${web3.utils.fromWei(result.transferAmount)} RDC`);
}
```

### Ethers.js 示例
```javascript
const { ethers } = require('ethers');

const provider = new ethers.providers.JsonRpcProvider('https://bsc-dataseed1.binance.org/');
const rdcContract = new ethers.Contract('RDC合约地址', rdcABI, provider);

// 监听销毁事件
rdcContract.on('TokensBurned', (amount, newTotalSupply) => {
  console.log(`销毁了 ${ethers.utils.formatEther(amount)} RDC`);
  console.log(`新的总供应量: ${ethers.utils.formatEther(newTotalSupply)} RDC`);
});

// 监听手续费收集事件
rdcContract.on('FeesCollected', (from, to, feeAmount, feeType) => {
  console.log(`收取${feeType}手续费: ${ethers.utils.formatEther(feeAmount)} RDC`);
});
```

## 📞 技术支持

如果在使用过程中遇到问题，请：

1. 检查网络配置和合约地址
2. 确认账户权限和余额
3. 查看交易日志和错误信息
4. 参考本文档的故障排除部分

---

**免责声明**: 本代币合约仅供技术演示和学习使用。在生产环境中使用前，请进行充分的安全审计和法律合规检查。