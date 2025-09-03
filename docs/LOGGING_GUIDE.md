# 日志系统使用指南

## 概述

本项目采用了增强的日志系统，提供了丰富的日志功能，包括：
- 彩色控制台输出
- 结构化文件存储
- 实时日志监控
- 日志查询和分析
- 自动日志管理

## 快速开始

### 基础使用

```javascript
const { createLogger } = require('./scripts/utils/logger');

// 创建日志器实例
const logger = createLogger('my-script');

// 基础日志
logger.info('这是一条信息');
logger.success('操作成功');
logger.warn('警告信息');
logger.error('错误信息', error);
logger.debug('调试信息');
```

### 专用日志方法

```javascript
// 网络信息
logger.network('localhost', 31337);

// 账户信息
logger.account('0x1234...', '100.5 ETH');

// 代币信息
logger.token('FPT', 'FPT', '0xabcd...', { decimals: 8 });

// 交易日志
logger.transaction('代币转账', '0x9876...', { amount: '100' });

// 合约部署
logger.deployment('MyContract', '0x3333...', '0x4444...');

// Gas使用
logger.gas('合约调用', '45000', '20 gwei');

// 配置信息
logger.config('MAX_SUPPLY', '1000000');

// 状态变化
logger.status('余额', '0 FPT', '100 FPT');
```

### 高级功能

```javascript
// 步骤日志
logger.step(1, '初始化连接');
logger.step(2, '执行操作');

// 进度条
for (let i = 1; i <= total; i++) {
  logger.progress(i, total, `处理项目 ${i}`);
}

// 表格显示
const headers = ['代币', '余额', '价值'];
const rows = [
  ['ETH', '10.5', '$21,000'],
  ['FPT', '1,000', '$500']
];
logger.table(headers, rows, '账户余额');

// 标题和分隔符
logger.title('重要操作');
logger.separator();
```

## 命令行工具

### 日志管理

```bash
# 查看日志统计
npm run logs:stats

# 查询日志
npm run logs:query -- --level ERROR --limit 50
npm run logs:query -- --search "代币" --limit 100

# 导出日志
npm run logs export ./error-logs.json -- --level ERROR

# 清理旧日志（保留7天）
npm run logs:clean 7

# 检查日志文件大小
npm run logs:size

# 列出所有日志文件
npm run logs:list
```

### 实时监控

```bash
# 实时监控所有日志
npm run monitor

# 监控错误日志
npm run monitor -- --level ERROR

# 过滤特定关键词
npm run monitor -- --filter "代币"

# 显示最近100行日志
npm run monitor -- --lines 100

# 搜索历史日志
npm run monitor -- --search "交易失败" --days 7
```

### 测试日志系统

```bash
# 运行日志系统测试
npm run test:logger
```

## 日志文件结构

日志文件存储在 `logs/` 目录下：

```
logs/
├── 2024-01-15.log      # 文本格式日志
├── 2024-01-15.json     # JSON格式日志（用于查询）
├── 2024-01-16.log
├── 2024-01-16.json
└── ...
```

### 文本日志格式

```
[2024-01-15 14:30:25] [INFO] [stake] [localhost] 步骤 1: 检查FPT余额
[2024-01-15 14:30:26] [SUCCESS] [stake] [localhost] 质押成功！已质押 100 FPT
```

### JSON日志格式

```json
{
  "timestamp": "2024-01-15T14:30:25.123Z",
  "sessionId": "1705327825123-abc123def",
  "level": "INFO",
  "script": "stake",
  "network": "localhost",
  "message": "步骤 1: 检查FPT余额",
  "data": {
    "address": "0x1234...",
    "balance": "500.0",
    "requiredAmount": "100"
  },
  "metadata": {
    "pid": 12345,
    "nodeVersion": "v18.17.0",
    "platform": "darwin",
    "stepNumber": 1
  }
}
```

## 日志级别

| 级别 | 用途 | 控制台颜色 |
|------|------|------------|
| INFO | 一般信息 | 蓝色 |
| SUCCESS | 成功操作 | 绿色 |
| WARN | 警告信息 | 黄色 |
| ERROR | 错误信息 | 红色 |
| DEBUG | 调试信息 | 灰色 |
| TRANSACTION | 交易记录 | 青色 |
| DEPLOYMENT | 合约部署 | 紫色 |

## 查询功能

### 基础查询

