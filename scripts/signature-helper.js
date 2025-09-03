/**
 * 签名助手脚本
 * 用于生成智能合约交互所需的签名
 * 适配新的合约架构
 */

const { ethers } = require("hardhat");
const fs = require("fs");
const { createLogger } = require('./utils/logger');

/**
 * 签名配置
 */
const config = {
  // 签名者私钥 (请从环境变量或安全存储中获取)
  signerPrivateKey: process.env.privateKeyHex || "0x" + "0".repeat(64),

  // 网络配置
  networks: {
    localhost: 1337,
    bscTestnet: 97,
    bsc: 56,
    ethereum: 1,
  },
};

/**
 * 加载部署的合约地址
 */
function loadDeployedContracts(network = "localhost", logger) {
  try {
    const deploymentFile = `deployments/complete-deployment-${network}.json`;
    if (fs.existsSync(deploymentFile)) {
      const deployment = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
      logger.debug(`加载部署记录: ${deploymentFile}`);
      return {
        staking: deployment.contracts.staking.staking,
        receiveCoins: deployment.contracts.payment.receiveCoins,
        fptToken: deployment.contracts.tokens.fptToken,
        tokenB: deployment.contracts.tokens.tokenB,
      };
    }
  } catch (error) {
    logger.warn(`无法加载${network}网络的部署记录`, error);
  }
  return null;
}

/**
 * 生成质押奖励签名
 * @param {string} userAddress - 用户地址
 * @param {string} amount - 奖励数量 (wei)
 * @param {number} nonce - 防重放随机数
 * @param {number} chainId - 链ID
 * @param {Object} logger - 日志器
 * @returns {Object} 签名对象 {v, r, s}
 */
function generateHarvestSignature(userAddress, amount, nonce, chainId, logger) {
  logger.title("生成质押奖励签名");

  try {
    // 构造消息哈希
    const messageHash = ethers.solidityKeccak256(
      ["address", "uint256", "uint256", "uint256"],
      [userAddress, amount, nonce, chainId]
    );

    const signParams = [
      ['参数', '值'],
      ['用户地址', userAddress],
      ['奖励数量', amount],
      ['Nonce', nonce.toString()],
      ['链ID', chainId.toString()],
      ['消息哈希', messageHash]
    ];
    
    logger.table(signParams[0], signParams.slice(1), '签名参数');

    // 创建签名者钱包
    const wallet = new ethers.Wallet(config.signerPrivateKey);

    // 生成签名
    const signature = wallet.signMessage(ethers.arrayify(messageHash));
    const sig = ethers.splitSignature(signature);

    const signResult = [
      ['组件', '值'],
      ['v', sig.v.toString()],
      ['r', sig.r],
      ['s', sig.s],
      ['完整签名', signature]
    ];
    
    logger.table(signResult[0], signResult.slice(1), '签名结果');
    logger.success("签名生成成功");

    return {
      v: sig.v,
      r: sig.r,
      s: sig.s,
      signature: signature,
      messageHash: messageHash,
    };
  } catch (error) {
    logger.error("签名生成失败", error);
    return null;
  }
}

/**
 * 生成存款签名 (用于ReceiveCoins合约)
 * @param {string} userAddress - 用户地址
 * @param {string} contractAddress - 合约地址
 * @param {string} functionType - 函数类型
 * @param {string} tokenAddress - 代币地址
 * @param {string} amount - 存款数量
 * @param {number} deadline - 截止时间
 * @param {number} nonce - 用户nonce
 * @param {number} chainId - 链ID
 * @param {Object} logger - 日志器
 * @returns {Object} 签名对象
 */
