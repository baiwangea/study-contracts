/**
 * 智能合约交互脚本
 * 用于与新架构的智能合约进行交互
 * 支持代币操作、质押、分发、支付等功能
 */

const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");
const { createLogger } = require("./utils/logger");

const logger = createLogger("interact");

// 配置文件
const config = {
  // 网络配置
  networks: {
    localhost: "http://127.0.0.1:8545",
    bscTestnet: "https://data-seed-prebsc-1-s1.binance.org:8545/",
    bsc: "https://bsc-dataseed1.binance.org/",
  },

  // 默认网络
  defaultNetwork: "localhost",

  // 交易配置
  gasLimit: 500000,
  gasPrice: ethers.parseUnits("5", "gwei"),
};

/**
 * 加载部署的合约地址
 */
function loadDeployedContracts(network = "localhost") {
  try {
    const deploymentFile = `deployments/complete-deployment-${network}.json`;
    if (fs.existsSync(deploymentFile)) {
      const deployment = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
      logger.debug(`部署记录已加载: ${deploymentFile}`);
      return {
        fptToken: deployment.contracts.tokens.fptToken,
        tokenB: deployment.contracts.tokens.tokenB,
        distributor: deployment.contracts.distribution.distributor,
        staking: deployment.contracts.staking.staking,
        receiveCoins: deployment.contracts.payment.receiveCoins,
      };
    }
  } catch (error) {
    logger.warn(`无法加载网络 ${network} 的部署记录`, error);
  }
  return null;
}

/**
 * 获取合约实例
 */
async function getContracts(network = "localhost") {
  const addresses = loadDeployedContracts(network);
  if (!addresses) {
    throw new Error(`未找到网络 ${network} 的合约部署记录`);
  }

  const contracts = {};

  try {
    contracts.fptToken = await ethers.getContractAt(
      "FPTToken",
      addresses.fptToken
    );
    contracts.tokenB = await ethers.getContractAt("TokenB", addresses.tokenB);
    contracts.distributor = await ethers.getContractAt(
      "TokenDistributor",
      addresses.distributor
    );
    contracts.staking = await ethers.getContractAt(
      "StakingContract",
      addresses.staking
    );
    contracts.receiveCoins = await ethers.getContractAt(
      "ReceiveCoins",
      addresses.receiveCoins
    );

    logger.success("合约实例创建成功");

    const contractData = [
      ["合约名称", "地址"],
      ["FPTToken", addresses.fptToken],
      ["TokenB", addresses.tokenB],
      ["Distributor", addresses.distributor],
      ["Staking", addresses.staking],
      ["ReceiveCoins", addresses.receiveCoins],
    ];

    logger.table(contractData[0], contractData.slice(1), "合约地址");

    return { contracts, addresses };
  } catch (error) {
    throw new Error(`创建合约实例失败: ${error.message}`);
  }
}

/**
 * 检查代币余额
 */
async function checkBalances(contracts, userAddress) {
  logger.title("代币余额查询");
  try {
    const [signer] = await ethers.getSigners();
    const address = userAddress || signer.address;

    const [fptBalance, tokenBBalance] = await Promise.all([
      contracts.fptToken.balanceOf(address),
      contracts.tokenB.balanceOf(address),
    ]);

    const fptDecimals = await contracts.fptToken.decimals();
    const tokenBDecimals = await contracts.tokenB.decimals();

    const fptFormatted = ethers.formatUnits(fptBalance, fptDecimals);
    const tokenBFormatted = ethers.formatUnits(tokenBBalance, tokenBDecimals);

    const balanceData = [
      ["代币", "余额", "单位"],
      ["FPT", fptFormatted, "FPT"],
      ["TokenB", tokenBFormatted, "TB"],
    ];

    logger.table(balanceData[0], balanceData.slice(1), "代币余额");
    logger.account(address, `${fptFormatted} FPT, ${tokenBFormatted} TB`);

    return {
      fptBalance: fptFormatted,
      tokenBBalance: tokenBFormatted,
    };
  } catch (error) {
    logger.error("获取余额失败", error);
    return null;
  }
}

/**
 * 获取质押合约信息
 */
async function getStakingInfo(contracts, userAddress) {
  logger.title("质押合约信息");
  try {
    const [signer] = await ethers.getSigners();
    const address = userAddress || signer.address;

    const userStaked = await contracts.staking.getUserStakedAmount(
      address,
      await contracts.fptToken.getAddress()
    );
    const lastUpdateTime = await contracts.staking.lastUpdateTime(address);
    const tokenBAddress = await contracts.staking.tokenB();
    const signerAddress = await contracts.staking.signer();
    const owner = await contracts.staking.owner();

    const stakedFormatted = ethers.formatUnits(userStaked, 8);
    const updateTimeStr =
      Number(lastUpdateTime) > 0
        ? new Date(Number(lastUpdateTime) * 1000).toLocaleString()
        : "未质押";

    const stakingData = [
      ["项目", "值"],
      ["用户地址", address],
      ["质押数量", `${stakedFormatted} FPT`],
      ["最后更新", updateTimeStr],
      ["奖励代币", tokenBAddress],
      ["签名者", signerAddress],
      ["合约所有者", owner],
    ];

    logger.table(stakingData[0], stakingData.slice(1), "质押信息");

    return {
      userStaked: stakedFormatted,
      lastUpdateTime: lastUpdateTime.toString(),
      tokenBAddress,
      signerAddress,
      owner,
    };
  } catch (error) {
    logger.error("获取质押信息失败", error);
    return null;
  }
}

