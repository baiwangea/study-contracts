// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title SafeMath
 * @dev 数学运算安全库，防止溢出攻击
 * @notice 提供安全的加减乘除运算
 */
library SafeMath {
    /**
     * @dev 安全加法运算
     * @param a 第一个操作数
     * @param b 第二个操作数
     * @return 加法结果
     */
    function add(uint256 a, uint256 b) internal pure returns (uint256) {
        uint256 c = a + b;
        require(c >= a, "SafeMath: addition overflow");
        return c;
    }

    /**
     * @dev 安全减法运算
     * @param a 被减数
     * @param b 减数
     * @return 减法结果
     */
    function sub(uint256 a, uint256 b) internal pure returns (uint256) {
        require(b <= a, "SafeMath: subtraction overflow");
        return a - b;
    }

    /**
     * @dev 安全减法运算（带自定义错误消息）
     * @param a 被减数
     * @param b 减数
     * @param errorMessage 错误消息
     * @return 减法结果
     */
    function sub(uint256 a, uint256 b, string memory errorMessage) internal pure returns (uint256) {
        require(b <= a, errorMessage);
        return a - b;
    }

    /**
     * @dev 安全乘法运算
     * @param a 第一个操作数
     * @param b 第二个操作数
     * @return 乘法结果
     */
    function mul(uint256 a, uint256 b) internal pure returns (uint256) {
        if (a == 0) {
            return 0;
        }
        uint256 c = a * b;
        require(c / a == b, "SafeMath: multiplication overflow");
        return c;
    }

    /**
     * @dev 安全除法运算
     * @param a 被除数
     * @param b 除数
     * @return 除法结果
     */
    function div(uint256 a, uint256 b) internal pure returns (uint256) {
        require(b > 0, "SafeMath: division by zero");
        return a / b;
    }

    /**
     * @dev 安全除法运算（带自定义错误消息）
     * @param a 被除数
     * @param b 除数
     * @param errorMessage 错误消息
     * @return 除法结果
     */
    function div(uint256 a, uint256 b, string memory errorMessage) internal pure returns (uint256) {
        require(b > 0, errorMessage);
        return a / b;
    }

    /**
     * @dev 安全取模运算
     * @param a 被除数
     * @param b 除数
     * @return 取模结果
     */
    function mod(uint256 a, uint256 b) internal pure returns (uint256) {
        require(b != 0, "SafeMath: modulo by zero");
        return a % b;
    }

    /**
     * @dev 安全取模运算（带自定义错误消息）
     * @param a 被除数
     * @param b 除数
     * @param errorMessage 错误消息
     * @return 取模结果
     */
    function mod(uint256 a, uint256 b, string memory errorMessage) internal pure returns (uint256) {
        require(b != 0, errorMessage);
        return a % b;
    }
}