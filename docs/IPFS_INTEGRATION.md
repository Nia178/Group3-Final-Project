# IPFS 集成指南

本指南介绍如何将 IPFS 集成到医疗记录管理 DApp 中，实现去中心化存储。

## 📋 为什么使用 IPFS？

1. **去中心化**: 数据不依赖单一服务器
2. **内容寻址**: 通过内容哈希访问，确保数据完整性
3. **隐私保护**: 可以加密数据后再上传
4. **成本效益**: 相比链上存储更经济
5. **持久化**: 通过 Pinning 服务确保数据可用性

## 🏗️ 架构设计

```
患者数据 → 加密 → IPFS 上传 → 获取哈希 → 存储到区块链
                                              ↓
                                        智能合约存储哈希
                                              ↓
查询记录 → 从区块链获取哈希 → 从 IPFS 下载 → 解密 → 显示数据
```

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install ipfs-http-client
npm install @pinata/sdk
npm install crypto-js  # 用于加密
```

### 2. 配置 IPFS

#### 选项 A: 使用本地 IPFS 节点

```bash
# 安装 IPFS
# Windows: 下载 https://dist.ipfs.io/#go-ipfs
# Mac: brew install ipfs
# Linux: wget https://dist.ipfs.io/go-ipfs/...

# 初始化
ipfs init

# 启动守护进程
ipfs daemon
```

#### 选项 B: 使用 Pinata（推荐）

1. 注册 [Pinata](https://pinata.cloud/)
2. 获取 API Key 和 Secret
3. 配置 `.env`:

```env
PINATA_API_KEY=your_api_key
PINATA_SECRET_KEY=your_secret_key
```

#### 选项 C: 使用 Infura IPFS

1. 在 [Infura](https://infura.io/) 创建 IPFS 项目
2. 获取项目 ID 和密钥
3. 配置 `.env`:

```env
IPFS_PROJECT_ID=your_project_id
IPFS_PROJECT_SECRET=your_project_secret
```

## 💻 代码实现

### 1. IPFS 工具类

创建 `utils/ipfs.js`:

```javascript
const { create } = require('ipfs-http-client');
const CryptoJS = require('crypto-js');

// 配置 IPFS 客户端
const ipfs = create({
  host: 'ipfs.infura.io',
  port: 5001,
  protocol: 'https',
  headers: {
    authorization: 'Basic ' + Buffer.from(
      process.env.IPFS_PROJECT_ID + ':' + process.env.IPFS_PROJECT_SECRET
    ).toString('base64')
  }
});

/**
 * 加密数据
 */
function encryptData(data, password) {
  return CryptoJS.AES.encrypt(
    JSON.stringify(data),
    password
  ).toString();
}

/**
 * 解密数据
 */
function decryptData(encryptedData, password) {
  const bytes = CryptoJS.AES.decrypt(encryptedData, password);
  return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
}

/**
 * 上传到 IPFS
 */
async function uploadToIPFS(data, password) {
  try {
    // 加密数据
    const encryptedData = encryptData(data, password);
    
    // 上传到 IPFS
    const result = await ipfs.add(encryptedData);
    
    console.log('IPFS Hash:', result.path);
    return result.path;
  } catch (error) {
    console.error('上传到 IPFS 失败:', error);
    throw error;
  }
}

/**
 * 从 IPFS 下载
 */
async function downloadFromIPFS(hash, password) {
  try {
    // 从 IPFS 获取数据
    const chunks = [];
    for await (const chunk of ipfs.cat(hash)) {
      chunks.push(chunk);
    }
    
    const encryptedData = Buffer.concat(chunks).toString();
    
    // 解密数据
    const data = decryptData(encryptedData, password);
    
    return data;
  } catch (error) {
    console.error('从 IPFS 下载失败:', error);
    throw error;
  }
}

/**
 * 固定文件（确保持久化）
 */
async function pinFile(hash) {
  try {
    await ipfs.pin.add(hash);
    console.log('文件已固定:', hash);
  } catch (error) {
    console.error('固定文件失败:', error);
    throw error;
  }
}

module.exports = {
  uploadToIPFS,
  downloadFromIPFS,
  pinFile,
  encryptData,
  decryptData
};
```

### 2. 使用 Pinata

创建 `utils/pinata.js`:

```javascript
const pinataSDK = require('@pinata/sdk');
const CryptoJS = require('crypto-js');

const pinata = new pinataSDK(
  process.env.PINATA_API_KEY,
  process.env.PINATA_SECRET_KEY
);

/**
 * 测试连接
 */
async function testConnection() {
  try {
    const result = await pinata.testAuthentication();
    console.log('Pinata 连接成功:', result);
    return true;
  } catch (error) {
    console.error('Pinata 连接失败:', error);
    return false;
  }
}

