const { ethers } = require("hardhat");
const fs = require("fs");
const { createLogger } = require("../utils/logger");

const logger = createLogger("rdc-manage");

function loadRDCDeployment(network = "localhost") {
  try {
    const deploymentFile = `deployments/rdc-token-${network}.json`;
    if (fs.existsSync(deploymentFile)) {
      const deployment = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
      logger.debug(`RDC 部署记录已加载: ${deploymentFile}`);
      return deployment.contract.address;
    }
  } catch (error) {
    logger.warn(`无法加载网络 ${network} 的RDC部署记录`, error);
  }
  return null;
}

async function getRDCContract(network = "localhost") {
  const address = loadRDCDeployment(network);
  if (!address) {
    throw new Error(`未找到网络 ${network} 的RDC代币部署记录`);
  }

  try {
    const rdcToken = await ethers.getContractAt("RDCToken", address);
    logger.success(`RDC合约已连接: ${address}`);
    return rdcToken;
  } catch (error) {
    throw new Error(`创建RDC合约实例失败: ${error.message}`);
  }
}

async function viewTokenInfo(rdcToken) {
  logger.title("RDC 代币信息");
  try {
    const [signer] = await ethers.getSigners();

    const name = await rdcToken.name();
    const symbol = await rdcToken.symbol();
    const decimals = await rdcToken.decimals();
    const totalSupply = await rdcToken.totalSupply();
    const deflationProgress = await rdcToken.getDeflationProgress();
    const hasReachedTarget = await rdcToken.hasReachedDeflationTarget();
    const feeInfo = await rdcToken.getFeeInfo();
    const totalBurned = await rdcToken.totalBurned();
    const totalFeesCollected = await rdcToken.totalFeesCollected();
    const userBalance = await rdcToken.balanceOf(signer.address);
    const contractAddress = await rdcToken.getAddress();
    const currentSupply = ethers.formatUnits(totalSupply, decimals);
    const targetSupply = ethers.formatUnits(deflationProgress.targetSupply, decimals);
    const burnedAmount = ethers.formatUnits(totalBurned, decimals);
    const feesCollected = ethers.formatUnits(totalFeesCollected, decimals);
    const userBalanceFormatted = ethers.formatUnits(userBalance, decimals);
    
    const basicInfo = [
      ['项目', '值'],
      ['合约地址', contractAddress],
      ['代币名称', `${name} (${symbol})`],
      ['小数位数', decimals.toString()],
      ['当前供应量', `${currentSupply} ${symbol}`],
      ['目标供应量', `${targetSupply} ${symbol}`],
      ['通缩进度', `${Number(deflationProgress.progressPercentage)}%`],
      ['已销毁总量', `${burnedAmount} ${symbol}`],
      ['手续费收集', `${feesCollected} ${symbol}`],
      ['达到目标', hasReachedTarget ? '是' : '否'],
      ['您的余额', `${userBalanceFormatted} ${symbol}`]
    ];
    
    logger.table(basicInfo[0], basicInfo.slice(1), 'RDC 代币基本信息');
    
    const feeConfig = [
      ['手续费类型', '费率', '状态'],
      ['买入手续费', `${(Number(feeInfo.currentBuyFee) / 100).toFixed(2)}%`, '激活'],
      ['卖出手续费', `${(Number(feeInfo.currentSellFee) / 100).toFixed(2)}%`, '激活'],
      ['转账手续费', `${(Number(feeInfo.currentTransferFee) / 100).toFixed(2)}%`, '激活'],
      ['手续费状态', feeInfo.feesActive ? '激活' : '已停用', '-']
    ];
    
    logger.table(feeConfig[0], feeConfig.slice(1), '手续费配置');
  } catch (error) {
    logger.error("获取代币信息失败", error);
  }
}

async function setDEXPair(rdcToken, pairAddress, status) {
  logger.title('设置DEX交易对');
  
  const pairData = [
    ['参数', '值'],
    ['交易对地址', pairAddress],
    ['状态', status ? '启用' : '禁用']
  ];
  
  logger.table(pairData[0], pairData.slice(1), '设置参数');

  try {
    const tx = await rdcToken.setDEXPair(pairAddress, status);
    const receipt = await tx.wait();
    
    logger.transaction('设置DEX交易对', tx.hash, {
      pairAddress,
      status,
      gasUsed: receipt.gasUsed.toString()
    });
    
    logger.success('DEX交易对设置成功');
  } catch (error) {
    logger.error("设置DEX交易对失败", error);
  }
}

