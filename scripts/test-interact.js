const { ethers } = require("hardhat");
const { createLogger } = require("./utils/logger");

async function main() {
  const logger = createLogger("test-interact");
  logger.logScriptStart("测试交互脚本");

  const [signer] = await ethers.getSigners();
  logger.account(signer.address, `${ethers.formatEther(await signer.provider.getBalance(signer.address))} ETH`);

  // 合约地址 (从测试部署中获取)
  const fptAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const tokenBAddress = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
  const stakingAddress = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9";

  // 获取合约实例
  const fptToken = await ethers.getContractAt("FPTToken", fptAddress);
  const tokenB = await ethers.getContractAt("TokenB", tokenBAddress);
  const staking = await ethers.getContractAt("StakingContract", stakingAddress);

  logger.title("检查代币余额");
  const fptBalance = await fptToken.balanceOf(signer.address);
  const tokenBBalance = await tokenB.balanceOf(signer.address);

  logger.info(`FPT 余额: ${ethers.formatUnits(fptBalance, 8)} FPT`);
  logger.info(`TokenB 余额: ${ethers.formatUnits(tokenBBalance, 18)} TB`);

  logger.title("检查质押信息");
  const userStaked = await staking.getUserStakedAmount(signer.address, fptAddress);
  logger.info(`质押数量: ${ethers.formatUnits(userStaked, 8)} FPT`);

  logger.title("测试签名生成");
  const messageHash = ethers.solidityPackedKeccak256(
    ['address', 'uint256', 'uint256', 'uint256'],
    [signer.address, ethers.parseUnits("10", 18), 1, 31337]
  );
  logger.info(`消息哈希: ${messageHash}`);

  logger.success("交互测试完成！");
  logger.logScriptEnd(true);
}

main().catch((error) => {
  const logger = createLogger("test-interact");
  logger.error("交互测试失败:", error);
  logger.logScriptEnd(false);
  process.exit(1);
});