// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title MedicalRecords
 * @dev 安全的电子病历管理智能合约
 * @notice 该合约允许患者控制其医疗数据，并在授权的情况下与医疗机构共享
 */
contract MedicalRecords {
    
    // 患者医疗记录结构
    struct MedicalRecord {
        uint256 recordId;
        address patient;
        string ipfsHash;        // IPFS上存储的加密医疗数据哈希
        uint256 timestamp;
        string recordType;      // 病史、诊断、处方等
        address createdBy;      // 创建记录的医疗机构
        bool isActive;
    }
    
    // 医疗机构结构
    struct HealthcareProvider {
        address providerAddress;
        string name;
        string licenseNumber;
        bool isVerified;
        uint256 registrationDate;
    }
    
    // 访问权限结构
    struct AccessPermission {
        address provider;
        uint256 grantedAt;
        uint256 expiresAt;
        bool isActive;
        string purpose;         // 访问目的
    }
    
    // 状态变量
    address public admin;
    uint256 public recordCounter;
    
    // 映射
    mapping(uint256 => MedicalRecord) public records;
    mapping(address => uint256[]) public patientRecords;
    mapping(address => HealthcareProvider) public healthcareProviders;
    mapping(address => bool) public isRegisteredProvider;
    mapping(address => mapping(address => AccessPermission)) public accessPermissions;
    mapping(address => address[]) public patientAuthorizedProviders;
    
    // 事件
    event RecordCreated(
        uint256 indexed recordId,
        address indexed patient,
        address indexed provider,
        string recordType,
        uint256 timestamp
    );
    
    event AccessGranted(
        address indexed patient,
        address indexed provider,
        uint256 grantedAt,
        uint256 expiresAt,
        string purpose
    );
    
    event AccessRevoked(
        address indexed patient,
        address indexed provider,
        uint256 revokedAt
    );
    
    event ProviderRegistered(
        address indexed provider,
        string name,
        string licenseNumber,
        uint256 timestamp
    );
    
    event ProviderVerified(
        address indexed provider,
        uint256 timestamp
    );
    
    event RecordAccessed(
        uint256 indexed recordId,
        address indexed patient,
        address indexed provider,
        uint256 timestamp
    );
    
    // 修饰符
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }
    
    modifier onlyPatient(address _patient) {
        require(msg.sender == _patient, "Only patient can perform this action");
        _;
    }
    
    modifier onlyVerifiedProvider() {
        require(
            isRegisteredProvider[msg.sender] && 
            healthcareProviders[msg.sender].isVerified,
            "Only verified healthcare providers can perform this action"
        );
        _;
    }
    
    modifier hasAccess(address _patient) {
        require(
            msg.sender == _patient || 
            (accessPermissions[_patient][msg.sender].isActive &&
             accessPermissions[_patient][msg.sender].expiresAt > block.timestamp),
            "No access permission"
        );
        _;
    }
    
    // 构造函数
    constructor() {
        admin = msg.sender;
        recordCounter = 0;
    }
    
    /**
     * @dev 注册医疗机构
     * @param _name 机构名称
     * @param _licenseNumber 执照号码
     */
    function registerProvider(
        string memory _name,
        string memory _licenseNumber
    ) external {
        require(!isRegisteredProvider[msg.sender], "Provider already registered");
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(bytes(_licenseNumber).length > 0, "License number cannot be empty");
        
        healthcareProviders[msg.sender] = HealthcareProvider({
            providerAddress: msg.sender,
            name: _name,
            licenseNumber: _licenseNumber,
            isVerified: false,
            registrationDate: block.timestamp
        });
        
        isRegisteredProvider[msg.sender] = true;
        
        emit ProviderRegistered(msg.sender, _name, _licenseNumber, block.timestamp);
    }
    
    /**
     * @dev 管理员验证医疗机构
     * @param _provider 医疗机构地址
     */
    function verifyProvider(address _provider) external onlyAdmin {
        require(isRegisteredProvider[_provider], "Provider not registered");
        require(!healthcareProviders[_provider].isVerified, "Provider already verified");
        
        healthcareProviders[_provider].isVerified = true;
        
        emit ProviderVerified(_provider, block.timestamp);
    }
    
    /**
     * @dev 创建医疗记录
     * @param _patient 患者地址
     * @param _ipfsHash IPFS哈希
     * @param _recordType 记录类型
     */
    function createRecord(
        address _patient,
        string memory _ipfsHash,
        string memory _recordType
    ) external onlyVerifiedProvider returns (uint256) {
        require(_patient != address(0), "Invalid patient address");
        require(bytes(_ipfsHash).length > 0, "IPFS hash cannot be empty");
        require(bytes(_recordType).length > 0, "Record type cannot be empty");
        
        recordCounter++;
        
        records[recordCounter] = MedicalRecord({
            recordId: recordCounter,
            patient: _patient,
            ipfsHash: _ipfsHash,
            timestamp: block.timestamp,
            recordType: _recordType,
            createdBy: msg.sender,
            isActive: true
        });
        
        patientRecords[_patient].push(recordCounter);
        
        emit RecordCreated(
            recordCounter,
            _patient,
            msg.sender,
            _recordType,
            block.timestamp
        );
        
        return recordCounter;
    }
    
    /**
     * @dev 患者授权医疗机构访问
     * @param _provider 医疗机构地址
     * @param _duration 访问持续时间（秒）
     * @param _purpose 访问目的
     */
    function grantAccess(
        address _provider,
        uint256 _duration,
        string memory _purpose
    ) external {
        require(isRegisteredProvider[_provider], "Provider not registered");
        require(
            healthcareProviders[_provider].isVerified,
            "Provider not verified"
        );
        require(_duration > 0, "Duration must be greater than 0");
        require(bytes(_purpose).length > 0, "Purpose cannot be empty");
        
        uint256 expiresAt = block.timestamp + _duration;
        
        accessPermissions[msg.sender][_provider] = AccessPermission({
            provider: _provider,
            grantedAt: block.timestamp,
            expiresAt: expiresAt,
            isActive: true,
            purpose: _purpose
        });
        
        // 添加到授权列表
        bool alreadyAuthorized = false;
        address[] memory authorized = patientAuthorizedProviders[msg.sender];
        for (uint i = 0; i < authorized.length; i++) {
            if (authorized[i] == _provider) {
                alreadyAuthorized = true;
                break;
            }
        }
        
        if (!alreadyAuthorized) {
            patientAuthorizedProviders[msg.sender].push(_provider);
        }
        
        emit AccessGranted(msg.sender, _provider, block.timestamp, expiresAt, _purpose);
    }
    
    /**
     * @dev 患者撤销访问权限
     * @param _provider 医疗机构地址
     */
    function revokeAccess(address _provider) external {
        require(
            accessPermissions[msg.sender][_provider].isActive,
            "No active access permission"
        );
        
        accessPermissions[msg.sender][_provider].isActive = false;
        
        emit AccessRevoked(msg.sender, _provider, block.timestamp);
    }
    
    /**
     * @dev 获取患者的所有记录ID
     * @param _patient 患者地址
     */
    function getPatientRecords(address _patient) 
        external 
        view 
        hasAccess(_patient)
        returns (uint256[] memory) 
    {
        return patientRecords[_patient];
    }
    
    /**
     * @dev 获取记录详情
     * @param _recordId 记录ID
     */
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
    {
        MedicalRecord memory record = records[_recordId];
        require(record.isActive, "Record not found or inactive");
        require(
            msg.sender == record.patient || 
            (accessPermissions[record.patient][msg.sender].isActive &&
             accessPermissions[record.patient][msg.sender].expiresAt > block.timestamp),
            "No access permission"
        );
        
        return (
            record.recordId,
            record.patient,
            record.ipfsHash,
            record.timestamp,
            record.recordType,
            record.createdBy,
            record.isActive
        );
    }
    
    /**
     * @dev 记录访问日志（触发事件）
     * @param _recordId 记录ID
     */
    function logAccess(uint256 _recordId) external {
        MedicalRecord memory record = records[_recordId];
        require(record.isActive, "Record not found or inactive");
        require(
            msg.sender == record.patient || 
            (accessPermissions[record.patient][msg.sender].isActive &&
             accessPermissions[record.patient][msg.sender].expiresAt > block.timestamp),
            "No access permission"
        );
        
        emit RecordAccessed(_recordId, record.patient, msg.sender, block.timestamp);
    }
    
    /**
     * @dev 检查访问权限
     * @param _patient 患者地址
     * @param _provider 医疗机构地址
     */
    function checkAccess(address _patient, address _provider) 
        external 
        view 
        returns (bool hasPermission, uint256 expiresAt) 
    {
        AccessPermission memory permission = accessPermissions[_patient][_provider];
        
        if (permission.isActive && permission.expiresAt > block.timestamp) {
            return (true, permission.expiresAt);
        }
        
        return (false, 0);
    }
    
    /**
     * @dev 获取患者授权的所有医疗机构
     * @param _patient 患者地址
     */
    function getAuthorizedProviders(address _patient) 
        external 
        view 
        returns (address[] memory) 
    {
        require(msg.sender == _patient, "Only patient can view authorized providers");
        return patientAuthorizedProviders[_patient];
    }
    
    /**
     * @dev 获取医疗机构信息
     * @param _provider 医疗机构地址
     */
    function getProviderInfo(address _provider) 
        external 
        view 
        returns (
            string memory name,
            string memory licenseNumber,
            bool isVerified,
            uint256 registrationDate
        ) 
    {
        require(isRegisteredProvider[_provider], "Provider not registered");
        HealthcareProvider memory provider = healthcareProviders[_provider];
        
        return (
            provider.name,
            provider.licenseNumber,
            provider.isVerified,
            provider.registrationDate
        );
    }
    
    /**
     * @dev 更新管理员
     * @param _newAdmin 新管理员地址
     */
    function transferAdmin(address _newAdmin) external onlyAdmin {
        require(_newAdmin != address(0), "Invalid admin address");
        admin = _newAdmin;
    }
    
    /**
     * @dev 停用记录（软删除）
     * @param _recordId 记录ID
     */
    function deactivateRecord(uint256 _recordId) external {
        MedicalRecord storage record = records[_recordId];
        require(
            msg.sender == record.patient || msg.sender == admin,
            "Only patient or admin can deactivate record"
        );
        require(record.isActive, "Record already inactive");
        
        record.isActive = false;
    }
}
