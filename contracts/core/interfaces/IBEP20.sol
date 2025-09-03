// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title IBEP20
 * @dev BEP20标准接口定义（BSC链上的代币标准）
 * @notice 定义了BEP20代币的标准功能接口，兼容ERC20
 */
interface IBEP20 {
    /**
     * @dev 返回代币总供应量
     * @return 代币总供应量
     */
    function totalSupply() external view returns (uint256);

    /**
     * @dev 返回代币小数位数
     * @return 小数位数
     */
    function decimals() external view returns (uint8);

    /**
     * @dev 返回代币符号
     * @return 代币符号
     */
    function symbol() external view returns (string memory);

    /**
     * @dev 返回代币名称
     * @return 代币名称
     */
    function name() external view returns (string memory);

    /**
     * @dev 返回代币所有者地址
     * @return 所有者地址
     */
    function getOwner() external view returns (address);

    /**
     * @dev 返回指定地址的代币余额
     * @param account 查询地址
     * @return 代币余额
     */
    function balanceOf(address account) external view returns (uint256);

    /**
     * @dev 转账代币到指定地址
     * @param recipient 接收地址
     * @param amount 转账数量
     * @return 转账是否成功
     */
    function transfer(address recipient, uint256 amount) external returns (bool);

    /**
     * @dev 返回授权额度
     * @param owner 代币所有者地址
     * @param spender 被授权地址
     * @return 授权额度
     */
    function allowance(address owner, address spender) external view returns (uint256);

    /**
     * @dev 授权指定地址使用代币
     * @param spender 被授权地址
     * @param amount 授权数量
     * @return 授权是否成功
     */
    function approve(address spender, uint256 amount) external returns (bool);

    /**
     * @dev 从指定地址转账代币
     * @param sender 发送地址
     * @param recipient 接收地址
     * @param amount 转账数量
     * @return 转账是否成功
     */
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);

    /**
     * @dev 转账事件
     * @param from 发送地址
     * @param to 接收地址
     * @param value 转账数量
     */
    event Transfer(address indexed from, address indexed to, uint256 value);

    /**
     * @dev 授权事件
     * @param owner 代币所有者地址
     * @param spender 被授权地址
     * @param value 授权数量
     */
    event Approval(address indexed owner, address indexed spender, uint256 value);
}