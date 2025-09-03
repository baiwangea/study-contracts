# 最终使用指南

## 🎉 脚本优化完成！

所有脚本已经成功优化并可以正常使用。以下是完整的使用指南：

## 📦 可用命令

### 基本查询

```bash
# 查看代币余额
npm run interact:balance
# 或者
npx hardhat run scripts/commands/balance.js --network localhost

# 查看合约信息
npm run interact:info
# 或者
npx hardhat run scripts/commands/info.js --network localhost
```

### 质押操作

```bash
# 质押100个FPT代币
STAKE_AMOUNT=100 npx hardhat run scripts/commands/stake.js --network localhost

# 取消质押50个FPT代币
UNSTAKE_AMOUNT=50 npx hardhat run scripts/commands/unstake.js --network localhost
```

### 代币分发

```bash
# 执行代币分发（仅合约所有者）
npx hardhat run scripts/commands/distribute.js --network localhost
```

### 签名生成

```bash
# 生成质押奖励签名
SIGNER_PRIVATE_KEY=0x... npx hardhat run scripts/signature-helper.js --network localhost

# 查看签名帮助
npx hardhat run scripts/signature-helper.js --network localhost
```

### 部署合约

```bash
# 启动本地网络
npx hardhat node

# 部署所有合约
npm run deploy:localhost

# 或者使用测试部署
npx hardhat run scripts/test-deploy.js --network localhost
```

## 🧪 测试示例

### 完整的质押流程测试

```bash
# 1. 启动本地网络
npx hardhat node

# 2. 部署合约
npx hardhat run scripts/test-deploy.js --network localhost

# 3. 创建部署记录（使用实际地址）
cat > deployments/complete-deployment-localhost.json << 'EOF'
{
  "network": "localhost",
  "deployer": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
  "timestamp": "2025-01-08T10:00:00.000Z",
  "contracts": {
    "tokens": {
      "fptToken": "实际的FPTToken地址",
      "tokenB": "实际的TokenB地址"
    },
    "distribution": {
      "distributor": "实际的Distributor地址"
    },
    "staking": {
      "staking": "实际的Staking地址"
    },
    "payment": {
      "receiveCoins": "实际的ReceiveCoins地址"
    }
  }
}
EOF

# 4. 查看余额
npx hardhat run scripts/commands/balance.js --network localhost

# 5. 质押代币
STAKE_AMOUNT=100 npx hardhat run scripts/commands/stake.js --network localhost

# 6. 查看质押后状态
npx hardhat run scripts/commands/info.js --network localhost
```

## 🔧 故障排除

### 常见问题和解决方案

**Q: 提示"未找到合约部署记录"**

```bash
# 解决方案：确保已部署合约并创建了部署记录文件
npm run deploy:localhost
# 或者手动创建 deployments/complete-deployment-localhost.json
```

**Q: 质押失败，提示余额不足**

```bash
# 解决方案：检查FPT代币余额
npx hardhat run scripts/commands/balance.js --network localhost
```

**Q: 分发失败，提示权限不足**

```bash
# 解决方案：确保使用合约所有者账户执行分发
# 默认情况下，部署者就是合约所有者
```

**Q: 签名生成失败**

```bash
# 解决方案：设置正确的签名者私钥
export SIGNER_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

## 📋 命令速查表

| 功能     | 命令                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| 查看余额 | `npm run interact:balance`                                                                 |
| 查看信息 | `npm run interact:info`                                                                    |
| 质押代币 | `STAKE_AMOUNT=100 npx hardhat run scripts/commands/stake.js --network localhost`           |
| 取消质押 | `UNSTAKE_AMOUNT=50 npx hardhat run scripts/commands/unstake.js --network localhost`        |
| 执行分发 | `npx hardhat run scripts/commands/distribute.js --network localhost`                       |
| 生成签名 | `SIGNER_PRIVATE_KEY=0x... npx hardhat run scripts/signature-helper.js --network localhost` |
| 部署合约 | `npm run deploy:localhost`                                                                 |
| 验证结构 | `npm run verify:structure`                                                                 |


## 🎯 成功案例

以下是一个完整的成功测试案例：

```bash
# 测试结果示例
💰 代币余额查询
📡 当前网络: localhost
👤 当前账户: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

=== 代币余额查询 ===
📍 查询地址: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
🪙 FPT余额: 100000000.0 FPT
🎁 TokenB余额: 100000000.0 TB

# 质押100个FPT后
🔒 FPT代币质押
📡 当前网络: localhost
👤 当前账户: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

=== 质押 100 FPT ===
📋 检查FPT余额...
🔐 授权质押合约...
✅ 授权成功，交易哈希: 0xe127dc54bbf33bc8f8ca5c1ffcce01581ceac3dfbe6f65d5baffa36596871233
🚀 执行质押...
🎉 质押成功！交易哈希: 0x445a2c7550004904c2534d1c5ca74cbe6df179435d6e9a8eea6b9bba89a647dc

=== 质押后状态 ===
🪙 FPT余额: 99999900.0 FPT
💰 质押数量: 100.0 FPT
```

## 🚀 下一步

现在你可以：

1. **开发新功能**: 基于现有脚本扩展新的交互功能
2. **集成前端**: 使用这些脚本作为后端 API 的基础
3. **部署到测试网**: 修改网络配置部署到 BSC 测试网
4. **添加监控**: 创建定时任务监控合约状态
5. **优化 Gas 费用**: 分析和优化交易的 Gas 使用

所有脚本都已经过测试验证，可以放心使用！🎊
