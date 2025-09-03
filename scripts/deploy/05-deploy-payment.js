const { ethers } = require("hardhat");
const fs = require("fs");
const { createLogger } = require("../utils/logger");

/**
 * 部署支付收币合约
 * 需要签名者地址、黑洞地址和默认代币地址
 */
async function main(
  tokenAddresses = null,
  signerAddress = null,
  blackHoleAddress = null
) {
  const logger = createLogger("deploy-payment");
  logger.logScriptStart("部署支付收币合约");

  const [deployer] = await ethers.getSigners();
  const deployerAddress = await deployer.getAddress();
  const balance = await deployer.provider.getBalance(deployerAddress);

  logger.account(deployerAddress, `${ethers.formatEther(balance)} ETH`);

  let fptTokenAddress;

  if (!tokenAddresses) {
    try {
      const tokenDeployment = JSON.parse(
        fs.readFileSync(
          `deployments/02-tokens-${hre.network.name}.json`,
          "utf8"
        )
      );
      fptTokenAddress =
        tokenDeployment.contracts.FPTToken.address;
      logger.info(`从部署记录中读取FPTToken地址: ${fptTokenAddress}`);
    } catch (error) {
      logger.error(
        "无法读取代币部署记录，请先部署代币合约或提供FPTToken地址。"
      );
      process.exit(1);
    }
  } else {
    fptTokenAddress = tokenAddresses.fptToken;
  }

  if (!signerAddress) {
    signerAddress = await deployer.getAddress();
    logger.warn(`使用部署者地址作为签名者 (仅用于测试): ${signerAddress}`);
  }

  if (!blackHoleAddress) {
    blackHoleAddress = "0x000000000000000000000000000000000000dEaD";
    logger.warn(`使用默认黑洞地址: ${blackHoleAddress}`);
  }

  const deployedContracts = {};

  try {
    logger.title("部署参数");
    const paramsTable = [
        ["参数", "地址"],
        ["签名者地址", signerAddress],
        ["黑洞地址", blackHoleAddress],
        ["默认代币地址", fptTokenAddress]
    ];
    logger.table(paramsTable[0], paramsTable.slice(1));

    logger.info("正在部署ReceiveCoins...");
    const ReceiveCoins = await ethers.getContractFactory("ReceiveCoins");
    const receiveCoins = await ReceiveCoins.deploy(
      signerAddress,
      blackHoleAddress,
      fptTokenAddress
    );
    await receiveCoins.waitForDeployment();

    const receiveCoinsAddress = await receiveCoins.getAddress();
    logger.deployment("ReceiveCoins", receiveCoinsAddress, receiveCoins.deploymentTransaction().hash);

    const deployedSignAddress = await receiveCoins.signAddress();
    const deployedBlackHole = await receiveCoins.blackHoleAddress();
    const deployedDefaultToken = await receiveCoins.defaultTokenAddress();
    const owner = await receiveCoins.owner();

    logger.title("验证部署参数");
    const verificationTable = [
        ["参数", "地址"],
        ["签名者地址", deployedSignAddress],
        ["黑洞地址", deployedBlackHole],
        ["默认代币地址", deployedDefaultToken],
        ["合约所有者", owner]
    ];
    logger.table(verificationTable[0], verificationTable.slice(1));

    deployedContracts.ReceiveCoins = {
      address: receiveCoinsAddress,
      txHash: receiveCoins.deploymentTransaction().hash,
      signAddress: deployedSignAddress,
      blackHoleAddress: deployedBlackHole,
      defaultTokenAddress: deployedDefaultToken,
      owner: owner,
    };

    logger.success("支付收币合约部署成功！");

    if (!fs.existsSync("deployments")) {
      fs.mkdirSync("deployments");
    }

    const deploymentRecord = {
      network: hre.network.name,
      deployer: await deployer.getAddress(),
      timestamp: new Date().toISOString(),
      gasUsed: {
        ReceiveCoins: (
          await receiveCoins.deploymentTransaction().wait()
        ).gasUsed.toString(),
      },
      contracts: deployedContracts,
    };

    fs.writeFileSync(
      `deployments/05-payment-${hre.network.name}.json`,
      JSON.stringify(deploymentRecord, null, 2)
    );

    logger.info(
      `部署记录已保存到: deployments/05-payment-${hre.network.name}.json`
    );

    logger.warn("重要提醒:", [
        "确保签名者私钥安全，用于生成存款签名。",
        "黑洞地址应该是一个无法访问的地址。",
        "用户存款前需要先授权收币合约使用其代币。",
        "建议设置后端服务来验证和签名用户操作。",
        "可以通过管理员函数更新配置参数。"
    ]);

    logger.info("使用示例:", [
        "// 用户单笔存款 (需要后端签名)",
        "await receiveCoins.depositSingle(amount, deadline, v, r, s);",
        "// 用户指定代币存款",
        "await receiveCoins.depositToken(tokenAddress, amount, deadline, v, r, s);",
        "// 管理员销毁合约中的代币",
        "await receiveCoins.burn(amount, tokenAddress);"
    ]);

    logger.logScriptEnd(true);

    return {
      receiveCoins: receiveCoinsAddress,
    };
  } catch (error) {
    logger.error("支付收币合约部署失败:", error);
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
