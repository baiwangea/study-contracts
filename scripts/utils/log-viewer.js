const { createLogger } = require('./logger');
const fs = require('fs');
const path = require('path');

/**
 * 日志查看器工具
 * 提供实时日志监控和查看功能
 */
class LogViewer {
  constructor() {
    this.logger = createLogger('log-viewer');
    this.logDir = path.join(process.cwd(), 'logs');
    this.isWatching = false;
    this.watchers = new Map();
  }

  /**
   * 实时监控日志文件
   */
  watchLogs(options = {}) {
    const { 
      follow = true, 
      lines = 50, 
      filter = null,
      level = null 
    } = options;

    if (this.isWatching) {
      this.logger.warn('日志监控已在运行中');
      return;
    }

    this.logger.title('开始实时日志监控');
    this.logger.info(`监控目录: ${this.logDir}`);
    this.logger.info(`显示行数: ${lines}`);
    
    if (filter) {
      this.logger.info(`过滤条件: ${filter}`);
    }
    
    if (level) {
      this.logger.info(`日志级别: ${level}`);
    }

    this.isWatching = true;

    try {
      // 监控日志目录
      if (!fs.existsSync(this.logDir)) {
        this.logger.warn('日志目录不存在，创建中...');
        fs.mkdirSync(this.logDir, { recursive: true });
      }

      // 获取今天的日志文件
      const today = new Date().toISOString().split('T')[0];
      const logFile = path.join(this.logDir, `${today}.log`);
      const jsonLogFile = path.join(this.logDir, `${today}.json`);

      // 显示最近的日志
      this.showRecentLogs(logFile, lines, filter, level);

      if (follow) {
        // 监控文件变化
        this.startFileWatcher(logFile, filter, level);
        this.startFileWatcher(jsonLogFile, filter, level, true);

        this.logger.info('按 Ctrl+C 停止监控');
        
        // 处理退出信号
        process.on('SIGINT', () => {
          this.stopWatching();
          process.exit(0);
        });
      }

    } catch (error) {
      this.logger.error('启动日志监控失败', error);
      this.isWatching = false;
    }
  }

  /**
   * 显示最近的日志
   */
  showRecentLogs(logFile, lines, filter, level) {
    if (!fs.existsSync(logFile)) {
      this.logger.info('今日暂无日志记录');
      return;
    }

    try {
      const content = fs.readFileSync(logFile, 'utf8');
      const logLines = content.split('\n').filter(line => line.trim());
      
      let filteredLines = logLines;
      
      // 应用过滤器
      if (filter) {
        filteredLines = filteredLines.filter(line => 
          line.toLowerCase().includes(filter.toLowerCase())
        );
      }
      
      if (level) {
        filteredLines = filteredLines.filter(line => 
          line.includes(`[${level.toUpperCase()}]`)
        );
      }

      // 获取最后N行
      const recentLines = filteredLines.slice(-lines);
      
      this.logger.separator('─', 80);
      this.logger.info(`最近 ${recentLines.length} 条日志记录:`);
      this.logger.separator('─', 80);
      
      recentLines.forEach(line => {
        console.log(this.formatLogLine(line));
      });
      
      this.logger.separator('─', 80);

    } catch (error) {
      this.logger.error('读取日志文件失败', error);
    }
  }

  /**
   * 启动文件监控
   */
  startFileWatcher(filePath, filter, level, isJson = false) {
    if (!fs.existsSync(filePath)) {
      // 如果文件不存在，创建空文件
      fs.writeFileSync(filePath, '');
    }

    const watcher = fs.watchFile(filePath, { interval: 1000 }, (curr, prev) => {
      if (curr.mtime > prev.mtime) {
        this.handleFileChange(filePath, filter, level, isJson);
      }
    });

    this.watchers.set(filePath, watcher);
  }

  /**
   * 处理文件变化
   */
  handleFileChange(filePath, filter, level, isJson = false) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n').filter(line => line.trim());
      
      if (lines.length === 0) return;

      // 获取最后一行（新增的日志）
      const lastLine = lines[lines.length - 1];
      
