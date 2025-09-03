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
 * 检查代币余额
 */
async function checkBalances(contracts, logger, userAddress) {
  logger.title('代币余额查询');
  
  try {
    const [signer] = await ethers.getSigners();
    const address = userAddress || signer.address;
    
    logger.step(1, '获取代币余额');
    const [fptBalance, tokenBBalance, ethBalance] = await Promise.all([
      contracts.fptToken.balanceOf(address),
      contracts.tokenB.balanceOf(address),
      signer.provider.getBalance(address)
    ]);

    const fptDecimals = await contracts.fptToken.decimals();
    const tokenBDecimals = await contracts.tokenB.decimals();
    
    const fptBalanceFormatted = ethers.formatUnits(fptBalance, fptDecimals);
    const tokenBBalanceFormatted = ethers.formatUnits(tokenBBalance, tokenBDecimals);
    const ethBalanceFormatted = ethers.formatEther(ethBalance);
    
    logger.account(address, `${ethBalanceFormatted} ETH`);
    
    // 使用表格显示余额
    const balanceData = [
      ['代币', '余额', '单位'],
      ['ETH', ethBalanceFormatted, 'ETH'],
      ['FPT', fptBalanceFormatted, 'FPT'],
      ['TokenB', tokenBBalanceFormatted, 'TB']
    ];
    
    logger.table(balanceData[0], balanceData.slice(1), '账户余额详情');
    
    // 检查质押余额
    logger.step(2, '检查质押余额');
    try {
      const fptTokenAddress = await contracts.fptToken.getAddress();
      const stakedAmount = await contracts.staking.getUserStakedAmount(address, fptTokenAddress);
      const stakedFormatted = ethers.formatUnits(stakedAmount, 8);
      
      if (parseFloat(stakedFormatted) > 0) {
        logger.info(`质押余额: ${stakedFormatted} FPT`);
        
        // 添加质押信息到表格
        const totalFPT = (parseFloat(fptBalanceFormatted) + parseFloat(stakedFormatted)).toFixed(8);
        logger.status('FPT总持有', fptBalanceFormatted, `${totalFPT} (含质押)`);
      }
    } catch (error) {
      logger.debug('获取质押余额失败', error);
    }
    
    return {
      fptBalance: fptBalanceFormatted,
      tokenBBalance: tokenBBalanceFormatted,
      ethBalance: ethBalanceFormatted
    };
  } catch (error) {
    logger.error('获取余额失败', error);
    return null;
  }
}

async function main() {
  const logger = createLogger('balance');
  
  logger.title('代币余额查询');
  
  try {
    // 获取网络信息
    const network = hre.network.name;
    const chainId = hre.network.config.chainId;
    logger.network(network, chainId);
    
    // 获取合约实例
    const { contracts } = await getContracts(network, logger);
    
    // 获取签名者信息
    const [signer] = await ethers.getSigners();
    logger.info(`查询账户: ${signer.address}`);
    
    // 检查余额
    const balances = await checkBalances(contracts, logger);
    
    if (balances) {
      logger.success('余额查询完成');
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
  const logger = createLogger('balance');
  logger.error('脚本执行失败', error);
  logger.logScriptEnd(false);
  process.exit(1);
});