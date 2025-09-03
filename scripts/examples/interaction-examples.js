/**
 * 智能合约交互示例
 * 展示如何使用新架构的合约进行各种操作
 */

const { ethers } = require("hardhat");
const { 
  checkBalances, 
  getStakingInfo, 
  stakeTokens, 
  executeDistribution 
} = require('../interact');
const { 
  generateHarvestSignature, 
  generateDepositSignature 
} = require('../signature-helper');
const { createLogger } = require('../utils/logger');

const logger = createLogger('interaction-examples');

/**
 * 完整的质押流程示例
 */
async function stakingExample() {
  logger.title('质押流程示例');
  
  try {
    const { contracts } = await getContracts('localhost');
    const [signer] = await ethers.getSigners();
    
    logger.step(1, '检查初始余额');
    await checkBalances(contracts);
    
    logger.step(2, '执行质押');
    const stakeAmount = '100'; // 100 FPT
    await stakeTokens(contracts, stakeAmount);
    
    logger.step(3, '检查质押后状态');
    await getStakingInfo(contracts);
    
    logger.step(4, '生成奖励签名 (模拟后端操作)');
    const rewardAmount = ethers.parseUnits('10', 18); // 10 TokenB
    const nonce = 1;
    const chainId = 31337; // localhost
    
    const harvestSig = generateHarvestSignature(
      signer.address,
      rewardAmount.toString(),
      nonce,
      chainId,
      logger
    );
    
    if (harvestSig) {
      logger.info('您可以使用此签名领取奖励:', `await staking.harvest("${rewardAmount}", ${nonce}, "${harvestSig.signature}");`);
    }
    
  } catch (error) {
    logger.error('质押示例失败:', error.message);
  }
}

/**
 * 代币分发流程示例
 */
async function distributionExample() {
  logger.title('代币分发流程示例');
  
  try {
    const { contracts } = await getContracts('localhost');
    
    logger.step(1, '检查分发状态');
    await getDistributionInfo(contracts);
    
    logger.step(2, '执行分发');
    await executeDistribution(contracts);
    
    logger.step(3, '检查分发后状态');
    await getDistributionInfo(contracts);
    
  } catch (error) {
    logger.error('分发示例失败:', error.message);
  }
}

/**
 * 支付合约交互示例
 */
async function paymentExample() {
  logger.title('支付合约交互示例');
  
  try {
    const { contracts, addresses } = await getContracts('localhost');
    const [signer] = await ethers.getSigners();
    
    logger.step(1, '生成存款签名');
    const depositAmount = ethers.parseUnits('50', 8); // 50 FPT
    const deadline = Math.floor(Date.now() / 1000) + 3600; // 1小时后过期
    const userNonce = 0; // 实际应该从合约查询
    const chainId = 31337;
    
    const depositSig = generateDepositSignature(
      signer.address,
      addresses.receiveCoins,
      'depositSingle',
      addresses.fptToken,
      depositAmount.toString(),
      deadline,
      userNonce,
      chainId,
      logger
    );
    
    if (depositSig) {
      logger.info('您可以使用此签名进行存款:', [
        'await receiveCoins.depositSingle(',
        `  "${depositAmount}",`,
        `  ${deadline},`,
        `  ${depositSig.v},`,
        `  "${depositSig.r}",`,
        `  "${depositSig.s}"`,
        ');'
      ]);
    }
    
  } catch (error) {
    logger.error('支付示例失败:', error.message);
  }
}

/**
 * 批量操作示例
 */
async function batchOperationExample() {
  logger.title('批量操作示例');
  
  try {
    const { contracts } = await getContracts('localhost');
    const [signer] = await ethers.getSigners();
    
    logger.step(1, '批量质押示例');
    const tokens = [await contracts.fptToken.getAddress()];
    const amounts = [ethers.parseUnits('50', 8)];
    
    const allowance = await contracts.fptToken.allowance(signer.address, await contracts.staking.getAddress());
    if (allowance < amounts[0]) {
      logger.info('正在授权代币...');
      const approveTx = await contracts.fptToken.approve(await contracts.staking.getAddress(), amounts[0]);
      await approveTx.wait();
      logger.success('授权成功');
    }
    
    logger.info('正在执行批量质押...');
    const batchStakeTx = await contracts.staking.batchStake(tokens, amounts);
    await batchStakeTx.wait();
    logger.success('批量质押成功');
    
    logger.step(2, '检查结果');
    await getStakingInfo(contracts);
    
  } catch (error) {
    logger.error('批量操作示例失败:', error.message);
  }
}

/**
 * 管理员操作示例
 */
