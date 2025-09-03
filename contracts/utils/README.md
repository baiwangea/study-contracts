# 工具模块 (Utils Module)

## 概述

工具模块包含项目中使用的通用工具合约和辅助功能，为其他模块提供基础支持。

## 核心库文件

### SafeMath.sol (位于 core/libraries/)
- **功能**: 数学运算安全库，防止溢出攻击
- **特性**: 提供安全的加减乘除运算
- **使用**: `using SafeMath for uint256;`

### TransferHelper.sol (位于 core/libraries/)
- **功能**: 代币转账辅助库
- **特性**: 封装安全的代币转账操作
- **支持**: ERC20代币和ETH转账

### Ownable.sol (位于 core/access/)
- **功能**: 所有权管理合约
- **特性**: 提供基本的访问控制机制
- **使用**: 继承此合约获得所有权管理功能

## 接口定义

### IERC20.sol (位于 core/interfaces/)
- **功能**: ERC20标准接口定义
- **用途**: 与ERC20代币合约交互

### IBEP20.sol (位于 core/interfaces/)
- **功能**: BEP20标准接口定义
- **用途**: 与BSC链上的BEP20代币交互

## 使用示例

### SafeMath库使用
```solidity
import "../core/libraries/SafeMath.sol";

contract MyContract {
    using SafeMath for uint256;
    
    function safeCalculation(uint256 a, uint256 b) public pure returns (uint256) {
        return a.add(b).mul(2).div(3);
    }
}
```

### TransferHelper库使用
```solidity
import "../core/libraries/TransferHelper.sol";

contract MyContract {
    function transferTokens(address token, address to, uint256 amount) external {
        TransferHelper.safeTransfer(token, to, amount);
    }
    
    function transferFromUser(address token, address from, address to, uint256 amount) external {
        TransferHelper.safeTransferFrom(token, from, to, amount);
    }
}
```

### Ownable合约使用
```solidity
import "../core/access/Ownable.sol";

contract MyContract is Ownable {
    function adminFunction() external onlyOwner {
        // 只有所有者可以调用的功能
    }
}
```

### 接口使用
```solidity
import "../core/interfaces/IERC20.sol";

contract MyContract {
    function getBalance(address token, address account) external view returns (uint256) {
        return IERC20(token).balanceOf(account);
    }
}
```

## 库函数详解

### SafeMath函数
- `add(uint256 a, uint256 b)`: 安全加法
- `sub(uint256 a, uint256 b)`: 安全减法
- `mul(uint256 a, uint256 b)`: 安全乘法
- `div(uint256 a, uint256 b)`: 安全除法
- `mod(uint256 a, uint256 b)`: 安全取模

### TransferHelper函数
- `safeTransfer(address token, address to, uint256 value)`: 安全转账
- `safeTransferFrom(address token, address from, address to, uint256 value)`: 安全授权转账
- `safeApprove(address token, address to, uint256 value)`: 安全授权
- `safeTransferETH(address to, uint256 value)`: 安全ETH转账

### Ownable函数
- `owner()`: 获取当前所有者
- `transferOwnership(address newOwner)`: 转移所有权
- `renounceOwnership()`: 放弃所有权
- `onlyOwner` modifier: 限制只有所有者可调用

## 最佳实践

### 1. 数学运算安全
```solidity
// 推荐：使用SafeMath
uint256 result = a.add(b);

// 不推荐：直接运算
uint256 result = a + b; // 可能溢出
```

### 2. 代币转账安全
```solidity
// 推荐：使用TransferHelper
TransferHelper.safeTransfer(token, to, amount);

// 不推荐：直接调用
IERC20(token).transfer(to, amount); // 可能失败但不抛出异常
```

### 3. 权限控制
```solidity
// 推荐：使用onlyOwner修饰符
function adminFunction() external onlyOwner {
    // 管理员功能
}

// 不推荐：手动检查
function adminFunction() external {
    require(msg.sender == owner, "Not owner");
    // 管理员功能
}
```

## 错误处理

### 常见错误信息
- `SafeMath: addition overflow`: 加法溢出
- `SafeMath: subtraction overflow`: 减法溢出
- `SafeMath: multiplication overflow`: 乘法溢出
- `SafeMath: division by zero`: 除零错误
- `TransferHelper: TRANSFER_FAILED`: 转账失败
- `Ownable: caller is not the owner`: 非所有者调用

## 升级注意事项

### Solidity 0.8.0+ 变化
- Solidity 0.8.0+内置溢出检查，SafeMath不再必需
- 但为了兼容性和明确性，仍建议使用SafeMath
- 可以使用`unchecked`块来跳过溢出检查以节省gas

### 示例：现代Solidity写法
```solidity
// Solidity 0.8.0+
function modernCalculation(uint256 a, uint256 b) public pure returns (uint256) {
    return a + b; // 自动溢出检查
}

// 如需跳过检查（谨慎使用）
function uncheckedCalculation(uint256 a, uint256 b) public pure returns (uint256) {
    unchecked {
        return a + b; // 跳过溢出检查
    }
}
```

## 注意事项

1. 所有库函数都经过充分测试，建议优先使用
2. 在升级Solidity版本时注意兼容性问题
3. TransferHelper适用于大多数ERC20代币，但某些非标准代币可能需要特殊处理
4. Ownable合约的所有权转移是不可逆的，请谨慎操作
5. 在生产环境中使用前，建议进行充分的测试和审计