// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "../core/interfaces/IERC20.sol";
import "../core/access/Ownable.sol";
import "../core/libraries/TransferHelper.sol";

/**
 * @title StakingContract
 * @dev 质押合约，支持多代币质押和签名验证的奖励机制
 * @notice 用户可以质押任意ERC20代币，通过后端签名验证获得TokenB奖励
 */
contract StakingContract is Ownable {
    
    // 奖励代币B
    IERC20 public tokenB;
    
    // 后端签名验证地址
    address public signer;
    
    // 用户质押金额映射：代币地址 => 用户地址 => 质押数量
    mapping(address => mapping(address => uint256)) public stakedAmount;
    
    // 用户最后更新时间映射：用户地址 => 时间戳
    mapping(address => uint256) public lastUpdateTime;
    
    // 已使用的签名nonce映射，防止重放攻击
    mapping(bytes32 => bool) public usedSignatures;

    // 事件定义
    event Staked(address indexed user, address indexed token, uint256 amount, uint256 timestamp);
    event Unstaked(address indexed user, address indexed token, uint256 amount, uint256 timestamp);
    event Harvested(address indexed user, uint256 amount, uint256 timestamp);
    event SignerUpdated(address indexed oldSigner, address indexed newSigner, uint256 timestamp);
    event TokenBUpdated(address indexed oldTokenB, address indexed newTokenB, uint256 timestamp);

    /**
     * @dev 构造函数，初始化质押合约
     * @param _tokenB 奖励代币B的地址
     * @param _signer 后端签名验证地址
     */
    constructor(address _tokenB, address _signer) {
        require(_tokenB != address(0), "StakingContract: tokenB address cannot be zero");
        require(_signer != address(0), "StakingContract: signer address cannot be zero");
        
        tokenB = IERC20(_tokenB);
        signer = _signer;
    }

    /**
     * @dev 质押代币函数
     * @param token 要质押的代币地址
     * @param amount 质押数量
     */
    function stake(address token, uint256 amount) external {
        require(token != address(0), "StakingContract: token address cannot be zero");
        require(amount > 0, "StakingContract: amount must be greater than 0");

        // 从用户账户转移代币到合约
        TransferHelper.safeTransferFrom(token, msg.sender, address(this), amount);
        
        // 更新用户质押金额
        stakedAmount[token][msg.sender] = stakedAmount[token][msg.sender] + amount;
        
        // 更新最后操作时间
        lastUpdateTime[msg.sender] = block.timestamp;

        emit Staked(msg.sender, token, amount, block.timestamp);
    }

    /**
     * @dev 赎回质押代币函数
     * @param token 要赎回的代币地址
     * @param amount 赎回数量
     */
    function unstake(address token, uint256 amount) external {
        require(token != address(0), "StakingContract: token address cannot be zero");
        require(amount > 0, "StakingContract: amount must be greater than 0");
        require(stakedAmount[token][msg.sender] >= amount, "StakingContract: insufficient staked amount");

        // 更新用户质押金额
        stakedAmount[token][msg.sender] = stakedAmount[token][msg.sender] - amount;
        
        // 将代币转回给用户
        TransferHelper.safeTransfer(token, msg.sender, amount);
        
        // 更新最后操作时间
        lastUpdateTime[msg.sender] = block.timestamp;

        emit Unstaked(msg.sender, token, amount, block.timestamp);
    }

    /**
     * @dev 收割奖励函数（需要后端签名验证）
     * @param amount 奖励数量
     * @param nonce 防重放随机数
     * @param signature 后端签名
     */
    function harvest(uint256 amount, uint256 nonce, bytes memory signature) external {
        require(amount > 0, "StakingContract: amount must be greater than 0");
        
        // 构造消息哈希
        bytes32 messageHash = keccak256(abi.encodePacked(msg.sender, amount, nonce, block.chainid));
        bytes32 signatureHash = keccak256(signature);
        
        // 检查签名是否已使用
        require(!usedSignatures[signatureHash], "StakingContract: signature already used");
        
        // 验证签名
        bytes32 ethSignedMessageHash = keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", messageHash));
        address recoveredSigner = recoverSigner(ethSignedMessageHash, signature);
        require(recoveredSigner == signer, "StakingContract: invalid signature");
        
        // 标记签名已使用
        usedSignatures[signatureHash] = true;
        
        // 转移奖励代币给用户
        TransferHelper.safeTransfer(address(tokenB), msg.sender, amount);
        
        // 更新最后操作时间
        lastUpdateTime[msg.sender] = block.timestamp;

        emit Harvested(msg.sender, amount, block.timestamp);
    }

    /**
     * @dev 批量质押函数
     * @param tokens 代币地址数组
     * @param amounts 对应的质押数量数组
     */
    function batchStake(address[] memory tokens, uint256[] memory amounts) external {
        require(tokens.length == amounts.length, "StakingContract: arrays length mismatch");
        require(tokens.length > 0, "StakingContract: empty arrays");

        for (uint256 i = 0; i < tokens.length; i++) {
            require(tokens[i] != address(0), "StakingContract: token address cannot be zero");
            require(amounts[i] > 0, "StakingContract: amount must be greater than 0");

            TransferHelper.safeTransferFrom(tokens[i], msg.sender, address(this), amounts[i]);
            stakedAmount[tokens[i]][msg.sender] = stakedAmount[tokens[i]][msg.sender] + amounts[i];
            
            emit Staked(msg.sender, tokens[i], amounts[i], block.timestamp);
        }
        
        lastUpdateTime[msg.sender] = block.timestamp;
    }

    /**
     * @dev 获取用户在指定代币的质押金额
     * @param user 用户地址
     * @param token 代币地址
     * @return 质押金额
     */
    function getUserStakedAmount(address user, address token) external view returns (uint256) {
        return stakedAmount[token][user];
    }

    /**
     * @dev 获取用户在所有代币的总质押金额（需要提供代币地址数组）
     * @param user 用户地址
     * @param tokens 代币地址数组
     * @return amounts 对应的质押金额数组
     */
    function getUserTotalStaked(address user, address[] memory tokens) external view returns (uint256[] memory amounts) {
        amounts = new uint256[](tokens.length);
        for (uint256 i = 0; i < tokens.length; i++) {
            amounts[i] = stakedAmount[tokens[i]][user];
        }
        return amounts;
    }

    /**
     * @dev 更新签名验证地址（仅所有者可调用）
     * @param _newSigner 新的签名验证地址
     */
    function updateSigner(address _newSigner) external onlyOwner {
        require(_newSigner != address(0), "StakingContract: new signer address cannot be zero");
        
        address oldSigner = signer;
        signer = _newSigner;
        
        emit SignerUpdated(oldSigner, _newSigner, block.timestamp);
    }

    /**
     * @dev 更新奖励代币地址（仅所有者可调用）
     * @param _newTokenB 新的奖励代币地址
     */
    function updateTokenB(address _newTokenB) external onlyOwner {
        require(_newTokenB != address(0), "StakingContract: new tokenB address cannot be zero");
        
        address oldTokenB = address(tokenB);
        tokenB = IERC20(_newTokenB);
        
        emit TokenBUpdated(oldTokenB, _newTokenB, block.timestamp);
    }

    /**
     * @dev 紧急提取函数（仅所有者可调用）
     * @param token 要提取的代币地址
     * @param to 接收地址
     * @param amount 提取数量
     */
    function emergencyWithdraw(address token, address to, uint256 amount) external onlyOwner {
        require(token != address(0), "StakingContract: token address cannot be zero");
        require(to != address(0), "StakingContract: recipient address cannot be zero");
        require(amount > 0, "StakingContract: amount must be greater than 0");
        
        TransferHelper.safeTransfer(token, to, amount);
    }

    /**
     * @dev 恢复签名者地址的内部函数
     * @param messageHash 消息哈希
     * @param signature 签名数据
     * @return 恢复的签名者地址
     */
    function recoverSigner(bytes32 messageHash, bytes memory signature) internal pure returns (address) {
        (uint8 v, bytes32 r, bytes32 s) = splitSignature(signature);
        return ecrecover(messageHash, v, r, s);
    }

    /**
     * @dev 分割签名的内部函数
     * @param sig 签名数据
     * @return v 签名参数v
     * @return r 签名参数r
     * @return s 签名参数s
     */
    function splitSignature(bytes memory sig) internal pure returns (uint8 v, bytes32 r, bytes32 s) {
        require(sig.length == 65, "StakingContract: invalid signature length");
        
        assembly {
            r := mload(add(sig, 32))
            s := mload(add(sig, 64))
            v := byte(0, mload(add(sig, 96)))
        }
        
        return (v, r, s);
    }

    /**
     * @dev 检查签名是否已使用
     * @param signature 签名数据
     * @return 是否已使用
     */
    function isSignatureUsed(bytes memory signature) external view returns (bool) {
        bytes32 signatureHash = keccak256(signature);
        return usedSignatures[signatureHash];
    }
}