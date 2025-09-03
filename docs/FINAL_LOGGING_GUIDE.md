# 🚀 智能合约项目增强日志系统 - 最终使用指南

## 🎯 快速开始

### 立即可用的命令

```bash
# 查看日志统计
npm run logs:stats

# 列出所有日志文件
npm run logs:list

# 实时监控日志
npm run monitor

# 测试日志系统
npm run test:logger
```

## 📋 完整命令列表

### 🔍 日志查询和管理
```bash
# 基础命令
npm run logs                    # 显示帮助信息
npm run logs:stats             # 查看今日日志统计
npm run logs:list              # 列出所有日志文件
npm run logs:size              # 检查日志文件大小

# 查询命令
npm run logs:query                                    # 查询最近100条日志
npm run logs:query -- --level ERROR                  # 查询错误日志
npm run logs:query -- --search "代币" --limit 50     # 搜索包含"代币"的日志
npm run logs:query -- --script stake                 # 查询质押脚本的日志

# 导出命令
npm run logs export ./my-logs.json                   # 导出所有日志
npm run logs export ./errors.json -- --level ERROR  # 导出错误日志

# 清理命令
npm run logs:clean              # 清理30天前的日志
npm run logs:clean 7           # 清理7天前的日志
```

### 📺 实时监控
```bash
# 基础监控
npm run monitor                 # 监控所有日志
npm run monitor -- --level ERROR              # 只监控错误日志
npm run monitor -- --filter "交易"            # 过滤包含"交易"的日志
npm run monitor -- --lines 200               # 显示最近200行日志

# 搜索历史
npm run monitor -- --search "失败" --days 3   # 搜索最近3天包含"失败"的日志
```

### 🧪 测试和验证
```bash
# 测试命令
npm run test:logger            # 测试日志系统功能
npm run test:deploy           # 测试部署脚本（使用新日志）

# 验证命令
node scripts/verify-structure.js    # 验证项目结构（使用新日志）
```

## 🎨 日志级别和颜色

| 级别 | 颜色 | 图标 | 用途 |
|------|------|------|------|
| INFO | 🔵 蓝色 | ℹ️ | 一般信息 |
| SUCCESS | 🟢 绿色 | ✅ | 成功操作 |
| WARN | 🟡 黄色 | ⚠️ | 警告信息 |
| ERROR | 🔴 红色 | ❌ | 错误信息 |
| DEBUG | ⚪ 灰色 | 🐛 | 调试信息 |

## 📊 专用日志类型

### 区块链相关
- **NETWORK** 🌐 - 网络信息
- **ACCOUNT** 👤 - 账户信息  
- **TOKEN** 🪙 - 代币信息
- **TRANSACTION** 📝 - 交易记录
- **DEPLOYMENT** 🚀 - 合约部署
- **GAS** ⛽ - Gas使用情况

### 操作相关
- **STEP** 📋 - 步骤记录
- **CONFIG** ⚙️ - 配置信息
- **STATUS** 📊 - 状态变化
- **PROGRESS** 📈 - 进度显示
- **TABLE** 📋 - 表格数据

## 💡 实际使用场景

### 1. 开发调试
```bash
# 启用调试模式运行质押脚本
DEBUG=true STAKE_AMOUNT=100 npm run stake

# 实时监控调试信息
npm run monitor -- --level DEBUG
```

### 2. 错误排查
```bash
# 查看最近的错误日志
npm run logs:query -- --level ERROR --limit 20

# 搜索特定错误
npm run logs:query -- --search "余额不足"

# 导出错误日志进行分析
npm run logs export ./error-analysis.json -- --level ERROR
```

### 3. 性能监控
```bash
# 监控Gas使用情况
npm run monitor -- --filter "Gas"

# 查看交易记录
npm run logs:query -- --level TRANSACTION
```

### 4. 运维管理
```bash
# 检查日志文件大小
npm run logs:size

# 清理旧日志释放空间
npm run logs:clean 15

# 查看日志统计
npm run logs:stats
```

## 🔧 高级配置

### 环境变量
```bash
# 启用调试模式
export DEBUG=true

# 设置日志级别
export LOG_LEVEL=INFO

# 自定义日志目录
export LOG_DIR=./custom-logs
```

### 脚本中使用
```javascript
const { createLogger } = require('./scripts/utils/logger');

// 创建日志器
const logger = createLogger('my-script');

// 基础使用
logger.info('脚本开始执行');
logger.success('操作完成');
logger.error('发生错误', error);

// 区块链专用
logger.network('localhost', 31337);
logger.account('0x123...', '100 ETH');
logger.transaction('代币转账', '0xabc...', { amount: '100' });

// 高级功能
logger.step(1, '初始化连接');
logger.progress(50, 100, '处理中...');
logger.table(['名称', '数量'], [['ETH', '100'], ['FPT', '500']], '余额');

// 脚本结束
logger.logScriptEnd(true); // 成功
```

