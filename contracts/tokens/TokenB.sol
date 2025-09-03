// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../core/interfaces/IERC20.sol";
import "../core/libraries/SafeMath.sol";

/**
 * @title TokenB
 * @dev TokenB奖励代币合约，实现ERC20标准
 * @notice 这是用于质押奖励的代币合约，符合ERC20标准
 */
contract TokenB is IERC20 {
    using SafeMath for uint256;

    // 代币基本信息
    string public name;
    string public symbol;
    uint8 public decimals;
    uint256 private _totalSupply;

    // 余额和授权映射
    mapping(address => uint256) private _balances;
    mapping(address => mapping(address => uint256)) private _allowances;

    /**
     * @dev 构造函数，初始化TokenB代币
     */
    constructor() {
        name = "TokenB";
        symbol = "TB";
        decimals = 18;
        _totalSupply = 100000000 * 10**18; // 发行1亿枚，18位小数
        _balances[msg.sender] = _totalSupply;
        
        emit Transfer(address(0), msg.sender, _totalSupply);
    }

    /**
     * @dev 返回代币总供应量
     * @return 代币总供应量
     */
    function totalSupply() external view override returns (uint256) {
        return _totalSupply;
    }

    /**
     * @dev 返回指定地址的代币余额
     * @param account 查询地址
     * @return 代币余额
     */
    function balanceOf(address account) external view override returns (uint256) {
        return _balances[account];
    }

    /**
     * @dev 转账代币到指定地址
     * @param to 接收地址
     * @param amount 转账数量
     * @return 转账是否成功
     */
    function transfer(address to, uint256 amount) external override returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    /**
     * @dev 返回授权额度
     * @param owner 代币所有者地址
     * @param spender 被授权地址
     * @return 授权额度
     */
    function allowance(address owner, address spender) external view override returns (uint256) {
        return _allowances[owner][spender];
    }

    /**
     * @dev 授权指定地址使用代币
     * @param spender 被授权地址
     * @param amount 授权数量
     * @return 授权是否成功
     */
    function approve(address spender, uint256 amount) external override returns (bool) {
        _approve(msg.sender, spender, amount);
        return true;
    }

    /**
     * @dev 从指定地址转账代币
     * @param from 发送地址
     * @param to 接收地址
     * @param amount 转账数量
     * @return 转账是否成功
     */
    function transferFrom(address from, address to, uint256 amount) external override returns (bool) {
        uint256 currentAllowance = _allowances[from][msg.sender];
        require(currentAllowance >= amount, "ERC20: transfer amount exceeds allowance");

        _transfer(from, to, amount);
        _approve(from, msg.sender, currentAllowance.sub(amount));

        return true;
    }

    /**
     * @dev 增加授权额度
     * @param spender 被授权地址
     * @param addedValue 增加的授权数量
     * @return 操作是否成功
     */
    function increaseAllowance(address spender, uint256 addedValue) public returns (bool) {
        _approve(msg.sender, spender, _allowances[msg.sender][spender].add(addedValue));
        return true;
    }

    /**
     * @dev 减少授权额度
     * @param spender 被授权地址
     * @param subtractedValue 减少的授权数量
     * @return 操作是否成功
     */
    function decreaseAllowance(address spender, uint256 subtractedValue) public returns (bool) {
        uint256 currentAllowance = _allowances[msg.sender][spender];
        require(currentAllowance >= subtractedValue, "ERC20: decreased allowance below zero");

        _approve(msg.sender, spender, currentAllowance.sub(subtractedValue));
        return true;
    }

    /**
     * @dev 内部转账函数
     * @param from 发送地址
     * @param to 接收地址
     * @param amount 转账数量
     */
    function _transfer(address from, address to, uint256 amount) internal {
        require(from != address(0), "ERC20: transfer from the zero address");
        require(to != address(0), "ERC20: transfer to the zero address");

        uint256 fromBalance = _balances[from];
        require(fromBalance >= amount, "ERC20: transfer amount exceeds balance");

        _balances[from] = fromBalance.sub(amount);
        _balances[to] = _balances[to].add(amount);

        emit Transfer(from, to, amount);
    }

    /**
     * @dev 内部授权函数
     * @param owner 代币所有者地址
     * @param spender 被授权地址
     * @param amount 授权数量
     */
    function _approve(address owner, address spender, uint256 amount) internal {
        require(owner != address(0), "ERC20: approve from the zero address");
        require(spender != address(0), "ERC20: approve to the zero address");

        _allowances[owner][spender] = amount;
        emit Approval(owner, spender, amount);
    }
}