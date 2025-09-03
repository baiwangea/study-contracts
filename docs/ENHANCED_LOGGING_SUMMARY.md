# 增强日志系统总结

## 🎉 完成的优化工作

我已经成功将你的智能合约项目的日志系统进行了全面升级，从传统的 `console.log` 升级为功能强大的增强日志系统。

## ✨ 主要改进

### 1. 直观的控制台展示
- **彩色日志级别** - 不同级别用不同颜色区分
- **图标和符号** - 使用emoji和符号让日志更直观
- **时间戳显示** - 每条日志都有精确的时间戳
- **表格化数据** - 复杂数据用表格形式展示
- **进度条显示** - 长时间操作显示进度

### 2. 便捷的文件记录
- **按日期分类** - 每天的日志自动分文件存储
- **双格式存储** - 同时保存文本格式和JSON格式
- **结构化数据** - JSON格式便于程序化查询
- **会话跟踪** - 每次脚本运行都有唯一会话ID
- **元数据记录** - 记录网络、脚本名、时间等元信息

### 3. 强大的查询功能
- **多维度过滤** - 按级别、脚本、网络、时间等过滤
- **关键词搜索** - 在日志内容中搜索特定关键词
- **实时监控** - 实时跟踪新产生的日志
- **统计分析** - 自动生成日志统计信息

## 🛠️ 已更新的脚本

### 核心脚本
- ✅ `scripts/utils/logger.js` - 日志系统核心
- ✅ `scripts/utils/log-viewer.js` - 日志查看器
- ✅ `scripts/commands/logs.js` - 日志管理工具
- ✅ `scripts/commands/log-monitor.js` - 日志监控工具

### 业务脚本
- ✅ `scripts/commands/stake.js` - 质押脚本
- ✅ `scripts/commands/unstake.js` - 取消质押脚本
- ✅ `scripts/commands/info.js` - 信息查询脚本
- ✅ `scripts/commands/balance.js` - 余额查询脚本

### 部署脚本
- ✅ `scripts/test-deploy.js` - 测试部署脚本
- ✅ `scripts/deploy/deploy-all.js` - 一键部署脚本

### 测试脚本
- ✅ `scripts/test/test-logger.js` - 日志系统测试

## 📋 新增的命令

### 日志管理命令
```bash
# 查看日志统计
npm run logs:stats

# 查询日志记录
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

### 实时监控命令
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

### 测试命令
```bash
# 测试日志系统功能
npm run test:logger

# 测试部署脚本
npm run test:deploy
```

## 🎨 使用示例

### 基础日志记录
```javascript
const { createLogger } = require('./utils/logger');
const logger = createLogger('my-script');

// 基础日志类型
logger.info('操作开始');
logger.success('操作成功');
logger.warn('注意事项');
logger.error('操作失败', error);
logger.debug('调试信息');

// 专用日志类型
logger.network('localhost', 31337);
logger.account('0x123...', '100 ETH');
logger.token('FPT', 'FPT', '0x456...', { decimals: 8 });
logger.transaction('转账', '0xabc...', { amount: '100' });
logger.deployment('MyContract', '0x789...', '0xdef...');
logger.gas('合约调用', '45000', '20 gwei');
```

### 高级功能
```javascript
// 步骤化操作
logger.step(1, '初始化连接');
logger.step(2, '检查余额');
logger.step(3, '执行交易');

// 进度条显示
for (let i = 1; i <= total; i++) {
  logger.progress(i, total, `处理项目 ${i}`);
}

// 表格化数据展示
const balanceData = [
  ['代币', '余额', '价值'],
  ['ETH', '10.5', '$21,000'],
  ['FPT', '1,000', '$500']
];
logger.table(balanceData[0], balanceData.slice(1), '账户余额');

// 状态变化记录
logger.status('代币余额', '0 FPT', '100 FPT');

// 配置信息记录
logger.config('MAX_SUPPLY', '1000000');
```

## 📊 日志查询示例

### 命令行查询
```bash
# 查询最近的错误日志
npm run logs:query -- --level ERROR --limit 20

# 查询包含"代币"的日志
npm run logs:query -- --search "代币" --limit 50

# 查询特定脚本的日志
npm run logs:query -- --script "stake" --limit 30

# 查询特定时间范围的日志
npm run logs:query -- --start "2024-01-15 00:00:00" --end "2024-01-15 23:59:59"
```

### 程序化查询
```javascript
const logger = createLogger('query-example');

// 查询错误日志
const errorLogs = logger.queryLogs({ 
  level: 'ERROR', 
  limit: 50 
});

// 查询包含关键词的日志
const tokenLogs = logger.queryLogs({ 
  search: '代币', 
  limit: 100 
});

