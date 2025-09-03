# 代币模块 (Tokens Module)

## 概述

代币模块包含项目中使用的所有代币合约，实现了标准的ERC20和BEP20代币功能。

## 合约列表

### FPTToken.sol
- **功能**: 项目主要代币合约，实现BEP20标准
- **符号**: FPT
- **小数位**: 8
- **总供应量**: 100,000,000 FPT
- **特性**: 支持铸造、销毁、标准转账功能

### TokenB.sol
- **功能**: 奖励代币合约，用于质押奖励
- **符号**: TB
- **小数位**: 18
- **总供应量**: 100,000,000 TB
- **特性**: 标准ERC20功能

## 部署指南

### 部署FPTToken

```javascript
// 部署脚本示例
const FPTToken = await ethers.getContractFactory("FPTToken");
const fptToken = await FPTToken.deploy();
await fptToken.deployed();
console.log("FPTToken deployed to:", fptToken.address);
```

### 部署TokenB

```javascript
// 部署脚本示例
const TokenB = await ethers.getContractFactory("TokenB");
const tokenB = await TokenB.deploy();
await tokenB.deployed();
console.log("TokenB deployed to:", tokenB.address);
```

## 使用示例

### 基本代币操作

```javascript
// 获取余额
const balance = await fptToken.balanceOf(userAddress);

// 转账
await fptToken.transfer(recipientAddress, amount);

// 授权
await fptToken.approve(spenderAddress, amount);

// 授权转账
await fptToken.transferFrom(fromAddress, toAddress, amount);
```

### 管理员操作（仅FPTToken）

```javascript
// 铸造代币（仅所有者）
await fptToken.mint(amount);

// 销毁代币
await fptToken.burn(amount);

// 转移所有权
await fptToken.transferOwnership(newOwnerAddress);
```

## 安全考虑

1. **所有权管理**: FPTToken具有所有者权限，可以铸造新代币
2. **授权检查**: 所有转账操作都进行了充分的余额和授权检查
3. **溢出保护**: 使用SafeMath库防止数学运算溢出
4. **零地址检查**: 防止向零地址转账或授权

## 事件说明

### 标准ERC20/BEP20事件
- `Transfer(address indexed from, address indexed to, uint256 value)`: 转账事件
- `Approval(address indexed owner, address indexed spender, uint256 value)`: 授权事件

### 所有权事件（FPTToken）
- `OwnershipTransferred(address indexed previousOwner, address indexed newOwner)`: 所有权转移事件

## 注意事项

1. FPTToken使用8位小数，TokenB使用18位小数，在计算时需要注意精度
2. 铸造功能仅限于合约所有者，请妥善保管私钥
3. 部署后建议进行充分的测试验证
4. 在主网部署前，建议进行安全审计