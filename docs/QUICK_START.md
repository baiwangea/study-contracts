# 快速开始指南

## 🚀 项目概述

这是一个完整的 DeFi 智能合约项目，包含：

- **FPT 代币**: 主要项目代币
- **TokenB**: 奖励代币
- **质押合约**: 支持多代币质押和奖励
- **分发合约**: 按时间周期分发代币
- **支付合约**: 签名验证的代币收集

## 📦 安装和设置

### 1. 安装依赖

```bash
# 使用yarn (推荐)
yarn install

# 或使用npm
npm install
```

### 2. 环境配置

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑.env文件，填入你的配置
# PRIVATE_KEY=your_private_key_here
# SIGNER_PRIVATE_KEY=your_signer_private_key_here
```

### 3. 编译合约

```bash
npx hardhat compile
```

## 🏗️ 部署合约

### 启动本地网络

```bash
# 终端1: 启动本地Hardhat网络
npx hardhat node

# 终端2: 部署合约
npm run deploy:localhost
```

### 部署到测试网

```bash
# BSC测试网
npm run deploy:testnet

# 其他网络
npx hardhat run scripts/deploy/deploy-all.js --network <网络名>
```

## 🔧 合约交互

### 基本查询

```bash
# 查看所有合约信息
npm run interact

# 查看代币余额
npm run interact:balance

# 查看指定地址余额
npx hardhat run scripts/interact.js --network localhost -- balance 0x123...
```

### 质押操作

```bash
# 质押100个FPT代币
npx hardhat run scripts/interact.js --network localhost -- stake 100

# 取消质押50个FPT代币
npx hardhat run scripts/interact.js --network localhost -- unstake 50
```

### 代币分发

```bash
# 执行代币分发
npx hardhat run scripts/interact.js --network localhost -- distribute
```

## 🔐 签名生成

### 设置签名者私钥

```bash
export SIGNER_PRIVATE_KEY=0x...
```

### 生成质押奖励签名

```bash
npx hardhat run scripts/signature-helper.js --network localhost -- harvest \
  0x用户地址 \
  1000000000000000000 \
  1
```

### 生成存款签名

```bash
npx hardhat run scripts/signature-helper.js --network localhost -- deposit \
  0x用户地址 \
  0x代币地址 \
  1000000000000000000 \
  1640966400
```

## 📚 示例和测试

### 运行交互示例

```bash
# 运行所有示例
npm run examples -- all

# 运行特定示例
npm run examples -- staking
npm run examples -- distribution
npm run examples -- payment
```

### 快速测试

```bash
# 测试部署
npx hardhat run scripts/test-deploy.js --network localhost

# 测试交互
npx hardhat run scripts/test-interact.js --network localhost
```

## 🛠️ 开发工具

### 项目结构验证

```bash
npm run verify:structure
```

### Gas 报告

```bash
npm run gas-report
```

### 代码覆盖率

```bash
npm run coverage
```

## 📋 常用命令速查

| 命令                               | 功能            |
| ---------------------------------- | --------------- |
| `npm run compile`                  | 编译合约        |
| `npm run deploy:localhost`         | 部署到本地网络  |
| `npm run interact`                 | 查看合约信息    |
| `npm run interact -- stake 100`    | 质押 100 个代币 |
| `npm run signature -- harvest ...` | 生成奖励签名    |
| `npm run examples -- all`          | 运行所有示例    |
| `npm run verify:structure`         | 验证项目结构    |

## 🔍 故障排除

### 常见问题

**Q: 部署失败，提示 Gas 不足**

```bash
# 检查账户余额
npx hardhat run scripts/interact.js -- balance

# 获取测试ETH (测试网)
# 访问相应测试网的水龙头
```

**Q: 交互失败，提示合约未找到**

```bash
# 确保已部署合约
npm run deploy:localhost

# 检查网络配置
npx hardhat run scripts/interact.js --network localhost
```

**Q: 签名验证失败**

```bash
# 检查签名者私钥
echo $SIGNER_PRIVATE_KEY

# 验证签名
npx hardhat run scripts/signature-helper.js -- verify 0x... 0x... 0x...
```

### 重置环境

```bash
# 清理编译缓存
npx hardhat clean

# 重新编译
npx hardhat compile

# 重新部署
npm run deploy:localhost
```

## 📖 进阶使用

### 自定义网络配置

编辑 `hardhat.config.js`:

```javascript
networks: {
  myNetwork: {
    url: "https://my-rpc-url",
    accounts: [process.env.PRIVATE_KEY],
    chainId: 123
  }
}
```

### 添加新的交互功能

1. 在 `scripts/interact.js` 中添加新函数
2. 在主函数中添加新命令
3. 更新帮助信息

### 创建自定义脚本

```javascript
const { ethers } = require("hardhat");

async function main() {
  // 你的自定义逻辑
}

main().catch(console.error);
```

## 🔗 相关文档

- [合约架构文档](contracts/README.md)
- [脚本使用指南](SCRIPTS_GUIDE.md)
- [迁移指南](MIGRATION_GUIDE.md)
- [维护指南](MAINTENANCE_GUIDE.md)

## 💡 最佳实践

1. **安全性**

   - 永远不要在代码中硬编码私钥
   - 使用环境变量管理敏感信息
   - 在主网部署前充分测试

2. **开发效率**

   - 使用 npm 脚本简化命令
   - 利用示例脚本学习交互方式
   - 定期验证项目结构

3. **部署管理**
   - 保存部署记录和合约地址
   - 在测试网验证功能
   - 准备回滚计划

现在你可以开始使用这个智能合约项目了！🎉
