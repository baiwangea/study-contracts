# 质押模块 (Staking Module)

## 概述

质押模块提供了多代币质押功能，用户可以质押任意ERC20代币，通过后端签名验证获得TokenB奖励。

## 合约列表

### StakingContract.sol
- **功能**: 多代币质押合约，支持签名验证的奖励机制
- **特性**:
  - 支持任意ERC20代币质押
  - 后端签名验证奖励分发
  - 防重放攻击机制
  - 批量操作支持

## 核心功能

### 质押功能
- **单币质押**: 质押指定数量的ERC20代币
- **批量质押**: 一次性质押多种代币
- **灵活赎回**: 随时赎回已质押的代币

### 奖励机制
- **签名验证**: 通过后端签名验证分发奖励
- **防重放**: 使用nonce和签名哈希防止重放攻击
- **链ID验证**: 包含链ID防止跨链重放

## 部署指南

### 构造函数参数
```javascript
constructor(
    address _tokenB,    // 奖励代币B的地址
    address _signer     // 后端签名验证地址
)
```

### 部署示例
```javascript
const StakingContract = await ethers.getContractFactory("StakingContract");
const staking = await StakingContract.deploy(
    tokenBAddress,
    signerAddress
);
await staking.deployed();
console.log("StakingContract deployed to:", staking.address);
```

## 使用示例

### 用户操作

```javascript
// 质押代币
await stakingContract.stake(tokenAddress, amount);

// 批量质押
const tokens = [token1Address, token2Address];
const amounts = [amount1, amount2];
await stakingContract.batchStake(tokens, amounts);

// 赎回代币
await stakingContract.unstake(tokenAddress, amount);

// 收割奖励（需要后端签名）
await stakingContract.harvest(amount, nonce, signature);
```

### 查询功能

```javascript
// 查看用户质押金额
const stakedAmount = await stakingContract.getUserStakedAmount(userAddress, tokenAddress);

// 查看用户总质押情况
const tokens = [token1, token2, token3];
const amounts = await stakingContract.getUserTotalStaked(userAddress, tokens);

// 检查签名是否已使用
const isUsed = await stakingContract.isSignatureUsed(signature);
```

### 管理员操作

```javascript
// 更新签名验证地址
await stakingContract.updateSigner(newSignerAddress);

// 更新奖励代币地址
await stakingContract.updateTokenB(newTokenBAddress);

// 紧急提取
await stakingContract.emergencyWithdraw(tokenAddress, toAddress, amount);
```

## 签名验证机制

### 签名消息格式
```javascript
// 消息哈希构造
const messageHash = keccak256(abi.encodePacked(
    userAddress,    // 用户地址
    amount,         // 奖励数量
    nonce,          // 防重放随机数
    chainId         // 链ID
));

// 以太坊签名消息格式
const ethSignedMessageHash = keccak256(abi.encodePacked(
    "\x19Ethereum Signed Message:\n32", 
    messageHash
));
```

### 后端签名生成示例（Node.js）
```javascript
const { ethers } = require('ethers');

function generateHarvestSignature(userAddress, amount, nonce, chainId, privateKey) {
    const messageHash = ethers.utils.solidityKeccak256(
        ['address', 'uint256', 'uint256', 'uint256'],
        [userAddress, amount, nonce, chainId]
    );
    
    const wallet = new ethers.Wallet(privateKey);
    const signature = wallet.signMessage(ethers.utils.arrayify(messageHash));
    
    return signature;
}
```

## 事件说明

- `Staked(address indexed user, address indexed token, uint256 amount, uint256 timestamp)`: 质押事件
- `Unstaked(address indexed user, address indexed token, uint256 amount, uint256 timestamp)`: 赎回事件
- `Harvested(address indexed user, uint256 amount, uint256 timestamp)`: 收割奖励事件
- `SignerUpdated(address indexed oldSigner, address indexed newSigner, uint256 timestamp)`: 签名者更新事件
- `TokenBUpdated(address indexed oldTokenB, address indexed newTokenB, uint256 timestamp)`: 奖励代币更新事件

## 安全考虑

1. **签名验证**: 所有奖励分发都需要后端签名验证
2. **防重放攻击**: 使用nonce和签名哈希防止重放
3. **链ID验证**: 包含链ID防止跨链攻击
4. **权限控制**: 管理员功能仅限合约所有者
5. **余额检查**: 所有操作都进行充分的余额验证

## 质押流程

1. **授权代币**: 用户首先需要授权质押合约使用其代币
2. **执行质押**: 调用stake函数质押代币
3. **获得奖励**: 后端计算奖励并生成签名
4. **收割奖励**: 用户使用签名调用harvest函数获得奖励
5. **赎回质押**: 用户可随时赎回已质押的代币

## 注意事项

1. 质押前需要先授权合约使用代币
2. 奖励分发需要后端签名，确保签名者私钥安全
3. 每个签名只能使用一次，防止重复领取
4. 合约需要有足够的TokenB余额用于奖励分发
5. 建议设置合理的奖励计算逻辑和频率限制
6. 紧急提取功能仅用于紧急情况，请谨慎使用