const jwt = require('jsonwebtoken');
const config = require('../config');
const { db } = require('../db');
const { HttpError } = require('../utils/http');

/** 解析 token 并查出用户；失败返回 null */
function resolveUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.JWT_SECRET);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.id);
    if (!user || user.status !== 1) return null; // 被禁用或已删除的账号，旧 token 立即失效
    return user;
  } catch {
    return null;
  }
}

/** 必须登录 */
function auth(req, res, next) {
  const user = resolveUser(req);
  if (!user) return next(new HttpError(401, '请先登录或登录已过期'));
  req.user = user;
  next();
}

/** 可选登录：登录了就挂上 req.user，没登录也放行 */
function optionalAuth(req, res, next) {
  req.user = resolveUser(req);
  next();
}

/** 必须是管理员（需放在 auth 之后） */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return next(new HttpError(403, '无权限访问，仅管理员可操作'));
  next();
}

module.exports = { auth, optionalAuth, requireAdmin };
