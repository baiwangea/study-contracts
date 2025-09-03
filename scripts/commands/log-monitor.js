const { LogViewer } = require('../utils/log-viewer');
const { createLogger } = require('../utils/logger');

/**
 * 日志监控命令行工具
 */

const logger = createLogger('log-monitor');

/**
 * 显示帮助信息
 */
function showHelp() {
  console.log(`
📺 日志监控工具使用说明

用法:
  npm run monitor [选项]

选项:
  --follow, -f             实时跟踪日志 (默认开启)
  --lines, -n [数量]       显示最近N行日志 (默认50)
  --level, -l [级别]       只显示指定级别的日志
  --filter [关键词]        过滤包含关键词的日志
  --search [关键词]        搜索历史日志
  --days [天数]            搜索最近N天的日志 (默认7天)

日志级别:
  INFO, SUCCESS, WARN, ERROR, DEBUG

示例:
  npm run monitor                          # 实时监控所有日志
  npm run monitor -- --lines 100          # 显示最近100行日志
  npm run monitor -- --level ERROR        # 只显示错误日志
  npm run monitor -- --filter "代币"      # 过滤包含"代币"的日志
  npm run monitor -- --search "交易失败"  # 搜索包含"交易失败"的历史日志
`);
}

/**
 * 解析命令行参数
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    follow: true,
    lines: 50,
    level: null,
    filter: null,
    search: null,
    days: 7
  };
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const nextArg = args[i + 1];
    
    switch (arg) {
      case '--help':
      case '-h':
        showHelp();
        process.exit(0);
        break;
        
      case '--follow':
      case '-f':
        options.follow = true;
        break;
        
      case '--no-follow':
        options.follow = false;
        break;
        
      case '--lines':
      case '-n':
        if (nextArg && !nextArg.startsWith('-')) {
          options.lines = parseInt(nextArg);
          i++;
        }
        break;
        
      case '--level':
      case '-l':
        if (nextArg && !nextArg.startsWith('-')) {
          options.level = nextArg.toUpperCase();
          i++;
        }
        break;
        
      case '--filter':
        if (nextArg && !nextArg.startsWith('-')) {
          options.filter = nextArg;
          i++;
        }
        break;
        
      case '--search':
        if (nextArg && !nextArg.startsWith('-')) {
          options.search = nextArg;
          i++;
        }
        break;
        
      case '--days':
        if (nextArg && !nextArg.startsWith('-')) {
          options.days = parseInt(nextArg);
          i++;
        }
        break;
    }
  }
  
  return options;
}

/**
 * 验证参数
 */
function validateOptions(options) {
  const validLevels = ['INFO', 'SUCCESS', 'WARN', 'ERROR', 'DEBUG'];
  
  if (options.level && !validLevels.includes(options.level)) {
    logger.error(`无效的日志级别: ${options.level}`);
    logger.info(`有效级别: ${validLevels.join(', ')}`);
    return false;
  }
  
  if (options.lines < 1 || options.lines > 1000) {
    logger.error('行数必须在1-1000之间');
    return false;
  }
  
  if (options.days < 1 || options.days > 365) {
    logger.error('天数必须在1-365之间');
    return false;
  }
  
  return true;
}

/**
 * 主函数
 */
async function main() {
  const options = parseArgs();
  
  if (!validateOptions(options)) {
    process.exit(1);
  }
  
  const viewer = new LogViewer();
  
  try {
    if (options.search) {
      // 搜索模式
      logger.title('日志搜索模式');
      viewer.searchLogs(options.search, {
        days: options.days,
        level: options.level,
        limit: options.lines
      });
    } else {
      // 监控模式
      logger.title('日志监控模式');
      
      if (options.level) {
        logger.info(`过滤级别: ${options.level}`);
      }
      
      if (options.filter) {
        logger.info(`过滤关键词: ${options.filter}`);
      }
      
      viewer.watchLogs({
        follow: options.follow,
        lines: options.lines,
        filter: options.filter,
        level: options.level
      });
    }
    
  } catch (error) {
    logger.error('日志监控失败', error);
    process.exit(1);
  }
}

// 处理未捕获的异常
process.on('uncaughtException', (error) => {
  logger.error('未捕获的异常', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('未处理的Promise拒绝', { reason, promise });
  process.exit(1);
});

main().catch((error) => {
  logger.error('脚本执行失败', error);
  process.exit(1);
});