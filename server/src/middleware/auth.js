const jwt = require('jsonwebtoken');
const config = require('../config');
const { db } = require('../db');
const { HttpError } = require('../utils/http');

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

function auth(req, res, next) {
  const user = resolveUser(req);
  if (!user) return next(new HttpError(401, '请先登录或登录已过期'));
  req.user = user;
  next();
}

function optionalAuth(req, res, next) {
  req.user = resolveUser(req);
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return next(new HttpError(403, '无权限访问，仅管理员可操作'));
  next();
}

function forbidAdmin(req, res, next) {
  if (req.user && req.user.role === 'admin') return next(new HttpError(403, '管理员账号只能浏览前台，不能进行此操作'));
  next();
}

module.exports = { auth, optionalAuth, requireAdmin, forbidAdmin };
