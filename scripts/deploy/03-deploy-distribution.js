const { ethers } = require("hardhat");
const fs = require('fs');
const { createLogger } = require('../utils/logger');

/**
 * 部署代币分发合约
 * 需要先部署代币合约
 */
async function main(tokenAddresses = null) {
    const logger = createLogger('deploy-distribution');
    logger.logScriptStart("部署代币分发合约");
    
    const [deployer] = await ethers.getSigners();
    const deployerAddress = await deployer.getAddress();
    const balance = await deployer.provider.getBalance(deployerAddress);
    
    logger.account(deployerAddress, `${ethers.formatEther(balance)} ETH`);

    let fptTokenAddress, tokenBAddress;

    if (!tokenAddresses) {
        try {
            const tokenDeployment = JSON.parse(
                fs.readFileSync(`deployments/02-tokens-${hre.network.name}.json`, 'utf8')
            );
            fptTokenAddress = tokenDeployment.contracts.FPTToken.address;
            tokenBAddress = tokenDeployment.contracts.TokenB.address;
            
            const tokenData = [
                ['代币', '地址'],
                ['FPTToken', fptTokenAddress],
                ['TokenB', tokenBAddress]
            ];
            
            logger.table(tokenData[0], tokenData.slice(1), '从部署记录中读取的代币地址');
        } catch (error) {
            logger.error("无法读取代币部署记录，请先部署代币合约或提供代币地址。", error);
            logger.logScriptEnd(false);
            process.exit(1);
        }
    } else {
        fptTokenAddress = tokenAddresses.fptToken;
        tokenBAddress = tokenAddresses.tokenB;
    }

    const deployedContracts = {};

    try {
        const recipientAddress = await deployer.getAddress();
        const startTime = Math.floor(Date.now() / 1000) + 3600;
        
        const deployParams = [
            ['参数', '值'],
            ['接收地址', recipientAddress],
            ['代币地址', fptTokenAddress],
            ['开始时间', new Date(startTime * 1000).toLocaleString()]
        ];
        
        logger.table(deployParams[0], deployParams.slice(1), '部署参数');

        logger.step(1, '正在部署TokenDistributor');
        const TokenDistributor = await ethers.getContractFactory("TokenDistributor");
        const distributor = await TokenDistributor.deploy(
            recipientAddress,
            fptTokenAddress,
            startTime
        );
        await distributor.waitForDeployment();
        
        const distributorAddress = await distributor.getAddress();
        const deployTx = distributor.deploymentTransaction();
        
        logger.deployment('TokenDistributor', distributorAddress, deployTx?.hash, {
            recipientAddress,
            fptTokenAddress,
            startTime,
            gasUsed: deployTx ? (await deployTx.wait())?.gasUsed?.toString() : '未知'
        });

        const deployedRecipient = await distributor.recipientAddress();
        const deployedToken = await distributor.tokenAddress();
        const deployedStartTime = await distributor.startTime();
        const ratesLength = await distributor.getAllocationRatesLength();
        
        logger.title("验证部署参数");
        const verificationData = [
            ["参数", "值"],
            ["接收地址", deployedRecipient],
            ["代币地址", deployedToken],
            ["开始时间", new Date(Number(deployedStartTime) * 1000).toLocaleString()],
            ["分配率数量", ratesLength.toString()]
        ];
        logger.table(verificationData[0], verificationData.slice(1));

        logger.info("分配率预览:");
        const ratesPreview = [['周期', 'FPT/天']];
        for (let i = 0; i < Math.min(5, Number(ratesLength)); i++) {
            const rate = await distributor.getAllocationRate(i);
            ratesPreview.push([`周期 ${i + 1}`, ethers.formatUnits(rate, 8)]);
        }
        logger.table(ratesPreview[0], ratesPreview.slice(1));

        deployedContracts.TokenDistributor = {
            address: distributorAddress,
            txHash: distributor.deploymentTransaction().hash,
            recipientAddress: deployedRecipient,
            tokenAddress: deployedToken,
            startTime: deployedStartTime.toString(),
            allocationRatesCount: ratesLength.toString()
        };

        logger.success("代币分发合约部署成功！");
        
        if (!fs.existsSync('deployments')) {
            fs.mkdirSync('deployments');
        }

        const deploymentRecord = {
            network: hre.network.name,
            deployer: deployerAddress,
            timestamp: new Date().toISOString(),
            gasUsed: {
                TokenDistributor: (await distributor.deploymentTransaction().wait()).gasUsed.toString()
            },
            contracts: deployedContracts
        };

        fs.writeFileSync(
            `deployments/03-distribution-${hre.network.name}.json`,
            JSON.stringify(deploymentRecord, null, 2)
        );

        logger.info(`部署记录已保存到: deployments/03-distribution-${hre.network.name}.json`);

        logger.warn("重要提醒:", [
            "请向分发合约转入足够的FPT代币用于分发。",
            "分发将在设定的开始时间后开始。",
            "需要定期调用distributeTokens()函数执行分发。",
            "建议设置自动化脚本定期执行分发。"
        ]);

        logger.title("部署摘要");
        logger.info(`TokenDistributor: ${distributorAddress}`);
        
        logger.logScriptEnd(true);

        return {
            distributor: distributorAddress
        };

    } catch (error) {
        logger.error("代币分发合约部署失败:", error);
        logger.logScriptEnd(false);
        process.exit(1);
    }
}

if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error(error);
            process.exit(1);
        });
}

module.exports = main;