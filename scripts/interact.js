const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("医疗记录管理系统 - 交互脚本\n");

  // 读取最新部署信息
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  const latestFile = path.join(deploymentsDir, `${hre.network.name}-latest.json`);
  
  if (!fs.existsSync(latestFile)) {
    console.error("错误: 找不到部署文件。请先部署合约。");
    process.exit(1);
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(latestFile, "utf8"));
  const [deployer, patient, provider] = await hre.ethers.getSigners();

  console.log("账户信息:");
  console.log("  部署者/管理员:", deployer.address);
  console.log("  患者:", patient.address);
  console.log("  医疗机构:", provider.address);
  console.log();

  // 连接到已部署的合约
  const MedicalRecords = await hre.ethers.getContractFactory("MedicalRecords");
  const medicalRecords = MedicalRecords.attach(
    deploymentInfo.contracts.MedicalRecords.address
  );

  const ConsentManagement = await hre.ethers.getContractFactory("ConsentManagement");
  const consentManagement = ConsentManagement.attach(
    deploymentInfo.contracts.ConsentManagement.address
  );

  console.log("=".repeat(60));
  console.log("示例 1: 注册医疗机构");
  console.log("=".repeat(60));
  
  const providerContract = medicalRecords.connect(provider);
  const tx1 = await providerContract.registerProvider(
    "北京协和医院",
    "LICENSE-001-2024"
  );
  await tx1.wait();
  console.log("✓ 医疗机构已注册");

  // 管理员验证医疗机构
  const tx2 = await medicalRecords.verifyProvider(provider.address);
  await tx2.wait();
  console.log("✓ 医疗机构已验证\n");

  console.log("=".repeat(60));
  console.log("示例 2: 创建医疗记录");
  console.log("=".repeat(60));
  
  const ipfsHash = "QmXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXx"; // 示例 IPFS 哈希
  const tx3 = await providerContract.createRecord(
    patient.address,
    ipfsHash,
    "初诊记录"
  );
  const receipt3 = await tx3.wait();
  
  // 从事件中获取记录ID
  const event = receipt3.logs.find(log => {
    try {
      return medicalRecords.interface.parseLog(log).name === "RecordCreated";
    } catch {
      return false;
    }
  });
  const recordId = medicalRecords.interface.parseLog(event).args.recordId;
  console.log("✓ 医疗记录已创建，记录ID:", recordId.toString(), "\n");

  console.log("=".repeat(60));
  console.log("示例 3: 患者授权访问");
  console.log("=".repeat(60));
  
  const patientContract = medicalRecords.connect(patient);
  const oneWeek = 7 * 24 * 60 * 60; // 7天
  const tx4 = await patientContract.grantAccess(
    provider.address,
    oneWeek,
    "定期复查"
  );
  await tx4.wait();
  console.log("✓ 访问权限已授予\n");

  console.log("=".repeat(60));
  console.log("示例 4: 查询患者记录");
  console.log("=".repeat(60));
  
  const patientRecords = await providerContract.getPatientRecords(patient.address);
  console.log("患者记录数量:", patientRecords.length);
  console.log("记录IDs:", patientRecords.map(id => id.toString()).join(", "), "\n");

  console.log("=".repeat(60));
  console.log("示例 5: 获取记录详情");
  console.log("=".repeat(60));
  
  const record = await providerContract.getRecord(recordId);
  console.log("记录详情:");
  console.log("  记录ID:", record.recordId.toString());
  console.log("  患者:", record.patient);
  console.log("  IPFS哈希:", record.ipfsHash);
  console.log("  记录类型:", record.recordType);
  console.log("  创建者:", record.createdBy);
  console.log("  时间戳:", new Date(Number(record.timestamp) * 1000).toLocaleString());
  console.log();

  console.log("=".repeat(60));
  console.log("示例 6: 同意管理");
  console.log("=".repeat(60));
  
  const providerConsent = consentManagement.connect(provider);
  const tx5 = await providerConsent.requestConsent(
    patient.address,
    0, // ConsentType.VIEW
    oneWeek,
    "查看病历用于复查",
    "病史,诊断记录"
  );
  const receipt5 = await tx5.wait();
  
  const consentEvent = receipt5.logs.find(log => {
    try {
      return consentManagement.interface.parseLog(log).name === "ConsentRequested";
    } catch {
      return false;
    }
  });
  const consentId = consentManagement.interface.parseLog(consentEvent).args.consentId;
  console.log("✓ 同意请求已创建，同意ID:", consentId.toString());

  // 患者批准同意
  const patientConsent = consentManagement.connect(patient);
  const tx6 = await patientConsent.approveConsent(consentId);
  await tx6.wait();
  console.log("✓ 患者已批准同意\n");

  console.log("=".repeat(60));
  console.log("示例 7: 检查访问权限");
  console.log("=".repeat(60));
  
  const [hasPermission, expiresAt] = await medicalRecords.checkAccess(
    patient.address,
    provider.address
  );
  console.log("访问权限:", hasPermission ? "有效" : "无效");
  if (hasPermission) {
    console.log("过期时间:", new Date(Number(expiresAt) * 1000).toLocaleString());
  }
  console.log();

  console.log("=".repeat(60));
  console.log("所有示例操作完成！");
  console.log("=".repeat(60));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
