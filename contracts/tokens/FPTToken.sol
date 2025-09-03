// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../core/interfaces/IBEP20.sol";
import "../core/access/Ownable.sol";
import "../core/libraries/SafeMath.sol";

/**
 * @title FPTToken
 * @dev FPT代币合约，实现BEP20标准
 * @notice 这是项目的主要代币合约，支持铸造、销毁和标准的BEP20功能
 */
contract FPTToken is IBEP20, Ownable {
    using SafeMath for uint256;

    // 代币基本信息
    string private _name;
    string private _symbol;
    uint8 private _decimals;
    uint256 private _totalSupply;

    // 余额和授权映射
    mapping(address => uint256) private _balances;
    mapping(address => mapping(address => uint256)) private _allowances;

    /**
     * @dev 构造函数，初始化代币基本信息
     */
    constructor() {
        _name = "FPT";
        _symbol = "FPT";
        _decimals = 8;
        _totalSupply = 10000000000000000; // 100,000,000 FPT (考虑8位小数)
        _balances[msg.sender] = _totalSupply;

        emit Transfer(address(0), msg.sender, _totalSupply);
    }

    /**
     * @dev 返回代币所有者地址
     * @return 所有者地址
     */
    function getOwner() external view override returns (address) {
        return owner();
    }

    /**
     * @dev 返回代币小数位数
     * @return 小数位数
     */
    function decimals() external view override returns (uint8) {
        return _decimals;
    }

    /**
     * @dev 返回代币符号
     * @return 代币符号
     */
    function symbol() external view override returns (string memory) {
        return _symbol;
    }

    /**
     * @dev 返回代币名称
     * @return 代币名称
     */
    function name() external view override returns (string memory) {
        return _name;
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
     * @param recipient 接收地址
     * @param amount 转账数量
     * @return 转账是否成功
     */
    function transfer(address recipient, uint256 amount) external override returns (bool) {
        _transfer(msg.sender, recipient, amount);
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
     * @param sender 发送地址
     * @param recipient 接收地址
     * @param amount 转账数量
     * @return 转账是否成功
     */
    function transferFrom(address sender, address recipient, uint256 amount) external override returns (bool) {
        _transfer(sender, recipient, amount);
        _approve(sender, msg.sender, _allowances[sender][msg.sender].sub(amount, "BEP20: transfer amount exceeds allowance"));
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
        _approve(msg.sender, spender, _allowances[msg.sender][spender].sub(subtractedValue, "BEP20: decreased allowance below zero"));
        return true;
    }

    /**
     * @dev 铸造新代币（仅所有者可调用）
     * @param amount 铸造数量
     * @return 操作是否成功
     */
    function mint(uint256 amount) public onlyOwner returns (bool) {
        _mint(msg.sender, amount);
        return true;
    }

    /**
     * @dev 销毁代币
     * @param amount 销毁数量
     * @return 操作是否成功
     */
    function burn(uint256 amount) public returns (bool) {
        _burn(msg.sender, amount);
        return true;
    }

    /**
     * @dev 内部转账函数
     * @param sender 发送地址
     * @param recipient 接收地址
     * @param amount 转账数量
     */
    function _transfer(address sender, address recipient, uint256 amount) internal {
        require(sender != address(0), "BEP20: transfer from the zero address");
        require(recipient != address(0), "BEP20: transfer to the zero address");

        _balances[sender] = _balances[sender].sub(amount, "BEP20: transfer amount exceeds balance");
        _balances[recipient] = _balances[recipient].add(amount);
        emit Transfer(sender, recipient, amount);
    }

    /**
     * @dev 内部铸造函数
     * @param account 接收地址
     * @param amount 铸造数量
     */
    function _mint(address account, uint256 amount) internal {
        require(account != address(0), "BEP20: mint to the zero address");

        _totalSupply = _totalSupply.add(amount);
        _balances[account] = _balances[account].add(amount);
        emit Transfer(address(0), account, amount);
    }

    /**
     * @dev 内部销毁函数
     * @param account 销毁地址
     * @param amount 销毁数量
     */
    function _burn(address account, uint256 amount) internal {
        require(account != address(0), "BEP20: burn from the zero address");

        _balances[account] = _balances[account].sub(amount, "BEP20: burn amount exceeds balance");
        _totalSupply = _totalSupply.sub(amount);
        emit Transfer(account, address(0), amount);
    }

    /**
     * @dev 内部授权函数
     * @param owner 代币所有者地址
     * @param spender 被授权地址
     * @param amount 授权数量
     */
    function _approve(address owner, address spender, uint256 amount) internal {
        require(owner != address(0), "BEP20: approve from the zero address");
        require(spender != address(0), "BEP20: approve to the zero address");

        _allowances[owner][spender] = amount;
        emit Approval(owner, spender, amount);
    }
}