async function setDEXRouter(rdcToken, routerAddress, status) {
  logger.title('设置DEX路由器');

  const routerData = [
    ['参数', '值'],
    ['路由器地址', routerAddress],
    ['状态', status ? '启用' : '禁用']
  ];

  logger.table(routerData[0], routerData.slice(1), '设置参数');

  try {
    const tx = await rdcToken.setDEXRouter(routerAddress, status);
    const receipt = await tx.wait();

    logger.transaction('设置DEX路由器', tx.hash, {
      routerAddress,
      status,
      gasUsed: receipt.gasUsed.toString()
    });

    logger.success('DEX路由器设置成功');
  } catch (error) {
    logger.error("设置DEX路由器失败", error);
  }
}

async function setExcludedFromFees(rdcToken, address, status) {
  logger.title('设置免手续费地址');

  const feeData = [
    ['参数', '值'],
    ['地址', address],
    ['状态', status ? '免手续费' : '正常收费']
  ];

  logger.table(feeData[0], feeData.slice(1), '设置参数');

  try {
    const tx = await rdcToken.setExcludedFromFees(address, status);
    const receipt = await tx.wait();

    logger.transaction('设置免手续费地址', tx.hash, {
      address,
      status,
      gasUsed: receipt.gasUsed.toString()
    });

    logger.success('免手续费地址设置成功');
  } catch (error) {
    logger.error("设置免手续费地址失败", error);
  }
}

async function updateFeeRates(rdcToken, buyFee, sellFee, transferFee) {
  logger.title('更新手续费率');

  const feeRates = [
    ['费用类型', '费率'],
    ['买入手续费', `${(Number(buyFee) / 100).toFixed(2)}%`],
    ['卖出手续费', `${(Number(sellFee) / 100).toFixed(2)}%`],
    ['转账手续费', `${(Number(transferFee) / 100).toFixed(2)}%`]
  ];

  logger.table(feeRates[0], feeRates.slice(1), '设置参数');

  try {
    const tx = await rdcToken.updateFeeRates(buyFee, sellFee, transferFee);
    const receipt = await tx.wait();

    logger.transaction('更新手续费率', tx.hash, {
      buyFee,
      sellFee,
      transferFee,
      gasUsed: receipt.gasUsed.toString()
    });

    logger.success('手续费率更新成功');
  } catch (error) {
    logger.error("更新手续费率失败", error);
  }
}

async function burnTokens(rdcToken, amount) {
  logger.title('手动销毁代币');
  logger.info(`销毁数量: ${amount} RDC`);

  try {
    const amountWei = ethers.parseUnits(amount.toString(), 18);
    const tx = await rdcToken.burn(amountWei);
    await tx.wait();
    logger.success(`代币销毁成功！交易哈希: ${tx.hash}`);

    const newTotalSupply = await rdcToken.totalSupply();
    const totalBurned = await rdcToken.totalBurned();
    logger.info(`新的总供应量: ${ethers.formatUnits(newTotalSupply, 18)} RDC`);
    logger.info(`累计销毁量: ${ethers.formatUnits(totalBurned, 18)} RDC`);
  } catch (error) {
    logger.error("销毁代币失败:", error.message);
  }
}

async function previewTransferFee(rdcToken, from, to, amount) {
  logger.title("预览转账手续费");
  logger.info(`发送方: ${from}`);
  logger.info(`接收方: ${to}`);
  logger.info(`转账数量: ${amount} RDC`);

  try {
    const amountWei = ethers.parseUnits(amount.toString(), 18);
    const [feeAmount, transferAmount] = await rdcToken.previewTransferFee(
      from,
      to,
      amountWei
    );

    logger.info(`手续费: ${ethers.formatUnits(feeAmount, 18)} RDC`);
    logger.info(`实际到账: ${ethers.formatUnits(transferAmount, 18)} RDC`);
    logger.info(
      `手续费率: ${ 
        feeAmount > 0
          ? ((Number(feeAmount) * 10000) / Number(amountWei) / 100).toFixed(2) + 
            "%"
          : "0%"
      }`
    );
  } catch (error) {
    logger.error("预览转账手续费失败:", error.message);
  }
}

function showHelp() {
    logger.title("RDC代币管理脚本帮助");
    logger.info("该脚本用于管理RDC代币合约。");
    logger.info("\n用法: npx hardhat run scripts/commands/rdc-manage.js [选项]");
    
    const helpTable = [
        ["操作", "环境变量", "描述"],
        ["查看信息", "(无)", "显示代币信息 (默认)"],
        ["设置交易对", "RDC_ACTION=setPair RDC_ADDRESS=<addr> RDC_STATUS=<bool>", "设置DEX交易对"],
        ["设置路由器", "RDC_ACTION=setRouter RDC_ADDRESS=<addr> RDC_STATUS=<bool>", "设置DEX路由器"],
        ["排除手续费", "RDC_ACTION=excludeFees RDC_ADDRESS=<addr> RDC_STATUS=<bool>", "将地址排除在手续费之外"],
        ["更新手续费", "RDC_ACTION=updateFees RDC_BUY=<num> RDC_SELL=<num> RDC_TRANSFER=<num>", "更新手续费率"],
        ["销毁代币", "RDC_ACTION=burn RDC_AMOUNT=<num>", "销毁指定数量的代币"],
        ["预览手续费", "RDC_ACTION=preview RDC_FROM=<addr> RDC_TO=<addr> RDC_AMOUNT=<num>", "预览转账手续费"]
    ];
    
    logger.table(helpTable[0], helpTable.slice(1), "可用操作");
    logger.warn("管理操作需要合约所有者权限。");
}