// 显示查询结果
logger.showQueryResults(tokenLogs, '代币相关日志');

// 导出查询结果
logger.exportLogs('./token-logs.json', { search: '代币' });
```

## 🔍 实时监控示例

### 基础监控
```bash
# 监控所有日志
npm run monitor

# 只监控错误和警告
npm run monitor -- --level ERROR
npm run monitor -- --level WARN
```

### 高级监控
```bash
# 过滤包含特定关键词的日志
npm run monitor -- --filter "交易"

# 显示最近50行日志并继续监控
npm run monitor -- --lines 50

# 搜索历史日志（不实时监控）
npm run monitor -- --search "部署失败" --days 3
```

## 📈 日志统计和分析

### 查看统计信息
```bash
# 查看今日日志统计
npm run logs:stats

# 检查日志文件大小
npm run logs:size

# 列出所有日志文件
npm run logs:list
```

### 程序化统计
```javascript
const logger = createLogger('stats-example');

// 获取日志统计
const stats = logger.getLogStats();
console.log(`今日总日志: ${stats.total}`);
console.log(`错误日志: ${stats.error}`);
console.log(`成功日志: ${stats.success}`);

// 显示统计表格
logger.showStats();

// 检查日志文件大小
const sizeInfo = logger.checkLogSize();
if (sizeInfo.sizeInMB > 100) {
  logger.warn(`日志文件过大: ${sizeInfo.sizeInMB}MB`);
}
```

## 🎯 实际使用场景

### 1. 智能合约部署
```javascript
const logger = createLogger('deploy');

logger.title('智能合约部署');
logger.network('localhost', 31337);
logger.account(deployer.address, `${ethBalance} ETH`);

logger.step(1, '部署FPT代币');
// ... 部署逻辑
logger.deployment('FPTToken', contractAddress, txHash, {
  gasUsed: receipt.gasUsed.toString()
});

logger.step(2, '部署质押合约');
// ... 部署逻辑
logger.success('所有合约部署完成');
```

### 2. 代币操作
```javascript
const logger = createLogger('stake');

logger.title('FPT代币质押');
logger.step(1, '检查余额');
logger.account(userAddress, `${balance} FPT`);

logger.step(2, '授权合约');
logger.transaction('代币授权', approveTx.hash, {
  spender: stakingAddress,
  amount: amount
});

logger.step(3, '执行质押');
logger.transaction('代币质押', stakeTx.hash, {
  amount: amount,
  gasUsed: receipt.gasUsed.toString()
});

logger.success(`质押成功！已质押 ${amount} FPT`);
```

### 3. 错误处理和调试
```javascript
const logger = createLogger('debug');

try {
  // 业务逻辑
  await someOperation();
  logger.success('操作成功');
} catch (error) {
  logger.error('操作失败', error);
  
  // 记录调试信息
  logger.debug('操作参数', { param1, param2 });
  logger.debug('合约状态', { balance, allowance });
  
  // 记录网络状态
  logger.network(network.name, network.chainId);
  logger.gas('失败操作', estimatedGas);
}
```

## 🔧 配置和自定义

### 环境变量
```bash
# 启用调试日志
DEBUG=true npm run stake

# 设置日志级别
LOG_LEVEL=ERROR npm run deploy

# 自定义日志目录
LOG_DIR=./custom-logs npm run test
```

### 自定义日志器
```javascript
// 创建专用日志器
const deployLogger = createLogger('deploy');
const testLogger = createLogger('test');

// 创建子日志器
const subLogger = logger.createSubLogger('validation');
```

## 📚 文档和资源

- **docs/LOGGING_GUIDE.md** - 详细使用指南
- **docs/LOGGER_UPDATE_STATUS.md** - 更新状态记录
- **scripts/test/test-logger.js** - 功能演示和测试

## 🎊 总结

通过这次升级，你的智能合约项目现在拥有了：

1. **更直观的控制台输出** - 彩色、图标、表格让信息一目了然
2. **更便捷的日志查询** - 强大的过滤和搜索功能
3. **更清晰的文件记录** - 结构化存储便于后续分析
4. **更智能的监控能力** - 实时跟踪和自动管理

这个增强的日志系统将大大提升你在开发、测试和维护智能合约时的效率和体验！

## 🚀 下一步建议

1. **运行测试** - 执行 `npm run test:logger` 体验新功能
2. **查看日志** - 使用 `npm run logs:list` 查看生成的日志文件
3. **实时监控** - 运行 `npm run monitor` 体验实时日志监控
4. **自定义使用** - 根据你的具体需求调整日志记录方式

享受新的日志系统带来的便利吧！🎉