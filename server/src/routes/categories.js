const express = require('express');
const { db } = require('../db');
const { ok } = require('../utils/http');

const router = express.Router();

// GET /api/categories  分类列表（含在售商品数量）
router.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'on_sale') AS product_count
       FROM categories c ORDER BY c.sort ASC, c.id ASC`
    )
    .all();
  ok(res, rows);
});

module.exports = router;
