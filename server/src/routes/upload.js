const express = require('express');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');
const config = require('../config');
const { HttpError, ok } = require('../utils/http');
const { auth } = require('../middleware/auth');

const router = express.Router();

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp']);
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME.has(file.mimetype) || !ALLOWED_EXT.has(ext)) {
      return cb(new HttpError(400, '仅支持 jpg / jpeg / png / gif / webp 格式的图片'));
    }
    cb(null, true);
  }
});

// POST /api/upload  (form-data: file)
router.post('/', auth, upload.single('file'), (req, res) => {
  if (!req.file) throw new HttpError(400, '请选择要上传的图片');
  ok(res, { url: `/uploads/${req.file.filename}`, filename: req.file.filename }, '上传成功', 201);
});

module.exports = router;
