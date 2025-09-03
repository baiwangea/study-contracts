# 脚本使用指南

## 概述

本指南详细介绍了项目中各种脚本的使用方法，包括部署、交互、签名生成等功能。

## 脚本分类

### 🚀 部署脚本

#### 完整部署
```bash
# 部署到本地网络
npm run deploy:localhost

# 部署到BSC测试网
npm run deploy:testnet

# 部署到BSC主网
npm run deploy:mainnet
```

#### 模块化部署
```bash
# 单独部署代币合约
npm run deploy:tokens

# 单独部署分发合约
npm run deploy:distribution

# 单独部署质押合约
npm run deploy:staking

# 单独部署支付合约
npm run deploy:payment
```

### 🔧 交互脚本

#### 基本交互
```bash
# 查看所有合约信息
npm run interact

# 查看合约基本信息
npm run interact:info

# 查看代币余额
npm run interact:balance

# 查看指定地址余额
npx hardhat run scripts/interact.js -- balance 0x123...
```

#### 质押操作
```bash
# 质押100个FPT代币
npx hardhat run scripts/interact.js -- stake 100

# 取消质押50个FPT代币
npx hardhat run scripts/interact.js -- unstake 50
```

#### 分发操作
```bash
# 执行代币分发
npx hardhat run scripts/interact.js -- distribute
```

### 🔐 签名脚本

#### 生成质押奖励签名
```bash
# 为用户生成奖励签名
npx hardhat run scripts/signature-helper.js -- harvest 0x用户地址 奖励数量 nonce值

# 示例
npx hardhat run scripts/signature-helper.js -- harvest 0x123... 1000000000000000000 1
```

#### 生成存款签名
```bash
# 为用户生成存款签名
npx hardhat run scripts/signature-helper.js -- deposit 0x用户地址 0x代币地址 存款数量 截止时间

# 示例
npx hardhat run scripts/signature-helper.js -- deposit 0x123... 0x456... 1000000000000000000 1640966400
```

#### 验证签名
```bash
# 验证签名有效性
npx hardhat run scripts/signature-helper.js -- verify 0x消息哈希 0x签名 0x签名者地址
```

### 📚 示例脚本

#### 运行交互示例
```bash
# 运行所有示例
npm run examples -- all

# 质押流程示例
npm run examples -- staking

# 分发流程示例
npm run examples -- distribution

# 支付流程示例
npm run examples -- payment

# 批量操作示例
npm run examples -- batch

# 管理员操作示例
npm run examples -- admin
```

### 🔍 验证脚本

#### 结构验证
```bash
# 验证项目结构
npm run verify:structure
```

#### 合约验证
```bash
# 验证所有合约 (需要配置API密钥)
npm run verify:all
```

## 环境配置

### 环境变量设置

创建 `.env` 文件：
```bash
cp .env.example .env
```

编辑 `.env` 文件，填入实际配置：
```env
# 私钥配置
PRIVATE_KEY=your_private_key_here
SIGNER_PRIVATE_KEY=your_signer_private_key_here

# RPC节点配置
MAINNET_RPC_URL=https://mainnet.infura.io/v3/YOUR_INFURA_KEY
GOERLI_RPC_URL=https://goerli.infura.io/v3/YOUR_INFURA_KEY

# API密钥配置
ETHERSCAN_API_KEY=your_etherscan_api_key
BSCSCAN_API_KEY=your_bscscan_api_key

# 部署配置
RECIPIENT_ADDRESS=0x1234567890123456789012345678901234567890
BLACKHOLE_ADDRESS=0x000000000000000000000000000000000000dEaD
```

### 网络配置

支持的网络：
- `localhost` - 本地开发网络
- `bscTestnet` - BSC测试网
- `bsc` - BSC主网
- `goerli` - 以太坊Goerli测试网
- `mainnet` - 以太坊主网

## 使用流程

### 1. 开发环境设置

```bash
# 安装依赖
npm install

# 编译合约
npm run compile

# 启动本地节点
npm run node
```

### 2. 合约部署

```bash
# 部署到本地网络
npm run deploy:localhost

# 验证部署结果
npm run verify:structure
```

### 3. 合约交互

```bash
# 查看部署状态
npm run interact

# 执行质押操作
npx hardhat run scripts/interact.js -- stake 100

# 执行分发操作
npx hardhat run scripts/interact.js -- distribute
```

### 4. 签名生成 (后端使用)

```bash
# 设置签名者私钥
export SIGNER_PRIVATE_KEY=0x...

# 生成奖励签名
npm run signature -- harvest 0x用户地址 奖励数量 nonce
```

## 常见问题

### Q: 如何切换网络？
A: 在命令中添加 `--network` 参数：
```bash
npx hardhat run scripts/interact.js --network bscTestnet
```

### Q: 如何查看Gas费用？
A: 启用Gas报告：
```bash
npm run gas-report
```

### Q: 部署失败怎么办？
A: 检查以下项目：
1. 网络连接是否正常
2. 账户余额是否充足
3. 私钥配置是否正确
4. Gas价格是否合适

### Q: 签名验证失败？
A: 检查以下项目：
1. 签名者私钥是否正确
2. 消息参数是否匹配
3. 链ID是否正确
4. nonce是否已使用

### Q: 合约交互失败？
A: 检查以下项目：
1. 合约是否已部署
2. 合约地址是否正确
3. 函数参数是否正确
4. 账户权限是否足够

## 最佳实践

### 1. 安全性
- 永远不要在代码中硬编码私钥
- 使用环境变量管理敏感信息
- 在主网部署前充分测试
- 定期轮换签名者私钥

### 2. 开发效率
- 使用npm脚本简化命令
- 利用示例脚本学习交互方式
- 定期验证项目结构
- 保持文档更新

### 3. 部署管理
- 保存部署记录和合约地址
- 使用版本控制管理配置
- 在测试网验证功能
- 准备回滚计划

### 4. 监控维护
- 定期检查合约状态
- 监控异常交易
- 备份重要数据
- 及时更新依赖

## 脚本扩展

### 添加新的交互功能

1. 在 `scripts/interact.js` 中添加新函数
2. 在主函数的switch语句中添加新命令
3. 更新帮助信息
4. 添加到package.json脚本中

### 添加新的签名类型

1. 在 `scripts/signature-helper.js` 中添加新的签名函数
2. 定义消息格式和参数
3. 添加验证逻辑
4. 更新使用文档

### 创建自定义脚本

1. 在 `scripts/` 目录下创建新文件
2. 导入必要的依赖和工具函数
3. 实现具体功能
4. 添加错误处理和日志
5. 更新文档和示例

通过遵循本指南，你可以高效地使用项目中的各种脚本，并根据需要进行扩展和定制。