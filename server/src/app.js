const express = require('express');
const cors = require('cors');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const config = require('./config');
const { initSchema } = require('./db');
const { HttpError } = require('./utils/http');

initSchema();

const app = express();
app.use(cors({ origin: config.CORS_ORIGIN }));
app.use(express.json({ limit: '1mb' }));

// 静态资源：种子图片（随代码生成，可持久）/ 用户上传图片
app.use('/uploads/seed', express.static(config.SEED_ASSET_DIR, { maxAge: '7d' }));
app.use('/uploads', express.static(config.UPLOAD_DIR, { maxAge: '7d' }));

// 接口路由
app.get('/api/health', (req, res) => res.json({ code: 0, message: 'ok', data: { status: 'up', time: new Date().toISOString() } }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/home', require('./routes/home'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/favorites', require('./routes/favorites'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api', require('./routes/comments'));

// 未匹配的接口
app.use('/api', (req, res, next) => next(new HttpError(404, '接口不存在')));

// 生产/演示模式：若前端已构建，则由后端单进程托管前端页面（Hash 路由无需额外回退规则）
const indexHtml = path.join(config.CLIENT_DIST, 'index.html');
app.use(express.static(config.CLIENT_DIST));
app.use((req, res, next) => {
  if (req.method === 'GET' && fs.existsSync(indexHtml)) return res.sendFile(indexHtml);
  next();
});

// 统一错误处理
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) return res.status(err.status).json({ code: err.status, message: err.message, data: null });
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? '图片大小不能超过 2MB' : '图片上传失败，请重试';
    return res.status(400).json({ code: 400, message: msg, data: null });
  }
  if (err && err.type === 'entity.parse.failed') return res.status(400).json({ code: 400, message: '请求数据格式错误', data: null });
  if (err && String(err.code || '').startsWith('SQLITE_CONSTRAINT')) return res.status(400).json({ code: 400, message: '数据不符合约束条件', data: null });
  console.error('[服务器错误]', err);
  res.status(500).json({ code: 500, message: '服务器内部错误，请稍后重试', data: null });
});

module.exports = app;
