// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title TransferHelper
 * @dev 代币转账辅助库，提供安全的代币转账功能
 * @notice 封装了常用的代币转账操作，确保转账安全性
 */
library TransferHelper {
    /**
     * @dev 安全转账函数
     * @param token 代币合约地址
     * @param to 接收地址
     * @param value 转账数量
     */
    function safeTransfer(address token, address to, uint256 value) internal {
        (bool success, bytes memory data) = token.call(
            abi.encodeWithSelector(0xa9059cbb, to, value)
        );
        require(
            success && (data.length == 0 || abi.decode(data, (bool))),
            "TransferHelper: TRANSFER_FAILED"
        );
    }

    /**
     * @dev 安全转账From函数
     * @param token 代币合约地址
     * @param from 发送地址
     * @param to 接收地址
     * @param value 转账数量
     */
    function safeTransferFrom(address token, address from, address to, uint256 value) internal {
        (bool success, bytes memory data) = token.call(
            abi.encodeWithSelector(0x23b872dd, from, to, value)
        );
        require(
            success && (data.length == 0 || abi.decode(data, (bool))),
            "TransferHelper: TRANSFER_FROM_FAILED"
        );
    }

    /**
     * @dev 安全授权函数
     * @param token 代币合约地址
     * @param to 被授权地址
     * @param value 授权数量
     */
    function safeApprove(address token, address to, uint256 value) internal {
        (bool success, bytes memory data) = token.call(
            abi.encodeWithSelector(0x095ea7b3, to, value)
        );
        require(
            success && (data.length == 0 || abi.decode(data, (bool))),
            "TransferHelper: APPROVE_FAILED"
        );
    }

    /**
     * @dev 安全ETH转账函数
     * @param to 接收地址
     * @param value 转账数量
     */
    function safeTransferETH(address to, uint256 value) internal {
        (bool success, ) = to.call{value: value}(new bytes(0));
        require(success, "TransferHelper: ETH_TRANSFER_FAILED");
    }
}