async function main() {
  logger.logScriptStart("RDC 代币管理工具");

  const action = process.env.RDC_ACTION;

  if (!action) {
    try {
      const network = hre.network.name;
      logger.info(`当前网络: ${network}`);

      const rdcToken = await getRDCContract(network);
      await viewTokenInfo(rdcToken);

      logger.info("\n提示: 使用环境变量执行管理操作。请参考下方帮助信息。");
      showHelp();
    } catch (error) {
      logger.error("执行失败:", error.message);
      if (error.message.includes("not found")) {
        logger.warn("提示: 请先部署RDC代币。");
        logger.info(
          "运行: npx hardhat run scripts/deploy/deploy-rdc.js --network localhost"
        );
      }
    }
    logger.logScriptEnd(false);
    return;
  }

  try {
    const network = hre.network.name;
    logger.info(`当前网络: ${network}`);

    const rdcToken = await getRDCContract(network);
    const [signer] = await ethers.getSigners();
    logger.info(`当前账户: ${signer.address}`);

    const owner = await rdcToken.owner();
    if (signer.address.toLowerCase() !== owner.toLowerCase()) {
      logger.error("只有合约所有者才能执行管理操作。");
      logger.info(`合约所有者: ${owner}`);
      logger.info(`当前账户: ${signer.address}`);
      logger.logScriptEnd(false);
      return;
    }

    switch (action) {
      case "setPair":
        const pairAddress = process.env.RDC_ADDRESS;
        const pairStatus = process.env.RDC_STATUS === "true";
        if (!pairAddress) {
          logger.error("请提供交易对地址: RDC_ADDRESS=0x...");
          break;
        }
        await setDEXPair(rdcToken, pairAddress, pairStatus);
        break;

      case "setRouter":
        const routerAddress = process.env.RDC_ADDRESS;
        const routerStatus = process.env.RDC_STATUS === "true";
        if (!routerAddress) {
          logger.error("请提供路由器地址: RDC_ADDRESS=0x...");
          break;
        }
        await setDEXRouter(rdcToken, routerAddress, routerStatus);
        break;

      case "excludeFees":
        const excludeAddress = process.env.RDC_ADDRESS;
        const excludeStatus = process.env.RDC_STATUS === "true";
        if (!excludeAddress) {
          logger.error("请提供地址: RDC_ADDRESS=0x...");
          break;
        }
        await setExcludedFromFees(rdcToken, excludeAddress, excludeStatus);
        break;

      case "updateFees":
        const buyFee = parseInt(process.env.RDC_BUY || "0");
        const sellFee = parseInt(process.env.RDC_SELL || "700");
        const transferFee = parseInt(process.env.RDC_TRANSFER || "0");
        await updateFeeRates(rdcToken, buyFee, sellFee, transferFee);
        break;

      case "burn":
        const burnAmount = parseFloat(process.env.RDC_AMOUNT || "0");
        if (burnAmount <= 0) {
          logger.error("请提供有效的销毁数量: RDC_AMOUNT=1000");
          break;
        }
        await burnTokens(rdcToken, burnAmount);
        break;

      case "preview":
        const fromAddress = process.env.RDC_FROM;
        const toAddress = process.env.RDC_TO;
        const previewAmount = parseFloat(process.env.RDC_AMOUNT || "0");
        if (!fromAddress || !toAddress || previewAmount <= 0) {
          logger.error(
            "请提供完整参数: RDC_FROM=0x... RDC_TO=0x... RDC_AMOUNT=100"
          );
          break;
        }
        await previewTransferFee(
          rdcToken,
          fromAddress,
          toAddress,
          previewAmount
        );
        break;

      default:
        logger.error(`未知操作: ${action}`);
        showHelp();
        break;
    }
    logger.logScriptEnd(true);
  } catch (error) {
    logger.error("执行失败:", error.message);
    logger.logScriptEnd(false);
  }
}

main().catch((error) => {
  logger.error("脚本执行失败:", error);
  process.exit(1);
});
