# 智能合约 API 文档

本文档详细说明了医疗记录管理系统的智能合约接口。

## MedicalRecords 合约

主合约，负责医疗记录管理、医疗机构注册和访问控制。

### 状态变量

```solidity
address public admin;                    // 管理员地址
uint256 public recordCounter;            // 记录计数器
```

### 数据结构

#### MedicalRecord

```solidity
struct MedicalRecord {
    uint256 recordId;        // 记录ID
    address patient;         // 患者地址
    string ipfsHash;         // IPFS哈希
    uint256 timestamp;       // 时间戳
    string recordType;       // 记录类型
    address createdBy;       // 创建者地址
    bool isActive;           // 是否激活
}
```

#### HealthcareProvider

```solidity
struct HealthcareProvider {
    address providerAddress;  // 医疗机构地址
    string name;             // 机构名称
    string licenseNumber;    // 执照号码
    bool isVerified;         // 是否已验证
    uint256 registrationDate; // 注册日期
}
```

#### AccessPermission

```solidity
struct AccessPermission {
    address provider;        // 医疗机构地址
    uint256 grantedAt;      // 授权时间
    uint256 expiresAt;      // 过期时间
    bool isActive;          // 是否激活
    string purpose;         // 访问目的
}
```

### 函数

#### registerProvider

注册医疗机构。

```solidity
function registerProvider(
    string memory _name,
    string memory _licenseNumber
) external
```

**参数:**
- `_name`: 机构名称
- `_licenseNumber`: 执照号码

**事件:** `ProviderRegistered`

**示例:**
```javascript
await medicalRecords.registerProvider(
    "北京协和医院",
    "LICENSE-001-2024"
);
```

#### verifyProvider

管理员验证医疗机构。

```solidity
function verifyProvider(address _provider) external onlyAdmin
```

**参数:**
- `_provider`: 医疗机构地址

**权限:** 仅管理员

**事件:** `ProviderVerified`

**示例:**
```javascript
await medicalRecords.verifyProvider(providerAddress);
```

#### createRecord

创建医疗记录。

```solidity
function createRecord(
    address _patient,
    string memory _ipfsHash,
    string memory _recordType
) external onlyVerifiedProvider returns (uint256)
```

**参数:**
- `_patient`: 患者地址
- `_ipfsHash`: IPFS哈希
- `_recordType`: 记录类型

**返回:** 记录ID

**权限:** 仅已验证的医疗机构

**事件:** `RecordCreated`

**示例:**
```javascript
const tx = await medicalRecords.createRecord(
    patientAddress,
    "QmXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXx",
    "初诊记录"
);
const receipt = await tx.wait();
```

#### grantAccess

患者授权医疗机构访问。

```solidity
function grantAccess(
    address _provider,
    uint256 _duration,
    string memory _purpose
) external
```

**参数:**
- `_provider`: 医疗机构地址
- `_duration`: 访问持续时间（秒）
- `_purpose`: 访问目的

**事件:** `AccessGranted`

**示例:**
```javascript
const oneWeek = 7 * 24 * 60 * 60;
await medicalRecords.grantAccess(
    providerAddress,
    oneWeek,
    "定期复查"
);
```

#### revokeAccess

患者撤销访问权限。

```solidity
function revokeAccess(address _provider) external
```

**参数:**
- `_provider`: 医疗机构地址

**事件:** `AccessRevoked`

**示例:**
```javascript
await medicalRecords.revokeAccess(providerAddress);
```

#### getPatientRecords

获取患者的所有记录ID。

```solidity
function getPatientRecords(address _patient) 
    external 
    view 
    hasAccess(_patient)
    returns (uint256[] memory)
```

**参数:**
- `_patient`: 患者地址

**返回:** 记录ID数组

**权限:** 需要访问权限

**示例:**
```javascript
const recordIds = await medicalRecords.getPatientRecords(patientAddress);
```

#### getRecord

获取记录详情。

```solidity
function getRecord(uint256 _recordId) 
    external 
    view 
    returns (
        uint256 recordId,
        address patient,
        string memory ipfsHash,
        uint256 timestamp,
        string memory recordType,
        address createdBy,
        bool isActive
    )
```

**参数:**
- `_recordId`: 记录ID

**返回:** 记录详情

**权限:** 需要访问权限

**示例:**
```javascript
const record = await medicalRecords.getRecord(1);
console.log("患者:", record.patient);
console.log("IPFS哈希:", record.ipfsHash);
```

#### checkAccess

检查访问权限。

```solidity
function checkAccess(address _patient, address _provider) 
    external 
    view 
    returns (bool hasPermission, uint256 expiresAt)
```

**参数:**
- `_patient`: 患者地址
- `_provider`: 医疗机构地址

**返回:**
- `hasPermission`: 是否有权限
- `expiresAt`: 过期时间

**示例:**
```javascript
const [hasPermission, expiresAt] = await medicalRecords.checkAccess(
    patientAddress,
    providerAddress
);
```

#### getProviderInfo

获取医疗机构信息。

```solidity
function getProviderInfo(address _provider) 
    external 
    view 
    returns (
        string memory name,
        string memory licenseNumber,
        bool isVerified,
        uint256 registrationDate
    )
```

