// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title Ownable
 * @dev 所有权管理合约，提供基本的访问控制机制
 * @notice 合约有一个所有者地址，并提供基本的授权控制功能
 */
contract Ownable {
    address private _owner;

    /**
     * @dev 所有权转移事件
     * @param previousOwner 前任所有者地址
     * @param newOwner 新所有者地址
     */
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    /**
     * @dev 构造函数，设置合约部署者为初始所有者
     */
    constructor() {
        _owner = msg.sender;
        emit OwnershipTransferred(address(0), _owner);
    }

    /**
     * @dev 返回当前所有者地址
     * @return 所有者地址
     */
    function owner() public view returns (address) {
        return _owner;
    }

    /**
     * @dev 限制只有所有者才能调用的修饰符
     */
    modifier onlyOwner() {
        require(_owner == msg.sender, "Ownable: caller is not the owner");
        _;
    }

    /**
     * @dev 放弃所有权，将所有者设置为零地址
     * @notice 此操作不可逆，请谨慎使用
     */
    function renounceOwnership() public onlyOwner {
        emit OwnershipTransferred(_owner, address(0));
        _owner = address(0);
    }

    /**
     * @dev 转移所有权给新地址
     * @param newOwner 新所有者地址
     */
    function transferOwnership(address newOwner) public onlyOwner {
        require(newOwner != address(0), "Ownable: new owner is the zero address");
        emit OwnershipTransferred(_owner, newOwner);
        _owner = newOwner;
    }

    /**
     * @dev 内部函数：转移所有权
     * @param newOwner 新所有者地址
     */
    function _transferOwnership(address newOwner) internal {
        require(newOwner != address(0), "Ownable: new owner is the zero address");
        emit OwnershipTransferred(_owner, newOwner);
        _owner = newOwner;
    }
}