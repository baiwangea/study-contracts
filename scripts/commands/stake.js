const { ethers } = require("hardhat");
const fs = require('fs');
const { createLogger } = require('../utils/logger');

/**
 * 加载部署的合约地址
 */
function loadDeployedContracts(network = 'localhost') {
  try {
    const deploymentFile = `deployments/complete-deployment-${network}.json`;
    if (fs.existsSync(deploymentFile)) {
      const deployment = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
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
async function getContracts(network = 'localhost') {
  const addresses = loadDeployedContracts(network);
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
    
    return { contracts, addresses };
  } catch (error) {
    throw new Error(`创建合约实例失败: ${error.message}`);
  }
}

/**
 * 质押FPT代币
 */
async function stakeTokens(contracts, amount, logger) {
  logger.title(`质押 ${amount} FPT`);
  
  try {
    const [signer] = await ethers.getSigners();
    const amountWei = ethers.parseUnits(amount.toString(), 8);
    
    // 1. 检查FPT余额
    logger.step(1, '检查FPT余额');
    const balance = await contracts.fptToken.balanceOf(signer.address);
    const balanceFormatted = ethers.formatUnits(balance, 8);
    
    logger.account(signer.address, `${balanceFormatted} FPT`);
    
    if (balance < amountWei) {
      logger.error(`FPT余额不足。当前余额: ${balanceFormatted} FPT，需要: ${amount} FPT`);
      return false;
    }
    
    // 2. 授权质押合约
    logger.step(2, '授权质押合约');
    const stakingAddress = await contracts.staking.getAddress();
    logger.info(`授权地址: ${stakingAddress}`);
    
    const approveTx = await contracts.fptToken.approve(stakingAddress, amountWei);
    logger.info('等待授权交易确认...');
    const approveReceipt = await approveTx.wait();
    
    logger.transaction('FPT代币授权', approveTx.hash, {
      spender: stakingAddress,
      amount: amount,
      gasUsed: approveReceipt.gasUsed.toString()
    });
    
    logger.gas('代币授权', approveReceipt.gasUsed.toString());
    
    // 3. 执行质押
    logger.step(3, '执行质押操作');
    const fptTokenAddress = await contracts.fptToken.getAddress();
    const stakeTx = await contracts.staking.stake(fptTokenAddress, amountWei);
    logger.info('等待质押交易确认...');
    const stakeReceipt = await stakeTx.wait();
    
    logger.transaction('FPT代币质押', stakeTx.hash, {
      tokenAddress: fptTokenAddress,
      amount: amount,
      gasUsed: stakeReceipt.gasUsed.toString()
    });
    
    logger.gas('代币质押', stakeReceipt.gasUsed.toString());
    logger.success(`质押成功！已质押 ${amount} FPT`);
    return true;
    
  } catch (error) {
    logger.error('质押操作失败', error);
    return false;
  }
}

/**
 * 检查质押后状态
 */
async function checkStakingStatus(contracts, logger) {
  logger.title('质押后状态');
  
  try {
    const [signer] = await ethers.getSigners();
    
    // 检查余额
    const fptBalance = await contracts.fptToken.balanceOf(signer.address);
    const fptDecimals = await contracts.fptToken.decimals();
    const balanceFormatted = ethers.formatUnits(fptBalance, fptDecimals);
    
    // 检查质押数量
    const fptTokenAddress = await contracts.fptToken.getAddress();
    const userStaked = await contracts.staking.getUserStakedAmount(signer.address, fptTokenAddress);
    const stakedFormatted = ethers.formatUnits(userStaked, 8);
    
    // 使用表格显示状态
    const statusData = [
      ['项目', '数量', '单位'],
      ['账户余额', balanceFormatted, 'FPT'],
      ['质押数量', stakedFormatted, 'FPT'],
      ['总持有', (parseFloat(balanceFormatted) + parseFloat(stakedFormatted)).toFixed(8), 'FPT']
    ];
    
    logger.table(statusData[0], statusData.slice(1), '账户状态');
    
    logger.account(signer.address, `${balanceFormatted} FPT`);
    logger.status('质押状态', '0 FPT', `${stakedFormatted} FPT`);
    
  } catch (error) {
    logger.error('获取状态失败', error);
  }
}

async function main() {
  const logger = createLogger('stake');
  
  logger.title('FPT代币质押');
  
  // 获取质押数量参数
  const amount = process.env.STAKE_AMOUNT || process.argv[2];
  
  if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
    logger.error('请提供有效的质押数量');
    logger.info('用法示例:');
    logger.info('  STAKE_AMOUNT=100 npm run stake');
    logger.info('  npx hardhat run scripts/commands/stake.js 100');
    logger.logScriptEnd(false);
    return;
  }
  
  try {
    // 获取网络信息
    const network = hre.network.name;
    const chainId = hre.network.config.chainId;
    logger.network(network, chainId);
    
    // 获取合约实例
    const { contracts } = await getContracts(network);
    
    // 获取签名者信息
    const [signer] = await ethers.getSigners();
    const balance = await signer.provider.getBalance(signer.address);
    const ethBalance = ethers.formatEther(balance);
    logger.account(signer.address, `${ethBalance} ETH`);
    
    // 执行质押
    const success = await stakeTokens(contracts, parseFloat(amount), logger);
    
    if (success) {
      // 显示质押后状态
      await checkStakingStatus(contracts, logger);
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
  const logger = createLogger('stake');
  logger.error('脚本执行失败', error);
  logger.logScriptEnd(false);
  process.exit(1);
});