async function adminOperationExample() {
  logger.title('管理员操作示例');
  
  try {
    const { contracts } = await getContracts('localhost');
    const [signer] = await ethers.getSigners();
    
    logger.step(1, '检查合约所有权');
    const stakingOwner = await contracts.staking.owner();
    const distributorOwner = await contracts.distributor.owner();
    const fptOwner = await contracts.fptToken.owner();
    
    logger.info(`质押合约所有者: ${stakingOwner}`);
    logger.info(`分发合约所有者: ${distributorOwner}`);
    logger.info(`FPT代币所有者: ${fptOwner}`);
    logger.account(signer.address, '当前账户');
    
    if (stakingOwner.toLowerCase() === signer.address.toLowerCase()) {
      logger.info('正在执行管理员操作:');
      logger.info(`当前签名者: ${await contracts.staking.signer()}`);
      logger.info('您可以使用 updateSigner() 更新签名者地址。');
      logger.info('您可以使用 updateTokenB() 更新奖励代币地址。');
    } else {
      logger.warn('当前账户不是合约所有者，无法执行管理员操作。');
    }
    
  } catch (error) {
    logger.error('管理员操作示例失败:', error.message);
  }
}

/**
 * 显示帮助信息
 */
function showHelp() {
  logger.title('交互示例脚本使用说明');
  logger.info('该脚本展示了如何与新架构的智能合约进行交互。');
  
  const helpTable = [
      ["命令", "描述"],
      ["staking", "质押流程示例"],
      ["distribution", "分发流程示例"],
      ["payment", "支付流程示例"],
      ["batch", "批量操作示例"],
      ["admin", "管理员操作示例"],
      ["all", "运行所有示例"]
  ];
  
  logger.table(helpTable[0], helpTable.slice(1), "可用示例");
  logger.warn('注意: 请确保已部署合约并在正确的网络上运行。');
}

/**
 * 加载合约实例 (复制自interact.js)
 */
async function getContracts(network = 'localhost') {
  const fs = require('fs');
  
  const deploymentFile = `deployments/complete-deployment-${network}.json`;
  if (!fs.existsSync(deploymentFile)) {
    throw new Error(`未找到${network}网络的合约部署记录`);
  }
  
  const deployment = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
  const addresses = {
    fptToken: deployment.contracts.tokens.fptToken,
    tokenB: deployment.contracts.tokens.tokenB,
    distributor: deployment.contracts.distribution.distributor,
    staking: deployment.contracts.staking.staking,
    receiveCoins: deployment.contracts.payment.receiveCoins
  };

  const contracts = {};
  contracts.fptToken = await ethers.getContractAt("FPTToken", addresses.fptToken);
  contracts.tokenB = await ethers.getContractAt("TokenB", addresses.tokenB);
  contracts.distributor = await ethers.getContractAt("TokenDistributor", addresses.distributor);
  contracts.staking = await ethers.getContractAt("StakingContract", addresses.staking);
  contracts.receiveCoins = await ethers.getContractAt("ReceiveCoins", addresses.receiveCoins);
  
  return { contracts, addresses };
}

/**
 * 主函数
 */
async function main() {
  logger.logScriptStart('智能合约交互示例脚本');
  
  const args = process.argv.slice(2);
  const command = args[0];
  
  if (command === 'help' || command === '--help' || command === '-h' || !command) {
    showHelp();
    logger.logScriptEnd(true);
    return;
  }

  try {
    const network = hre.network.name;
    logger.network(network, hre.network.config.chainId);
    
    switch (command) {
      case 'staking':
        await stakingExample();
        break;
        
      case 'distribution':
        await distributionExample();
        break;
        
      case 'payment':
        await paymentExample();
        break;
        
      case 'batch':
        await batchOperationExample();
        break;
        
      case 'admin':
        await adminOperationExample();
        break;
        
      case 'all':
        await stakingExample();
        await distributionExample();
        await paymentExample();
        await batchOperationExample();
        await adminOperationExample();
        break;
        
      default:
        logger.error(`未知命令: ${command}`);
        showHelp();
        break;
    }
    logger.logScriptEnd(true);
  } catch (error) {
    logger.error('示例执行失败:', error.message);
    if (error.message.includes('未找到')) {
      logger.warn('提示: 请先部署合约。');
      logger.info('运行: npx hardhat run scripts/deploy/deploy-all.js --network localhost');
    }
    logger.logScriptEnd(false);
  }
}

if (require.main === module) {
  main().catch((error) => {
    logger.error('脚本执行失败:', error);
    logger.logScriptEnd(false);
    process.exit(1);
  });
}

module.exports = {
  stakingExample,
  distributionExample,
  paymentExample,
  batchOperationExample,
  adminOperationExample
};