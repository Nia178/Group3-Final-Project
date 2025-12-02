// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title ConsentManagement
 * @dev 患者同意管理合约
 * @notice 管理患者对数据共享的详细同意记录
 */
contract ConsentManagement {
    
    // 同意类型枚举
    enum ConsentType {
        VIEW,           // 查看权限
        EDIT,           // 编辑权限
        SHARE,          // 共享权限
        RESEARCH        // 研究使用权限
    }
    
    // 同意状态枚举
    enum ConsentStatus {
        PENDING,
        APPROVED,
        REJECTED,
        REVOKED
    }
    
    // 同意记录结构
    struct Consent {
        uint256 consentId;
        address patient;
        address provider;
        ConsentType consentType;
        ConsentStatus status;
        uint256 grantedAt;
        uint256 expiresAt;
        string purpose;
        string dataCategories;  // 允许访问的数据类别
        bool isActive;
    }
    
    // 同意历史记录
    struct ConsentHistory {
        uint256 consentId;
        ConsentStatus previousStatus;
        ConsentStatus newStatus;
        uint256 timestamp;
        string reason;
    }
    
    // 状态变量
    uint256 public consentCounter;
    
    // 映射
    mapping(uint256 => Consent) public consents;
    mapping(address => uint256[]) public patientConsents;
    mapping(address => uint256[]) public providerConsents;
    mapping(uint256 => ConsentHistory[]) public consentHistory;
    
    // 事件
    event ConsentRequested(
        uint256 indexed consentId,
        address indexed patient,
        address indexed provider,
        ConsentType consentType,
        uint256 timestamp
    );
    
    event ConsentGranted(
        uint256 indexed consentId,
        address indexed patient,
        address indexed provider,
        uint256 timestamp
    );
    
    event ConsentRevoked(
        uint256 indexed consentId,
        address indexed patient,
        uint256 timestamp,
        string reason
    );
    
    event ConsentExpired(
        uint256 indexed consentId,
        uint256 timestamp
    );
    
    event ConsentRejected(
        uint256 indexed consentId,
        address indexed patient,
        uint256 timestamp,
        string reason
    );
    
    // 修饰符
    modifier onlyPatient(uint256 _consentId) {
        require(
            consents[_consentId].patient == msg.sender,
            "Only patient can perform this action"
        );
        _;
    }
    
    modifier onlyProvider(uint256 _consentId) {
        require(
            consents[_consentId].provider == msg.sender,
            "Only provider can perform this action"
        );
        _;
    }
    
    modifier consentExists(uint256 _consentId) {
        require(_consentId > 0 && _consentId <= consentCounter, "Consent does not exist");
        _;
    }
    
    // 构造函数
    constructor() {
        consentCounter = 0;
    }
    
    /**
     * @dev 请求同意
     * @param _patient 患者地址
     * @param _consentType 同意类型
     * @param _duration 有效期（秒）
     * @param _purpose 目的
     * @param _dataCategories 数据类别
     */
    function requestConsent(
        address _patient,
        ConsentType _consentType,
        uint256 _duration,
        string memory _purpose,
        string memory _dataCategories
    ) external returns (uint256) {
        require(_patient != address(0), "Invalid patient address");
        require(_duration > 0, "Duration must be greater than 0");
        require(bytes(_purpose).length > 0, "Purpose cannot be empty");
        
        consentCounter++;
        
        uint256 expiresAt = block.timestamp + _duration;
        
        consents[consentCounter] = Consent({
            consentId: consentCounter,
            patient: _patient,
            provider: msg.sender,
            consentType: _consentType,
            status: ConsentStatus.PENDING,
            grantedAt: 0,
            expiresAt: expiresAt,
            purpose: _purpose,
            dataCategories: _dataCategories,
            isActive: true
        });
        
        patientConsents[_patient].push(consentCounter);
        providerConsents[msg.sender].push(consentCounter);
        
        // 记录历史
        consentHistory[consentCounter].push(ConsentHistory({
            consentId: consentCounter,
            previousStatus: ConsentStatus.PENDING,
            newStatus: ConsentStatus.PENDING,
            timestamp: block.timestamp,
            reason: "Consent requested"
        }));
        
        emit ConsentRequested(
            consentCounter,
            _patient,
            msg.sender,
            _consentType,
            block.timestamp
        );
        
        return consentCounter;
    }
    
    /**
     * @dev 批准同意
     * @param _consentId 同意ID
     */
    function approveConsent(uint256 _consentId) 
        external 
        consentExists(_consentId)
        onlyPatient(_consentId) 
    {
        Consent storage consent = consents[_consentId];
        require(consent.status == ConsentStatus.PENDING, "Consent not pending");
        require(consent.isActive, "Consent not active");
        
        ConsentStatus previousStatus = consent.status;
        consent.status = ConsentStatus.APPROVED;
        consent.grantedAt = block.timestamp;
        
        // 记录历史
        consentHistory[_consentId].push(ConsentHistory({
            consentId: _consentId,
            previousStatus: previousStatus,
            newStatus: ConsentStatus.APPROVED,
            timestamp: block.timestamp,
            reason: "Consent approved by patient"
        }));
        
        emit ConsentGranted(_consentId, consent.patient, consent.provider, block.timestamp);
    }
    
    /**
     * @dev 拒绝同意
     * @param _consentId 同意ID
     * @param _reason 拒绝原因
     */
    function rejectConsent(uint256 _consentId, string memory _reason) 
        external 
        consentExists(_consentId)
        onlyPatient(_consentId) 
    {
        Consent storage consent = consents[_consentId];
        require(consent.status == ConsentStatus.PENDING, "Consent not pending");
        require(consent.isActive, "Consent not active");
        
        ConsentStatus previousStatus = consent.status;
        consent.status = ConsentStatus.REJECTED;
        consent.isActive = false;
        
        // 记录历史
        consentHistory[_consentId].push(ConsentHistory({
            consentId: _consentId,
            previousStatus: previousStatus,
            newStatus: ConsentStatus.REJECTED,
            timestamp: block.timestamp,
            reason: _reason
        }));
        
        emit ConsentRejected(_consentId, consent.patient, block.timestamp, _reason);
    }
    
    /**
     * @dev 撤销同意
     * @param _consentId 同意ID
     * @param _reason 撤销原因
     */
    function revokeConsent(uint256 _consentId, string memory _reason) 
        external 
        consentExists(_consentId)
        onlyPatient(_consentId) 
    {
        Consent storage consent = consents[_consentId];
        require(consent.status == ConsentStatus.APPROVED, "Consent not approved");
        require(consent.isActive, "Consent already inactive");
        
        ConsentStatus previousStatus = consent.status;
        consent.status = ConsentStatus.REVOKED;
        consent.isActive = false;
        
        // 记录历史
        consentHistory[_consentId].push(ConsentHistory({
            consentId: _consentId,
            previousStatus: previousStatus,
            newStatus: ConsentStatus.REVOKED,
            timestamp: block.timestamp,
            reason: _reason
        }));
        
        emit ConsentRevoked(_consentId, consent.patient, block.timestamp, _reason);
    }
    
    /**
     * @dev 检查同意是否有效
     * @param _consentId 同意ID
     */
    function isConsentValid(uint256 _consentId) 
        external 
        view 
        consentExists(_consentId)
        returns (bool) 
    {
        Consent memory consent = consents[_consentId];
        
        return (
            consent.isActive &&
            consent.status == ConsentStatus.APPROVED &&
            consent.expiresAt > block.timestamp
        );
    }
    
    /**
     * @dev 获取患者的所有同意记录
     * @param _patient 患者地址
     */
    function getPatientConsents(address _patient) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return patientConsents[_patient];
    }
    
    /**
     * @dev 获取医疗机构的所有同意请求
     * @param _provider 医疗机构地址
     */
    function getProviderConsents(address _provider) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return providerConsents[_provider];
    }
    
    /**
     * @dev 获取同意详情
     * @param _consentId 同意ID
     */
    function getConsentDetails(uint256 _consentId) 
        external 
        view 
        consentExists(_consentId)
        returns (
            address patient,
            address provider,
            ConsentType consentType,
            ConsentStatus status,
            uint256 grantedAt,
            uint256 expiresAt,
            string memory purpose,
            string memory dataCategories,
            bool isActive
        ) 
    {
        Consent memory consent = consents[_consentId];
        
        return (
            consent.patient,
            consent.provider,
            consent.consentType,
            consent.status,
            consent.grantedAt,
            consent.expiresAt,
            consent.purpose,
            consent.dataCategories,
            consent.isActive
        );
    }
    
    /**
     * @dev 获取同意历史
     * @param _consentId 同意ID
     */
    function getConsentHistory(uint256 _consentId) 
        external 
        view 
        consentExists(_consentId)
        returns (ConsentHistory[] memory) 
    {
        return consentHistory[_consentId];
    }
    
    /**
     * @dev 批量检查过期的同意
     * @param _consentIds 同意ID数组
     */
    function checkExpiredConsents(uint256[] memory _consentIds) external {
        for (uint i = 0; i < _consentIds.length; i++) {
            uint256 consentId = _consentIds[i];
            if (consentId > 0 && consentId <= consentCounter) {
                Consent storage consent = consents[consentId];
                
                if (
                    consent.isActive &&
                    consent.status == ConsentStatus.APPROVED &&
                    consent.expiresAt <= block.timestamp
                ) {
                    consent.isActive = false;
                    
                    // 记录历史
                    consentHistory[consentId].push(ConsentHistory({
                        consentId: consentId,
                        previousStatus: ConsentStatus.APPROVED,
                        newStatus: ConsentStatus.REVOKED,
                        timestamp: block.timestamp,
                        reason: "Consent expired"
                    }));
                    
                    emit ConsentExpired(consentId, block.timestamp);
                }
            }
        }
    }
}