```javascript
const logger = createLogger('my-script');

// 查询错误日志
const errorLogs = logger.queryLogs({ 
  level: 'ERROR', 
  limit: 50 
});

// 查询特定脚本的日志
const stakeLogs = logger.queryLogs({ 
  script: 'stake', 
  limit: 100 
});

// 搜索包含关键词的日志
const tokenLogs = logger.queryLogs({ 
  search: '代币', 
  limit: 100 
});

// 时间范围查询
const recentLogs = logger.queryLogs({
  startTime: '2024-01-15 00:00:00',
  endTime: '2024-01-15 23:59:59',
  limit: 200
});
```

### 显示查询结果

```javascript
// 显示查询结果
logger.showQueryResults(results, '查询结果');

// 导出查询结果
logger.exportLogs('./export.json', {
  level: 'ERROR',
  startTime: '2024-01-15'
});
```

## 日志管理

### 自动清理

```javascript
// 清理30天前的日志文件
Logger.cleanOldLogs(30);
```

### 文件大小监控

```javascript
// 检查日志文件大小
const sizeInfo = logger.checkLogSize();
console.log(`日志文件大小: ${sizeInfo.sizeInMB}MB`);
```

### 统计信息

```javascript
// 获取日志统计
const stats = logger.getLogStats();
console.log(`今日日志总数: ${stats.total}`);
console.log(`错误日志数: ${stats.error}`);

// 显示统计表格
logger.showStats();
```

## 最佳实践

### 1. 合理使用日志级别

```javascript
// ✅ 正确使用
logger.info('开始执行操作');
logger.success('操作完成');
logger.warn('Gas价格较高');
logger.error('操作失败', error);

// ❌ 避免滥用
logger.error('这只是一个提示'); // 应该用info或warn
```

### 2. 提供有用的上下文数据

```javascript
// ✅ 包含有用数据
logger.transaction('代币转账', txHash, {
  from: fromAddress,
  to: toAddress,
  amount: amount,
  gasUsed: receipt.gasUsed.toString()
});

// ❌ 缺少上下文
logger.info('转账完成');
```

### 3. 使用结构化日志

```javascript
// ✅ 结构化数据
logger.info('用户操作', {
  userId: user.id,
  action: 'stake',
  amount: amount,
  timestamp: Date.now()
});

// ❌ 非结构化
logger.info(`用户${user.id}质押了${amount}代币`);
```

### 4. 适当的错误处理

```javascript
try {
  await someOperation();
  logger.success('操作成功');
} catch (error) {
  logger.error('操作失败', error);
  // 记录额外的上下文信息
  logger.debug('操作参数', { param1, param2 });
}
```

### 5. 使用步骤日志跟踪流程

```javascript
async function complexOperation() {
  const logger = createLogger('complex-op');
  
  logger.title('复杂操作流程');
  
  logger.step(1, '准备阶段');
  await prepare();
  
  logger.step(2, '执行阶段');
  await execute();
  
  logger.step(3, '清理阶段');
  await cleanup();
  
  logger.success('流程完成');
}
```

## 性能考虑

1. **异步写入**: 日志写入是同步的，避免在高频操作中过度使用
2. **文件大小**: 定期清理旧日志文件，避免磁盘空间不足
3. **调试日志**: 生产环境中避免输出大量调试日志
4. **数据量**: 避免在日志中记录过大的数据对象

## 故障排除

### 常见问题

1. **日志文件权限错误**
   ```bash
   # 检查logs目录权限
   ls -la logs/
   # 修复权限
   chmod 755 logs/
   ```

2. **日志文件过大**
   ```bash
   # 检查文件大小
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
# 启用调试模式
DEBUG=true npm run stake

# 查看调试日志
npm run logs:query -- --level DEBUG
```

## 扩展功能

### 自定义日志器

```javascript
// 创建带有特定配置的日志器
class CustomLogger extends Logger {
  constructor(scriptName) {
    super(scriptName);
    // 自定义配置
  }
  
  // 添加自定义方法
  audit(action, data) {
    this.log('AUDIT', `审计: ${action}`, data, { isAudit: true });
  }
}
```

### 日志钩子

```javascript
// 添加日志钩子
logger.onError = (message, error, data) => {
  // 发送错误通知
  sendErrorNotification(message, error);
};
```

这个增强的日志系统为你的智能合约项目提供了全面的日志记录和监控能力，帮助你更好地跟踪和调试应用程序的运行状态。