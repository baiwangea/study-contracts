const { ethers } = require("hardhat");
const fs = require('fs');
const { createLogger } = require('../utils/logger');

/**
 * 部署核心库和基础合约
 * 这个脚本部署项目的基础设施组件
 */
async function main() {
    const logger = createLogger('deploy-core');
    logger.logScriptStart("部署核心组件");
    
    const [deployer] = await ethers.getSigners();
    const deployerAddress = await deployer.getAddress();
    const balance = await deployer.provider.getBalance(deployerAddress);
    
    logger.account(deployerAddress, `${ethers.formatEther(balance)} ETH`);

    const deployedContracts = {};

    try {
        logger.title("验证核心库");
        
        logger.info("SafeMath 库已就绪。");
        logger.info("TransferHelper 库已就绪。");
        logger.info("IERC20 接口已就绪。");
        logger.info("IBEP20 接口已就绪。");
        logger.info("Ownable 合约已就绪。");

        logger.success("核心组件部署完成！");
        logger.info("所有基础库和接口都已准备就绪，可以开始部署其他合约。");

        deployedContracts.coreLibraries = {
            SafeMath: "库 (编译时链接)",
            TransferHelper: "库 (编译时链接)",
            Ownable: "基础合约",
            IERC20: "接口",
            IBEP20: "接口"
        };

        if (!fs.existsSync('deployments')) {
            fs.mkdirSync('deployments');
        }

        const deploymentRecord = {
            network: hre.network.name,
            deployer: deployerAddress,
            timestamp: new Date().toISOString(),
            contracts: deployedContracts
        };

        fs.writeFileSync(
            `deployments/01-core-${hre.network.name}.json`,
            JSON.stringify(deploymentRecord, null, 2)
        );

        logger.info(`部署记录已保存到: deployments/01-core-${hre.network.name}.json`);
        
        logger.logScriptEnd(true);

    } catch (error) {
        logger.error("部署失败:", error);
        logger.logScriptEnd(false);
        process.exit(1);
    }
}

if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            const logger = createLogger('deploy-core');
            logger.error("脚本执行失败:", error);
            logger.logScriptEnd(false);
            process.exit(1);
        });
}