/**
 * 获取分发合约信息
 */
async function getDistributionInfo(contracts) {
  logger.title("代币分发信息");
  try {
    const recipientAddress = await contracts.distributor.recipientAddress();
    const tokenAddress = await contracts.distributor.tokenAddress();
    const startTime = await contracts.distributor.startTime();
    const lastDistributionTime =
      await contracts.distributor.lastDistributionTime();
    const distributionCount = await contracts.distributor.distributionCount();
    const currentPeriod = await contracts.distributor.getCurrentPeriodIndex();
    const ratesLength = await contracts.distributor.getAllocationRatesLength();

    const [amount, newTime] =
      await contracts.distributor.calculateDistributionAmount();

    const availableAmount = ethers.formatUnits(amount, 8);

    const distributionData = [
      ["项目", "值"],
      ["接收地址", recipientAddress],
      ["分发代币", tokenAddress],
      ["开始时间", new Date(Number(startTime) * 1000).toLocaleString()],
      ["上次分发", new Date(Number(lastDistributionTime) * 1000).toLocaleString()],
      ["分发次数", distributionCount.toString()],
      ["当前周期", `${currentPeriod.toString()}/${ratesLength.toString()}`],
      ["可分配量", `${availableAmount} FPT`],
    ];

    logger.table(distributionData[0], distributionData.slice(1), "分发信息");

    return {
      recipientAddress,
      tokenAddress,
      startTime: startTime.toString(),
      distributionCount: distributionCount.toString(),
      currentPeriod: currentPeriod.toString(),
      availableAmount,
    };
  } catch (error) {
    logger.error("获取分发信息失败", error);
    return null;
  }
}

/**
 * 质押FPT代币
 */
async function stakeTokens(contracts, amount) {
  logger.title(`质押 ${amount} FPT`);

  try {
    const [signer] = await ethers.getSigners();
    const amountWei = ethers.parseUnits(amount.toString(), 8);

    logger.step(1, "检查FPT余额");
    const balance = await contracts.fptToken.balanceOf(signer.address);
    const balanceFormatted = ethers.formatUnits(balance, 8);

    if (balance < amountWei) {
      logger.error(
        `FPT余额不足。当前余额: ${balanceFormatted} FPT，需要: ${amount} FPT`
      );
      return false;
    }

    logger.step(2, "授权质押合约");
    const stakingAddress = await contracts.staking.getAddress();
    const approveTx = await contracts.fptToken.approve(
      stakingAddress,
      amountWei
    );
    const approveReceipt = await approveTx.wait();

    logger.transaction("FPT代币授权", approveTx.hash, {
      spender: stakingAddress,
      amount: amount,
      gasUsed: approveReceipt.gasUsed.toString(),
    });

    logger.step(3, "执行质押");
    const fptTokenAddress = await contracts.fptToken.getAddress();
    const stakeTx = await contracts.staking.stake(fptTokenAddress, amountWei);
    const stakeReceipt = await stakeTx.wait();

    logger.transaction("FPT代币质押", stakeTx.hash, {
      tokenAddress: fptTokenAddress,
      amount: amount,
      gasUsed: stakeReceipt.gasUsed.toString(),
    });

    logger.success(`质押成功！已质押 ${amount} FPT`);
    return true;
  } catch (error) {
    logger.error("质押失败", error);
    return false;
  }
}

/**
 * 取消质押FPT代币
 */
async function unstakeTokens(contracts, amount) {
  logger.title(`取消质押 ${amount} FPT`);

  try {
    const [signer] = await ethers.getSigners();
    const amountWei = ethers.parseUnits(amount.toString(), 8);

    logger.step(1, "检查质押余额");
    const fptTokenAddress = await contracts.fptToken.getAddress();
    const stakedAmount = await contracts.staking.getUserStakedAmount(
      signer.address,
      fptTokenAddress
    );
    const stakedFormatted = ethers.formatUnits(stakedAmount, 8);

    if (stakedAmount < amountWei) {
      logger.error(
        `质押余额不足。当前质押: ${stakedFormatted} FPT，需要: ${amount} FPT`
      );
      return false;
    }

    logger.step(2, "执行取消质押");
    const unstakeTx = await contracts.staking.unstake(
      fptTokenAddress,
      amountWei
    );
    const unstakeReceipt = await unstakeTx.wait();

    logger.transaction("FPT代币取消质押", unstakeTx.hash, {
      tokenAddress: fptTokenAddress,
      amount: amount,
      gasUsed: unstakeReceipt.gasUsed.toString(),
    });

    logger.success(`取消质押成功！已取消质押 ${amount} FPT`);
    return true;
  } catch (error) {
    logger.error("取消质押失败", error);
    return false;
  }
}

