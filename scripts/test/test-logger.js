const { createLogger } = require('../utils/logger');
const { LogViewer } = require('../utils/log-viewer');

/**
 * 日志系统测试脚本
 * 演示各种日志功能和格式
 */

async function testBasicLogging() {
  const logger = createLogger('test-basic');
  
  logger.title('基础日志功能测试');
  
  // 基础日志类型
  logger.info('这是一条信息日志');
  logger.success('操作成功完成');
  logger.warn('这是一条警告信息');
  logger.debug('调试信息（需要设置DEBUG=true才能在控制台看到）');
  
  // 带数据的日志
  logger.info('用户登录', { 
    userId: '12345', 
    username: 'testuser', 
    loginTime: new Date().toISOString() 
  });
  
  // 错误日志
  try {
    throw new Error('这是一个测试错误');
  } catch (error) {
    logger.error('捕获到错误', error);
  }
  
  logger.separator();
}

async function testSpecializedLogging() {
  const logger = createLogger('test-specialized');
  
  logger.title('专用日志功能测试');
  
  // 网络信息
  logger.network('localhost', 31337);
  
  // 账户信息
  logger.account('0x1234567890123456789012345678901234567890', '100.5 ETH');
  
  // 代币信息
  logger.token('Fake Protocol Token', 'FPT', '0xabcdef1234567890', {
    decimals: 8,
    totalSupply: '1000000'
  });
  
  // 交易日志
  logger.transaction('代币转账', '0x9876543210987654321098765432109876543210', {
    from: '0x1111111111111111111111111111111111111111',
    to: '0x2222222222222222222222222222222222222222',
    amount: '100',
    gasUsed: '21000'
  });
  
  // 合约部署
  logger.deployment('TestContract', '0x3333333333333333333333333333333333333333', '0x4444444444444444444444444444444444444444', {
    gasUsed: '500000',
    constructorArgs: ['arg1', 'arg2']
  });
  
  // Gas使用
  logger.gas('合约调用', '45000', '20 gwei');
  
  // 配置信息
  logger.config('MAX_SUPPLY', '1000000');
  
  // 状态变化
  logger.status('代币余额', '0 FPT', '100 FPT');
  
  logger.separator();
}

async function testStepLogging() {
  const logger = createLogger('test-steps');
  
  logger.title('步骤日志测试');
  
  logger.step(1, '初始化合约连接');
  await sleep(500);
  
  logger.step(2, '检查账户余额');
  await sleep(300);
  
  logger.step(3, '执行代币转账');
  await sleep(800);
  
  logger.step(4, '验证交易结果');
  await sleep(200);
  
  logger.success('所有步骤执行完成');
  logger.separator();
}

async function testProgressLogging() {
  const logger = createLogger('test-progress');
  
  logger.title('进度条测试');
  
  const total = 20;
  for (let i = 1; i <= total; i++) {
    logger.progress(i, total, `处理项目 ${i}`);
    await sleep(100);
  }
  
  logger.success('进度完成');
  logger.separator();
}

async function testTableLogging() {
  const logger = createLogger('test-table');
  
  logger.title('表格日志测试');
  
  // 代币余额表格
  const balanceHeaders = ['代币', '余额', '价值(USD)'];
  const balanceRows = [
    ['ETH', '10.5', '$21,000'],
    ['FPT', '1,000', '$500'],
    ['USDC', '5,000', '$5,000'],
    ['BNB', '50', '$15,000']
  ];
  
  logger.table(balanceHeaders, balanceRows, '账户代币余额');
  
  // 交易历史表格
  const txHeaders = ['时间', '类型', '金额', '状态'];
  const txRows = [
    ['14:30:25', '转入', '+100 FPT', '✅ 成功'],
    ['14:25:10', '转出', '-50 ETH', '✅ 成功'],
    ['14:20:05', '质押', '+200 FPT', '⏳ 处理中'],
    ['14:15:30', '兑换', '-1000 USDC', '❌ 失败']
  ];
  
  logger.table(txHeaders, txRows, '最近交易记录');
  
  logger.separator();
}

async function testErrorScenarios() {
  const logger = createLogger('test-errors');
  
  logger.title('错误场景测试');
  
  // 模拟各种错误
  try {
    throw new Error('网络连接超时');
  } catch (error) {
    logger.error('网络错误', error);
  }
  
  try {
    const fakeError = new Error('余额不足');
    fakeError.code = 'INSUFFICIENT_BALANCE';
    throw fakeError;
  } catch (error) {
    logger.error('交易失败', error);
  }
  
  logger.warn('Gas价格过高，建议稍后重试');
  logger.warn('合约未验证，请谨慎操作');
  
  logger.separator();
}

async function testLogStats() {
  const logger = createLogger('test-stats');
  
  logger.title('日志统计测试');
  
  // 生成一些测试日志
  for (let i = 0; i < 5; i++) {
    logger.info(`测试信息 ${i + 1}`);
    logger.success(`成功操作 ${i + 1}`);
    if (i % 2 === 0) {
      logger.warn(`警告信息 ${i + 1}`);
    }
    if (i === 3) {
      logger.error(`错误信息 ${i + 1}`);
    }
  }
  
  // 显示统计信息
  logger.showStats();
}

async function testLogQuery() {
  const logger = createLogger('test-query');
  
  logger.title('日志查询测试');
  
  // 生成一些测试数据
  logger.info('用户注册', { userId: 'user001', email: 'test@example.com' });
  logger.transaction('代币购买', '0xabc123', { amount: '100', token: 'FPT' });
  logger.error('支付失败', new Error('信用卡被拒绝'));
  logger.success('订单完成', { orderId: 'order001', amount: '50' });
  
  // 查询测试
  logger.info('开始查询测试...');
  
  // 查询错误日志
  const errorLogs = logger.queryLogs({ level: 'ERROR', limit: 10 });
  logger.info(`找到 ${errorLogs.length} 条错误日志`);
  
  // 查询包含特定关键词的日志
  const tokenLogs = logger.queryLogs({ search: '代币', limit: 10 });
  logger.info(`找到 ${tokenLogs.length} 条包含"代币"的日志`);
  
  // 显示查询结果
  if (tokenLogs.length > 0) {
    logger.showQueryResults(tokenLogs, '代币相关日志');
  }
}

// 辅助函数
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  console.log('🧪 开始日志系统测试\n');
  
  try {
    await testBasicLogging();
    await testSpecializedLogging();
    await testStepLogging();
    await testProgressLogging();
    await testTableLogging();
    await testErrorScenarios();
    await testLogStats();
    await testLogQuery();
    
    console.log('\n✅ 所有测试完成！');
    console.log('\n📋 可用的日志管理命令:');
    console.log('  npm run logs stats     - 查看日志统计');
    console.log('  npm run logs query     - 查询日志');
    console.log('  npm run logs list      - 列出日志文件');
    console.log('  npm run logs size      - 检查文件大小');
    console.log('  npm run logs clean     - 清理旧日志');
    
  } catch (error) {
    console.error('❌ 测试失败:', error);
  }
}

main().catch(console.error);