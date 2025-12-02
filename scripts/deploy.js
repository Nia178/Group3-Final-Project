const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("开始部署医疗记录管理系统合约...\n");

  // 获取部署账户
  const [deployer] = await hre.ethers.getSigners();
  console.log("部署账户:", deployer.address);
  
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("账户余额:", hre.ethers.formatEther(balance), "ETH\n");

  // 部署 MedicalRecords 合约
  console.log("正在部署 MedicalRecords 合约...");
  const MedicalRecords = await hre.ethers.getContractFactory("MedicalRecords");
  const medicalRecords = await MedicalRecords.deploy();
  await medicalRecords.waitForDeployment();
  const medicalRecordsAddress = await medicalRecords.getAddress();
  console.log("✓ MedicalRecords 合约已部署到:", medicalRecordsAddress);

  // 部署 ConsentManagement 合约
  console.log("\n正在部署 ConsentManagement 合约...");
  const ConsentManagement = await hre.ethers.getContractFactory("ConsentManagement");
  const consentManagement = await ConsentManagement.deploy();
  await consentManagement.waitForDeployment();
  const consentManagementAddress = await consentManagement.getAddress();
  console.log("✓ ConsentManagement 合约已部署到:", consentManagementAddress);

  // 部署 AuditLog 合约
  console.log("\n正在部署 AuditLog 合约...");
  const AuditLog = await hre.ethers.getContractFactory("AuditLog");
  const auditLog = await AuditLog.deploy();
  await auditLog.waitForDeployment();
  const auditLogAddress = await auditLog.getAddress();
  console.log("✓ AuditLog 合约已部署到:", auditLogAddress);

  // 保存部署信息
  const deploymentInfo = {
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      MedicalRecords: {
        address: medicalRecordsAddress,
        constructorArgs: []
      },
      ConsentManagement: {
        address: consentManagementAddress,
        constructorArgs: []
      },
      AuditLog: {
        address: auditLogAddress,
        constructorArgs: []
      }
    }
  };

  // 创建部署目录
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  // 保存部署信息到文件
  const deploymentFile = path.join(
    deploymentsDir,
    `${hre.network.name}-${Date.now()}.json`
  );
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log("\n✓ 部署信息已保存到:", deploymentFile);

  // 保存最新部署信息
  const latestFile = path.join(deploymentsDir, `${hre.network.name}-latest.json`);
  fs.writeFileSync(latestFile, JSON.stringify(deploymentInfo, null, 2));
  console.log("✓ 最新部署信息已保存到:", latestFile);

  // 生成前端配置文件
  const frontendConfig = {
    contracts: {
      MedicalRecords: {
        address: medicalRecordsAddress,
        abi: require("../artifacts/contracts/MedicalRecords.sol/MedicalRecords.json").abi
      },
      ConsentManagement: {
        address: consentManagementAddress,
        abi: require("../artifacts/contracts/ConsentManagement.sol/ConsentManagement.json").abi
      },
      AuditLog: {
        address: auditLogAddress,
        abi: require("../artifacts/contracts/AuditLog.sol/AuditLog.json").abi
      }
    },
    network: {
      name: hre.network.name,
      chainId: deploymentInfo.chainId
    }
  };

  const frontendConfigDir = path.join(__dirname, "..", "frontend", "src", "contracts");
  if (!fs.existsSync(frontendConfigDir)) {
    fs.mkdirSync(frontendConfigDir, { recursive: true });
  }

  const frontendConfigFile = path.join(frontendConfigDir, "config.json");
  fs.writeFileSync(frontendConfigFile, JSON.stringify(frontendConfig, null, 2));
  console.log("✓ 前端配置文件已生成:", frontendConfigFile);

  console.log("\n" + "=".repeat(60));
  console.log("部署摘要");
  console.log("=".repeat(60));
  console.log("网络:", hre.network.name);
  console.log("Chain ID:", deploymentInfo.chainId);
  console.log("部署者:", deployer.address);
  console.log("\n合约地址:");
  console.log("  MedicalRecords:", medicalRecordsAddress);
  console.log("  ConsentManagement:", consentManagementAddress);
  console.log("  AuditLog:", auditLogAddress);
  console.log("=".repeat(60));

  // 如果是测试网或主网，提示验证合约
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("\n要验证合约，请运行以下命令:");
    console.log(`npx hardhat verify --network ${hre.network.name} ${medicalRecordsAddress}`);
    console.log(`npx hardhat verify --network ${hre.network.name} ${consentManagementAddress}`);
    console.log(`npx hardhat verify --network ${hre.network.name} ${auditLogAddress}`);
  }

  console.log("\n✓ 部署完成！\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