/**
 * 执行代币分发
 */
async function executeDistribution(contracts) {
  logger.title("执行代币分发");

  try {
    const [amount, newTime] =
      await contracts.distributor.calculateDistributionAmount();
    const amountFormatted = ethers.formatUnits(amount, 8);

    if (amount === 0n) {
      logger.info("当前没有可分配的代币。");
      return true;
    }

    logger.info(`可分配数量: ${amountFormatted} FPT`);

    logger.info("正在执行分发...");
    const distributeTx = await contracts.distributor.distributeTokens();
    await distributeTx.wait();
    logger.success(`分发成功！交易哈希: ${distributeTx.hash}`);

    return true;
  } catch (error) {
    logger.error("分发失败:", error.message);
    return false;
  }
}

/**
 * 显示帮助信息
 */
function showHelp() {
    logger.title("智能合约交互脚本帮助");
    logger.info("该脚本支持以下操作:");

    const helpTable = [
        ["命令", "参数", "描述"],
        ["info", "", "查看合约信息"],
        ["balance", "[地址]", "查看您或指定地址的代币余额"],
        ["stake", "<数量>", "质押FPT代币"],
        ["unstake", "<数量>", "取消质押FPT代币"],
        ["distribute", "", "执行代币分发"],
        ["help", "", "显示此帮助信息"]
    ];

    logger.table(helpTable[0], helpTable.slice(1), "可用命令");
    logger.info("\n示例:");
    logger.info("  npx hardhat run scripts/interact.js -- stake 100");
    logger.info("  npx hardhat run scripts/interact.js -- unstake 50");
    logger.info("  npx hardhat run scripts/interact.js -- balance 0x123...");
    logger.warn("注意: 请确保已部署合约并在正确的网络上运行。");
}

/**
 * 主函数
 */
async function main() {
  logger.logScriptStart("智能合约交互脚本");

  const args = process.argv.slice(2);
  const command = args[0] || process.env.INTERACT_COMMAND || "info";
  const param = args[1] || process.env.INTERACT_PARAM;

  if (command === "help" || command === "--help" || command === "-h") {
    showHelp();
    logger.logScriptEnd(true);
    return;
  }

  try {
    const network = hre.network.name;
    logger.info(`当前网络: ${network}`);

    const { contracts, addresses } = await getContracts(network);

    const [signer] = await ethers.getSigners();
    logger.info(`当前账户: ${signer.address}`);
    logger.info(
      `ETH 余额: ${ethers.formatEther(
        await signer.provider.getBalance(signer.address)
      )} ETH`
    );

    switch (command) {
      case "info":
        await getStakingInfo(contracts);
        await getDistributionInfo(contracts);
        break;

      case "balance":
        await checkBalances(contracts, param);
        break;

      case "stake":
        const stakeAmount = parseFloat(param);
        if (isNaN(stakeAmount) || stakeAmount <= 0) {
          logger.error("请输入有效的质押数量。用法: npx hardhat run scripts/interact.js -- stake <数量>");
          break;
        }
        await stakeTokens(contracts, stakeAmount);
        break;

      case "unstake":
        const unstakeAmount = parseFloat(param);
        if (isNaN(unstakeAmount) || unstakeAmount <= 0) {
          logger.error("请输入有效的取消质押数量。用法: npx hardhat run scripts/interact.js -- unstake <数量>");
          break;
        }
        await unstakeTokens(contracts, unstakeAmount);
        break;

      case "distribute":
        await executeDistribution(contracts);
        break;

      default:
        await checkBalances(contracts);
        await getStakingInfo(contracts);
        await getDistributionInfo(contracts);

        if (!command) {
          logger.info('\n提示: 使用 "npx hardhat run scripts/interact.js -- help" 查看更多选项');
        }
        break;
    }

    if (["stake", "unstake", "distribute"].includes(command)) {
      logger.title("操作后状态");
      await checkBalances(contracts);
      await getStakingInfo(contracts);
    }
    logger.logScriptEnd(true);
  } catch (error) {
    logger.error("执行失败:", error.message);
    if (error.message.includes("not found")) {
      logger.warn("提示: 请先部署合约。");
      logger.info(
        "运行: npx hardhat run scripts/deploy/deploy-all.js --network <网络名称>"
      );
    }
    logger.logScriptEnd(false);
  }
}

if (require.main === module) {
  main().catch((error) => {
    logger.error("脚本执行失败:", error);
    process.exit(1);
  });
}

module.exports = {
  checkBalances,
  getStakingInfo,
  getDistributionInfo,
  stakeTokens,
  unstakeTokens,
  executeDistribution,
};
