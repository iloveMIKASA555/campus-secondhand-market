/**
 * 生成演示用头像 SVG（首字母/姓氏头像），保存在 server/seed-assets/。
 * 商品图、轮播图等实拍素材为静态文件，直接放在 server/seed-assets/ 下（来源见该目录 SOURCES.md）。
 */
const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');

const FONT = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', sans-serif";
const PALETTES = [
  ['#16A085', '#2BC0A0'],
  ['#0EA5E9', '#38BDF8'],
  ['#F59E0B', '#FBBF24'],
  ['#EF4444', '#F87171'],
  ['#8B5CF6', '#A78BFA'],
  ['#EC4899', '#F472B6'],
  ['#0D9488', '#5EEAD4'],
  ['#6366F1', '#818CF8']
];

function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function writeIfMissing(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, content, 'utf8');
}

/** 头像：200x200 圆形姓氏 */
function avatarSvg(text, paletteIndex = 0) {
  const [c1, c2] = PALETTES[paletteIndex % PALETTES.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <circle cx="100" cy="100" r="100" fill="url(#g)"/>
  <text x="100" y="128" font-size="86" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="${FONT}">${esc(text)}</text>
</svg>`;
}

/** 确保头像等基础资源存在（幂等） */
function ensureSeedAssets() {
  fs.mkdirSync(config.SEED_ASSET_DIR, { recursive: true });
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-admin.svg'), avatarSvg('管', 7));
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-zhangsan.svg'), avatarSvg('张', 0));
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-lisi.svg'), avatarSvg('李', 1));
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-wangwu.svg'), avatarSvg('王', 4));
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-zhaoliu.svg'), avatarSvg('赵', 5));
}

module.exports = { ensureSeedAssets, avatarSvg };
