const { ethers } = require("hardhat");
const fs = require('fs');
const { createLogger } = require('../utils/logger');

/**
 * 部署RDC代币合约
 */
async function main() {
    const logger = createLogger('deploy-rdc');
    logger.logScriptStart("部署RDC代币合约");
    
    const [deployer] = await ethers.getSigners();
    const deployerAddress = await deployer.getAddress();
    const balance = await deployer.provider.getBalance(deployerAddress);
    
    logger.account(deployerAddress, `${ethers.formatEther(balance)} ETH`);

    try {
        logger.info("正在部署RDCToken...");
        const RDCToken = await ethers.getContractFactory("RDCToken");
        const rdcToken = await RDCToken.deploy();
        await rdcToken.waitForDeployment();
        
        const rdcAddress = await rdcToken.getAddress();
        logger.deployment("RDCToken", rdcAddress, rdcToken.deploymentTransaction().hash);
        
        const name = await rdcToken.name();
        const symbol = await rdcToken.symbol();
        const decimals = await rdcToken.decimals();
        const totalSupply = await rdcToken.totalSupply();
        const targetSupply = ethers.parseUnits("2100000", 18);
        
        logger.title("验证代币信息");
        const tokenInfoTable = [
            ["项目", "值"],
            ["代币名称", name],
            ["代币符号", symbol],
            ["小数位数", decimals.toString()],
            ["初始供应量", `${ethers.formatUnits(totalSupply, decimals)} ${symbol}`],
            ["通缩目标", `${ethers.formatUnits(targetSupply, decimals)} ${symbol}`]
        ];
        logger.table(tokenInfoTable[0], tokenInfoTable.slice(1));
        
        const feeInfo = await rdcToken.getFeeInfo();
        logger.title("手续费配置");
        const feeInfoTable = [
            ["手续费类型", "费率", "状态"],
            ["买入手续费", `${(Number(feeInfo.currentBuyFee) / 100).toFixed(2)}%`, "激活"],
            ["卖出手续费", `${(Number(feeInfo.currentSellFee) / 100).toFixed(2)}%`, "激活"],
            ["转账手续费", `${(Number(feeInfo.currentTransferFee) / 100).toFixed(2)}%`, "激活"],
            ["手续费状态", feeInfo.feesActive ? "激活" : "已停用", "-"]
        ];
        logger.table(feeInfoTable[0], feeInfoTable.slice(1));
        
        const deflationProgress = await rdcToken.getDeflationProgress();
        logger.title("通缩进度");
        const deflationProgressTable = [
            ["项目", "值"],
            ["当前供应量", `${ethers.formatUnits(deflationProgress.currentSupply, decimals)} ${symbol}`],
            ["目标供应量", `${ethers.formatUnits(deflationProgress.targetSupply, decimals)} ${symbol}`],
            ["进度", `${Number(deflationProgress.progressPercentage)}%`]
        ];
        logger.table(deflationProgressTable[0], deflationProgressTable.slice(1));

        const deploymentRecord = {
            network: hre.network.name,
            deployer: deployerAddress,
            timestamp: new Date().toISOString(),
            contract: {
                name: "RDCToken",
                address: rdcAddress,
                txHash: rdcToken.deploymentTransaction().hash,
                tokenInfo: {
                    name: name,
                    symbol: symbol,
                    decimals: decimals.toString(),
                    initialSupply: totalSupply.toString(),
                    targetSupply: targetSupply.toString()
                },
                feeRates: {
                    buyFee: Number(feeInfo.currentBuyFee).toString(),
                    sellFee: Number(feeInfo.currentSellFee).toString(),
                    transferFee: Number(feeInfo.currentTransferFee).toString()
                }
            }
        };

        if (!fs.existsSync('deployments')) {
            fs.mkdirSync('deployments');
        }

        fs.writeFileSync(
            `deployments/rdc-token-${hre.network.name}.json`,
            JSON.stringify(deploymentRecord, null, 2)
        );

        logger.info(`部署记录已保存到: deployments/rdc-token-${hre.network.name}.json`);

        logger.warn("重要提醒:", [
            "请设置DEX交易对地址: setDEXPair(pairAddress, true)",
            "请设置DEX路由器地址: setDEXRouter(routerAddress, true)",
            "可以设置免手续费地址: setExcludedFromFees(address, true)",
            "手续费会自动销毁到黑洞地址实现通缩。",
            "达到210万供应量后手续费自动停止。",
            "可以通过updateFeeRates调整手续费率(最高32%)。"
        ]);

        logger.info("管理员操作示例:", [
            "// 设置Uniswap V2交易对",
            `await rdcToken.setDEXPair("0x交易对地址", true);`,
            "// 设置Uniswap V2路由器",
            `await rdcToken.setDEXRouter("0x路由器地址", true);`,
            "// 排除地址手续费",
            `await rdcToken.setExcludedFromFees("0x地址", true);`,
            "// 调整手续费率",
            `await rdcToken.updateFeeRates(0, 1000, 0); // 买入0%, 卖出10%, 转账0%`
        ]);

        logger.title("部署摘要");
        const summaryTable = [
            ["合约", "值"],
            ["RDC 代币", rdcAddress],
            ["初始供应量", "21,000,000 RDC"],
            ["通缩目标", "2,100,000 RDC"],
            ["当前手续费", "买入0% | 卖出7% | 转账0%"]
        ];
        logger.table(summaryTable[0], summaryTable.slice(1));
        
        logger.logScriptEnd(true);

        return rdcAddress;

    } catch (error) {
        logger.error("RDC代币部署失败:", error);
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