/**
 * 上传 JSON 到 Pinata
 */
async function uploadJSON(data, password, metadata = {}) {
  try {
    // 加密数据
    const encryptedData = CryptoJS.AES.encrypt(
      JSON.stringify(data),
      password
    ).toString();
    
    const options = {
      pinataMetadata: {
        name: metadata.name || 'medical-record',
        keyvalues: metadata.keyvalues || {}
      },
      pinataOptions: {
        cidVersion: 1
      }
    };
    
    const result = await pinata.pinJSONToIPFS(
      { encryptedData },
      options
    );
    
    console.log('Pinata Hash:', result.IpfsHash);
    return result.IpfsHash;
  } catch (error) {
    console.error('上传到 Pinata 失败:', error);
    throw error;
  }
}

/**
 * 从 Pinata 下载
 */
async function downloadJSON(hash, password) {
  try {
    // 通过网关获取数据
    const response = await fetch(
      `https://gateway.pinata.cloud/ipfs/${hash}`
    );
    const jsonData = await response.json();
    
    // 解密数据
    const bytes = CryptoJS.AES.decrypt(
      jsonData.encryptedData,
      password
    );
    const decryptedData = JSON.parse(
      bytes.toString(CryptoJS.enc.Utf8)
    );
    
    return decryptedData;
  } catch (error) {
    console.error('从 Pinata 下载失败:', error);
    throw error;
  }
}

/**
 * 列出所有固定的文件
 */
async function listPinnedFiles() {
  try {
    const result = await pinata.pinList({
      status: 'pinned'
    });
    return result.rows;
  } catch (error) {
    console.error('列出文件失败:', error);
    throw error;
  }
}

/**
 * 取消固定
 */
async function unpinFile(hash) {
  try {
    await pinata.unpin(hash);
    console.log('已取消固定:', hash);
  } catch (error) {
    console.error('取消固定失败:', error);
    throw error;
  }
}

module.exports = {
  testConnection,
  uploadJSON,
  downloadJSON,
  listPinnedFiles,
  unpinFile
};
```

### 3. 集成到智能合约交互

创建 `scripts/create-record-with-ipfs.js`:

```javascript
const hre = require("hardhat");
const { uploadJSON } = require("../utils/pinata");
const fs = require("fs");
const path = require("path");

async function main() {
  // 读取部署信息
  const deploymentInfo = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "..", "deployments", `${hre.network.name}-latest.json`),
      "utf8"
    )
  );

  const [deployer, patient, provider] = await hre.ethers.getSigners();

  // 连接到合约
  const MedicalRecords = await hre.ethers.getContractFactory("MedicalRecords");
  const medicalRecords = MedicalRecords.attach(
    deploymentInfo.contracts.MedicalRecords.address
  );

  // 准备医疗数据
  const medicalData = {
    patientName: "张三",
    age: 35,
    gender: "男",
    bloodType: "A+",
    allergies: ["青霉素"],
    medicalHistory: [
      {
        date: "2024-01-15",
        diagnosis: "感冒",
        treatment: "休息，多喝水",
        doctor: "李医生"
      }
    ],
    currentMedications: ["维生素C"],
    vitalSigns: {
      bloodPressure: "120/80",
      heartRate: 72,
      temperature: 36.5
    },
    timestamp: new Date().toISOString()
  };

  console.log("正在上传医疗数据到 IPFS...");
  
  // 使用患者地址作为加密密码（实际应用中应使用更安全的方式）
  const password = patient.address;
  
  // 上传到 IPFS
  const ipfsHash = await uploadJSON(medicalData, password, {
    name: `medical-record-${Date.now()}`,
    keyvalues: {
      patient: patient.address,
      recordType: "初诊记录"
    }
  });

  console.log("✓ IPFS Hash:", ipfsHash);

  // 创建区块链记录
  console.log("\n正在创建区块链记录...");
  
  const providerContract = medicalRecords.connect(provider);
  const tx = await providerContract.createRecord(
    patient.address,
    ipfsHash,
    "初诊记录"
  );
  
  const receipt = await tx.wait();
  
  // 获取记录ID
  const event = receipt.logs.find(log => {
    try {
      return medicalRecords.interface.parseLog(log).name === "RecordCreated";
    } catch {
      return false;
    }
  });
  
  const recordId = medicalRecords.interface.parseLog(event).args.recordId;
  
  console.log("✓ 记录ID:", recordId.toString());
  console.log("✓ 交易哈希:", receipt.hash);
  
  console.log("\n记录创建成功！");
  console.log("IPFS Hash:", ipfsHash);
  console.log("Record ID:", recordId.toString());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

