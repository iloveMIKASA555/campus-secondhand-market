const express = require('express');
const { db } = require('../db');
const { HttpError, ok } = require('../utils/http');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/messages?page=&pageSize=
router.get('/', (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 8));
  const total = db.prepare('SELECT COUNT(*) AS c FROM messages WHERE user_id = ?').get(req.user.id).c;
  const unread = db.prepare('SELECT COUNT(*) AS c FROM messages WHERE user_id = ? AND is_read = 0').get(req.user.id).c;
  const list = db
    .prepare('SELECT * FROM messages WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?')
    .all(req.user.id, pageSize, (page - 1) * pageSize);
  ok(res, { list, total, unread, page, pageSize });
});

// PUT /api/messages/read-all
router.put('/read-all', (req, res) => {
  db.prepare('UPDATE messages SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(req.user.id);
  ok(res, null, '已全部标记为已读');
});

// PUT /api/messages/:id/read
router.put('/:id/read', (req, res) => {
  const msg = db.prepare('SELECT * FROM messages WHERE id = ?').get(Number(req.params.id));
  if (!msg) throw new HttpError(404, '消息不存在');
  if (msg.user_id !== req.user.id) throw new HttpError(403, '无权操作该消息');
  db.prepare('UPDATE messages SET is_read = 1 WHERE id = ?').run(msg.id);
  ok(res, null, '已读');
});

module.exports = router;
