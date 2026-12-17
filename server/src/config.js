const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');          // server/
const PROJECT_ROOT = path.resolve(ROOT, '..');       // 项目根目录

module.exports = {
  ROOT,
  PROJECT_ROOT,
  PORT: Number(process.env.PORT) || 3000,
  JWT_SECRET: process.env.JWT_SECRET || 'ershou-dev-secret-change-me',
  JWT_EXPIRES_IN: '7d',
  DB_FILE: process.env.DB_FILE ? path.resolve(process.env.DB_FILE) : path.join(ROOT, 'data', 'app.db'),
  UPLOAD_DIR: path.join(ROOT, 'uploads'),
  SEED_ASSET_DIR: path.join(ROOT, 'seed-assets'),
  CLIENT_DIST: path.join(PROJECT_ROOT, 'client', 'dist'),
  CORS_ORIGIN: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()) : true
};
