// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../core/access/Ownable.sol";
import "../core/interfaces/IERC20.sol";
import "../core/libraries/SafeMath.sol";
import "../core/libraries/TransferHelper.sol";

/**
 * @title ReceiveCoins
 * @dev 收币合约，支持签名验证的代币收集功能
 * @notice 用户可以通过后端签名验证将代币发送到指定的黑洞地址
 */
contract ReceiveCoins is Ownable {
    using SafeMath for uint256;

    // 用户nonce映射，防止重放攻击
    mapping(address => uint256) public nonces;
    
    // 后端签名验证地址
    address public signAddress;
    
    // 黑洞地址（代币最终接收地址）
    address public blackHoleAddress;
    
    // 默认代币地址
    address public defaultTokenAddress;

    // 事件定义
    event TokensDeposited(
        address indexed from, 
        uint256 amount, 
        address indexed token, 
        uint256 timestamp, 
        address indexed blackHole
    );
    event TokensBurned(
        address indexed from, 
        address indexed token, 
        uint256 amount, 
        address indexed blackHole, 
        uint256 timestamp
    );
    event DefaultTokenUpdated(
        address indexed from, 
        address indexed oldToken, 
        address indexed newToken, 
        uint256 timestamp
    );
    event SignAddressUpdated(
        address indexed from, 
        address indexed oldSigner, 
        address indexed newSigner, 
        uint256 timestamp
    );
    event BlackHoleAddressUpdated(
        address indexed from, 
        address indexed oldBlackHole, 
        address indexed newBlackHole, 
        uint256 timestamp
    );

    /**
     * @dev 构造函数，初始化收币合约
     * @param _signAddress 后端签名验证地址
     * @param _blackHoleAddress 黑洞地址
     * @param _defaultTokenAddress 默认代币地址
     */
    constructor(
        address _signAddress,
        address _blackHoleAddress,
        address _defaultTokenAddress
    ) {
        require(_signAddress != address(0), "ReceiveCoins: sign address cannot be zero");
        require(_blackHoleAddress != address(0), "ReceiveCoins: black hole address cannot be zero");
        require(_defaultTokenAddress != address(0), "ReceiveCoins: default token address cannot be zero");
        
        signAddress = _signAddress;
        blackHoleAddress = _blackHoleAddress;
        defaultTokenAddress = _defaultTokenAddress;
    }

    /**
     * @dev 修饰符：检查截止时间
     * @param deadline 操作截止时间
     */
    modifier ensure(uint256 deadline) {
        require(deadline >= block.timestamp, "ReceiveCoins: transaction expired");
        _;
    }

    /**
     * @dev 签名验证函数
     * @param functionType 函数类型标识
     * @param spender 操作用户地址
     * @param tokenAddress 代币地址
     * @param amount 操作数量
     * @param target 目标合约地址
     * @param deadline 截止时间
     * @param v 签名参数v
     * @param r 签名参数r
     * @param s 签名参数s
     */
    function permit(
        string memory functionType,
        address spender,
        address tokenAddress,
        uint256 amount,
        address target,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) private {
        require(block.timestamp <= deadline, "ReceiveCoins: signature expired");
        
        uint256 currentNonce = nonces[spender];
        nonces[spender] = currentNonce.add(1);

        // 构造消息哈希
        bytes32 messageHash = keccak256(
            abi.encodePacked(
                spender,
                target,
                functionType,
                tokenAddress,
                amount,
                deadline,
                currentNonce,
                block.chainid
            )
        );

        bytes32 ethSignedMessageHash = keccak256(
            abi.encodePacked("\x19Ethereum Signed Message:\n32", messageHash)
        );

        address recoveredAddress = ecrecover(ethSignedMessageHash, v, r, s);
        require(
            recoveredAddress != address(0) && recoveredAddress == signAddress,
            "ReceiveCoins: invalid signature"
        );
    }

    /**
     * @dev 单笔存款函数（使用默认代币）
     * @param amount 存款数量
     * @param deadline 截止时间
     * @param v 签名参数v
     * @param r 签名参数r
     * @param s 签名参数s
     */
    function depositSingle(
        uint256 amount,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external ensure(deadline) {
        require(amount > 0, "ReceiveCoins: amount must be greater than zero");

        // 验证签名
        permit(
            "depositSingle",
            msg.sender,
            defaultTokenAddress,
            amount,
            address(this),
            deadline,
            v,
            r,
            s
        );

        // 转移代币到黑洞地址
        TransferHelper.safeTransferFrom(defaultTokenAddress, msg.sender, blackHoleAddress, amount);

        emit TokensDeposited(msg.sender, amount, defaultTokenAddress, block.timestamp, blackHoleAddress);
    }

    /**
     * @dev 指定代币存款函数
     * @param tokenAddress 代币地址
     * @param amount 存款数量
     * @param deadline 截止时间
     * @param v 签名参数v
     * @param r 签名参数r
     * @param s 签名参数s
     */
    function depositToken(
        address tokenAddress,
        uint256 amount,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external ensure(deadline) {
        require(tokenAddress != address(0), "ReceiveCoins: token address cannot be zero");
        require(amount > 0, "ReceiveCoins: amount must be greater than zero");

        // 验证签名
        permit(
            "depositToken",
            msg.sender,
            tokenAddress,
            amount,
            address(this),
            deadline,
            v,
            r,
            s
        );

        // 转移代币到黑洞地址
        TransferHelper.safeTransferFrom(tokenAddress, msg.sender, blackHoleAddress, amount);

        emit TokensDeposited(msg.sender, amount, tokenAddress, block.timestamp, blackHoleAddress);
    }

    /**
     * @dev 批量存款函数
     * @param tokens 代币地址数组
     * @param amounts 对应的数量数组
     * @param deadline 截止时间
     * @param v 签名参数v
     * @param r 签名参数r
     * @param s 签名参数s
     */
    function batchDeposit(
        address[] memory tokens,
        uint256[] memory amounts,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external ensure(deadline) {
        require(tokens.length == amounts.length, "ReceiveCoins: arrays length mismatch");
        require(tokens.length > 0, "ReceiveCoins: empty arrays");

        // 计算总价值用于签名验证（简化处理）
        uint256 totalAmount = 0;
        for (uint256 i = 0; i < amounts.length; i++) {
            totalAmount = totalAmount.add(amounts[i]);
        }

        // 验证签名
        permit(
            "batchDeposit",
            msg.sender,
            address(0), // 批量操作使用零地址
            totalAmount,
            address(this),
            deadline,
            v,
            r,
            s
        );

        // 执行批量转账
        for (uint256 i = 0; i < tokens.length; i++) {
            require(tokens[i] != address(0), "ReceiveCoins: token address cannot be zero");
            require(amounts[i] > 0, "ReceiveCoins: amount must be greater than zero");

            TransferHelper.safeTransferFrom(tokens[i], msg.sender, blackHoleAddress, amounts[i]);
            emit TokensDeposited(msg.sender, amounts[i], tokens[i], block.timestamp, blackHoleAddress);
        }
    }

    /**
     * @dev 销毁代币函数（仅所有者可调用）
     * @param amount 销毁数量
     * @param token 代币地址
     */
    function burn(uint256 amount, address token) external onlyOwner {
        require(amount > 0, "ReceiveCoins: amount must be greater than zero");
        require(token != address(0), "ReceiveCoins: token address cannot be zero");

        uint256 contractBalance = IERC20(token).balanceOf(address(this));
        require(contractBalance >= amount, "ReceiveCoins: insufficient contract balance");

        TransferHelper.safeTransfer(token, blackHoleAddress, amount);
        emit TokensBurned(msg.sender, token, amount, blackHoleAddress, block.timestamp);
    }

    /**
     * @dev 更新默认代币地址（仅所有者可调用）
     * @param newTokenAddress 新的代币地址
     */
    function updateDefaultToken(address newTokenAddress) external onlyOwner {
        require(newTokenAddress != address(0), "ReceiveCoins: new token address cannot be zero");
        
        address oldToken = defaultTokenAddress;
        defaultTokenAddress = newTokenAddress;
        
        emit DefaultTokenUpdated(msg.sender, oldToken, newTokenAddress, block.timestamp);
    }

    /**
     * @dev 更新签名验证地址（仅所有者可调用）
     * @param newSignAddress 新的签名验证地址
     */
    function updateSignAddress(address newSignAddress) external onlyOwner {
        require(newSignAddress != address(0), "ReceiveCoins: new sign address cannot be zero");
        
        address oldSigner = signAddress;
        signAddress = newSignAddress;
        
        emit SignAddressUpdated(msg.sender, oldSigner, newSignAddress, block.timestamp);
    }

    /**
     * @dev 更新黑洞地址（仅所有者可调用）
     * @param newBlackHoleAddress 新的黑洞地址
     */
    function updateBlackHoleAddress(address newBlackHoleAddress) external onlyOwner {
        require(newBlackHoleAddress != address(0), "ReceiveCoins: new black hole address cannot be zero");
        
        address oldBlackHole = blackHoleAddress;
        blackHoleAddress = newBlackHoleAddress;
        
        emit BlackHoleAddressUpdated(msg.sender, oldBlackHole, newBlackHoleAddress, block.timestamp);
    }

    /**
     * @dev 获取用户当前nonce
     * @param user 用户地址
     * @return 当前nonce值
     */
    function getUserNonce(address user) external view returns (uint256) {
        return nonces[user];
    }

    /**
     * @dev 获取合约中指定代币的余额
     * @param token 代币地址
     * @return 代币余额
     */
    function getTokenBalance(address token) external view returns (uint256) {
        return IERC20(token).balanceOf(address(this));
    }

    /**
     * @dev 紧急提取函数（仅所有者可调用）
     * @param token 代币地址
     * @param to 接收地址
     * @param amount 提取数量
     */
    function emergencyWithdraw(address token, address to, uint256 amount) external onlyOwner {
        require(token != address(0), "ReceiveCoins: token address cannot be zero");
        require(to != address(0), "ReceiveCoins: recipient address cannot be zero");
        require(amount > 0, "ReceiveCoins: amount must be greater than zero");
        
        TransferHelper.safeTransfer(token, to, amount);
    }
}