function generateDepositSignature(
  userAddress,
  contractAddress,
  functionType,
  tokenAddress,
  amount,
  deadline,
  nonce,
  chainId,
  logger
) {
  logger.title("生成存款签名");

  try {
    // 构造消息哈希
    const messageHash = ethers.solidityKeccak256(
      [
        "address",
        "address",
        "string",
        "address",
        "uint256",
        "uint256",
        "uint256",
        "uint256",
      ],
      [
        userAddress,
        contractAddress,
        functionType,
        tokenAddress,
        amount,
        deadline,
        nonce,
        chainId,
      ]
    );

    const signParams = [
      ['参数', '值'],
      ['用户地址', userAddress],
      ['合约地址', contractAddress],
      ['函数类型', functionType],
      ['代币地址', tokenAddress],
      ['存款数量', amount],
      ['截止时间', `${deadline} (${new Date(deadline * 1000).toLocaleString()})`],
      ['Nonce', nonce.toString()],
      ['链ID', chainId.toString()],
      ['消息哈希', messageHash]
    ];
    
    logger.table(signParams[0], signParams.slice(1), '签名参数');

    // 创建签名者钱包
    const wallet = new ethers.Wallet(config.signerPrivateKey);

    // 生成签名
    const signature = wallet.signMessage(ethers.arrayify(messageHash));
    const sig = ethers.splitSignature(signature);

    const signResult = [
      ['组件', '值'],
      ['v', sig.v.toString()],
      ['r', sig.r],
      ['s', sig.s],
      ['完整签名', signature]
    ];
    
    logger.table(signResult[0], signResult.slice(1), '签名结果');
    logger.success("存款签名生成成功");

    return {
      v: sig.v,
      r: sig.r,
      s: sig.s,
      signature: signature,
      messageHash: messageHash,
    };
  } catch (error) {
    logger.error("存款签名生成失败", error);
    return null;
  }
}

/**
 * 验证签名
 * @param {string} messageHash - 消息哈希
 * @param {string} signature - 签名
 * @param {string} expectedSigner - 期望的签名者地址
 * @param {Object} logger - 日志器
 * @returns {boolean} 验证结果
 */
function verifySignature(messageHash, signature, expectedSigner, logger) {
  logger.title("验证签名");

  try {
    const recoveredAddress = ethers.verifyMessage(
      ethers.arrayify(messageHash),
      signature
    );

    const isValid =
      recoveredAddress.toLowerCase() === expectedSigner.toLowerCase();

    const verifyData = [
      ['项目', '值'],
      ['消息哈希', messageHash],
      ['签名', signature],
      ['恢复地址', recoveredAddress],
      ['期望地址', expectedSigner],
      ['验证结果', isValid ? "✅ 通过" : "❌ 失败"]
    ];
    
    logger.table(verifyData[0], verifyData.slice(1), '签名验证');
    
    if (isValid) {
      logger.success("签名验证通过");
    } else {
      logger.error("签名验证失败");
    }

    return isValid;
  } catch (error) {
    logger.error("签名验证失败", error);
    return false;
  }
}

/**
 * 批量生成质押奖励签名
 * @param {Array} users - 用户列表 [{address, amount, nonce}]
 * @param {number} chainId - 链ID
 * @param {Object} logger - 日志器
 * @returns {Array} 签名列表
 */
function batchGenerateHarvestSignatures(users, chainId, logger) {
  logger.title("批量生成质押奖励签名");
  logger.info(`用户数量: ${users.length}`);

  const signatures = [];

  for (let i = 0; i < users.length; i++) {
    const user = users[i];
    logger.step(i + 1, `处理用户: ${user.address}`);
    logger.progress(i + 1, users.length, `处理用户 ${i + 1}/${users.length}`);

    const sig = generateHarvestSignature(
      user.address,
      user.amount,
      user.nonce,
      chainId,
      logger
    );

    if (sig) {
      signatures.push({
        userAddress: user.address,
        amount: user.amount,
        nonce: user.nonce,
        ...sig,
      });
    }
  }

  logger.success(`批量签名完成，成功生成 ${signatures.length} 个签名`);
  return signatures;
}

/**
 * 显示帮助信息
 */
