const { ethers } = require("hardhat");
const fs = require('fs');
const { createLogger } = require('../utils/logger');

/**
 * 部署质押合约
 * 需要TokenB地址和签名者地址
 */
async function main(tokenAddresses = null, signerAddress = null) {
    const logger = createLogger('deploy-staking');
    logger.logScriptStart("部署质押合约");
    
    const [deployer] = await ethers.getSigners();
    const deployerAddress = await deployer.getAddress();
    const balance = await deployer.provider.getBalance(deployerAddress);
    
    logger.account(deployerAddress, `${ethers.formatEther(balance)} ETH`);

    let tokenBAddress;

    if (!tokenAddresses) {
        try {
            const tokenDeployment = JSON.parse(
                fs.readFileSync(`deployments/02-tokens-${hre.network.name}.json`, 'utf8')
            );
            tokenBAddress = tokenDeployment.contracts.TokenB.address;
            logger.info(`从部署记录中读取TokenB地址: ${tokenBAddress}`);
        } catch (error) {
            logger.error("无法读取代币部署记录，请先部署代币合约或提供TokenB地址。", error);
            logger.logScriptEnd(false);
            process.exit(1);
        }
    } else {
        tokenBAddress = tokenAddresses.tokenB;
    }

    if (!signerAddress) {
        signerAddress = deployerAddress;
        logger.warn(`使用部署者地址作为签名者 (仅用于测试): ${signerAddress}`);
    }

    const deployedContracts = {};

    try {
        logger.title("部署参数");
        const paramsTable = [
            ["参数", "地址"],
            ["TokenB 地址", tokenBAddress],
            ["签名者地址", signerAddress]
        ];
        logger.table(paramsTable[0], paramsTable.slice(1));

        logger.info("正在部署StakingContract...");
        const StakingContract = await ethers.getContractFactory("StakingContract");
        const staking = await StakingContract.deploy(
            tokenBAddress,
            signerAddress
        );
        await staking.waitForDeployment();
        
        const stakingAddress = await staking.getAddress();
        logger.deployment("StakingContract", stakingAddress, staking.deploymentTransaction().hash);

        const deployedTokenB = await staking.tokenB();
        const deployedSigner = await staking.signer();
        const owner = await staking.owner();
        
        logger.title("验证部署参数");
        const verificationTable = [
            ["参数", "地址"],
            ["TokenB 地址", deployedTokenB],
            ["签名者地址", deployedSigner],
            ["合约所有者", owner]
        ];
        logger.table(verificationTable[0], verificationTable.slice(1));

        deployedContracts.StakingContract = {
            address: stakingAddress,
            txHash: staking.deploymentTransaction().hash,
            tokenBAddress: deployedTokenB,
            signerAddress: deployedSigner,
            owner: owner
        };

        logger.success("质押合约部署成功！");
        
        if (!fs.existsSync('deployments')) {
            fs.mkdirSync('deployments');
        }

        const deploymentRecord = {
            network: hre.network.name,
            deployer: deployerAddress,
            timestamp: new Date().toISOString(),
            gasUsed: {
                StakingContract: (await staking.deploymentTransaction().wait()).gasUsed.toString()
            },
            contracts: deployedContracts
        };

        fs.writeFileSync(
            `deployments/04-staking-${hre.network.name}.json`,
            JSON.stringify(deploymentRecord, null, 2)
        );

        logger.info(`部署记录已保存到: deployments/04-staking-${hre.network.name}.json`);

        const TokenB = await ethers.getContractAt("TokenB", tokenBAddress);
        const stakingBalance = await TokenB.balanceOf(stakingAddress);
        const deployerBalance = await TokenB.balanceOf(deployerAddress);
        
        logger.title("TokenB 余额检查");
        const balanceTable = [
            ["账户", "余额 (TB)"],
            ["质押合约", ethers.formatEther(stakingBalance)],
            ["部署者", ethers.formatEther(deployerBalance)]
        ];
        logger.table(balanceTable[0], balanceTable.slice(1));

        logger.warn("重要提醒:", [
            "请向质押合约转入足够的TokenB用于奖励分发。",
            "确保签名者私钥安全，用于生成奖励签名。",
            "用户质押前需要先授权质押合约使用其代币。",
            "建议设置后端服务来计算和签名奖励。",
            "可以通过updateSigner()更新签名者地址。"
        ]);

        logger.info("使用示例:", [
            "// 转移TokenB到质押合约用于奖励",
            `await tokenB.transfer("${stakingAddress}", ethers.parseEther("1000000"));`,
            "// 用户质押代币",
            `await stakingContract.stake(tokenAddress, amount);`,
            "// 用户收割奖励 (需要后端签名)",
            `await stakingContract.harvest(amount, nonce, signature);`
        ]);

        logger.title("部署摘要");
        logger.info(`StakingContract: ${stakingAddress}`);
        
        logger.logScriptEnd(true);

        return {
            staking: stakingAddress
        };

    } catch (error) {
        logger.error("质押合约部署失败:", error);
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