const { ethers } = require("hardhat");
const { createLogger } = require('./utils/logger');

async function main() {
  const logger = createLogger('test-deploy');
  
  logger.title('测试部署脚本');
  
  const [deployer] = await ethers.getSigners();
  const balance = await deployer.provider.getBalance(deployer.address);
  logger.account(deployer.address, `${ethers.formatEther(balance)} ETH`);
  
  try {
    // 部署FPTToken
    logger.step(1, '部署FPTToken');
    const FPTToken = await ethers.getContractFactory("FPTToken");
    const fptToken = await FPTToken.deploy();
    await fptToken.waitForDeployment();
    
    const fptAddress = await fptToken.getAddress();
    const fptTx = fptToken.deploymentTransaction();
    logger.deployment('FPTToken', fptAddress, fptTx?.hash, {
      gasUsed: fptTx ? (await fptTx.wait())?.gasUsed?.toString() : 'unknown'
    });
    
    // 部署TokenB
    logger.step(2, '部署TokenB');
    const TokenB = await ethers.getContractFactory("TokenB");
    const tokenB = await TokenB.deploy();
    await tokenB.waitForDeployment();
    
    const tokenBAddress = await tokenB.getAddress();
    const tokenBTx = tokenB.deploymentTransaction();
    logger.deployment('TokenB', tokenBAddress, tokenBTx?.hash, {
      gasUsed: tokenBTx ? (await tokenBTx.wait())?.gasUsed?.toString() : 'unknown'
    });
    
    // 部署StakingContract
    logger.step(3, '部署StakingContract');
    const StakingContract = await ethers.getContractFactory("StakingContract");
    const staking = await StakingContract.deploy(tokenBAddress, deployer.address);
    await staking.waitForDeployment();
    
    const stakingAddress = await staking.getAddress();
    const stakingTx = staking.deploymentTransaction();
    logger.deployment('StakingContract', stakingAddress, stakingTx?.hash, {
      gasUsed: stakingTx ? (await stakingTx.wait())?.gasUsed?.toString() : 'unknown',
      constructorArgs: [tokenBAddress, deployer.address]
    });
    
    logger.success('测试部署完成!');
    
    // 显示部署结果表格
    const deploymentData = [
      ['合约名称', '地址', '状态'],
      ['FPTToken', fptAddress, '✅ 成功'],
      ['TokenB', tokenBAddress, '✅ 成功'],
      ['StakingContract', stakingAddress, '✅ 成功']
    ];
    
    logger.table(deploymentData[0], deploymentData.slice(1), '部署结果');
    logger.logScriptEnd(true);
    
  } catch (error) {
    logger.error('部署失败', error);
    logger.logScriptEnd(false);
    process.exit(1);
  }
}

main().catch((error) => {
  const logger = createLogger('test-deploy');
  logger.error('脚本执行失败', error);
  logger.logScriptEnd(false);
  process.exit(1);
});