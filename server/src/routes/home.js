const express = require('express');
const { db } = require('../db');
const { ok } = require('../utils/http');

const router = express.Router();

function parseProduct(row) {
  let images = [];
  try {
    images = JSON.parse(row.images || '[]');
  } catch {
    images = [];
  }
  return { ...row, images };
}

// GET /api/home  首页聚合数据
router.get('/', (req, res) => {
  const baseSelect = `
    SELECT p.*, c.name AS category_name, u.nickname AS seller_nickname, u.avatar AS seller_avatar
    FROM products p JOIN categories c ON c.id = p.category_id JOIN users u ON u.id = p.seller_id
  `;
  const banners = db.prepare('SELECT * FROM banners ORDER BY sort ASC, id ASC').all();
  const categories = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'on_sale') AS product_count
       FROM categories c ORDER BY c.sort ASC, c.id ASC`
    )
    .all();
  const hot = db.prepare(`${baseSelect} WHERE p.status = 'on_sale' ORDER BY p.views DESC, p.id DESC LIMIT 8`).all().map(parseProduct);
  const latest = db.prepare(`${baseSelect} WHERE p.status = 'on_sale' ORDER BY p.created_at DESC, p.id DESC LIMIT 8`).all().map(parseProduct);
  const notices = db.prepare('SELECT * FROM notices ORDER BY created_at DESC, id DESC LIMIT 5').all();
  const stats = {
    onSaleCount: db.prepare("SELECT COUNT(*) AS c FROM products WHERE status = 'on_sale'").get().c,
    userCount: db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'user'").get().c,
    completedCount: db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'completed'").get().c
  };
  ok(res, { banners, categories, hot, latest, notices, stats });
});

module.exports = router;