## 🔐 安全最佳实践

### 1. 加密策略

```javascript
// 使用患者的公钥加密
const encryptWithPublicKey = (data, publicKey) => {
  // 实现公钥加密
};

// 使用对称密钥加密，然后用公钥加密对称密钥
const hybridEncryption = (data, publicKey) => {
  const symmetricKey = generateRandomKey();
  const encryptedData = encryptAES(data, symmetricKey);
  const encryptedKey = encryptRSA(symmetricKey, publicKey);
  
  return {
    encryptedData,
    encryptedKey
  };
};
```

### 2. 访问控制

```javascript
// 只有授权用户才能解密
async function getDecryptedRecord(recordId, userPrivateKey) {
  // 1. 从区块链获取记录
  const record = await medicalRecords.getRecord(recordId);
  
  // 2. 检查访问权限
  const hasAccess = await medicalRecords.checkAccess(
    record.patient,
    userAddress
  );
  
  if (!hasAccess) {
    throw new Error("无访问权限");
  }
  
  // 3. 从 IPFS 下载
  const encryptedData = await downloadFromIPFS(record.ipfsHash);
  
  // 4. 解密
  const decryptedData = decrypt(encryptedData, userPrivateKey);
  
  return decryptedData;
}
```

### 3. 数据完整性验证

```javascript
// 计算数据哈希
const calculateHash = (data) => {
  return CryptoJS.SHA256(JSON.stringify(data)).toString();
};

// 验证数据完整性
const verifyIntegrity = (data, expectedHash) => {
  const actualHash = calculateHash(data);
  return actualHash === expectedHash;
};
```

## 📱 前端集成示例

```javascript
import { create } from 'ipfs-http-client';
import CryptoJS from 'crypto-js';

// 上传医疗记录
async function uploadMedicalRecord(recordData, password) {
  try {
    // 加密
    const encrypted = CryptoJS.AES.encrypt(
      JSON.stringify(recordData),
      password
    ).toString();
    
    // 上传到 IPFS
    const ipfs = create({ url: 'https://ipfs.infura.io:5001' });
    const { path } = await ipfs.add(encrypted);
    
    // 存储到区块链
    const tx = await medicalRecordsContract.createRecord(
      patientAddress,
      path,
      recordData.type
    );
    
    await tx.wait();
    
    return path;
  } catch (error) {
    console.error('上传失败:', error);
    throw error;
  }
}

// 下载医疗记录
async function downloadMedicalRecord(recordId, password) {
  try {
    // 从区块链获取 IPFS 哈希
    const record = await medicalRecordsContract.getRecord(recordId);
    
    // 从 IPFS 下载
    const response = await fetch(
      `https://ipfs.io/ipfs/${record.ipfsHash}`
    );
    const encrypted = await response.text();
    
    // 解密
    const bytes = CryptoJS.AES.decrypt(encrypted, password);
    const decrypted = JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
    
    return decrypted;
  } catch (error) {
    console.error('下载失败:', error);
    throw error;
  }
}
```

## 🧪 测试

创建 `test/ipfs.test.js`:

```javascript
const { expect } = require("chai");
const { uploadJSON, downloadJSON } = require("../utils/pinata");

describe("IPFS Integration", function () {
  it("应该能够上传和下载数据", async function () {
    const testData = {
      name: "测试患者",
      diagnosis: "测试诊断"
    };
    
    const password = "test-password";
    
    // 上传
    const hash = await uploadJSON(testData, password);
    expect(hash).to.be.a('string');
    
    // 下载
    const downloaded = await downloadJSON(hash, password);
    expect(downloaded).to.deep.equal(testData);
  });
});
```

## 📊 性能优化

1. **批量上传**: 将多个小文件打包上传
2. **CDN 加速**: 使用 IPFS 网关 CDN
3. **缓存策略**: 本地缓存常用数据
4. **压缩**: 上传前压缩数据

## 🔗 IPFS 网关

公共网关:
- `https://ipfs.io/ipfs/{hash}`
- `https://gateway.pinata.cloud/ipfs/{hash}`
- `https://cloudflare-ipfs.com/ipfs/{hash}`
- `https://dweb.link/ipfs/{hash}`

## 💡 最佳实践

1. **始终加密敏感数据**
2. **使用 Pinning 服务确保数据可用性**
3. **实施访问控制**
4. **定期备份 IPFS 哈希**
5. **监控存储成本**
6. **实施数据保留策略**

## 📚 相关资源

- [IPFS 文档](https://docs.ipfs.io/)
- [Pinata 文档](https://docs.pinata.cloud/)
- [Infura IPFS](https://infura.io/product/ipfs)
- [Web3.Storage](https://web3.storage/)
