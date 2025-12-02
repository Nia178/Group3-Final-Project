const { create } = require('ipfs-http-client');
const CryptoJS = require('crypto-js');

// 配置 IPFS 客户端
function createIPFSClient() {
  if (process.env.IPFS_PROJECT_ID && process.env.IPFS_PROJECT_SECRET) {
    // 使用 Infura IPFS
    return create({
      host: 'ipfs.infura.io',
      port: 5001,
      protocol: 'https',
      headers: {
        authorization: 'Basic ' + Buffer.from(
          process.env.IPFS_PROJECT_ID + ':' + process.env.IPFS_PROJECT_SECRET
        ).toString('base64')
      }
    });
  } else {
    // 使用本地 IPFS 节点
    return create({
      host: 'localhost',
      port: 5001,
      protocol: 'http'
    });
  }
}

const ipfs = createIPFSClient();

/**
 * 加密数据
 * @param {Object} data - 要加密的数据
 * @param {string} password - 加密密码
 * @returns {string} 加密后的字符串
 */
function encryptData(data, password) {
  return CryptoJS.AES.encrypt(
    JSON.stringify(data),
    password
  ).toString();
}

/**
 * 解密数据
 * @param {string} encryptedData - 加密的数据
 * @param {string} password - 解密密码
 * @returns {Object} 解密后的数据
 */
function decryptData(encryptedData, password) {
  const bytes = CryptoJS.AES.decrypt(encryptedData, password);
  return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
}

/**
 * 上传到 IPFS
 * @param {Object} data - 要上传的数据
 * @param {string} password - 加密密码
 * @returns {Promise<string>} IPFS 哈希
 */
async function uploadToIPFS(data, password) {
  try {
    // 加密数据
    const encryptedData = encryptData(data, password);
    
    // 转换为 Buffer
    const buffer = Buffer.from(encryptedData);
    
    // 上传到 IPFS
    const result = await ipfs.add(buffer);
    
    console.log('✓ 已上传到 IPFS:', result.path);
    return result.path;
  } catch (error) {
    console.error('上传到 IPFS 失败:', error);
    throw error;
  }
}

/**
 * 从 IPFS 下载
 * @param {string} hash - IPFS 哈希
 * @param {string} password - 解密密码
 * @returns {Promise<Object>} 解密后的数据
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
    
    console.log('✓ 已从 IPFS 下载:', hash);
    return data;
  } catch (error) {
    console.error('从 IPFS 下载失败:', error);
    throw error;
  }
}

/**
 * 固定文件（确保持久化）
 * @param {string} hash - IPFS 哈希
 */
async function pinFile(hash) {
  try {
    await ipfs.pin.add(hash);
    console.log('✓ 文件已固定:', hash);
  } catch (error) {
    console.error('固定文件失败:', error);
    throw error;
  }
}

/**
 * 取消固定文件
 * @param {string} hash - IPFS 哈希
 */
async function unpinFile(hash) {
  try {
    await ipfs.pin.rm(hash);
    console.log('✓ 已取消固定:', hash);
  } catch (error) {
    console.error('取消固定失败:', error);
    throw error;
  }
}

/**
 * 列出所有固定的文件
 * @returns {Promise<Array>} 固定的文件列表
 */
async function listPinnedFiles() {
  try {
    const pins = [];
    for await (const pin of ipfs.pin.ls()) {
      pins.push(pin);
    }
    return pins;
  } catch (error) {
    console.error('列出固定文件失败:', error);
    throw error;
  }
}

module.exports = {
  uploadToIPFS,
  downloadFromIPFS,
  pinFile,
  unpinFile,
  listPinnedFiles,
  encryptData,
  decryptData
};
