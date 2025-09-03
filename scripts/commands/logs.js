const { createLogger } = require('../utils/logger');
const fs = require('fs');
const path = require('path');

/**
 * 日志管理命令行工具
 */

const logger = createLogger('logs-manager');

/**
 * 显示帮助信息
 */
function showHelp() {
  logger.info(`
📋 日志管理工具使用说明

用法:
  npm run logs [命令] [选项]

命令:
  stats                    显示今日日志统计
  query [选项]             查询日志记录
  export [文件路径] [选项]  导出日志到文件
  clean [天数]             清理旧日志文件 (默认保留30天)
  size                     检查日志文件大小
  list                     列出所有日志文件

查询选项:
  --level [级别]           按日志级别过滤 (INFO, SUCCESS, WARN, ERROR, DEBUG)
  --script [脚本名]        按脚本名过滤
  --network [网络名]       按网络过滤
  --search [关键词]        搜索消息内容
  --limit [数量]           限制结果数量 (默认100)
  --start [时间]           开始时间 (YYYY-MM-DD HH:mm:ss)
  --end [时间]             结束时间 (YYYY-MM-DD HH:mm:ss)

示例:
  npm run logs stats
  npm run logs query --level ERROR --limit 50
  npm run logs query --script stake --network localhost
  npm run logs export ./error-logs.json --level ERROR
  npm run logs clean 7
`);
}

/**
 * 解析命令行参数
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const command = args[0];
  const options = {};
  
  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      const key = arg.substring(2);
      const value = args[i + 1];
      if (value && !value.startsWith('--')) {
        options[key] = value;
        i++; // 跳过值参数
      } else {
        options[key] = true;
      }
    } else if (!options.target) {
      options.target = arg; // 第一个非选项参数作为目标
    }
  }
  
  return { command, options };
}

/**
 * 列出所有日志文件
 */
function listLogFiles() {
  const logDir = path.join(process.cwd(), 'logs');
  
  if (!fs.existsSync(logDir)) {
    logger.warn('日志目录不存在');
    return;
  }

  const files = fs.readdirSync(logDir)
    .filter(file => file.endsWith('.log') || file.endsWith('.json'))
    .map(file => {
      const filePath = path.join(logDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        size: (stats.size / 1024).toFixed(2) + ' KB',
        modified: stats.mtime.toLocaleString('zh-CN')
      };
    })
    .sort((a, b) => b.modified.localeCompare(a.modified));

  if (files.length === 0) {
    logger.info('没有找到日志文件');
    return;
  }

  logger.title('日志文件列表');
  
  const headers = ['文件名', '大小', '修改时间'];
  const rows = files.map(file => [file.name, file.size, file.modified]);
  
  logger.table(headers, rows);
}

/**
 * 查询日志
 */
function queryLogs(options) {
  const queryOptions = {
    level: options.level,
    script: options.script,
    network: options.network,
    search: options.search,
    limit: options.limit ? parseInt(options.limit) : 100,
    startTime: options.start,
    endTime: options.end
  };

  logger.info('正在查询日志...', queryOptions);
  
  const results = logger.queryLogs(queryOptions);
  logger.showQueryResults(results);
  
  logger.info(`查询完成，找到 ${results.length} 条记录`);
}

/**
 * 导出日志
 */
function exportLogs(outputPath, options) {
  if (!outputPath) {
    logger.error('请指定导出文件路径');
    return;
  }

  const queryOptions = {
    level: options.level,
    script: options.script,
    network: options.network,
    search: options.search,
    startTime: options.start,
    endTime: options.end
  };

  logger.info(`正在导出日志到: ${outputPath}`, queryOptions);
  logger.exportLogs(outputPath, queryOptions);
}

/**
 * 清理旧日志
 */
function cleanLogs(daysToKeep = 30) {
  logger.info(`清理 ${daysToKeep} 天前的日志文件...`);
  logger.constructor.cleanOldLogs(daysToKeep);
}

/**
 * 检查日志大小
 */
function checkLogSize() {
  const logDir = path.join(process.cwd(), 'logs');
  
  if (!fs.existsSync(logDir)) {
    logger.warn('日志目录不存在');
    return;
  }

  const files = fs.readdirSync(logDir)
    .filter(file => file.endsWith('.log') || file.endsWith('.json'))
    .map(file => {
      const filePath = path.join(logDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        size: stats.size,
        sizeInMB: (stats.size / (1024 * 1024)).toFixed(2)
      };
    })
    .sort((a, b) => b.size - a.size);

  if (files.length === 0) {
    logger.info('没有找到日志文件');
    return;
  }

  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const totalSizeInMB = (totalSize / (1024 * 1024)).toFixed(2);

  logger.title('日志文件大小统计');
  
  const headers = ['文件名', '大小 (MB)', '状态'];
  const rows = files.map(file => [
    file.name,
    file.sizeInMB,
    parseFloat(file.sizeInMB) > 100 ? '⚠️ 过大' : '✅ 正常'
  ]);
  
  // 添加总计行
  rows.push(['总计', totalSizeInMB, totalSize > 500 * 1024 * 1024 ? '⚠️ 需要清理' : '✅ 正常']);
  
  logger.table(headers, rows);
  
  if (totalSize > 500 * 1024 * 1024) { // 500MB
    logger.warn(`日志文件总大小过大: ${totalSizeInMB}MB，建议运行清理命令`);
    logger.info('清理命令: npm run logs clean [保留天数]');
  }
}

/**
 * 主函数
 */
async function main() {
  const { command, options } = parseArgs();

  if (!command || command === 'help') {
    showHelp();
    return;
  }

  try {
    switch (command) {
      case 'stats':
        logger.showStats();
        break;
        
      case 'query':
        queryLogs(options);
        break;
        
      case 'export':
        exportLogs(options.target, options);
        break;
        
      case 'clean':
        const days = options.target ? parseInt(options.target) : 30;
        cleanLogs(days);
        break;
        
      case 'size':
        checkLogSize();
        break;
        
      case 'list':
        listLogFiles();
        break;
        
      default:
        logger.error(`未知命令: ${command}`);
        showHelp();
    }
    
  } catch (error) {
    logger.error('执行命令失败', error);
  }
}

main().catch((error) => {
  const logger = createLogger('logs-manager');
  logger.error('脚本执行失败', error);
  logger.logScriptEnd(false);
  process.exit(1);
});