      if (isJson) {
        try {
          const logEntry = JSON.parse(lastLine);
          if (this.shouldShowLog(logEntry, filter, level)) {
            this.displayJsonLog(logEntry);
          }
        } catch {
          // 忽略JSON解析错误
        }
      } else {
        if (this.shouldShowTextLog(lastLine, filter, level)) {
          console.log(this.formatLogLine(lastLine));
        }
      }

    } catch (error) {
      // 忽略读取错误，可能是文件正在写入
    }
  }

  /**
   * 判断是否应该显示日志
   */
  shouldShowLog(logEntry, filter, level) {
    if (level && logEntry.level !== level.toUpperCase()) {
      return false;
    }
    
    if (filter) {
      const searchText = `${logEntry.message} ${JSON.stringify(logEntry.data || {})}`;
      if (!searchText.toLowerCase().includes(filter.toLowerCase())) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * 判断是否应该显示文本日志
   */
  shouldShowTextLog(line, filter, level) {
    if (level && !line.includes(`[${level.toUpperCase()}]`)) {
      return false;
    }
    
    if (filter && !line.toLowerCase().includes(filter.toLowerCase())) {
      return false;
    }
    
    return true;
  }

  /**
   * 显示JSON日志
   */
  displayJsonLog(logEntry) {
    const time = new Date(logEntry.timestamp).toLocaleTimeString('zh-CN');
    const levelColors = {
      INFO: '\x1b[34m',
      SUCCESS: '\x1b[32m',
      WARN: '\x1b[33m',
      ERROR: '\x1b[31m',
      DEBUG: '\x1b[90m'
    };
    
    const color = levelColors[logEntry.level] || '\x1b[37m';
    const reset = '\x1b[0m';
    
    console.log(`${color}[${time}] [${logEntry.level}] ${logEntry.script}: ${logEntry.message}${reset}`);
    
    if (logEntry.data && Object.keys(logEntry.data).length > 0) {
      console.log(`  数据: ${JSON.stringify(logEntry.data, null, 2).replace(/\n/g, '\n  ')}`);
    }
  }

  /**
   * 格式化日志行
   */
  formatLogLine(line) {
    // 为不同级别的日志添加颜色
    if (line.includes('[ERROR]')) {
      return `\x1b[31m${line}\x1b[0m`;
    } else if (line.includes('[WARN]')) {
      return `\x1b[33m${line}\x1b[0m`;
    } else if (line.includes('[SUCCESS]')) {
      return `\x1b[32m${line}\x1b[0m`;
    } else if (line.includes('[INFO]')) {
      return `\x1b[34m${line}\x1b[0m`;
    } else if (line.includes('[DEBUG]')) {
      return `\x1b[90m${line}\x1b[0m`;
    }
    
    return line;
  }

  /**
   * 停止监控
   */
  stopWatching() {
    if (!this.isWatching) {
      return;
    }

    this.logger.info('停止日志监控...');
    
    // 停止所有文件监控
    this.watchers.forEach((watcher, filePath) => {
      fs.unwatchFile(filePath);
    });
    
    this.watchers.clear();
    this.isWatching = false;
    
    this.logger.success('日志监控已停止');
  }

  /**
   * 搜索日志
   */
  searchLogs(keyword, options = {}) {
    const {
      days = 7,
      level = null,
      script = null,
      limit = 100
    } = options;

    this.logger.title(`搜索日志: "${keyword}"`);
    
    const results = [];
    const endDate = new Date();
    
    for (let i = 0; i < days; i++) {
      const date = new Date(endDate);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const jsonLogFile = path.join(this.logDir, `${dateStr}.json`);
      
      if (fs.existsSync(jsonLogFile)) {
        const dayResults = this.searchInFile(jsonLogFile, keyword, level, script);
        results.push(...dayResults);
      }
    }

    // 按时间排序并限制数量
    const sortedResults = results
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);

    if (sortedResults.length === 0) {
      this.logger.info('没有找到匹配的日志记录');
      return;
    }

    this.logger.info(`找到 ${sortedResults.length} 条匹配记录:`);
    this.logger.separator('─', 80);
    
    sortedResults.forEach((log, index) => {
      const time = new Date(log.timestamp).toLocaleString('zh-CN');
      console.log(`[${index + 1}] ${time} [${log.level}] ${log.script}`);
      console.log(`    ${log.message}`);
      
      if (log.data && Object.keys(log.data).length > 0) {
        console.log(`    数据: ${JSON.stringify(log.data, null, 2).replace(/\n/g, '\n    ')}`);
      }
      
      if (index < sortedResults.length - 1) {
        console.log();
      }
    });
  }

  /**
   * 在文件中搜索
   */
  searchInFile(filePath, keyword, level, script) {
    const results = [];
    
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n').filter(line => line.trim());
      
      lines.forEach(line => {
        try {
          const logEntry = JSON.parse(line);
          
          // 应用过滤条件
          if (level && logEntry.level !== level.toUpperCase()) {
            return;
          }
          
          if (script && !logEntry.script.includes(script)) {
            return;
          }
          
          // 搜索关键词
          const searchText = `${logEntry.message} ${JSON.stringify(logEntry.data || {})}`;
          if (searchText.toLowerCase().includes(keyword.toLowerCase())) {
            results.push(logEntry);
          }
          
        } catch {
          // 忽略JSON解析错误
        }
      });
      
    } catch (error) {
      // 忽略文件读取错误
    }
    
    return results;
  }
}

module.exports = { LogViewer };