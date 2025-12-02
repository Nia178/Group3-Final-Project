# 部署指南

本指南将帮助你将医疗记录管理 DApp 部署到以太坊网络和云区块链平台。

## 📋 目录

1. [准备工作](#准备工作)
2. [部署到以太坊测试网](#部署到以太坊测试网)
3. [部署到以太坊主网](#部署到以太坊主网)
4. [部署到云平台](#部署到云平台)
5. [验证合约](#验证合约)
6. [部署到IPFS](#部署到ipfs)

## 准备工作

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 到 `.env`:

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入以下信息:

```env
# 部署账户私钥（不要泄露！）
PRIVATE_KEY=your_private_key_here

# Infura 项目ID（从 https://infura.io 获取）
INFURA_PROJECT_ID=your_infura_project_id

# Etherscan API Key（从 https://etherscan.io/myapikey 获取）
ETHERSCAN_API_KEY=your_etherscan_api_key

# Polygonscan API Key（可选）
POLYGONSCAN_API_KEY=your_polygonscan_api_key
```

### 3. 获取测试ETH

#### Sepolia 测试网
- [Alchemy Sepolia Faucet](https://sepoliafaucet.com/)
- [Infura Sepolia Faucet](https://www.infura.io/faucet/sepolia)

#### Goerli 测试网
- [Goerli Faucet](https://goerlifaucet.com/)

### 4. 编译合约

```bash
npm run compile
```

## 部署到以太坊测试网

### Sepolia 测试网（推荐）

Sepolia 是以太坊官方推荐的测试网，替代了已弃用的 Ropsten。

```bash
npm run deploy:sepolia
```

部署完成后，你会看到:

```
部署账户: 0x...
账户余额: X.XX ETH

✓ MedicalRecords 合约已部署到: 0x...
✓ ConsentManagement 合约已部署到: 0x...
✓ AuditLog 合约已部署到: 0x...

部署信息已保存到: deployments/sepolia-latest.json
```

### Goerli 测试网

```bash
npm run deploy:goerli
```

### Mumbai 测试网（Polygon）

```bash
npm run deploy:mumbai
```

## 部署到以太坊主网

⚠️ **警告**: 部署到主网需要真实的 ETH，请确保:
1. 已充分测试合约
2. 进行了安全审计
3. 准备了足够的 ETH 支付 gas 费用

```bash
npm run deploy:mainnet
```

预估 gas 费用:
- MedicalRecords: ~3,000,000 gas
- ConsentManagement: ~2,000,000 gas
- AuditLog: ~1,000,000 gas

总计约 6,000,000 gas，按当前 gas 价格计算费用。

## 部署到云平台

### AWS Managed Blockchain

#### 1. 创建网络

```bash
# 安装 AWS CLI
aws configure

# 创建 Managed Blockchain 网络
aws managedblockchain create-network \
  --network-configuration '{
    "Name": "MedicalRecordsNetwork",
    "Framework": "ETHEREUM",
    "FrameworkVersion": "1.9",
    "VotingPolicy": {
      "ApprovalThresholdPolicy": {
        "ThresholdPercentage": 50,
        "ProposalDurationInHours": 24,
        "ThresholdComparator": "GREATER_THAN"
      }
    }
  }'
```

#### 2. 配置 Hardhat

在 `hardhat.config.js` 添加:

```javascript
aws: {
  url: process.env.AWS_BLOCKCHAIN_ENDPOINT,
  accounts: [process.env.PRIVATE_KEY],
  chainId: parseInt(process.env.AWS_CHAIN_ID)
}
```

#### 3. 部署

```bash
npx hardhat run scripts/deploy.js --network aws
```

### Azure Blockchain Service

#### 1. 创建 Azure Blockchain 实例

通过 Azure Portal 创建:
1. 搜索 "Azure Blockchain Service"
2. 创建新资源
3. 选择 Ethereum (Quorum)
4. 配置网络参数

#### 2. 获取连接信息

```bash
# 获取 RPC 端点
az blockchain member show \
  --resource-group myResourceGroup \
  --name myBlockchainMember \
  --query 'nodeEndpoints'
```

#### 3. 配置并部署

```javascript
// hardhat.config.js
azure: {
  url: process.env.AZURE_BLOCKCHAIN_ENDPOINT,
  accounts: [process.env.PRIVATE_KEY]
}
```

```bash
npx hardhat run scripts/deploy.js --network azure
```

### Google Cloud Blockchain Node Engine

#### 1. 创建节点

```bash
gcloud blockchain-node-engine nodes create my-ethereum-node \
  --location=us-central1 \
  --blockchain-type=ETHEREUM \
  --network=MAINNET
```

#### 2. 获取端点

```bash
gcloud blockchain-node-engine nodes describe my-ethereum-node \
  --location=us-central1
```

#### 3. 部署

```javascript
// hardhat.config.js
gcp: {
  url: process.env.GCP_BLOCKCHAIN_ENDPOINT,
  accounts: [process.env.PRIVATE_KEY]
}
```

```bash
npx hardhat run scripts/deploy.js --network gcp
```

## 验证合约

### Etherscan 验证

部署到以太坊网络后，验证合约源代码:

```bash
# Sepolia
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>

# 主网
npx hardhat verify --network mainnet <CONTRACT_ADDRESS>
```

### 带构造函数参数的验证

如果合约有构造函数参数:

```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS> "arg1" "arg2"
```

### 验证所有合约

```bash
# 从部署文件读取地址并验证
node scripts/verify-all.js sepolia
```

## 部署到 IPFS

### 1. 构建前端

```bash
cd frontend
npm install
npm run build
```

### 2. 部署到 IPFS

#### 使用 Pinata

```bash
# 安装 Pinata SDK
npm install @pinata/sdk

# 上传到 Pinata
node scripts/deploy-to-ipfs.js
```

#### 使用 IPFS Desktop

1. 安装 [IPFS Desktop](https://docs.ipfs.io/install/ipfs-desktop/)
2. 添加 `frontend/build` 文件夹
3. 固定（Pin）内容
4. 获取 IPFS 哈希

### 3. 访问 DApp

通过 IPFS 网关访问:

```
https://ipfs.io/ipfs/<YOUR_IPFS_HASH>
https://gateway.pinata.cloud/ipfs/<YOUR_IPFS_HASH>
```

### 4. 配置自定义域名

#### 使用 Cloudflare

1. 在 Cloudflare 添加 CNAME 记录:
   ```
   Type: CNAME
   Name: dapp
   Content: cloudflare-ipfs.com
   ```

2. 添加 TXT 记录:
   ```
   Type: TXT
   Name: _dnslink.dapp
   Content: dnslink=/ipfs/<YOUR_IPFS_HASH>
   ```

3. 访问: `https://dapp.yourdomain.com`

#### 使用 ENS

1. 注册 ENS 域名
2. 设置 Content Hash 为 IPFS 哈希
3. 通过 ENS 访问: `https://yourdomain.eth.link`

## 部署后检查清单

- [ ] 合约已成功部署
- [ ] 合约地址已记录
- [ ] 合约已在区块浏览器上验证
- [ ] 部署信息已保存到 `deployments/` 目录
- [ ] 前端配置已更新合约地址
- [ ] 测试所有主要功能
- [ ] 文档已更新
- [ ] 备份私钥和部署信息

## 故障排除

### Gas 费用过高

```bash
# 检查当前 gas 价格
npx hardhat run scripts/check-gas.js

# 等待 gas 价格降低
# 使用 https://etherscan.io/gastracker 监控
```

### 部署失败

```bash
# 检查账户余额
npx hardhat run scripts/check-balance.js --network sepolia

# 增加 gas limit
# 在 hardhat.config.js 中设置:
gas: 6000000
```

### 验证失败

```bash
# 确保编译器版本匹配
# 检查 hardhat.config.js 中的 solidity 版本

# 手动验证
# 访问 Etherscan，使用 "Verify & Publish" 功能
```

## 安全建议

1. **永远不要提交 `.env` 文件到版本控制**
2. **使用硬件钱包部署到主网**
3. **在主网部署前进行完整的安全审计**
4. **使用多签钱包管理合约**
5. **实施紧急暂停机制**
6. **定期备份部署信息和私钥**

## 成本估算

### 测试网
- 免费（使用测试 ETH）

### 以太坊主网
- 部署成本: ~0.1-0.3 ETH（取决于 gas 价格）
- 每次交易: ~0.001-0.01 ETH

### 云平台
- AWS Managed Blockchain: ~$30-300/月
- Azure Blockchain Service: ~$50-500/月
- Google Cloud: 按使用量计费

## 下一步

1. [配置前端应用](./FRONTEND_SETUP.md)
2. [集成 IPFS](./IPFS_INTEGRATION.md)
3. [用户指南](./USER_GUIDE.md)
4. [API 文档](./API_DOCUMENTATION.md)