function showHelp(logger) {
  logger.title("签名助手使用说明");
  logger.info("该脚本用于生成智能合约交互所需的签名");
  
  logger.info("\n🔐 质押奖励签名:");
  logger.info("  npx hardhat run scripts/signature-helper.js -- harvest <用户地址> <奖励数量> <nonce>");
  
  logger.info("\n💰 存款签名:");
  logger.info("  npx hardhat run scripts/signature-helper.js -- deposit <用户地址> <代币地址> <数量> <截止时间>");
  
  logger.info("\n🔍 签名验证:");
  logger.info("  npx hardhat run scripts/signature-helper.js -- verify <消息哈希> <签名> <签名者地址>");
  
  logger.info("\n📝 示例:");
  logger.info("  npx hardhat run scripts/signature-helper.js -- harvest 0x123... 1000000000000000000 1");
  logger.info("  npx hardhat run scripts/signature-helper.js -- deposit 0x123... 0x456... 1000000000000000000 1640966400");
  
  logger.warn("注意: 请确保设置了正确的签名者私钥环境变量 privateKeyHex");
}

/**
 * 主函数
 */
async function main() {
  const logger = createLogger('signature-helper');
  
  logger.title("签名助手脚本启动");

  // 检查私钥配置
  if (config.signerPrivateKey === "0x" + "0".repeat(64)) {
    logger.warn("使用默认私钥，请设置环境变量 privateKeyHex");
  }

  // 解析命令行参数
  const args = process.argv.slice(2);
  const command = args[0];

  // 显示帮助
  if (
    command === "help" ||
    command === "--help" ||
    command === "-h" ||
    !command
  ) {
    showHelp(logger);
    logger.logScriptEnd(true);
    return;
  }

  try {
    // 获取网络信息
    const network = hre.network.name;
    const chainId = config.networks[network] || 1337;
    logger.network(network, chainId);

    // 加载合约地址
    const addresses = loadDeployedContracts(network, logger);

    // 执行命令
    switch (command) {
      case "harvest":
        const userAddress = args[1];
        const amount = args[2];
        const nonce = parseInt(args[3]);

        if (!userAddress || !amount || isNaN(nonce)) {
          logger.error("参数不完整");
          logger.info("用法: npx hardhat run scripts/signature-helper.js -- harvest <用户地址> <奖励数量> <nonce>");
          logger.logScriptEnd(false);
          return;
        }

        generateHarvestSignature(userAddress, amount, nonce, chainId, logger);
        logger.logScriptEnd(true);
        break;

      case "deposit":
        const depositUser = args[1];
        const tokenAddress = args[2];
        const depositAmount = args[3];
        const deadline = parseInt(args[4]);

        if (
          !depositUser ||
          !tokenAddress ||
          !depositAmount ||
          isNaN(deadline)
        ) {
          logger.error("参数不完整");
          logger.info("用法: npx hardhat run scripts/signature-helper.js -- deposit <用户地址> <代币地址> <数量> <截止时间>");
          logger.logScriptEnd(false);
          return;
        }

        if (!addresses) {
          logger.error("未找到合约部署记录");
          logger.logScriptEnd(false);
          return;
        }

        // 假设用户nonce为0，实际应该从合约查询
        generateDepositSignature(
          depositUser,
          addresses.receiveCoins,
          "depositSingle",
          tokenAddress,
          depositAmount,
          deadline,
          0,
          chainId,
          logger
        );
        logger.logScriptEnd(true);
        break;

      case "verify":
        const messageHash = args[1];
        const signature = args[2];
        const expectedSigner = args[3];

        if (!messageHash || !signature || !expectedSigner) {
          logger.error("参数不完整");
          logger.info("用法: npx hardhat run scripts/signature-helper.js -- verify <消息哈希> <签名> <签名者地址>");
          logger.logScriptEnd(false);
          return;
        }

        const isValid = verifySignature(messageHash, signature, expectedSigner, logger);
        logger.logScriptEnd(isValid);
        break;

      default:
        logger.error(`未知命令: ${command}`);
        showHelp(logger);
        logger.logScriptEnd(false);
        break;
    }
  } catch (error) {
    logger.error("执行失败", error);
    logger.logScriptEnd(false);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  main().catch((error) => {
    const logger = createLogger('signature-helper');
    logger.error("脚本执行失败", error);
    logger.logScriptEnd(false);
    process.exit(1);
  });
}

module.exports = {
  generateHarvestSignature,
  generateDepositSignature,
  verifySignature,
  batchGenerateHarvestSignatures,
};
