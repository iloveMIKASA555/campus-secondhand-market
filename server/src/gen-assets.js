/**
 * 生成演示用 SVG 图片资源（商品图、头像、轮播图、视频封面）
 * 全部由代码生成并保存在 server/seed-assets/，不依赖外网与版权素材。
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
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function writeIfMissing(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, content, 'utf8');
}

/** 商品图：800x600，渐变背景 + 大图标 + 标题 */
function productSvg({ emoji, title, paletteIndex = 0, variant = 0, tag = '校园二手 · 实物示意' }) {
  const pal = PALETTES[(paletteIndex + variant) % PALETTES.length];
  const [c1, c2] = pal;
  const angle = [0, 1, 2][variant % 3];
  const deco =
    angle === 0
      ? `<circle cx="690" cy="110" r="150" fill="#fff" opacity="0.12"/><circle cx="120" cy="500" r="110" fill="#fff" opacity="0.10"/>`
      : angle === 1
        ? `<rect x="560" y="-60" width="320" height="320" rx="70" fill="#fff" opacity="0.12" transform="rotate(25 720 100)"/><circle cx="140" cy="520" r="90" fill="#fff" opacity="0.10"/>`
        : `<polygon points="640,40 820,300 560,320" fill="#fff" opacity="0.12"/><circle cx="130" cy="150" r="80" fill="#fff" opacity="0.10"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient>
    <filter id="s" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#000" flood-opacity="0.18"/>
    </filter>
  </defs>
  <rect width="800" height="600" fill="url(#g)"/>
  ${deco}
  <g filter="url(#s)">
    <rect x="260" y="120" width="280" height="280" rx="56" fill="#ffffff" opacity="0.95"/>
    <text x="400" y="330" font-size="150" text-anchor="middle">${emoji}</text>
  </g>
  <text x="400" y="488" font-size="40" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="${FONT}">${esc(title)}</text>
  <rect x="285" y="518" width="230" height="40" rx="20" fill="#ffffff" opacity="0.22"/>
  <text x="400" y="546" font-size="20" fill="#ffffff" text-anchor="middle" font-family="${FONT}" opacity="0.95">${esc(tag)}${variant ? ` · 图${variant + 1}` : ''}</text>
</svg>`;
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

/** 首页轮播图：1200x400 */
function bannerSvg({ title, subtitle, emoji, paletteIndex = 0 }) {
  const [c1, c2] = PALETTES[paletteIndex % PALETTES.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400" viewBox="0 0 1200 400">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
  </defs>
  <rect width="1200" height="400" fill="url(#g)"/>
  <circle cx="1010" cy="90" r="170" fill="#fff" opacity="0.12"/>
  <circle cx="1120" cy="330" r="120" fill="#fff" opacity="0.10"/>
  <circle cx="860" cy="300" r="60" fill="#fff" opacity="0.12"/>
  <g>
    <rect x="885" y="95" width="210" height="210" rx="46" fill="#ffffff" opacity="0.95"/>
    <text x="990" y="246" font-size="120" text-anchor="middle">${emoji}</text>
  </g>
  <text x="80" y="170" font-size="52" font-weight="700" fill="#ffffff" font-family="${FONT}">${esc(title)}</text>
  <text x="82" y="232" font-size="26" fill="#ffffff" opacity="0.92" font-family="${FONT}">${esc(subtitle)}</text>
  <rect x="80" y="270" width="190" height="48" rx="24" fill="#ffffff"/>
  <text x="175" y="302" font-size="22" font-weight="700" fill="${c1}" text-anchor="middle" font-family="${FONT}">立即逛逛 →</text>
</svg>`;
}

/** 视频封面：1280x720 */
function videoPosterSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f766e"/><stop offset="1" stop-color="#16A085"/></linearGradient></defs>
  <rect width="1280" height="720" fill="url(#g)"/>
  <circle cx="1100" cy="120" r="220" fill="#fff" opacity="0.08"/>
  <circle cx="160" cy="640" r="180" fill="#fff" opacity="0.08"/>
  <circle cx="640" cy="300" r="78" fill="#ffffff" opacity="0.95"/>
  <polygon points="615,260 615,340 690,300" fill="#16A085"/>
  <text x="640" y="460" font-size="52" font-weight="700" fill="#ffffff" text-anchor="middle" font-family="${FONT}">校园二手市场 · 平台使用指南</text>
  <text x="640" y="515" font-size="26" fill="#ffffff" opacity="0.85" text-anchor="middle" font-family="${FONT}">发布闲置 → 沟通确认 → 当面交易 → 确认完成</text>
</svg>`;
}

/** 确保基础资源存在（头像、轮播图、视频封面） */
function ensureSeedAssets() {
  fs.mkdirSync(config.SEED_ASSET_DIR, { recursive: true });
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-admin.svg'), avatarSvg('管', 7));
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-zhangsan.svg'), avatarSvg('张', 0));
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-lisi.svg'), avatarSvg('李', 1));
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-wangwu.svg'), avatarSvg('王', 4));
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'avatar-zhaoliu.svg'), avatarSvg('赵', 5));

  writeIfMissing(
    path.join(config.SEED_ASSET_DIR, 'banner-1.svg'),
    bannerSvg({ title: '毕业季闲置流转', subtitle: '让闲置好物遇见新主人，低至 5 折起', emoji: '🎓', paletteIndex: 0 })
  );
  writeIfMissing(
    path.join(config.SEED_ASSET_DIR, 'banner-2.svg'),
    bannerSvg({ title: '教材书籍专区', subtitle: '学长学姐的课本笔记，开学季省钱又环保', emoji: '📚', paletteIndex: 7 })
  );
  writeIfMissing(
    path.join(config.SEED_ASSET_DIR, 'banner-3.svg'),
    bannerSvg({ title: '数码好物 · 当面验货', subtitle: '校内当面交易，看得见摸得着更放心', emoji: '🎧', paletteIndex: 1 })
  );
  writeIfMissing(path.join(config.SEED_ASSET_DIR, 'video-poster.svg'), videoPosterSvg());
}

/** 写入单张商品图（seed 使用） */
function writeProductImage(filename, opts) {
  const file = path.join(config.SEED_ASSET_DIR, filename);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, productSvg(opts), 'utf8');
  return `/uploads/seed/${filename}`;
}

module.exports = { ensureSeedAssets, writeProductImage, avatarSvg, productSvg, bannerSvg };
