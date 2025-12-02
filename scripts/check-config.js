const { ethers } = require("ethers");
require("dotenv").config();

/**
 * 配置检查脚本
 * 在部署前检查所有配置是否正确
 */

console.log("\n╔════════════════════════════════════════════════════════════╗");
console.log("║              配置检查工具                                   ║");
console.log("╚════════════════════════════════════════════════════════════╝\n");

let hasError = false;

// 检查私钥
console.log("📋 检查私钥配置...");
if (!process.env.PRIVATE_KEY) {
  console.log("❌ 未配置 PRIVATE_KEY");
  hasError = true;
} else {
  try {
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY);
    console.log(`✅ 私钥有效`);
    console.log(`   地址: ${wallet.address}`);
  } catch (error) {
    console.log("❌ 私钥格式错误");
    hasError = true;
  }
}

// 检查 RPC URLs
console.log("\n📋 检查 RPC 配置...");

const networks = [
  { name: "Sepolia (Alchemy)", env: "SEPOLIA_RPC_URL", required: true },
  { name: "Goerli (Infura)", env: "GOERLI_RPC_URL", required: true },
  { name: "Mumbai (Polygon)", env: "MUMBAI_RPC_URL", required: true },
];

async function checkRPC(name, url) {
  if (!url) {
    console.log(`❌ ${name}: 未配置`);
    return false;
  }

  // 检查是否还是占位符
  if (url.includes("YOUR-PROJECT-ID") || url.includes("your_") || url.includes("${")) {
    console.log(`❌ ${name}: 仍是占位符，请替换为真实值`);
    console.log(`   当前值: ${url}`);
    return false;
  }

  try {
    const provider = new ethers.JsonRpcProvider(url);
    const network = await provider.getNetwork();
    console.log(`✅ ${name}: 连接成功`);
    console.log(`   Chain ID: ${network.chainId}`);
    
    // 检查账户余额
    if (process.env.PRIVATE_KEY) {
      const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
      const balance = await provider.getBalance(wallet.address);
      const balanceEth = ethers.formatEther(balance);
      
      if (balance === 0n) {
        console.log(`   ⚠️  余额: ${balanceEth} (需要获取测试币)`);
      } else {
        console.log(`   💰 余额: ${balanceEth}`);
      }
    }
    
    return true;
  } catch (error) {
    console.log(`❌ ${name}: 连接失败`);
    console.log(`   错误: ${error.message}`);
    return false;
  }
}

async function main() {
  for (const network of networks) {
    const url = process.env[network.env];
    const success = await checkRPC(network.name, url);
    if (network.required && !success) {
      hasError = true;
    }
  }

  // 检查 Infura Project ID
  console.log("\n📋 检查 Infura 配置...");
  if (!process.env.INFURA_PROJECT_ID || process.env.INFURA_PROJECT_ID === "your_infura_project_id_here") {
    console.log("❌ 未配置 INFURA_PROJECT_ID");
    console.log("   请访问 https://infura.io 注册并创建项目");
    hasError = true;
  } else {
    console.log(`✅ INFURA_PROJECT_ID 已配置`);
    console.log(`   Project ID: ${process.env.INFURA_PROJECT_ID.substring(0, 8)}...`);
  }

  // 总结
  console.log("\n" + "=".repeat(60));
  if (hasError) {
    console.log("❌ 配置检查失败！请修复上述问题后再部署。");
    console.log("\n📖 详细操作步骤请查看: 操作指南.md");
  } else {
    console.log("✅ 所有配置检查通过！可以开始部署了。");
    console.log("\n🚀 部署命令:");
    console.log("   npm run deploy:sepolia  - 部署到 Sepolia (Alchemy)");
    console.log("   npm run deploy:goerli   - 部署到 Goerli (Infura/Consensys)");
    console.log("   npm run deploy:mumbai   - 部署到 Mumbai (Polygon)");
  }
  console.log("=".repeat(60) + "\n");
}

main()
  .then(() => process.exit(hasError ? 1 : 0))
  .catch((error) => {
    console.error("\n❌ 检查过程出错:", error.message);
    process.exit(1);
  });
