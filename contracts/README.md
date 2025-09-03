# 智能合约项目

## 项目概述

这是一个完整的DeFi生态系统智能合约项目，包含代币发行、分发、质押和支付等核心功能模块。项目采用模块化架构设计，每个模块都有明确的职责和完善的文档。

## 架构概览

```
contracts/
├── core/                    # 核心组件
│   ├── libraries/          # 通用库
│   ├── access/             # 访问控制
│   └── interfaces/         # 接口定义
├── tokens/                 # 代币模块
├── distribution/          # 分发模块
├── staking/              # 质押模块
├── payment/              # 支付模块
└── utils/                # 工具模块
```

## 模块说明

### 🏗️ 核心模块 (Core)
提供项目的基础设施和通用组件：
- **SafeMath**: 数学运算安全库
- **TransferHelper**: 代币转账辅助库
- **Ownable**: 所有权管理合约
- **IERC20/IBEP20**: 标准代币接口

### 🪙 代币模块 (Tokens)
管理项目中的所有代币合约：
- **FPTToken**: 主要项目代币 (BEP20标准)
- **TokenB**: 奖励代币 (ERC20标准)

### 📦 分发模块 (Distribution)
实现基于时间的代币分发机制：
- **TokenDistributor**: 按周期分发代币，支持18个分配周期

### 🔒 质押模块 (Staking)
提供多代币质押和奖励功能：
- **StakingContract**: 支持任意ERC20代币质押，签名验证奖励

### 💰 支付模块 (Payment)
处理代币收集和销毁功能：
- **ReceiveCoins**: 签名验证的代币收集合约

### 🛠️ 工具模块 (Utils)
包含通用工具和辅助功能的说明文档

## 快速开始

### 环境要求
- Node.js >= 14.0.0
- Hardhat 或 Truffle
- Solidity ^0.8.0

### 安装依赖
```bash
npm install @openzeppelin/contracts
npm install hardhat
```

### 编译合约
```bash
npx hardhat compile
```

### 部署顺序

1. **部署核心代币**
```javascript
// 1. 部署FPTToken
const FPTToken = await ethers.getContractFactory("FPTToken");
const fptToken = await FPTToken.deploy();

// 2. 部署TokenB
const TokenB = await ethers.getContractFactory("TokenB");
const tokenB = await TokenB.deploy();
```

2. **部署功能合约**
```javascript
// 3. 部署TokenDistributor
const TokenDistributor = await ethers.getContractFactory("TokenDistributor");
const distributor = await TokenDistributor.deploy(
    recipientAddress,
    fptToken.address,
    startTime
);

// 4. 部署StakingContract
const StakingContract = await ethers.getContractFactory("StakingContract");
const staking = await StakingContract.deploy(
    tokenB.address,
    signerAddress
);

// 5. 部署ReceiveCoins
const ReceiveCoins = await ethers.getContractFactory("ReceiveCoins");
const receiveCoins = await ReceiveCoins.deploy(
    signerAddress,
    blackHoleAddress,
    fptToken.address
);
```

## 使用场景

### 💡 代币经济模型
1. **FPT代币**: 作为项目的主要价值载体
2. **代币分发**: 按时间周期向社区分发FPT代币
3. **质押挖矿**: 用户质押各种代币获得TokenB奖励
4. **代币回购**: 通过收币合约实现代币销毁机制

### 🔄 典型工作流程
```
用户持有FPT → 质押获得奖励 → 参与分发 → 代币回购销毁
     ↑                                           ↓
     ←←←←←←←←← 生态循环 ←←←←←←←←←←←←←←←←←←←←←
```

## 安全特性

### 🔐 访问控制
- 所有管理功能都有所有者权限控制
- 关键操作需要多重签名验证

### 🛡️ 安全机制
- **溢出保护**: 使用SafeMath防止数学运算溢出
- **重放保护**: 使用nonce和签名哈希防止重放攻击
- **时间验证**: 签名包含时间戳防止过期使用
- **零地址检查**: 防止向零地址转账或配置

### 🔍 审计建议
1. 部署前进行完整的安全审计
2. 在测试网进行充分测试
3. 使用多签钱包管理合约所有权
4. 定期监控合约状态和异常交易

## 测试指南

### 单元测试结构
```
test/
├── core/
│   ├── SafeMath.test.js
│   └── Ownable.test.js
├── tokens/
│   ├── FPTToken.test.js
│   └── TokenB.test.js
├── distribution/
│   └── TokenDistributor.test.js
├── staking/
│   └── StakingContract.test.js
└── payment/
    └── ReceiveCoins.test.js
```

### 运行测试
```bash
npx hardhat test
npx hardhat coverage
```

## 部署配置

### 网络配置示例
```javascript
// hardhat.config.js
module.exports = {
  networks: {
    mainnet: {
      url: "https://mainnet.infura.io/v3/YOUR_KEY",
      accounts: [PRIVATE_KEY]
    },
    testnet: {
      url: "https://data-seed-prebsc-1-s1.binance.org:8545/",
      accounts: [PRIVATE_KEY]
    }
  }
};
```

### 环境变量
```bash
# .env
PRIVATE_KEY=your_private_key
INFURA_KEY=your_infura_key
ETHERSCAN_API_KEY=your_etherscan_key
```

## Gas优化建议

### 💰 节省Gas的最佳实践
1. **批量操作**: 使用批量函数减少交易次数
2. **存储优化**: 合理使用storage和memory
3. **事件记录**: 使用事件而非存储记录历史数据
4. **库函数**: 使用库函数减少合约大小

### 📊 预估Gas消耗
- FPTToken部署: ~2,500,000 gas
- TokenB部署: ~1,800,000 gas
- StakingContract部署: ~3,200,000 gas
- TokenDistributor部署: ~2,800,000 gas
- ReceiveCoins部署: ~3,000,000 gas

## 维护指南

### 🔄 升级策略
1. 使用代理合约模式实现可升级性
2. 保持接口兼容性
3. 提供迁移工具和指南

### 📈 监控指标
- 合约余额变化
- 用户交互频率
- Gas使用情况
- 异常交易检测

## 常见问题

### ❓ FAQ

**Q: 如何更新分配率？**
A: 只有合约所有者可以调用`updateAllocationRates`函数更新分配率。

**Q: 质押奖励如何计算？**
A: 奖励由后端系统计算并通过签名验证分发，确保公平性和安全性。

**Q: 如何处理紧急情况？**
A: 每个合约都提供了紧急提取功能，仅限所有者在紧急情况下使用。

**Q: 合约是否可升级？**
A: 当前版本不支持升级，如需升级功能请考虑使用代理合约模式。

## 贡献指南

### 🤝 如何贡献
1. Fork项目仓库
2. 创建功能分支
3. 编写测试用例
4. 提交Pull Request

### 📝 代码规范
- 遵循Solidity官方风格指南
- 添加完整的NatSpec注释
- 编写充分的测试用例
- 更新相关文档

## 许可证

本项目采用MIT许可证，详见LICENSE文件。

## 联系方式

- 项目维护者: [Your Name]
- 邮箱: [your.email@example.com]
- 技术支持: [support@example.com]

---

⚠️ **免责声明**: 本项目仅供学习和研究使用，在生产环境中使用前请进行充分的安全审计。