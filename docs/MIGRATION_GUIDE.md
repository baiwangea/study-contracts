# 合约结构迁移指南

## 概述

本指南详细说明了如何从旧的合约结构迁移到新的模块化架构。新架构提供了更好的组织性、可维护性和可扩展性。

## 迁移前后对比

### 旧结构
```
contracts/
├── zhiya/
│   ├── 1_project.sol
│   ├── FPT代币合约.sol
│   ├── 收币合约.sol
│   └── contract1.sol ~ contract11.sol
└── staking/
    ├── StakingContract.sol
    └── TokenB.sol
```

### 新结构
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
├── utils/                # 工具模块
├── backup/               # 备份文件
└── README.md             # 项目文档
```

## 文件映射关系

| 旧文件路径 | 新文件路径 | 变更说明 |
|-----------|-----------|----------|
| `zhiya/1_project.sol` | `distribution/TokenDistributor.sol` | 重构为标准化的代币分发合约 |
| `zhiya/FPT代币合约.sol` | `tokens/FPTToken.sol` | 升级到Solidity 0.8.x，标准化命名 |
| `zhiya/收币合约.sol` | `payment/ReceiveCoins.sol` | 增强安全性，标准化命名 |
| `staking/StakingContract.sol` | `staking/StakingContract.sol` | 增加功能，优化安全性 |
| `staking/TokenB.sol` | `tokens/TokenB.sol` | 移动到代币模块，统一管理 |

## 主要改进

### 1. 代码标准化
- **Solidity版本**: 统一升级到 `^0.8.0`
- **命名规范**: 使用英文命名，遵循驼峰命名法
- **注释标准**: 添加完整的NatSpec注释
- **错误处理**: 统一错误消息格式

### 2. 安全性增强
- **溢出保护**: 使用SafeMath库（兼容性考虑）
- **重放保护**: 增强的nonce和签名验证机制
- **权限控制**: 统一的Ownable访问控制
- **零地址检查**: 全面的参数验证

### 3. 功能优化
- **模块化设计**: 清晰的功能分离
- **批量操作**: 支持批量质押和存款
- **事件记录**: 完善的事件系统
- **查询功能**: 丰富的状态查询接口

## 迁移步骤

### 第一阶段：环境准备

1. **备份现有合约**
```bash
# 原始文件已自动备份到 contracts/backup/ 目录
ls contracts/backup/
```

2. **安装依赖**
```bash
npm install
```

3. **配置环境变量**
```bash
cp .env.example .env
# 编辑 .env 文件，填入实际配置
```

### 第二阶段：合约部署

1. **编译新合约**
```bash
npm run compile
```

2. **运行测试**
```bash
npm run test
```

3. **部署到测试网**
```bash
npm run deploy:testnet
```

4. **验证部署结果**
```bash
node scripts/verify-structure.js
```

### 第三阶段：数据迁移

1. **代币余额迁移**
   - 如果需要保持用户余额，需要在新合约中重新分配
   - FPT代币需要重新铸造并分发给原持有者
   - TokenB代币需要转移到新的质押合约

2. **质押数据迁移**
   - 记录旧合约中的质押信息
   - 在新合约中恢复用户质押状态
   - 确保奖励计算的连续性

3. **分发状态迁移**
   - 记录旧分发合约的状态
   - 在新合约中设置正确的开始时间和分配率

### 第四阶段：验证和切换

1. **功能验证**
```bash
# 验证代币功能
node scripts/test-tokens.js

# 验证质押功能
node scripts/test-staking.js

# 验证分发功能
node scripts/test-distribution.js
```

2. **安全审计**
   - 进行代码审计
   - 测试边界条件
   - 验证权限控制

3. **逐步切换**
   - 先在测试环境完全验证
   - 小规模用户测试
   - 全面切换到新合约

## 兼容性说明

### 接口兼容性
- 新合约保持了核心功能的接口兼容性
- 部分函数名称可能有变化，但功能保持一致
- 事件结构可能有所调整

### 数据兼容性
- 新合约的数据结构与旧合约不完全兼容
- 需要通过迁移脚本转换数据格式
- 建议保留旧合约作为历史记录查询

## 使用新合约

### 代币操作
```javascript
// FPT代币操作
const fptToken = await ethers.getContractAt("FPTToken", fptTokenAddress);
await fptToken.transfer(recipient, amount);

// TokenB代币操作
const tokenB = await ethers.getContractAt("TokenB", tokenBAddress);
await tokenB.approve(stakingAddress, amount);
```

### 质押操作
```javascript
// 质押代币
const staking = await ethers.getContractAt("StakingContract", stakingAddress);
await staking.stake(tokenAddress, amount);

// 收割奖励
await staking.harvest(amount, nonce, signature);
```

### 分发操作
```javascript
// 执行分发
const distributor = await ethers.getContractAt("TokenDistributor", distributorAddress);
await distributor.distributeTokens();
```

### 支付操作
```javascript
// 存款操作
const receiveCoins = await ethers.getContractAt("ReceiveCoins", receiveCoinsAddress);
await receiveCoins.depositSingle(amount, deadline, v, r, s);
```

## 常见问题

### Q: 旧合约的数据会丢失吗？
A: 不会。所有旧合约文件都备份在 `contracts/backup/` 目录中，区块链上的数据也会永久保存。

### Q: 用户需要重新授权吗？
A: 是的。由于合约地址发生变化，用户需要重新授权新合约使用其代币。

### Q: 如何处理正在进行的质押？
A: 建议先让用户从旧合约中提取质押，然后在新合约中重新质押。

### Q: 分发进度会重置吗？
A: 可以通过配置保持分发进度的连续性，或者根据需要调整分发参数。

### Q: 新合约的Gas费用如何？
A: 新合约经过优化，Gas费用应该与旧合约相当或更低。

## 回滚计划

如果迁移过程中出现问题，可以按以下步骤回滚：

1. **停止新合约操作**
   - 暂停所有新合约的交互
   - 通知用户停止操作

2. **恢复旧合约**
   - 重新部署旧合约（如果需要）
   - 恢复用户数据

3. **数据同步**
   - 将迁移期间的数据同步回旧合约
   - 确保数据一致性

## 技术支持

如果在迁移过程中遇到问题，请：

1. 查看项目文档和README
2. 检查部署日志和错误信息
3. 运行验证脚本诊断问题
4. 联系技术支持团队

## 总结

新的合约架构提供了：
- ✅ 更好的代码组织和可维护性
- ✅ 增强的安全性和错误处理
- ✅ 完善的文档和测试覆盖
- ✅ 模块化设计便于扩展
- ✅ 标准化的开发和部署流程

迁移虽然需要一些工作，但长远来看将大大提升项目的质量和可维护性。