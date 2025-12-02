const pinataSDK = require('@pinata/sdk');
const CryptoJS = require('crypto-js');
const fetch = require('node-fetch');

// 初始化 Pinata
const pinata = new pinataSDK(
  process.env.PINATA_API_KEY,
  process.env.PINATA_SECRET_KEY
);

/**
 * 测试 Pinata 连接
 * @returns {Promise<boolean>} 连接是否成功
 */
async function testConnection() {
  try {
    const result = await pinata.testAuthentication();
    console.log('✓ Pinata 连接成功:', result.authenticated);
    return true;
  } catch (error) {
    console.error('✗ Pinata 连接失败:', error.message);
    return false;
  }
}

/**
 * 上传 JSON 到 Pinata
 * @param {Object} data - 要上传的数据
 * @param {string} password - 加密密码
 * @param {Object} metadata - 元数据
 * @returns {Promise<string>} IPFS 哈希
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
        name: metadata.name || `medical-record-${Date.now()}`,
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
    
    console.log('✓ 已上传到 Pinata:', result.IpfsHash);
    return result.IpfsHash;
  } catch (error) {
    console.error('上传到 Pinata 失败:', error);
    throw error;
  }
}

/**
 * 上传文件到 Pinata
 * @param {Buffer|ReadStream} file - 文件
 * @param {Object} metadata - 元数据
 * @returns {Promise<string>} IPFS 哈希
 */
async function uploadFile(file, metadata = {}) {
  try {
    const options = {
      pinataMetadata: {
        name: metadata.name || `file-${Date.now()}`,
        keyvalues: metadata.keyvalues || {}
      },
      pinataOptions: {
        cidVersion: 1
      }
    };
    
    const result = await pinata.pinFileToIPFS(file, options);
    
    console.log('✓ 文件已上传到 Pinata:', result.IpfsHash);
    return result.IpfsHash;
  } catch (error) {
    console.error('上传文件到 Pinata 失败:', error);
    throw error;
  }
}

/**
 * 从 Pinata 下载 JSON
 * @param {string} hash - IPFS 哈希
 * @param {string} password - 解密密码
 * @returns {Promise<Object>} 解密后的数据
 */
async function downloadJSON(hash, password) {
  try {
    // 通过网关获取数据
    const response = await fetch(
      `https://gateway.pinata.cloud/ipfs/${hash}`
    );
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const jsonData = await response.json();
    
    // 解密数据
    const bytes = CryptoJS.AES.decrypt(
      jsonData.encryptedData,
      password
    );
    const decryptedData = JSON.parse(
      bytes.toString(CryptoJS.enc.Utf8)
    );
    
    console.log('✓ 已从 Pinata 下载:', hash);
    return decryptedData;
  } catch (error) {
    console.error('从 Pinata 下载失败:', error);
    throw error;
  }
}

/**
 * 列出所有固定的文件
 * @param {Object} filters - 过滤条件
 * @returns {Promise<Array>} 文件列表
 */
async function listPinnedFiles(filters = {}) {
  try {
    const result = await pinata.pinList({
      status: 'pinned',
      ...filters
    });
    
    console.log(`✓ 找到 ${result.count} 个固定文件`);
    return result.rows;
  } catch (error) {
    console.error('列出文件失败:', error);
    throw error;
  }
}

/**
 * 取消固定文件
 * @param {string} hash - IPFS 哈希
 */
async function unpinFile(hash) {
  try {
    await pinata.unpin(hash);
    console.log('✓ 已取消固定:', hash);
  } catch (error) {
    console.error('取消固定失败:', error);
    throw error;
  }
}

/**
 * 更新文件元数据
 * @param {string} hash - IPFS 哈希
 * @param {Object} metadata - 新的元数据
 */
async function updateMetadata(hash, metadata) {
  try {
    await pinata.hashMetadata(hash, metadata);
    console.log('✓ 元数据已更新:', hash);
  } catch (error) {
    console.error('更新元数据失败:', error);
    throw error;
  }
}

/**
 * 获取固定文件的元数据
 * @param {string} hash - IPFS 哈希
 * @returns {Promise<Object>} 元数据
 */
async function getMetadata(hash) {
  try {
    const result = await pinata.pinList({
      hashContains: hash
    });
    
    if (result.rows.length > 0) {
      return result.rows[0].metadata;
    }
    
    return null;
  } catch (error) {
    console.error('获取元数据失败:', error);
    throw error;
  }
}

module.exports = {
  testConnection,
  uploadJSON,
  uploadFile,
  downloadJSON,
  listPinnedFiles,
  unpinFile,
  updateMetadata,
  getMetadata
};