## 📁 日志文件结构

```
logs/
├── 2025-08-07.log      # 今日文本日志
├── 2025-08-07.json     # 今日JSON日志
├── 2025-08-06.log      # 昨日文本日志
├── 2025-08-06.json     # 昨日JSON日志
└── ...
```

### 文本日志示例
```
[2025-08-07 14:30:25] [INFO] [stake] [localhost] 步骤 1: 检查FPT余额
[2025-08-07 14:30:26] [SUCCESS] [stake] [localhost] 质押成功！已质押 100 FPT
[2025-08-07 14:30:27] [TRANSACTION] [stake] [localhost] FPT代币质押 - TX: 0xabc123
```

### JSON日志示例
```json
{
  "timestamp": "2025-08-07T14:30:25.123Z",
  "sessionId": "1691420425123-abc123def",
  "level": "SUCCESS",
  "script": "stake",
  "network": "localhost",
  "message": "质押成功！已质押 100 FPT",
  "data": {
    "amount": "100",
    "tokenAddress": "0x123...",
    "gasUsed": "45000"
  },
  "metadata": {
    "pid": 12345,
    "nodeVersion": "v18.17.0",
    "platform": "darwin"
  }
}
```

## 🎯 最佳实践

### 1. 日志级别使用
```javascript
// ✅ 正确使用
logger.info('开始执行操作');        // 一般信息
logger.success('操作完成');         // 成功结果
logger.warn('Gas价格较高');         // 警告提示
logger.error('操作失败', error);    // 错误信息
logger.debug('变量值', { var: 123 }); // 调试信息

// ❌ 避免滥用
logger.error('这只是一个提示');     // 应该用info
logger.success('开始操作');         // 应该用info
```

### 2. 数据记录
```javascript
// ✅ 提供有用的上下文
logger.transaction('代币转账', txHash, {
  from: fromAddress,
  to: toAddress,
  amount: amount,
  gasUsed: receipt.gasUsed.toString()
});

// ❌ 缺少上下文
logger.info('转账完成');
```

### 3. 错误处理
```javascript
// ✅ 完整的错误信息
try {
  await someOperation();
  logger.success('操作成功');
} catch (error) {
  logger.error('操作失败', error);
  logger.debug('操作参数', { param1, param2 });
  logger.logScriptEnd(false);
}
```

### 4. 脚本生命周期
```javascript
async function main() {
  const logger = createLogger('my-script');
  
  try {
    logger.title('脚本开始');
    // ... 脚本逻辑
    logger.success('脚本执行完成');
    logger.logScriptEnd(true);
  } catch (error) {
    logger.error('脚本执行失败', error);
    logger.logScriptEnd(false);
    process.exit(1);
  }
}
```

## 🚨 故障排除

### 常见问题

1. **日志文件权限错误**
```bash
# 检查权限
ls -la logs/
# 修复权限
chmod 755 logs/
chmod 644 logs/*.log
```

2. **日志文件过大**
```bash
# 检查大小
npm run logs:size
# 清理旧日志
npm run logs:clean 7
```

3. **查询结果为空**
- 检查查询条件是否正确
- 确认日志文件存在
- 验证时间范围设置

### 调试模式
```bash
# 启用调试输出
DEBUG=true npm run stake

# 查看调试日志
npm run logs:query -- --level DEBUG
```

## 📈 性能建议

1. **定期清理**: 设置定时任务清理旧日志
2. **监控大小**: 定期检查日志文件大小
3. **合理查询**: 使用适当的限制和过滤条件
4. **避免过度**: 不要在高频循环中记录大量日志

## 🎉 总结

新的日志系统为智能合约项目提供了：

- 🎨 **直观的可视化** - 彩色输出、图标、表格
- 🔍 **强大的查询** - 多维度过滤和搜索
- 📊 **详细的分析** - 统计信息和趋势分析
- 🚀 **高效的调试** - 结构化错误信息和上下文
- 🛠️ **便捷的管理** - 自动清理和大小监控

立即开始使用：
```bash
npm run test:logger  # 体验所有功能
npm run monitor      # 开始实时监控
```

---
**文档版本**: v1.0  
**最后更新**: 2025年8月7日  
**适用版本**: Node.js 16+, Hardhat 2.0+