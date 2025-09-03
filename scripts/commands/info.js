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
    
    // 使用表格显示合约地址
    const contractData = [
      ['合约名称', '地址'],
      ['FPTToken', addresses.fptToken],
      ['TokenB', addresses.tokenB],
      ['Distributor', addresses.distributor],
      ['Staking', addresses.staking],
      ['ReceiveCoins', addresses.receiveCoins]
    ];
    
    logger.table(contractData[0], contractData.slice(1), '合约地址');
    
    return { contracts, addresses };
  } catch (error) {
    throw new Error(`创建合约实例失败: ${error.message}`);
  }
}

/**
 * 获取质押合约信息
 */
async function getStakingInfo(contracts, logger, userAddress) {
  logger.title('质押合约信息');
  
  try {
    const [signer] = await ethers.getSigners();
    const address = userAddress || signer.address;
    
    // 获取用户质押信息
    const userStaked = await contracts.staking.getUserStakedAmount(address, contracts.fptToken.address);
    const lastUpdateTime = await contracts.staking.lastUpdateTime(address);
    
    // 获取合约基本信息
    const tokenBAddress = await contracts.staking.tokenB();
    const signerAddress = await contracts.staking.signer();
    const owner = await contracts.staking.owner();
    
    const stakedAmount = ethers.formatUnits(userStaked, 8);
    const updateTimeStr = lastUpdateTime > 0 ? new Date(lastUpdateTime * 1000).toLocaleString() : '未质押';
    
    // 使用表格显示质押信息
    const stakingData = [
      ['项目', '值'],
      ['用户地址', address],
      ['质押数量', `${stakedAmount} FPT`],
      ['最后更新', updateTimeStr],
      ['奖励代币', tokenBAddress],
      ['签名者', signerAddress],
      ['合约所有者', owner]
    ];
    
    logger.table(stakingData[0], stakingData.slice(1), '质押信息详情');
    
    logger.account(address, `${stakedAmount} FPT (质押)`);
    
    return {
      userStaked: stakedAmount,
      lastUpdateTime: lastUpdateTime.toString(),
      tokenBAddress,
      signerAddress,
      owner
    };
  } catch (error) {
    logger.error('获取质押信息失败', error);
    return null;
  }
}

/**
 * 获取分发合约信息
 */
async function getDistributionInfo(contracts, logger) {
  logger.title('代币分发信息');
  
  try {
    const recipientAddress = await contracts.distributor.recipientAddress();
    const tokenAddress = await contracts.distributor.tokenAddress();
    const startTime = await contracts.distributor.startTime();
    const lastDistributionTime = await contracts.distributor.lastDistributionTime();
    const distributionCount = await contracts.distributor.distributionCount();
    const currentPeriod = await contracts.distributor.getCurrentPeriodIndex();
    const ratesLength = await contracts.distributor.getAllocationRatesLength();
    
    // 计算可分配数量
    const [amount, newTime] = await contracts.distributor.calculateDistributionAmount();
    
    const availableAmount = ethers.formatUnits(amount, 8);
    const startTimeStr = new Date(startTime * 1000).toLocaleString();
    const lastDistTimeStr = new Date(lastDistributionTime * 1000).toLocaleString();
    
    // 使用表格显示分发信息
    const distributionData = [
      ['项目', '值'],
      ['接收地址', recipientAddress],
      ['分发代币', tokenAddress],
      ['开始时间', startTimeStr],
      ['上次分发', lastDistTimeStr],
      ['分发次数', distributionCount.toString()],
      ['当前周期', `${currentPeriod.toString()}/${ratesLength.toString()}`],
      ['可分配量', `${availableAmount} FPT`]
    ];
    
    logger.table(distributionData[0], distributionData.slice(1), '分发信息详情');
    
    logger.account(recipientAddress, `可分配: ${availableAmount} FPT`);
    logger.status('分发状态', `${distributionCount.toString()} 次`, `周期 ${currentPeriod.toString()}/${ratesLength.toString()}`);
    
    return {
      recipientAddress,
      tokenAddress,
      startTime: startTime.toString(),
      distributionCount: distributionCount.toString(),
      currentPeriod: currentPeriod.toString(),
      availableAmount
    };
  } catch (error) {
    logger.error('获取分发信息失败', error);
    return null;
  }
}

async function main() {
  const logger = createLogger('info');
  
  logger.title('合约信息查询');
  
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
    
    // 获取合约信息
    await getStakingInfo(contracts, logger);
    await getDistributionInfo(contracts, logger);
    
    logger.success('合约信息查询完成');
    logger.logScriptEnd(true);
    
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
  const logger = createLogger('info');
  logger.error('脚本执行失败', error);
  logger.logScriptEnd(false);
  process.exit(1);
});