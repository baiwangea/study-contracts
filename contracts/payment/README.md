# 支付模块 (Payment Module)

## 概述

支付模块提供了基于签名验证的代币收集功能，用户可以通过后端签名验证将代币发送到指定的黑洞地址。

## 合约列表

### ReceiveCoins.sol
- **功能**: 收币合约，支持签名验证的代币收集
- **特性**:
  - 后端签名验证机制
  - 支持单笔和批量操作
  - 防重放攻击保护
  - 灵活的代币管理

## 核心功能

### 存款功能
- **单笔存款**: 使用默认代币进行存款
- **指定代币存款**: 存款指定的ERC20代币
- **批量存款**: 一次性存款多种代币

### 管理功能
- **代币销毁**: 将合约中的代币转移到黑洞地址
- **配置更新**: 更新默认代币、签名地址、黑洞地址
- **紧急提取**: 紧急情况下提取合约中的代币

## 部署指南

### 构造函数参数
```javascript
constructor(
    address _signAddress,           // 后端签名验证地址
    address _blackHoleAddress,      // 黑洞地址（代币最终接收地址）
    address _defaultTokenAddress    // 默认代币地址
)
```

### 部署示例
```javascript
const ReceiveCoins = await ethers.getContractFactory("ReceiveCoins");
const receiveCoins = await ReceiveCoins.deploy(
    signerAddress,
    blackHoleAddress,
    defaultTokenAddress
);
await receiveCoins.deployed();
console.log("ReceiveCoins deployed to:", receiveCoins.address);
```

## 使用示例

### 用户操作

```javascript
// 单笔存款（使用默认代币）
await receiveCoins.depositSingle(amount, deadline, v, r, s);

// 指定代币存款
await receiveCoins.depositToken(tokenAddress, amount, deadline, v, r, s);

// 批量存款
const tokens = [token1Address, token2Address];
const amounts = [amount1, amount2];
await receiveCoins.batchDeposit(tokens, amounts, deadline, v, r, s);
```

### 查询功能

```javascript
// 获取用户当前nonce
const nonce = await receiveCoins.getUserNonce(userAddress);

// 获取合约代币余额
const balance = await receiveCoins.getTokenBalance(tokenAddress);

// 查看配置信息
const signAddress = await receiveCoins.signAddress();
const blackHole = await receiveCoins.blackHoleAddress();
const defaultToken = await receiveCoins.defaultTokenAddress();
```

### 管理员操作

```javascript
// 销毁代币
await receiveCoins.burn(amount, tokenAddress);

// 更新默认代币
await receiveCoins.updateDefaultToken(newTokenAddress);

// 更新签名地址
await receiveCoins.updateSignAddress(newSignAddress);

// 更新黑洞地址
await receiveCoins.updateBlackHoleAddress(newBlackHoleAddress);

// 紧急提取
await receiveCoins.emergencyWithdraw(tokenAddress, toAddress, amount);
```

## 签名验证机制

### 签名消息格式
```javascript
// 消息哈希构造
const messageHash = keccak256(abi.encodePacked(
    spender,        // 操作用户地址
    target,         // 目标合约地址
    functionType,   // 函数类型标识
    tokenAddress,   // 代币地址
    amount,         // 操作数量
    deadline,       // 截止时间
    nonce,          // 用户nonce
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

function generateDepositSignature(
    userAddress, 
    contractAddress, 
    functionType, 
    tokenAddress, 
    amount, 
    deadline, 
    nonce, 
    chainId, 
    privateKey
) {
    const messageHash = ethers.utils.solidityKeccak256(
        ['address', 'address', 'string', 'address', 'uint256', 'uint256', 'uint256', 'uint256'],
        [userAddress, contractAddress, functionType, tokenAddress, amount, deadline, nonce, chainId]
    );
    
    const wallet = new ethers.Wallet(privateKey);
    const signature = wallet.signMessage(ethers.utils.arrayify(messageHash));
    
    return ethers.utils.splitSignature(signature);
}
```

## 事件说明

- `TokensDeposited(address indexed from, uint256 amount, address indexed token, uint256 timestamp, address indexed blackHole)`: 代币存款事件
- `TokensBurned(address indexed from, address indexed token, uint256 amount, address indexed blackHole, uint256 timestamp)`: 代币销毁事件
- `DefaultTokenUpdated(address indexed from, address indexed oldToken, address indexed newToken, uint256 timestamp)`: 默认代币更新事件
- `SignAddressUpdated(address indexed from, address indexed oldSigner, address indexed newSigner, uint256 timestamp)`: 签名地址更新事件
- `BlackHoleAddressUpdated(address indexed from, address indexed oldBlackHole, address indexed newBlackHole, uint256 timestamp)`: 黑洞地址更新事件

## 安全考虑

1. **签名验证**: 所有存款操作都需要后端签名验证
2. **时间限制**: 签名包含截止时间，防止过期使用
3. **防重放攻击**: 使用递增的nonce防止重放攻击
4. **链ID验证**: 包含链ID防止跨链攻击
5. **权限控制**: 管理员功能仅限合约所有者

## 操作流程

1. **获取签名**: 用户向后端请求操作签名
2. **验证签名**: 后端验证用户身份并生成签名
3. **执行操作**: 用户使用签名调用合约函数
4. **代币转移**: 代币从用户账户转移到黑洞地址
5. **事件记录**: 合约记录操作事件

## 注意事项

1. 存款前需要先授权合约使用代币
2. 签名有时间限制，需要在截止时间前使用
3. 每个用户的nonce会自动递增，防止重放攻击
4. 黑洞地址应该是一个无法访问的地址
5. 批量操作时所有代币地址都不能为零地址
6. 紧急提取功能仅用于紧急情况
7. 建议在测试网充分测试签名验证逻辑