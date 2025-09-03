const fs = require("fs");
const path = require("path");

// 颜色常量
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  gray: "\x1b[90m",
  bgRed: "\x1b[41m",
  bgGreen: "\x1b[42m",
  bgYellow: "\x1b[43m",
  bgBlue: "\x1b[44m",
};

// 图标常量
const icons = {
  info: "ℹ️",
  success: "✅",
  warning: "⚠️",
  error: "❌",
  debug: "🐛",
  transaction: "📝",
  deployment: "🚀",
  network: "🌐",
  account: "👤",
  token: "🪙",
  config: "⚙️",
  status: "📊",
  gas: "⛽",
  step: "📋",
  separator: "═",
  bullet: "•",
  arrow: "→",
  check: "✓",
  cross: "✗",
};

/**
 * 增强的日志工具类
 * 支持彩色控制台输出、结构化文件保存、按日期分类存储
 */
class Logger {
  constructor(scriptName = "unknown") {
    this.scriptName = scriptName;
    this.logDir = path.join(process.cwd(), "logs");
    this.currentDate = this.getCurrentDate();
    this.logFile = path.join(this.logDir, `${this.currentDate}.log`);
    this.jsonLogFile = path.join(this.logDir, `${this.currentDate}.json`);
    this.sessionId = this.generateSessionId();
    this.startTime = Date.now();

    // 确保日志目录存在
    this.ensureLogDirectory();

    // 记录脚本开始
    this.logScriptStart();
  }

  /**
   * 获取当前日期字符串 (YYYY-MM-DD)
   */
  getCurrentDate() {
    const now = new Date();
    return now.toISOString().split("T")[0];
  }

  /**
   * 获取当前时间戳字符串
   */
  getCurrentTimestamp() {
    const now = new Date();
    return now.toISOString().replace("T", " ").substring(0, 19);
  }

  /**
   * 生成会话ID
   */
  generateSessionId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 格式化控制台输出
   */
  formatConsoleMessage(level, message, icon = null) {
    const timestamp = new Date().toLocaleTimeString("zh-CN", { hour12: false });
    const levelColors = {
      INFO: colors.blue,
      SUCCESS: colors.green,
      WARN: colors.yellow,
      ERROR: colors.red,
      DEBUG: colors.gray,
      TRANSACTION: colors.cyan,
      DEPLOYMENT: colors.magenta,
      NETWORK: colors.blue,
      ACCOUNT: colors.cyan,
      TOKEN: colors.yellow,
      CONFIG: colors.gray,
      STATUS: colors.blue,
      GAS: colors.yellow,
      STEP: colors.green,
    };

    const color = levelColors[level] || colors.white;
    const displayIcon = icon || icons[level.toLowerCase()] || "";

    return `${colors.gray}[${timestamp}]${colors.reset} ${color}${displayIcon} ${message}${colors.reset}`;
  }

  /**
   * 确保日志目录存在
   */
  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  /**
   * 写入文本日志文件
   */
  writeToFile(level, message, data = null) {
    const timestamp = this.getCurrentTimestamp();
    const network =
      process.env.HARDHAT_NETWORK ||
      (typeof hre !== "undefined" ? hre?.network?.name : null) ||
      "unknown";

    let logEntry = `[${timestamp}] [${level.toUpperCase()}] [${
      this.scriptName
    }] [${network}] ${this.stripAnsi(message)}`;

    if (data) {
      logEntry += `\nData: ${JSON.stringify(data, null, 2)}`;
    }

    logEntry += "\n";

    try {
      fs.appendFileSync(this.logFile, logEntry);
    } catch (error) {
      console.error("Failed to write to log file:", error.message);
    }
  }

