# 安全的电子病历管理 DApp

基于区块链的去中心化电子病历管理系统，确保患者数据的安全性、隐私性和可控性。

## 📋 项目概述

本项目实现了一个安全透明的去中心化应用（DApp），用于医疗机构数字化病历管理并提高透明度。系统部署在以太坊平台和云区块链平台上，形成混合架构。

### 核心功能

- **患者数据主权**: 患者完全控制自己的医疗数据
- **安全共享**: 基于区块链的授权机制，安全共享医疗记录
- **不可篡改**: 所有操作记录在区块链上，确保数据完整性
- **隐私保护**: 敏感数据加密存储在IPFS，链上仅存储哈希
- **访问控制**: 细粒度的权限管理和时间限制
- **审计追踪**: 完整的操作日志，便于合规审计

## 🏗️ 系统架构

### 智能合约

1. **MedicalRecords.sol** - 主合约
   - 医疗记录管理
   - 医疗机构注册和验证
   - 访问权限控制

2. **ConsentManagement.sol** - 同意管理
   - 患者同意请求和批准
   - 同意历史记录
   - 同意状态管理

3. **AuditLog.sol** - 审计日志
   - 操作记录
   - 访问追踪

### 技术栈

- **区块链**: Ethereum (Solidity ^0.8.19)
- **开发框架**: Hardhat
- **前端**: React + Web3.js/Ethers.js
- **存储**: IPFS (去中心化存储)
- **云平台**: AWS/Azure/Google Cloud (可选)

## 🚀 快速开始

### 前置要求

- Node.js >= 16.0.0
- npm 或 yarn
- MetaMask 或其他 Web3 钱包

### 安装

1. 克隆仓库并安装依赖:

```bash
cd 电子病历管理
npm install
```

2. 配置环境变量:

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的配置:
- `PRIVATE_KEY`: 部署账户的私钥
- `INFURA_PROJECT_ID`: Infura项目ID
- `ETHERSCAN_API_KEY`: Etherscan API密钥（用于验证合约）

### 编译合约

```bash
npm run compile
```

### 运行测试

```bash
npm test
```

### 部署合约

#### 本地测试网络

1. 启动本地节点:
```bash
npm run node
```

2. 在新终端部署:
```bash
npm run deploy:local
```

#### Sepolia 测试网

```bash
npm run deploy:sepolia
```

#### 以太坊主网

```bash
npm run deploy:mainnet
```

### 验证合约

部署到测试网或主网后，验证合约:

```bash
npm run verify:sepolia
# 或
npm run verify:mainnet
```

## 📝 使用指南

### 1. 医疗机构注册

医疗机构首先需要注册并等待管理员验证:

```javascript
await medicalRecords.registerProvider(
  "医院名称",
  "执照号码"
);
```

### 2. 创建医疗记录

已验证的医疗机构可以为患者创建记录:

```javascript
await medicalRecords.createRecord(
  patientAddress,
  ipfsHash,  // 加密数据的IPFS哈希
  "记录类型"
);
```

### 3. 授权访问

患者授权医疗机构访问其记录:

```javascript
const oneWeek = 7 * 24 * 60 * 60; // 7天
await medicalRecords.grantAccess(
  providerAddress,
  oneWeek,
  "访问目的"
);
```

### 4. 撤销访问

患者可以随时撤销访问权限:

```javascript
await medicalRecords.revokeAccess(providerAddress);
```

### 5. 查询记录

授权的医疗机构可以查询患者记录:

```javascript
const records = await medicalRecords.getPatientRecords(patientAddress);
const record = await medicalRecords.getRecord(recordId);
```

## 🔐 安全特性

1. **访问控制**: 基于角色的权限管理
2. **时间限制**: 访问权限可设置过期时间
3. **加密存储**: 敏感数据加密后存储在IPFS
4. **审计日志**: 所有操作记录在链上
5. **同意管理**: 明确的患者同意机制

## 📊 合约接口

### MedicalRecords

```solidity
// 医疗机构管理
function registerProvider(string name, string licenseNumber)
function verifyProvider(address provider)

// 记录管理
function createRecord(address patient, string ipfsHash, string recordType)
function getRecord(uint256 recordId)
function getPatientRecords(address patient)

// 访问控制
function grantAccess(address provider, uint256 duration, string purpose)
function revokeAccess(address provider)
function checkAccess(address patient, address provider)
```

### ConsentManagement

```solidity
// 同意管理
function requestConsent(address patient, ConsentType type, uint256 duration, string purpose, string dataCategories)
function approveConsent(uint256 consentId)
function rejectConsent(uint256 consentId, string reason)
function revokeConsent(uint256 consentId, string reason)
function isConsentValid(uint256 consentId)
```

## 🌐 部署到云平台

### AWS Managed Blockchain

1. 创建 AWS Managed Blockchain 网络
2. 配置节点和成员
3. 更新 `hardhat.config.js` 添加 AWS 网络配置
4. 部署合约到 AWS 网络

### Azure Blockchain Service

1. 创建 Azure Blockchain Service 实例
2. 获取连接信息
3. 配置网络参数
4. 部署合约

### Google Cloud

1. 使用 Google Cloud Blockchain Node Engine
2. 配置以太坊节点
3. 部署合约

## 📱 前端集成

前端应用需要:

1. 安装 Web3 库:
```bash
npm install ethers
```

2. 连接到合约:
```javascript
import { ethers } from 'ethers';
import contractConfig from './contracts/config.json';

const provider = new ethers.BrowserProvider(window.ethereum);
const signer = await provider.getSigner();
const contract = new ethers.Contract(
  contractConfig.contracts.MedicalRecords.address,
  contractConfig.contracts.MedicalRecords.abi,
  signer
);
```

## 🧪 测试

运行完整测试套件:

```bash
npm test
```

测试覆盖率:

```bash
npx hardhat coverage
```

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📞 联系方式

如有问题，请提交 Issue 或联系项目维护者。

## 🔗 相关资源

- [Ethereum 文档](https://ethereum.org/developers)
- [Hardhat 文档](https://hardhat.org/docs)
- [IPFS 文档](https://docs.ipfs.io/)
- [Web3.js 文档](https://web3js.readthedocs.io/)
- [Ethers.js 文档](https://docs.ethers.org/)




