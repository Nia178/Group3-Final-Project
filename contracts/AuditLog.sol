// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title AuditLog
 * @dev 审计日志合约 - 记录所有医疗数据访问和操作
 */
contract AuditLog {
    
    enum ActionType {
        CREATE,
        READ,
        UPDATE,
        DELETE,
        SHARE,
        GRANT_ACCESS,
        REVOKE_ACCESS
    }
    
    struct LogEntry {
        uint256 logId;
        address actor;
        address subject;
        ActionType actionType;
        uint256 recordId;
        uint256 timestamp;
        string details;
    }
    
    uint256 public logCounter;
    mapping(uint256 => LogEntry) public logs;
    mapping(address => uint256[]) public actorLogs;
    mapping(address => uint256[]) public subjectLogs;
    
    event LogCreated(
        uint256 indexed logId,
        address indexed actor,
        address indexed subject,
        ActionType actionType,
        uint256 timestamp
    );
    
    constructor() {
        logCounter = 0;
    }
    
    function createLog(
        address _subject,
        ActionType _actionType,
        uint256 _recordId,
        string memory _details
    ) external returns (uint256) {
        logCounter++;
        
        logs[logCounter] = LogEntry({
            logId: logCounter,
            actor: msg.sender,
            subject: _subject,
            actionType: _actionType,
            recordId: _recordId,
            timestamp: block.timestamp,
            details: _details
        });
        
        actorLogs[msg.sender].push(logCounter);
        subjectLogs[_subject].push(logCounter);
        
        emit LogCreated(logCounter, msg.sender, _subject, _actionType, block.timestamp);
        return logCounter;
    }
    
    function getActorLogs(address _actor) external view returns (uint256[] memory) {
        return actorLogs[_actor];
    }
    
    function getSubjectLogs(address _subject) external view returns (uint256[] memory) {
        return subjectLogs[_subject];
    }
}
