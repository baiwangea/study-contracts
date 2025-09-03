const { ethers } = require("hardhat");
const fs = require('fs');
const { createLogger } = require('../utils/logger');

/**
 * 部署代币合约
 * 包括FPTToken和TokenB
 */
async function main() {
    const logger = createLogger('deploy-tokens');
    logger.logScriptStart("部署代币合约");
    
    const [deployer] = await ethers.getSigners();
    const deployerAddress = await deployer.getAddress();
    const balance = await deployer.provider.getBalance(deployerAddress);
    
    logger.account(deployerAddress, `${ethers.formatEther(balance)} ETH`);

    const deployedContracts = {};

    try {
        // 1. 部署FPTToken
        logger.info("正在部署FPTToken...");
        const FPTToken = await ethers.getContractFactory("FPTToken");
        const fptToken = await FPTToken.deploy();
        await fptToken.waitForDeployment();
        
        const fptTokenAddress = await fptToken.getAddress();
        logger.deployment("FPTToken", fptTokenAddress, fptToken.deploymentTransaction().hash);
        
        const fptName = await fptToken.name();
        const fptSymbol = await fptToken.symbol();
        const fptDecimals = await fptToken.decimals();
        const fptTotalSupply = await fptToken.totalSupply();
        
        const fptInfo = [
            ["项目", "值"],
            ["代币名称", fptName],
            ["代币符号", fptSymbol],
            ["小数位数", fptDecimals.toString()],
            ["总供应量", ethers.formatUnits(fptTotalSupply, fptDecimals)]
        ];
        logger.table(fptInfo[0], fptInfo.slice(1), "FPTToken 信息");

        deployedContracts.FPTToken = {
            address: fptTokenAddress,
            txHash: fptToken.deploymentTransaction().hash,
            name: fptName,
            symbol: fptSymbol,
            decimals: fptDecimals.toString(),
            totalSupply: fptTotalSupply.toString()
        };

        // 2. 部署TokenB
        logger.info("正在部署TokenB...");
        const TokenB = await ethers.getContractFactory("TokenB");
        const tokenB = await TokenB.deploy();
        await tokenB.waitForDeployment();
        
        const tokenBAddress = await tokenB.getAddress();
        logger.deployment("TokenB", tokenBAddress, tokenB.deploymentTransaction().hash);
        
        const tbName = await tokenB.name();
        const tbSymbol = await tokenB.symbol();
        const tbDecimals = await tokenB.decimals();
        const tbTotalSupply = await tokenB.totalSupply();
        
        const tbInfo = [
            ["项目", "值"],
            ["代币名称", tbName],
            ["代币符号", tbSymbol],
            ["小数位数", tbDecimals.toString()],
            ["总供应量", ethers.formatUnits(tbTotalSupply, tbDecimals)]
        ];
        logger.table(tbInfo[0], tbInfo.slice(1), "TokenB 信息");

        deployedContracts.TokenB = {
            address: tokenBAddress,
            txHash: tokenB.deploymentTransaction().hash,
            name: tbName,
            symbol: tbSymbol,
            decimals: tbDecimals.toString(),
            totalSupply: tbTotalSupply.toString()
        };

        logger.success("代币合约部署成功！");
        
        if (!fs.existsSync('deployments')) {
            fs.mkdirSync('deployments');
        }

        const deploymentRecord = {
            network: hre.network.name,
            deployer: deployerAddress,
            timestamp: new Date().toISOString(),
            gasUsed: {
                FPTToken: (await fptToken.deploymentTransaction().wait()).gasUsed.toString(),
                TokenB: (await tokenB.deploymentTransaction().wait()).gasUsed.toString()
            },
            contracts: deployedContracts
        };

        fs.writeFileSync(
            `deployments/02-tokens-${hre.network.name}.json`,
            JSON.stringify(deploymentRecord, null, 2)
        );

        logger.info(`部署记录已保存到: deployments/02-tokens-${hre.network.name}.json`);

        logger.title("部署摘要");
        const summaryTable = [
            ["合约", "地址"],
            ["FPTToken", fptTokenAddress],
            ["TokenB", tokenBAddress]
        ];
        logger.table(summaryTable[0], summaryTable.slice(1));
        
        logger.logScriptEnd(true);

        return {
            fptToken: fptTokenAddress,
            tokenB: tokenBAddress
        };

    } catch (error) {
        logger.error("代币合约部署失败:", error);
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