**参数:**
- `_provider`: 医疗机构地址

**返回:** 医疗机构信息

**示例:**
```javascript
const info = await medicalRecords.getProviderInfo(providerAddress);
console.log("机构名称:", info.name);
console.log("是否已验证:", info.isVerified);
```

### 事件

#### RecordCreated

```solidity
event RecordCreated(
    uint256 indexed recordId,
    address indexed patient,
    address indexed provider,
    string recordType,
    uint256 timestamp
);
```

#### AccessGranted

```solidity
event AccessGranted(
    address indexed patient,
    address indexed provider,
    uint256 grantedAt,
    uint256 expiresAt,
    string purpose
);
```

#### AccessRevoked

```solidity
event AccessRevoked(
    address indexed patient,
    address indexed provider,
    uint256 revokedAt
);
```

## ConsentManagement 合约

管理患者同意记录。

### 枚举

#### ConsentType

```solidity
enum ConsentType {
    VIEW,           // 查看权限
    EDIT,           // 编辑权限
    SHARE,          // 共享权限
    RESEARCH        // 研究使用权限
}
```

#### ConsentStatus

```solidity
enum ConsentStatus {
    PENDING,        // 待处理
    APPROVED,       // 已批准
    REJECTED,       // 已拒绝
    REVOKED         // 已撤销
}
```

### 函数

#### requestConsent

请求同意。

```solidity
function requestConsent(
    address _patient,
    ConsentType _consentType,
    uint256 _duration,
    string memory _purpose,
    string memory _dataCategories
) external returns (uint256)
```

**参数:**
- `_patient`: 患者地址
- `_consentType`: 同意类型
- `_duration`: 有效期（秒）
- `_purpose`: 目的
- `_dataCategories`: 数据类别

**返回:** 同意ID

**事件:** `ConsentRequested`

**示例:**
```javascript
const tx = await consentManagement.requestConsent(
    patientAddress,
    0, // ConsentType.VIEW
    7 * 24 * 60 * 60,
    "查看病历用于复查",
    "病史,诊断记录"
);
```

#### approveConsent

批准同意。

```solidity
function approveConsent(uint256 _consentId) external
```

**参数:**
- `_consentId`: 同意ID

**权限:** 仅患者

**事件:** `ConsentGranted`

**示例:**
```javascript
await consentManagement.approveConsent(consentId);
```

#### rejectConsent

拒绝同意。

```solidity
function rejectConsent(uint256 _consentId, string memory _reason) external
```

**参数:**
- `_consentId`: 同意ID
- `_reason`: 拒绝原因

**权限:** 仅患者

**事件:** `ConsentRejected`

**示例:**
```javascript
await consentManagement.rejectConsent(consentId, "不同意共享此数据");
```

#### revokeConsent

撤销同意。

```solidity
function revokeConsent(uint256 _consentId, string memory _reason) external
```

**参数:**
- `_consentId`: 同意ID
- `_reason`: 撤销原因

**权限:** 仅患者

**事件:** `ConsentRevoked`

**示例:**
```javascript
await consentManagement.revokeConsent(consentId, "不再需要");
```

#### isConsentValid

检查同意是否有效。

```solidity
function isConsentValid(uint256 _consentId) 
    external 
    view 
    returns (bool)
```

**参数:**
- `_consentId`: 同意ID

**返回:** 是否有效

**示例:**
```javascript
const isValid = await consentManagement.isConsentValid(consentId);
```

## AuditLog 合约

记录审计日志。

### 枚举

#### ActionType

```solidity
enum ActionType {
    CREATE,
    READ,
    UPDATE,
    DELETE,
    SHARE,
    GRANT_ACCESS,
    REVOKE_ACCESS
}
```

### 函数

#### createLog

创建审计日志。

```solidity
function createLog(
    address _subject,
    ActionType _actionType,
    uint256 _recordId,
    string memory _details
) external returns (uint256)
```

**参数:**
- `_subject`: 患者地址
- `_actionType`: 操作类型
- `_recordId`: 记录ID
- `_details`: 详情

**返回:** 日志ID

**事件:** `LogCreated`

**示例:**
```javascript
await auditLog.createLog(
    patientAddress,
    1, // ActionType.READ
    recordId,
    "查看患者病历"
);
```

## Gas 费用估算

| 函数 | 估算 Gas |
|------|---------|
| registerProvider | ~100,000 |
| verifyProvider | ~50,000 |
| createRecord | ~150,000 |
| grantAccess | ~100,000 |
| revokeAccess | ~50,000 |
| requestConsent | ~120,000 |
| approveConsent | ~80,000 |
| createLog | ~80,000 |

## 错误处理

常见错误消息:

- `"Only admin can perform this action"` - 仅管理员可执行
- `"Only verified healthcare providers can perform this action"` - 仅已验证的医疗机构可执行
- `"No access permission"` - 无访问权限
- `"Provider already registered"` - 医疗机构已注册
- `"Consent not pending"` - 同意状态不是待处理

## 最佳实践

1. **始终检查返回值和事件**
2. **使用 try-catch 处理错误**
3. **监控 gas 费用**
4. **实施重试机制**
5. **记录所有操作**