  /**
   * 写入结构化JSON日志文件
   */
  writeToJsonFile(level, message, data = null, metadata = {}) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      sessionId: this.sessionId,
      level: level.toUpperCase(),
      script: this.scriptName,
      network:
        process.env.HARDHAT_NETWORK ||
        (typeof hre !== "undefined" ? hre?.network?.name : null) ||
        "unknown",
      message: this.stripAnsi(message),
      data: data,
      metadata: {
        pid: process.pid,
        nodeVersion: process.version,
        platform: process.platform,
        ...metadata,
      },
    };

    try {
      const jsonLine = JSON.stringify(logEntry) + "\n";
      fs.appendFileSync(this.jsonLogFile, jsonLine);
    } catch (error) {
      console.error("Failed to write to JSON log file:", error.message);
    }
  }

  /**
   * 统一日志记录方法
   */
  log(level, message, data = null, metadata = {}) {
    // 控制台输出
    const formattedMessage = this.formatConsoleMessage(level, message);
    console.log(formattedMessage);

    // 文件输出
    this.writeToFile(level, message, data);
    this.writeToJsonFile(level, message, data, metadata);
  }

  /**
   * 记录脚本开始
   */
  logScriptStart() {
    const separator = "=".repeat(80);
    const startMessage = `Script started: ${this.scriptName}`;

    console.log(`\n${colors.bright}${colors.blue}${separator}${colors.reset}`);
    console.log(
      `${colors.bright}${colors.blue}${icons.info} ${startMessage}${colors.reset}`
    );
    console.log(`${colors.bright}${colors.blue}${separator}${colors.reset}\n`);

    this.writeToFile("INFO", startMessage);
    this.writeToJsonFile("INFO", startMessage, null, {
      sessionStart: true,
      startTime: this.startTime,
    });
  }

  /**
   * 记录脚本结束
   */
  logScriptEnd(success = true) {
    const endTime = Date.now();
    const duration = endTime - this.startTime;
    const separator = "=".repeat(80);
    const endMessage = `Script ended: ${this.scriptName} - ${
      success ? "SUCCESS" : "FAILED"
    }`;
    const durationMessage = `Duration: ${this.formatDuration(duration)}`;

    const statusColor = success ? colors.green : colors.red;
    const statusIcon = success ? icons.success : icons.error;

    console.log(`\n${colors.bright}${statusColor}${separator}${colors.reset}`);
    console.log(
      `${colors.bright}${statusColor}${statusIcon} ${endMessage}${colors.reset}`
    );
    console.log(
      `${colors.bright}${statusColor}${icons.info} ${durationMessage}${colors.reset}`
    );
    console.log(`${colors.bright}${statusColor}${separator}${colors.reset}\n`);

    this.writeToFile("INFO", endMessage);
    this.writeToFile("INFO", durationMessage);
    this.writeToJsonFile("INFO", endMessage, null, {
      sessionEnd: true,
      success,
      duration,
      endTime,
    });
  }

  /**
   * 格式化持续时间
   */
  formatDuration(ms) {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(2);
    return `${minutes}m ${seconds}s`;
  }

  /**
   * 信息日志
   */
  info(message, data = null, metadata = {}) {
    this.log("INFO", message, data, metadata);
  }

  /**
   * 成功日志
   */
  success(message, data = null, metadata = {}) {
    this.log("SUCCESS", message, data, metadata);
  }

  /**
   * 警告日志
   */
  warn(message, data = null, metadata = {}) {
    this.log("WARN", message, data, metadata);
  }

  /**
   * 错误日志
   */
  error(message, error = null, metadata = {}) {
    const errorData = error
      ? {
          message: error.message,
          stack: error.stack,
          name: error.name,
          code: error.code,
        }
      : null;
    this.log("ERROR", message, errorData, { ...metadata, hasError: true });
  }

  /**
   * 调试日志
   */
  debug(message, data = null, metadata = {}) {
    if (process.env.DEBUG === "true") {
      this.log("DEBUG", message, data, metadata);
    } else {
      // 即使不在控制台显示，也要写入文件
      this.writeToFile("DEBUG", message, data);
      this.writeToJsonFile("DEBUG", message, data, metadata);
    }
  }

  /**
   * 交易日志
   */
  transaction(description, txHash, data = null, metadata = {}) {
    const message = `${description} - TX: ${txHash}`;
    const txData = {
      description,
      txHash,
      ...data,
    };
    this.log("TRANSACTION", message, txData, {
      ...metadata,
      transactionHash: txHash,
    });
  }

  /**
   * 合约部署日志
   */
  deployment(contractName, address, txHash, data = null, metadata = {}) {
    const message = `Contract deployed: ${contractName} at ${address}`;
    const deploymentData = {
      contractName,
      address,
      txHash,
      ...data,
    };
    this.log("DEPLOYMENT", message, deploymentData, {
      ...metadata,
      contractName,
      contractAddress: address,
      transactionHash: txHash,
    });
  }

  /**
   * 分隔符日志
   */
  separator(char = "═", length = 60, color = colors.gray) {
    const line = char.repeat(length);
    console.log(`${color}${line}${colors.reset}`);
    this.writeToFile("INFO", line);
  }

  /**
   * 标题日志
   */
  title(title, color = colors.cyan) {
    const separator = "═".repeat(60);
    const paddedTitle = ` ${title} `;
    const padding = Math.max(0, separator.length - paddedTitle.length);
    const leftPadding = Math.floor(padding / 2);
    const rightPadding = padding - leftPadding;

    const titleLine =
      "═".repeat(leftPadding) + paddedTitle + "═".repeat(rightPadding);

    console.log(`\n${colors.bright}${color}${separator}${colors.reset}`);
    console.log(`${colors.bright}${color}${titleLine}${colors.reset}`);
    console.log(`${colors.bright}${color}${separator}${colors.reset}\n`);

    this.writeToFile("INFO", "");
    this.writeToFile("INFO", separator);
    this.writeToFile("INFO", titleLine);
    this.writeToFile("INFO", separator);
    this.writeToJsonFile("INFO", `Title: ${title}`, null, { isTitle: true });
  }

  /**
   * 步骤日志
   */
  step(stepNumber, description, metadata = {}) {
    const message = `步骤 ${stepNumber}: ${description}`;
    this.log("STEP", message, null, { ...metadata, stepNumber });
  }

  /**
   * 网络信息日志
   */
  network(networkName, chainId = null, metadata = {}) {
    const message = `网络: ${networkName}${
      chainId ? ` (Chain ID: ${chainId})` : ""
    }`;
    const data = { networkName, chainId };
    this.log("NETWORK", message, data, { ...metadata, networkName, chainId });
  }

  /**
   * 账户信息日志
   */
  account(address, balance = null, metadata = {}) {
    const message = `账户: ${address}${balance ? ` (余额: ${balance})` : ""}`;
    const data = { address, balance };
    this.log("ACCOUNT", message, data, {
      ...metadata,
      accountAddress: address,
    });
  }

  /**
   * 代币信息日志
   */
  token(name, symbol, address, data = null, metadata = {}) {
    const message = `代币: ${name} (${symbol}) - ${address}`;
    const tokenData = { name, symbol, address, ...data };
    this.log("TOKEN", message, tokenData, {
      ...metadata,
      tokenName: name,
      tokenSymbol: symbol,
      tokenAddress: address,
    });
  }

  /**
   * 移除ANSI颜色代码
   */
  stripAnsi(str) {
    return str
      .replace(/\x1b\[[0-9;]*m/g, "")
      .replace(/[\u{1f300}-\u{1f9ff}]/gu, "");
  }

  /**
   * 创建子日志器（用于特定功能模块）
   */
  createSubLogger(subName) {
    return new Logger(`${this.scriptName}:${subName}`);
  }

  /**
   * 记录配置信息
   */
  config(configName, configValue, metadata = {}) {
    const message = `配置: ${configName} = ${configValue}`;
    const data = { configName, configValue };
    this.log("CONFIG", message, data, { ...metadata, configName });
  }

  /**
   * 记录状态变化
   */
  status(description, oldValue, newValue, metadata = {}) {
    const message = `状态变化: ${description} (${oldValue} ${icons.arrow} ${newValue})`;
    const data = { description, oldValue, newValue };
    this.log("STATUS", message, data, { ...metadata, statusChange: true });
  }

  /**
   * 记录Gas使用情况
   */
  gas(operation, gasUsed, gasPrice = null, metadata = {}) {
    const message = `Gas使用: ${operation} - ${gasUsed} gas${
      gasPrice ? ` (价格: ${gasPrice})` : ""
    }`;
    const data = { operation, gasUsed, gasPrice };
    this.log("GAS", message, data, { ...metadata, operation, gasUsed });
  }

  /**
   * 进度条日志
   */
  progress(current, total, description = "", metadata = {}) {
    const percentage = Math.round((current / total) * 100);
    const barLength = 20;
    const filledLength = Math.round((barLength * current) / total);
    const bar = "█".repeat(filledLength) + "░".repeat(barLength - filledLength);

    const message = `进度: [${bar}] ${percentage}% (${current}/${total}) ${description}`;

    // 使用 \r 来覆盖当前行，实现动态更新效果
    process.stdout.write(`\r${this.formatConsoleMessage("INFO", message)}`);

    if (current === total) {
      console.log(); // 完成时换行
    }

    this.writeToJsonFile(
      "PROGRESS",
      message,
      { current, total, percentage, description },
      metadata
    );
  }

  /**
   * 表格日志
   */
  table(headers, rows, title = null, metadata = {}) {
    if (title) {
      this.info(`\n${title}:`);
    }

    // 计算列宽
    const colWidths = headers.map((header, i) => {
      const maxContentWidth = Math.max(
        header.length,
        ...rows.map((row) => String(row[i] || "").length)
      );
      return Math.min(maxContentWidth + 2, 30); // 最大宽度限制
    });

    // 创建分隔线
    const separator = "├" + colWidths.map((w) => "─".repeat(w)).join("┼") + "┤";
    const topBorder = "┌" + colWidths.map((w) => "─".repeat(w)).join("┬") + "┐";
    const bottomBorder =
      "└" + colWidths.map((w) => "─".repeat(w)).join("┴") + "┘";

    // 格式化行
    const formatRow = (row) => {
      return (
        "│" +
        row
          .map((cell, i) => {
            const str = String(cell || "");
            return str.padEnd(colWidths[i]);
          })
          .join("│") +
        "│"
      );
    };

    // 输出表格
    console.log(colors.gray + topBorder + colors.reset);
    console.log(colors.bright + formatRow(headers) + colors.reset);
    console.log(colors.gray + separator + colors.reset);

    rows.forEach((row) => {
      console.log(formatRow(row));
    });

    console.log(colors.gray + bottomBorder + colors.reset);

    // 记录到文件
    this.writeToJsonFile(
      "TABLE",
      title || "Table",
      { headers, rows },
      metadata
    );
  }

  /**
   * 获取日志文件路径
   */
  getLogFilePath() {
    return this.logFile;
  }

  /**
   * 获取今日日志统计
   */
  getLogStats() {
    try {
      const logContent = fs.readFileSync(this.logFile, "utf8");
      const lines = logContent.split("\n").filter((line) => line.trim());

      const stats = {
        total: lines.length,
        info: 0,
        success: 0,
        warn: 0,
        error: 0,
        debug: 0,
        transaction: 0,
        deployment: 0,
        network: 0,
        account: 0,
        token: 0,
        config: 0,
        status: 0,
        gas: 0,
        step: 0,
      };

      lines.forEach((line) => {
        if (line.includes("[INFO]")) stats.info++;
        else if (line.includes("[SUCCESS]")) stats.success++;
        else if (line.includes("[WARN]")) stats.warn++;
        else if (line.includes("[ERROR]")) stats.error++;
        else if (line.includes("[DEBUG]")) stats.debug++;
        else if (line.includes("[TRANSACTION]")) stats.transaction++;
        else if (line.includes("[DEPLOYMENT]")) stats.deployment++;
        else if (line.includes("[NETWORK]")) stats.network++;
        else if (line.includes("[ACCOUNT]")) stats.account++;
        else if (line.includes("[TOKEN]")) stats.token++;
        else if (line.includes("[CONFIG]")) stats.config++;
        else if (line.includes("[STATUS]")) stats.status++;
        else if (line.includes("[GAS]")) stats.gas++;
        else if (line.includes("[STEP]")) stats.step++;
      });

      return stats;
    } catch (error) {
      return { total: 0, error: "Unable to read log file" };
    }
  }

  /**
   * 显示日志统计
   */
  showStats() {
    const stats = this.getLogStats();

    if (stats.error) {
      this.warn(`无法获取日志统计: ${stats.error}`);
      return;
    }

    this.title("日志统计");

    const statsData = [
      ["类型", "数量", "占比"],
      ["信息", stats.info, `${((stats.info / stats.total) * 100).toFixed(1)}%`],
      [
        "成功",
        stats.success,
        `${((stats.success / stats.total) * 100).toFixed(1)}%`,
      ],
      ["警告", stats.warn, `${((stats.warn / stats.total) * 100).toFixed(1)}%`],
      [
        "错误",
        stats.error,
        `${((stats.error / stats.total) * 100).toFixed(1)}%`,
      ],
      [
        "交易",
        stats.transaction,
        `${((stats.transaction / stats.total) * 100).toFixed(1)}%`,
      ],
      [
        "部署",
        stats.deployment,
        `${((stats.deployment / stats.total) * 100).toFixed(1)}%`,
      ],
      ["总计", stats.total, "100%"],
    ];

    this.table(statsData[0], statsData.slice(1), null);
  }

  /**
   * 查询日志
   */
  queryLogs(options = {}) {
    const {
      level = null,
      script = null,
      network = null,
      startTime = null,
      endTime = null,
      limit = 100,
      search = null,
    } = options;

    try {
      if (!fs.existsSync(this.jsonLogFile)) {
        return [];
      }

      const logContent = fs.readFileSync(this.jsonLogFile, "utf8");
      const lines = logContent.split("\n").filter((line) => line.trim());

      let logs = lines
        .map((line) => {
          try {
            return JSON.parse(line);
          } catch {
            return null;
          }
        })
        .filter((log) => log !== null);

      // 应用过滤器
      if (level) {
        logs = logs.filter((log) => log.level === level.toUpperCase());
      }

      if (script) {
        logs = logs.filter((log) => log.script.includes(script));
      }

      if (network) {
        logs = logs.filter((log) => log.network === network);
      }

      if (startTime) {
        logs = logs.filter(
          (log) => new Date(log.timestamp) >= new Date(startTime)
        );
      }

      if (endTime) {
        logs = logs.filter(
          (log) => new Date(log.timestamp) <= new Date(endTime)
        );
      }

      if (search) {
        logs = logs.filter(
          (log) =>
            log.message.toLowerCase().includes(search.toLowerCase()) ||
            (log.data &&
              JSON.stringify(log.data)
                .toLowerCase()
                .includes(search.toLowerCase()))
        );
      }

      // 按时间倒序排列并限制数量
      return logs
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, limit);
    } catch (error) {
      this.error("查询日志失败", error);
      return [];
    }
  }

  /**
   * 显示查询结果
   */
  showQueryResults(results, title = "日志查询结果") {
    if (results.length === 0) {
      this.info("没有找到匹配的日志记录");
      return;
    }

    this.title(title);

    results.forEach((log, index) => {
      const time = new Date(log.timestamp).toLocaleString("zh-CN");
      const levelColor =
        {
          INFO: colors.blue,
          SUCCESS: colors.green,
          WARN: colors.yellow,
          ERROR: colors.red,
          DEBUG: colors.gray,
        }[log.level] || colors.white;

      console.log(
        `${colors.gray}[${index + 1}] ${time}${colors.reset} ${levelColor}[${
          log.level
        }]${colors.reset} ${colors.cyan}${log.script}${colors.reset}`
      );
      console.log(`    ${log.message}`);

      if (log.data && Object.keys(log.data).length > 0) {
        console.log(
          `    ${colors.dim}数据: ${JSON.stringify(log.data, null, 2).replace(
            /\n/g,
            "\n    "
          )}${colors.reset}`
        );
      }

      if (index < results.length - 1) {
        console.log();
      }
    });
  }

  /**
   * 导出日志
   */
  exportLogs(outputPath, options = {}) {
    const logs = this.queryLogs(options);

    try {
      const exportData = {
        exportTime: new Date().toISOString(),
        totalRecords: logs.length,
        filters: options,
        logs: logs,
      };

      fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));
      this.success(`日志已导出到: ${outputPath}`, { recordCount: logs.length });
    } catch (error) {
      this.error("导出日志失败", error);
    }
  }

  /**
   * 清理旧日志文件（保留指定天数）
   */
  static cleanOldLogs(daysToKeep = 30) {
    const logDir = path.join(process.cwd(), "logs");

    if (!fs.existsSync(logDir)) {
      return;
    }

    const files = fs.readdirSync(logDir);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    let cleanedCount = 0;

    files.forEach((file) => {
      if (file.endsWith(".log") || file.endsWith(".json")) {
        const filePath = path.join(logDir, file);
        const stats = fs.statSync(filePath);

        if (stats.mtime < cutoffDate) {
          fs.unlinkSync(filePath);
          console.log(`${colors.gray}清理旧日志文件: ${file}${colors.reset}`);
          cleanedCount++;
        }
      }
    });

    if (cleanedCount > 0) {
      console.log(
        `${colors.green}${icons.success} 清理完成，删除了 ${cleanedCount} 个旧日志文件${colors.reset}`
      );
    } else {
      console.log(
        `${colors.blue}${icons.info} 没有需要清理的旧日志文件${colors.reset}`
      );
    }
  }

  /**
   * 监控日志文件大小
   */
  checkLogSize() {
    try {
      const stats = fs.statSync(this.logFile);
      const sizeInMB = (stats.size / (1024 * 1024)).toFixed(2);

      if (stats.size > 100 * 1024 * 1024) {
        // 100MB
        this.warn(`日志文件过大: ${sizeInMB}MB，建议清理`, {
          filePath: this.logFile,
          sizeInBytes: stats.size,
        });
      }

      return { size: stats.size, sizeInMB: parseFloat(sizeInMB) };
    } catch (error) {
      return { size: 0, sizeInMB: 0 };
    }
  }
}

/**
 * 创建日志器实例的工厂函数
 */
function createLogger(scriptName) {
  return new Logger(scriptName);
}

/**
 * 全局日志器（用于简单场景）
 */
const globalLogger = new Logger("global");

module.exports = {
  Logger,
  createLogger,
  globalLogger,
};
