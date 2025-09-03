const { ethers } = require("hardhat");
const fs = require('fs');
const { createLogger } = require('../utils/logger');

// 导入各个部署脚本
const deployTokens = require('./02-deploy-tokens');
const deployDistribution = require('./03-deploy-distribution');
const deployStaking = require('./04-deploy-staking');
const deployPayment = require('./05-deploy-payment');

/**
 * 一键部署所有合约
 * 按照正确的依赖顺序部署所有合约
 */
async function main() {
    const logger = createLogger('deploy-all');
    
    logger.title('一键部署所有合约');
    
    const [deployer] = await ethers.getSigners();
    const deployerAddress = await deployer.getAddress();
    const balance = await deployer.provider.getBalance(deployerAddress);
    
    logger.account(deployerAddress, `${ethers.formatEther(balance)} ETH`);
    logger.network(hre.network.name, hre.network.config.chainId);

    const deploymentSummary = {
        network: hre.network.name,
        deployer: deployerAddress,
        timestamp: new Date().toISOString(),
        contracts: {}
    };

    try {
        // 第1步: 部署代币合约
        logger.step(1, '部署代币合约');
        const tokenAddresses = await deployTokens();
        deploymentSummary.contracts.tokens = tokenAddresses;
        logger.success('代币合约部署完成');

        // 等待一段时间确保交易确认
        logger.info('等待交易确认...');
        await new Promise(resolve => setTimeout(resolve, 5000));

        // 第2步: 部署代币分发合约
        logger.step(2, '部署代币分发合约');
        const distributionAddresses = await deployDistribution(tokenAddresses);
        deploymentSummary.contracts.distribution = distributionAddresses;
        logger.success('代币分发合约部署完成');

        await new Promise(resolve => setTimeout(resolve, 5000));

        // 第3步: 部署质押合约
        logger.step(3, '部署质押合约');
        const stakingAddresses = await deployStaking(tokenAddresses);
        deploymentSummary.contracts.staking = stakingAddresses;
        logger.success('质押合约部署完成');

        await new Promise(resolve => setTimeout(resolve, 5000));

        // 第4步: 部署支付收币合约
        logger.step(4, '部署支付收币合约');
        const paymentAddresses = await deployPayment(tokenAddresses);
        deploymentSummary.contracts.payment = paymentAddresses;
        logger.success('支付收币合约部署完成');

        // 创建部署目录（如果不存在）
        if (!fs.existsSync('deployments')) {
            fs.mkdirSync('deployments');
        }

        // 保存完整的部署摘要
        const deploymentFile = `deployments/complete-deployment-${hre.network.name}.json`;
        fs.writeFileSync(deploymentFile, JSON.stringify(deploymentSummary, null, 2));
        
        logger.success('所有合约部署完成!');
        
        // 使用表格显示部署摘要
        const deploymentData = [
            ['合约类型', '合约名称', '地址'],
            ['代币', 'FPTToken', tokenAddresses.fptToken],
            ['代币', 'TokenB', tokenAddresses.tokenB],
            ['功能', 'TokenDistributor', distributionAddresses.distributor],
            ['功能', 'StakingContract', stakingAddresses.staking],
            ['功能', 'ReceiveCoins', paymentAddresses.receiveCoins]
        ];
        
        logger.table(deploymentData[0], deploymentData.slice(1), '完整部署摘要');

        // 输出后续操作建议
        logger.title('后续操作建议');
        logger.info('1. 向TokenDistributor转入FPT代币用于分发');
        logger.info('2. 向StakingContract转入TokenB用于奖励');
        logger.info('3. 设置定时任务定期调用distributeTokens()');
        logger.info('4. 配置后端服务生成签名');
        logger.info('5. 在区块链浏览器上验证合约');
        logger.info('6. 进行充分的功能测试');

        // 输出验证命令
        if (hre.network.name !== 'hardhat' && hre.network.name !== 'localhost') {
            logger.title('合约验证命令');
            logger.info(`npx hardhat verify --network ${hre.network.name} ${tokenAddresses.fptToken}`);
            logger.info(`npx hardhat verify --network ${hre.network.name} ${tokenAddresses.tokenB}`);
            logger.info(`npx hardhat verify --network ${hre.network.name} ${distributionAddresses.distributor} "RECIPIENT_ADDRESS" "${tokenAddresses.fptToken}" START_TIME`);
            logger.info(`npx hardhat verify --network ${hre.network.name} ${stakingAddresses.staking} "${tokenAddresses.tokenB}" "SIGNER_ADDRESS"`);
            logger.info(`npx hardhat verify --network ${hre.network.name} ${paymentAddresses.receiveCoins} "SIGNER_ADDRESS" "BLACKHOLE_ADDRESS" "${tokenAddresses.fptToken}"`);
        }

        logger.info(`完整部署记录已保存到: ${deploymentFile}`);

        logger.logScriptEnd(true);
        return deploymentSummary;

    } catch (error) {
        logger.error('部署过程中发生错误', error);
        
        // 保存失败的部署记录
        deploymentSummary.error = error.message;
        deploymentSummary.status = 'failed';
        
        const failedFile = `deployments/failed-deployment-${hre.network.name}-${Date.now()}.json`;
        fs.writeFileSync(failedFile, JSON.stringify(deploymentSummary, null, 2));
        
        logger.info(`失败记录已保存到: ${failedFile}`);
        logger.logScriptEnd(false);
        process.exit(1);
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            const logger = createLogger('deploy-all');
            logger.error('脚本执行失败', error);
            logger.logScriptEnd(false);
            process.exit(1);
        });
}

module.exports = main;