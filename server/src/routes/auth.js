const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const config = require('../config');
const { db } = require('../db');
const { HttpError, ok, safeUser } = require('../utils/http');
const { auth } = require('../middleware/auth');

const router = express.Router();

/* ---------------- 图形验证码（内存存储，5 分钟有效） ---------------- */
const captchaStore = new Map();
const CAPTCHA_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeCaptchaSvg(code) {
  const colors = ['#16A085', '#0E7490', '#C2410C', '#7C3AED', '#BE123C', '#1D4ED8'];
  const chars = code
    .split('')
    .map((ch, i) => {
      const x = 18 + i * 24 + rand(-3, 3);
      const y = 30 + rand(-4, 4);
      const rotate = rand(-22, 22);
      const color = colors[rand(0, colors.length - 1)];
      return `<text x="${x}" y="${y}" font-size="${rand(22, 27)}" font-weight="700" font-family="Arial, sans-serif" fill="${color}" transform="rotate(${rotate} ${x} ${y})">${ch}</text>`;
    })
    .join('');
  const lines = Array.from({ length: 5 })
    .map(() => `<line x1="${rand(0, 40)}" y1="${rand(5, 38)}" x2="${rand(70, 120)}" y2="${rand(5, 38)}" stroke="${colors[rand(0, colors.length - 1)]}" stroke-width="1" opacity="0.5"/>`)
    .join('');
  const dots = Array.from({ length: 18 })
    .map(() => `<circle cx="${rand(0, 120)}" cy="${rand(0, 40)}" r="1" fill="#94a3b8" opacity="0.6"/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40"><rect width="120" height="40" rx="6" fill="#F1F5F9"/>${lines}${dots}${chars}</svg>`;
}

// GET /api/auth/captcha
router.get('/captcha', (req, res) => {
  const now = Date.now();
  for (const [key, val] of captchaStore) {
    if (val.expires < now) captchaStore.delete(key);
  }
  const code = Array.from({ length: 4 }, () => CAPTCHA_CHARS[rand(0, CAPTCHA_CHARS.length - 1)]).join('');
  const id = crypto.randomUUID();
  captchaStore.set(id, { code, expires: now + 5 * 60 * 1000 });
  ok(res, { captchaId: id, svg: makeCaptchaSvg(code) });
});

function verifyCaptcha(captchaId, captchaCode) {
  const item = captchaStore.get(captchaId);
  captchaStore.delete(captchaId); // 一次性使用
  if (!item) throw new HttpError(400, '验证码已过期，请点击图片刷新');
  if (item.expires < Date.now()) throw new HttpError(400, '验证码已过期，请点击图片刷新');
  if (!captchaCode || item.code.toLowerCase() !== String(captchaCode).trim().toLowerCase()) {
    throw new HttpError(400, '验证码错误');
  }
}

/* ---------------- 注册 ---------------- */
// POST /api/auth/register
router.post('/register', (req, res) => {
  const { username, nickname, password, phone = '', email = '', captchaId, captchaCode } = req.body || {};

  if (!username || !/^[a-zA-Z0-9_]{3,16}$/.test(username)) throw new HttpError(400, '用户名需为 3-16 位字母、数字或下划线');
  if (!nickname || !String(nickname).trim() || String(nickname).trim().length > 20) throw new HttpError(400, '昵称不能为空且不超过 20 个字');
  if (!password || password.length < 6 || password.length > 20) throw new HttpError(400, '密码长度需为 6-20 位');
  if (phone && !/^1\d{10}$/.test(phone)) throw new HttpError(400, '手机号格式不正确');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, '邮箱格式不正确');

  verifyCaptcha(captchaId, captchaCode);

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (exists) throw new HttpError(400, '该用户名已被注册');

  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare('INSERT INTO users (username, password, nickname, phone, email) VALUES (?, ?, ?, ?, ?)')
    .run(username, hash, String(nickname).trim(), phone, email);
  ok(res, { id: Number(info.lastInsertRowid) }, '注册成功', 201);
});

/* ---------------- 登录 ---------------- */
// POST /api/auth/login
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) throw new HttpError(400, '请输入用户名和密码');

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username).trim());
  if (!user || !bcrypt.compareSync(String(password), user.password)) throw new HttpError(400, '用户名或密码错误');
  if (user.status !== 1) throw new HttpError(403, '该账号已被禁用，请联系管理员');

  const token = jwt.sign({ id: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
  ok(res, { token, user: safeUser(user) }, '登录成功');
});

/* ---------------- 当前登录用户 ---------------- */
// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  ok(res, safeUser(req.user));
});

/* ---------------- 修改个人资料 ---------------- */
// PUT /api/auth/profile
router.put('/profile', auth, (req, res) => {
  const { nickname, phone = '', email = '', avatar = '' } = req.body || {};
  if (!nickname || !String(nickname).trim() || String(nickname).trim().length > 20) throw new HttpError(400, '昵称不能为空且不超过 20 个字');
  if (phone && !/^1\d{10}$/.test(phone)) throw new HttpError(400, '手机号格式不正确');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, '邮箱格式不正确');

  db.prepare('UPDATE users SET nickname = ?, phone = ?, email = ?, avatar = ? WHERE id = ?').run(
    String(nickname).trim(),
    phone,
    email,
    String(avatar || ''),
    req.user.id
  );
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  ok(res, safeUser(user), '资料已更新');
});

/* ---------------- 修改密码 ---------------- */
// PUT /api/auth/password
router.put('/password', auth, (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!oldPassword || !newPassword) throw new HttpError(400, '请填写原密码和新密码');
  if (newPassword.length < 6 || newPassword.length > 20) throw new HttpError(400, '新密码长度需为 6-20 位');
  if (!bcrypt.compareSync(String(oldPassword), req.user.password)) throw new HttpError(400, '原密码不正确');
  if (oldPassword === newPassword) throw new HttpError(400, '新密码不能与原密码相同');

  const hash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, req.user.id);
  ok(res, null, '密码修改成功，请重新登录');
});

module.exports = router;
