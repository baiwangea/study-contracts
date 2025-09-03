# 质押 DApp

这是一个去中心化的质押应用程序，允许用户质押代币并获得奖励。

## 项目架构

项目遵循标准的 Hardhat 环境结构，主要目录如下：

*   `contracts/`: 存放 Solidity 智能合约源代码。
    *   `StakingContract.sol`: 质押合约，处理用户的质押、赎回和奖励逻辑。
    *   `TokenB.sol`: 用于奖励的 ERC20 代币合约。
*   `scripts/`: 存放部署和与合约交互的脚本。
*   `package.json`: 定义了项目的依赖和脚本。

### 技术栈

*   **Solidity**: 用于编写智能合约。
*   **Hardhat**: 以太坊开发环境。
*   **OpenZeppelin Contracts**: 用于安全和标准化的智能合约组件库。
*   **Web3.js**: 用于与以太坊区块链进行交互。

## 核心功能

*   **质押 (stake)**: 用户可以将他们的代币质押到 `StakingContract` 中。
*   **赎回 (redeem)**: 用户可以从合约中赎回他们质押的代币。
*   **收割奖励 (harvest)**: 用户可以领取他们通过质押获得的奖励代币（TokenB）。此操作需要后端的签名验证，以增加安全性。

## 使用说明

### 质押 (stake)

用户通过调用 `stake` 函数进行质押。

### 赎回 (redeem)

用户通过调用 `redeem` 函数赎回质押的代币。

### 收割奖励 (harvest)

收割奖励需要后端进行签名。流程如下：

1.  **前端**: 用户点击 "harvest" 按钮，前端将用户的账户地址和当前的 `nonce` 发送给后端。
2.  **后端**:
    *   接收到账户地址和 `nonce`。
    *   使用服务器的私钥对 `(account, nonce)` 进行签名，生成签名 `signature`。
    *   将 `signature` 返回给前端。
3.  **前端**:
    *   接收到 `signature`。
    *   调用合约的 `harvest` 函数，并传入 `signature` 作为参数。
4.  **智能合约**:
    *   合约会验证 `signature` 是否由指定的后端地址签名。
    *   验证通过后，将奖励代币发送给用户。

## 运行步骤

### 环境要求

*   Node.js (v16 或更高版本)
*   Yarn 或 npm

### 安装

1.  克隆仓库:

    ```bash
    git clone <repository-url>
    ```

2.  进入项目目录:

    ```bash
    cd study-contracts
    ```

3.  安装依赖:

    ```bash
    yarn install
    # 或者
    npm install
    ```

### 部署

1.  编译合约:

    ```bash
    npx hardhat compile
    ```

2.  运行部署脚本:

    ```bash
    npx hardhat run scripts/deploy.js --network <your-network>
    ```

    将 `<your-network>` 替换为您想要部署的网络名称 (例如 `rinkeby`, `mainnet`, 或 `localhost`)。

## 部署信息

*   **部署网络**: Rinkeby 测试网
*   **Staking 合约地址**: `0x123...` (示例地址)
*   **TokenB 合约地址**: `0x456...` (示例地址)

## 接口说明 (ABI)

为了与合约交互，您需要合约的 ABI。

### 更新 ABI

当合约代码发生变更后，需要更新 ABI：

1.  编译合约:
    ```bash
    npx hardhat compile
    ```
2.  编译成功后，新的 ABI 会生成在 `artifacts/contracts/StakingContract.sol/StakingContract.json` 文件中。
3.  复制 `abi` 字段的内容并更新到您的前端应用程序中。

<details>
<summary>StakingContract ABI</summary>

```json
[
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_tokenA",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "_tokenB",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "Harvest",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousOwner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "OwnershipTransferred",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "Redeem",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "Stake",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "balanceOf",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes",
        "name": "signature",
        "type": "bytes"
      }
    ],
    "name": "harvest",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "nonces",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "redeem",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "renounceOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "stake",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "tokenA",
    "outputs": [
      {
        "internalType": "contract IERC20",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "tokenB",
    "outputs": [
      {
        "internalType": "contract IERC20",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "transferOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
]
```
</details>

## 更新日志

**v1.0.0 (2023-10-27)**

*   项目初始化。
*   实现 `StakingContract`，包括质押、赎回和有后端签名验证的奖励收割功能。
*   添加了部署脚本和 `package.json`。
