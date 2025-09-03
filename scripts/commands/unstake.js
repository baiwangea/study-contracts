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
 * 取消质押FPT代币
 */
async function unstakeTokens(contracts, amount, logger) {
  logger.title(`取消质押 ${amount} FPT`);
  
  try {
    const [signer] = await ethers.getSigners();
    const amountWei = ethers.parseUnits(amount.toString(), 8);
    
    // 检查质押余额
    logger.step(1, '检查质押余额');
    const fptTokenAddress = await contracts.fptToken.getAddress();
    const stakedAmount = await contracts.staking.getUserStakedAmount(signer.address, fptTokenAddress);
    const stakedFormatted = ethers.formatUnits(stakedAmount, 8);
    
    logger.info(`当前质押余额: ${stakedFormatted} FPT`);
    
    if (stakedAmount < amountWei) {
      logger.error(`质押余额不足。当前质押: ${stakedFormatted} FPT，需要: ${amount} FPT`);
      return false;
    }
    
    // 执行取消质押
    logger.step(2, '执行取消质押操作');
    logger.info('等待取消质押交易确认...');
    const unstakeTx = await contracts.staking.unstake(fptTokenAddress, amountWei);
    const receipt = await unstakeTx.wait();
    
    logger.transaction('FPT代币取消质押', unstakeTx.hash, {
      tokenAddress: fptTokenAddress,
      amount: amount,
      gasUsed: receipt.gasUsed.toString()
    });
    
    logger.gas('取消质押', receipt.gasUsed.toString());
    logger.success(`取消质押成功！已取消质押 ${amount} FPT`);
    
    return true;
  } catch (error) {
    logger.error('取消质押失败', error);
    return false;
  }
}

/**
 * 检查取消质押后状态
 */
async function checkUnstakingStatus(contracts, logger) {
  logger.title('取消质押后状态');
  
  try {
    const [signer] = await ethers.getSigners();
    
    // 检查余额
    const fptBalance = await contracts.fptToken.balanceOf(signer.address);
    const fptDecimals = await contracts.fptToken.decimals();
    const balanceFormatted = ethers.formatUnits(fptBalance, fptDecimals);
    
    // 检查剩余质押数量
    const fptTokenAddress = await contracts.fptToken.getAddress();
    const userStaked = await contracts.staking.getUserStakedAmount(signer.address, fptTokenAddress);
    const stakedFormatted = ethers.formatUnits(userStaked, 8);
    
    // 使用表格显示状态
    const statusData = [
      ['项目', '数量', '单位'],
      ['账户余额', balanceFormatted, 'FPT'],
      ['剩余质押', stakedFormatted, 'FPT'],
      ['总持有', (parseFloat(balanceFormatted) + parseFloat(stakedFormatted)).toFixed(8), 'FPT']
    ];
    
    logger.table(statusData[0], statusData.slice(1), '账户状态');
    
    logger.account(signer.address, `${balanceFormatted} FPT`);
    logger.status('质押状态', '更多质押', `${stakedFormatted} FPT`);
    
  } catch (error) {
    logger.error('获取状态失败', error);
  }
}

async function main() {
  const logger = createLogger('unstake');
  
  logger.title('FPT代币取消质押');
  
  // 获取取消质押数量参数
  const amount = process.env.UNSTAKE_AMOUNT || process.argv[2];
  
  if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
    logger.error('请提供有效的取消质押数量');
    logger.info('用法示例:');
    logger.info('  UNSTAKE_AMOUNT=50 npm run unstake');
    logger.info('  npx hardhat run scripts/commands/unstake.js 50');
    logger.logScriptEnd(false);
    return;
  }
  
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
    
    // 执行取消质押
    const success = await unstakeTokens(contracts, parseFloat(amount), logger);
    
    if (success) {
      // 显示取消质押后状态
      await checkUnstakingStatus(contracts, logger);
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
  const logger = createLogger('unstake');
  logger.error('脚本执行失败', error);
  logger.logScriptEnd(false);
  process.exit(1);
});