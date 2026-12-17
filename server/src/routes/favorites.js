const express = require('express');
const { db } = require('../db');
const { HttpError, ok } = require('../utils/http');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/favorites  我的收藏
router.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT f.id AS favorite_id, f.created_at AS favorited_at, p.*, c.name AS category_name,
              u.nickname AS seller_nickname, u.avatar AS seller_avatar
       FROM favorites f
       JOIN products p ON p.id = f.product_id
       JOIN categories c ON c.id = p.category_id
       JOIN users u ON u.id = p.seller_id
       WHERE f.user_id = ? ORDER BY f.created_at DESC, f.id DESC`
    )
    .all(req.user.id)
    .map((r) => {
      let images = [];
      try {
        images = JSON.parse(r.images || '[]');
      } catch {
        images = [];
      }
      return { ...r, images };
    });
  ok(res, rows);
});

// POST /api/favorites/:productId  收藏
router.post('/:productId', (req, res) => {
  const productId = Number(req.params.productId);
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) throw new HttpError(404, '商品不存在');
  db.prepare('INSERT OR IGNORE INTO favorites (user_id, product_id) VALUES (?, ?)').run(req.user.id, productId);
  ok(res, { favorited: true }, '已加入收藏');
});

// DELETE /api/favorites/:productId  取消收藏
router.delete('/:productId', (req, res) => {
  const productId = Number(req.params.productId);
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND product_id = ?').run(req.user.id, productId);
  ok(res, { favorited: false }, '已取消收藏');
});

module.exports = router;
