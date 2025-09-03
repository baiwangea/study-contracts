const { ethers } = require("hardhat");
const fs = require('fs');
const { createLogger } = require('../utils/logger');

/**
 * 加载部署的合约地址
 */
function loadDeployedContracts(network = 'localhost', logger) {
  try {
    const deploymentFile = `deployments/complete-deployment-${network}.json`;
    if (fs.existsSync(deploymentFile)) {
      const deployment = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
      logger.debug(`加载部署记录: ${deploymentFile}`);
      return {
        fptToken: deployment.contracts.tokens.fptToken,
        tokenB: deployment.contracts.tokens.tokenB,
        distributor: deployment.contracts.distribution.distributor,
        staking: deployment.contracts.staking.staking,
        receiveCoins: deployment.contracts.payment.receiveCoins
      };
    }
  } catch (error) {
    logger.warn(`无法加载${network}网络的部署记录`, error);
  }
  return null;
}

/**
 * 获取合约实例
 */
async function getContracts(network = 'localhost', logger) {
  const addresses = loadDeployedContracts(network, logger);
  if (!addresses) {
    throw new Error(`未找到${network}网络的合约部署记录`);
  }

  const contracts = {};
  
  try {
    contracts.fptToken = await ethers.getContractAt("FPTToken", addresses.fptToken);
    contracts.tokenB = await ethers.getContractAt("TokenB", addresses.tokenB);
    contracts.distributor = await ethers.getContractAt("TokenDistributor", addresses.distributor);
    contracts.staking = await ethers.getContractAt("StakingContract", addresses.staking);
    contracts.receiveCoins = await ethers.getContractAt("ReceiveCoins", addresses.receiveCoins);
    
    logger.success('合约实例创建成功');
    return { contracts, addresses };
  } catch (error) {
    throw new Error(`创建合约实例失败: ${error.message}`);
  }
}

/**
 * 执行代币分发
 */
async function executeDistribution(contracts, logger) {
  logger.title('执行代币分发');
  
  try {
    // 检查可分配数量
    logger.step(1, '检查可分配数量');
    const [amount, newTime] = await contracts.distributor.calculateDistributionAmount();
    const amountFormatted = ethers.formatUnits(amount, 8);
    
    if (amount == 0) {
      logger.info('当前没有可分配的代币');
      return true;
    }
    
    logger.info(`可分配数量: ${amountFormatted} FPT`);
    
    // 检查分发合约余额
    logger.step(2, '检查合约余额');
    const distributorAddress = await contracts.distributor.getAddress();
    const contractBalance = await contracts.fptToken.balanceOf(distributorAddress);
    const balanceFormatted = ethers.formatUnits(contractBalance, 8);
    logger.info(`合约余额: ${balanceFormatted} FPT`);
    
    if (contractBalance < amount) {
      logger.warn(`合约余额不足，将分发全部余额: ${balanceFormatted} FPT`);
    }
    
    // 执行分发
    logger.step(3, '执行分发操作');
    logger.info('等待分发交易确认...');
    const distributeTx = await contracts.distributor.distributeTokens();
    const receipt = await distributeTx.wait();
    
    logger.transaction('代币分发', distributeTx.hash, {
      amount: amountFormatted,
      gasUsed: receipt.gasUsed.toString()
    });
    
    logger.gas('代币分发', receipt.gasUsed.toString());
    logger.success(`分发成功！已分发 ${amountFormatted} FPT`);
    
    return true;
  } catch (error) {
    logger.error('分发失败', error);
    return false;
  }
}

/**
 * 检查分发后状态
 */
async function checkDistributionStatus(contracts, logger) {
  logger.title('分发后状态');
  
  try {
    const recipientAddress = await contracts.distributor.recipientAddress();
    const distributionCount = await contracts.distributor.distributionCount();
    const lastDistributionTime = await contracts.distributor.lastDistributionTime();
    
    // 检查接收者余额
    const recipientBalance = await contracts.fptToken.balanceOf(recipientAddress);
    const balanceFormatted = ethers.formatUnits(recipientBalance, 8);
    
    // 检查下次可分配数量
    const [nextAmount] = await contracts.distributor.calculateDistributionAmount();
    const nextAmountFormatted = ethers.formatUnits(nextAmount, 8);
    
    // 使用表格显示分发状态
    const statusData = [
      ['项目', '值'],
      ['接收者地址', recipientAddress],
      ['接收者余额', `${balanceFormatted} FPT`],
      ['总分发次数', distributionCount.toString()],
      ['最后分发时间', new Date(lastDistributionTime * 1000).toLocaleString()],
      ['下次可分配', `${nextAmountFormatted} FPT`]
    ];
    
    logger.table(statusData[0], statusData.slice(1), '分发状态详情');
    
    logger.account(recipientAddress, `${balanceFormatted} FPT`);
    logger.status('分发进度', `${distributionCount.toString()} 次`, `下次: ${nextAmountFormatted} FPT`);
    
  } catch (error) {
    logger.error('获取分发状态失败', error);
  }
}

async function main() {
  const logger = createLogger('distribute');
  
  logger.title('代币分发执行');
  
  try {
    // 获取网络信息
    const network = hre.network.name;
    const chainId = hre.network.config.chainId;
    logger.network(network, chainId);
    
    // 获取合约实例
    const { contracts } = await getContracts(network, logger);
    
    // 获取签名者信息
    const [signer] = await ethers.getSigners();
    const balance = await signer.provider.getBalance(signer.address);
    const ethBalance = ethers.formatEther(balance);
    logger.account(signer.address, `${ethBalance} ETH`);
    
    // 检查是否为合约所有者
    const owner = await contracts.distributor.owner();
    if (signer.address.toLowerCase() !== owner.toLowerCase()) {
      logger.error('只有合约所有者可以执行分发');
      logger.info(`合约所有者: ${owner}`);
      logger.info(`当前账户: ${signer.address}`);
      logger.logScriptEnd(false);
      return;
    }
    
    logger.success('权限验证通过，当前账户为合约所有者');
    
    // 执行分发
    const success = await executeDistribution(contracts, logger);
    
    if (success) {
      // 显示分发后状态
      await checkDistributionStatus(contracts, logger);
      logger.logScriptEnd(true);
    } else {
      logger.logScriptEnd(false);
    }
    
  } catch (error) {
    logger.error('执行失败', error);
    if (error.message.includes('未找到')) {
      logger.info('💡 提示: 请先部署合约');
      logger.info('运行: npm run deploy:localhost');
    }
    logger.logScriptEnd(false);
  }
}

main().catch((error) => {
  const logger = createLogger('distribute');
  logger.error('脚本执行失败', error);
  logger.logScriptEnd(false);
  process.exit(1);
});