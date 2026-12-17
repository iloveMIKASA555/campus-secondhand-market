const express = require('express');
const { db } = require('../db');
const { HttpError, ok } = require('../utils/http');
const { auth, optionalAuth } = require('../middleware/auth');
const { notify } = require('../utils/notify');

const router = express.Router();

// GET /api/products/:id/comments  商品留言列表（扁平返回，前端按 parent_id 组装）
router.get('/products/:id/comments', optionalAuth, (req, res) => {
  const productId = Number(req.params.id);
  const product = db.prepare('SELECT id, seller_id FROM products WHERE id = ?').get(productId);
  if (!product) throw new HttpError(404, '商品不存在');

  const rows = db
    .prepare(
      `SELECT cm.id, cm.product_id, cm.user_id, cm.content, cm.parent_id, cm.created_at,
              u.nickname, u.avatar
       FROM comments cm JOIN users u ON u.id = cm.user_id
       WHERE cm.product_id = ? ORDER BY cm.created_at ASC, cm.id ASC`
    )
    .all(productId)
    .map((r) => ({ ...r, is_seller: r.user_id === product.seller_id }));
  ok(res, rows);
});

// POST /api/products/:id/comments  发表留言 / 回复  { content, parentId? }
router.post('/products/:id/comments', auth, (req, res) => {
  const productId = Number(req.params.id);
  const product = db.prepare('SELECT id, title, seller_id FROM products WHERE id = ?').get(productId);
  if (!product) throw new HttpError(404, '商品不存在');

  const content = String(req.body?.content || '').trim();
  if (!content) throw new HttpError(400, '留言内容不能为空');
  if (content.length > 300) throw new HttpError(400, '留言内容不能超过 300 个字');

  let parentId = null;
  let parent = null;
  if (req.body?.parentId) {
    parentId = Number(req.body.parentId);
    parent = db.prepare('SELECT id, user_id, product_id FROM comments WHERE id = ?').get(parentId);
    if (!parent || parent.product_id !== productId) throw new HttpError(400, '要回复的留言不存在');
  }

  const info = db.prepare('INSERT INTO comments (product_id, user_id, content, parent_id) VALUES (?, ?, ?, ?)').run(productId, req.user.id, content, parentId);
  const link = `/products/${productId}`;

  if (parent) {
    if (parent.user_id !== req.user.id) {
      notify(parent.user_id, 'comment', `${req.user.nickname} 回复了你在「${product.title}」下的留言：${content.slice(0, 40)}`, link);
    }
  } else if (product.seller_id !== req.user.id) {
    notify(product.seller_id, 'comment', `${req.user.nickname} 在你的商品「${product.title}」下留言：${content.slice(0, 40)}`, link);
  }

  const row = db
    .prepare(
      `SELECT cm.id, cm.product_id, cm.user_id, cm.content, cm.parent_id, cm.created_at, u.nickname, u.avatar
       FROM comments cm JOIN users u ON u.id = cm.user_id WHERE cm.id = ?`
    )
    .get(Number(info.lastInsertRowid));
  ok(res, { ...row, is_seller: row.user_id === product.seller_id }, '留言成功', 201);
});

// DELETE /api/comments/:id  删除留言（本人、商品卖家或管理员）
router.delete('/comments/:id', auth, (req, res) => {
  const id = Number(req.params.id);
  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(id);
  if (!comment) throw new HttpError(404, '留言不存在');
  const product = db.prepare('SELECT seller_id FROM products WHERE id = ?').get(comment.product_id);
  const canDelete = comment.user_id === req.user.id || req.user.role === 'admin' || (product && product.seller_id === req.user.id);
  if (!canDelete) throw new HttpError(403, '无权删除该留言');

  db.prepare('DELETE FROM comments WHERE id = ? OR parent_id = ?').run(id, id);
  ok(res, null, '已删除');
});

module.exports = router;
