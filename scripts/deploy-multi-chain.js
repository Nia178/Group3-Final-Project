const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * 多链部署脚本
 * 自动部署到 Sepolia、Goerli、Mumbai
 */

async function deployToNetwork(networkName) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`开始部署到 ${networkName} 网络...`);
  console.log("=".repeat(60));

  try {
    // 获取部署账户
    const [deployer] = await hre.ethers.getSigners();
    const balance = await hre.ethers.provider.getBalance(deployer.address);
    
    console.log(`\n部署账户: ${deployer.address}`);
    console.log(`账户余额: ${hre.ethers.formatEther(balance)} ETH`);

    // 检查余额
    if (balance === 0n) {
      console.log(`❌ 账户余额为 0，请先获取测试币！`);
      return null;
    }

    // 部署 MedicalRecords
    console.log(`\n正在部署 MedicalRecords 合约...`);
    const MedicalRecords = await hre.ethers.getContractFactory("MedicalRecords");
    const medicalRecords = await MedicalRecords.deploy();
    await medicalRecords.waitForDeployment();
    const medicalRecordsAddress = await medicalRecords.getAddress();
    console.log(`✓ MedicalRecords 合约已部署到: ${medicalRecordsAddress}`);

    // 部署 ConsentManagement
    console.log(`\n正在部署 ConsentManagement 合约...`);
    const ConsentManagement = await hre.ethers.getContractFactory("ConsentManagement");
    const consentManagement = await ConsentManagement.deploy();
    await consentManagement.waitForDeployment();
    const consentManagementAddress = await consentManagement.getAddress();
    console.log(`✓ ConsentManagement 合约已部署到: ${consentManagementAddress}`);

    // 部署 AuditLog
    console.log(`\n正在部署 AuditLog 合约...`);
    const AuditLog = await hre.ethers.getContractFactory("AuditLog");
    const auditLog = await AuditLog.deploy();
    await auditLog.waitForDeployment();
    const auditLogAddress = await auditLog.getAddress();
    console.log(`✓ AuditLog 合约已部署到: ${auditLogAddress}`);

    // 保存部署信息
    const network = await hre.ethers.provider.getNetwork();
    const deploymentInfo = {
      network: networkName,
      chainId: network.chainId.toString(),
      deployer: deployer.address,
      timestamp: new Date().toISOString(),
      contracts: {
        MedicalRecords: medicalRecordsAddress,
        ConsentManagement: consentManagementAddress,
        AuditLog: auditLogAddress
      }
    };

    // 保存到文件
    const deploymentsDir = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const timestamp = Date.now();
    const deploymentFile = path.join(deploymentsDir, `${networkName}-${timestamp}.json`);
    const latestFile = path.join(deploymentsDir, `${networkName}-latest.json`);

    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    fs.writeFileSync(latestFile, JSON.stringify(deploymentInfo, null, 2));

    console.log(`\n✓ 部署信息已保存到: ${deploymentFile}`);
    console.log(`✓ 最新部署信息已保存到: ${latestFile}`);

    // 打印摘要
    console.log(`\n${"=".repeat(60)}`);
    console.log(`${networkName} 部署摘要`);
    console.log("=".repeat(60));
    console.log(`网络: ${networkName}`);
    console.log(`Chain ID: ${network.chainId}`);
    console.log(`部署者: ${deployer.address}`);
    console.log(`\n合约地址:`);
    console.log(`  MedicalRecords: ${medicalRecordsAddress}`);
    console.log(`  ConsentManagement: ${consentManagementAddress}`);
    console.log(`  AuditLog: ${auditLogAddress}`);
    console.log("=".repeat(60));

    return deploymentInfo;

  } catch (error) {
    console.error(`\n❌ 部署到 ${networkName} 失败:`);
    console.error(error.message);
    return null;
  }
}

async function main() {
  console.log("\n");
  console.log("╔════════════════════════════════════════════════════════════╗");
  console.log("║         医疗记录管理系统 - 多链部署脚本                    ║");
  console.log("╚════════════════════════════════════════════════════════════╝");

  const networkName = hre.network.name;
  
  if (networkName === "hardhat") {
    console.log("\n❌ 请指定要部署的网络！");
    console.log("\n可用命令:");
    console.log("  npm run deploy:sepolia   - 部署到 Sepolia (Alchemy)");
    console.log("  npm run deploy:goerli    - 部署到 Goerli (Infura/Consensys)");
    console.log("  npm run deploy:mumbai    - 部署到 Mumbai (Polygon)");
    process.exit(1);
  }

  const result = await deployToNetwork(networkName);

  if (result) {
    console.log("\n✅ 部署完成！");
    
    // 提供验证命令
    if (networkName === "sepolia" || networkName === "goerli") {
      console.log(`\n要在 Etherscan 上验证合约，请运行:`);
      console.log(`npx hardhat verify --network ${networkName} ${result.contracts.MedicalRecords}`);
      console.log(`npx hardhat verify --network ${networkName} ${result.contracts.ConsentManagement}`);
      console.log(`npx hardhat verify --network ${networkName} ${result.contracts.AuditLog}`);
    } else if (networkName === "mumbai") {
      console.log(`\n要在 PolygonScan 上验证合约，请运行:`);
      console.log(`npx hardhat verify --network ${networkName} ${result.contracts.MedicalRecords}`);
      console.log(`npx hardhat verify --network ${networkName} ${result.contracts.ConsentManagement}`);
      console.log(`npx hardhat verify --network ${networkName} ${result.contracts.AuditLog}`);
    }
  } else {
    console.log("\n❌ 部署失败！");
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
