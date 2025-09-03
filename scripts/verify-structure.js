const fs = require('fs');
const path = require('path');
const { createLogger } = require('./utils/logger');

/**
 * 验证合约项目结构的完整性
 */
function verifyProjectStructure() {
    const logger = createLogger('verify-structure');
    
    logger.title('开始验证项目结构');

    const errors = [];
    const warnings = [];
    const success = [];

    // 定义期望的目录结构
    const expectedStructure = {
        'contracts': {
            type: 'directory',
            required: true,
            children: {
                'README.md': { type: 'file', required: true },
                'core': {
                    type: 'directory',
                    required: true,
                    children: {
                        'access': {
                            type: 'directory',
                            required: true,
                            children: {
                                'Ownable.sol': { type: 'file', required: true }
                            }
                        },
                        'interfaces': {
                            type: 'directory',
                            required: true,
                            children: {
                                'IERC20.sol': { type: 'file', required: true },
                                'IBEP20.sol': { type: 'file', required: true }
                            }
                        },
                        'libraries': {
                            type: 'directory',
                            required: true,
                            children: {
                                'SafeMath.sol': { type: 'file', required: true },
                                'TransferHelper.sol': { type: 'file', required: true }
                            }
                        }
                    }
                },
                'tokens': {
                    type: 'directory',
                    required: true,
                    children: {
                        'README.md': { type: 'file', required: true },
                        'FPTToken.sol': { type: 'file', required: true },
                        'TokenB.sol': { type: 'file', required: true }
                    }
                },
                'distribution': {
                    type: 'directory',
                    required: true,
                    children: {
                        'README.md': { type: 'file', required: true },
                        'TokenDistributor.sol': { type: 'file', required: true }
                    }
                },
                'staking': {
                    type: 'directory',
                    required: true,
                    children: {
                        'README.md': { type: 'file', required: true },
                        'StakingContract.sol': { type: 'file', required: true }
                    }
                },
                'payment': {
                    type: 'directory',
                    required: true,
                    children: {
                        'README.md': { type: 'file', required: true },
                        'ReceiveCoins.sol': { type: 'file', required: true }
                    }
                },
                'utils': {
                    type: 'directory',
                    required: true,
                    children: {
                        'README.md': { type: 'file', required: true }
                    }
                },
                'backup': {
                    type: 'directory',
                    required: false,
                    children: {
                        'README.md': { type: 'file', required: false }
                    }
                }
            }
        },
        'scripts': {
            type: 'directory',
            required: true,
            children: {
                'deploy': {
                    type: 'directory',
                    required: true,
                    children: {
                        '01-deploy-core.js': { type: 'file', required: true },
                        '02-deploy-tokens.js': { type: 'file', required: true },
                        '03-deploy-distribution.js': { type: 'file', required: true },
                        '04-deploy-staking.js': { type: 'file', required: true },
                        '05-deploy-payment.js': { type: 'file', required: true },
                        'deploy-all.js': { type: 'file', required: true }
                    }
                }
            }
        }
    };

    // 递归验证目录结构
    function verifyStructure(basePath, structure, currentPath = '') {
        for (const [name, config] of Object.entries(structure)) {
            const fullPath = path.join(basePath, name);
            const displayPath = path.join(currentPath, name);

            if (config.required && !fs.existsSync(fullPath)) {
                errors.push(`❌ 缺少必需的${config.type}: ${displayPath}`);
                continue;
            }

            if (fs.existsSync(fullPath)) {
                const stats = fs.statSync(fullPath);
                
                if (config.type === 'directory' && !stats.isDirectory()) {
                    errors.push(`❌ ${displayPath} 应该是目录，但是文件`);
                    continue;
                }
                
                if (config.type === 'file' && !stats.isFile()) {
                    errors.push(`❌ ${displayPath} 应该是文件，但是目录`);
                    continue;
                }

                success.push(`✅ ${displayPath}`);

                // 递归检查子项
                if (config.children && stats.isDirectory()) {
                    verifyStructure(fullPath, config.children, displayPath);
                }
            } else if (!config.required) {
                warnings.push(`⚠️  可选的${config.type}不存在: ${displayPath}`);
            }
        }
    }

    // 开始验证
    verifyStructure('.', expectedStructure);

    // 验证合约文件的Solidity版本
    logger.step(1, '验证合约文件');
    const contractFiles = [
        'contracts/core/access/Ownable.sol',
        'contracts/core/libraries/SafeMath.sol',
        'contracts/core/libraries/TransferHelper.sol',
        'contracts/core/interfaces/IERC20.sol',
        'contracts/core/interfaces/IBEP20.sol',
        'contracts/tokens/FPTToken.sol',
        'contracts/tokens/TokenB.sol',
        'contracts/distribution/TokenDistributor.sol',
        'contracts/staking/StakingContract.sol',
        'contracts/payment/ReceiveCoins.sol'
    ];

    for (const contractFile of contractFiles) {
        if (fs.existsSync(contractFile)) {
            const content = fs.readFileSync(contractFile, 'utf8');
            
            // 检查Solidity版本
            if (content.includes('pragma solidity ^0.8.0')) {
                success.push(`✅ ${contractFile} - Solidity版本正确`);
            } else {
                warnings.push(`⚠️  ${contractFile} - Solidity版本可能需要更新`);
            }

            // 检查SPDX许可证
            if (content.includes('// SPDX-License-Identifier: MIT')) {
                success.push(`✅ ${contractFile} - 包含SPDX许可证`);
            } else {
                warnings.push(`⚠️  ${contractFile} - 缺少SPDX许可证标识`);
            }
        }
    }

    // 验证部署脚本
    logger.step(2, '验证部署脚本');
    const deployScripts = [
        'scripts/deploy/01-deploy-core.js',
        'scripts/deploy/02-deploy-tokens.js',
        'scripts/deploy/03-deploy-distribution.js',
        'scripts/deploy/04-deploy-staking.js',
        'scripts/deploy/05-deploy-payment.js',
        'scripts/deploy/deploy-all.js'
    ];

    for (const script of deployScripts) {
        if (fs.existsSync(script)) {
            const content = fs.readFileSync(script, 'utf8');
            if (content.includes('async function main(') || content.includes('async function main()')) {
                success.push(`✅ ${script} - 部署脚本格式正确`);
            } else {
                errors.push(`❌ ${script} - 部署脚本格式不正确`);
            }
        }
    }

    // 输出验证结果
    logger.success('验证完成!');
    
    if (success.length > 0) {
        logger.title('成功项目');
        success.forEach(item => logger.info(`  ${item}`));
    }

    if (warnings.length > 0) {
        logger.title('警告项目');
        warnings.forEach(item => logger.warn(`  ${item}`));
    }

    if (errors.length > 0) {
        logger.title('错误项目');
        errors.forEach(item => logger.error(`  ${item}`));
    }

    // 使用表格显示统计信息
    const statsData = [
        ['类型', '数量'],
        ['成功', success.length.toString()],
        ['警告', warnings.length.toString()],
        ['错误', errors.length.toString()]
    ];
    
    logger.table(statsData[0], statsData.slice(1), '验证统计');

    if (errors.length === 0) {
        logger.success('项目结构验证通过!');
        logger.logScriptEnd(true);
        return true;
    } else {
        logger.error('项目结构验证失败，请修复上述错误。');
        logger.logScriptEnd(false);
        return false;
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    const isValid = verifyProjectStructure();
    process.exit(isValid ? 0 : 1);
}

module.exports = verifyProjectStructure;