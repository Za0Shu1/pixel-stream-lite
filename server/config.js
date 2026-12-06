const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function readConfig(relativePath, optional = false) {
  let content;
  try {
    content = fs.readFileSync(path.join(root, relativePath), 'utf8');
  } catch (error) {
    if (optional && error.code === 'ENOENT') return {};
    throw error;
  }
  const config = JSON.parse(content.replace(/^\uFEFF/, ''));
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error(relativePath + ' 必须是 JSON 对象。');
  }
  return config;
}

module.exports = { ...readConfig('config.json'), ...readConfig('local/config.json', true) };
