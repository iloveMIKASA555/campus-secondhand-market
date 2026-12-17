const express = require('express');
const { db } = require('../db');
const { HttpError, ok } = require('../utils/http');
const { auth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const CONDITIONS = ['全新', '九成新', '八成新', '七成新及以下'];

function parseProduct(row) {
  if (!row) return null;
  let images = [];
  try {
    images = JSON.parse(row.images || '[]');
  } catch {
    images = [];
  }
  return { ...row, images };
}

function validateProductBody(body) {
  const b = body || {};
  const title = String(b.title || '').trim();
  if (title.length < 2 || title.length > 50) throw new HttpError(400, '标题需为 2-50 个字');

  const categoryId = Number(b.categoryId);
  if (!categoryId) throw new HttpError(400, '请选择商品分类');
  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId);
  if (!category) throw new HttpError(400, '商品分类不存在');

  const price = Number(b.price);
  if (!Number.isFinite(price) || price <= 0 || price > 999999) throw new HttpError(400, '请输入正确的价格（0-999999 元）');

  const originalPrice = b.originalPrice === '' || b.originalPrice === undefined || b.originalPrice === null ? 0 : Number(b.originalPrice);
  if (!Number.isFinite(originalPrice) || originalPrice < 0 || originalPrice > 999999) throw new HttpError(400, '原价格式不正确');

  const condition = String(b.condition || '').trim();
  if (!CONDITIONS.includes(condition)) throw new HttpError(400, '请选择正确的成色');

  const description = String(b.description || '').trim();
  if (description.length < 5) throw new HttpError(400, '商品描述至少 5 个字，方便买家了解商品');
  if (description.length > 1000) throw new HttpError(400, '商品描述不能超过 1000 个字');

  const images = Array.isArray(b.images) ? b.images.filter((x) => typeof x === 'string' && x.trim()).slice(0, 5) : [];
  const tradeLocation = String(b.tradeLocation || '').trim().slice(0, 50);
  const contact = String(b.contact || '').trim().slice(0, 50);

  return {
    title,
    categoryId,
    price: Math.round(price * 100) / 100,
    originalPrice: Math.round(originalPrice * 100) / 100,
    condition,
    description,
    cover: images[0] || '',
    images,
    tradeLocation,
    contact
  };
}

/* ---------------- 商品列表 / 搜索 / 筛选 ---------------- */
// GET /api/products?keyword=&categoryId=&minPrice=&maxPrice=&condition=&sort=&page=&pageSize=
router.get('/', (req, res) => {
  const { keyword = '', categoryId, minPrice, maxPrice, condition, sort = 'latest' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(48, Math.max(1, parseInt(req.query.pageSize, 10) || 12));

  const where = ["p.status = 'on_sale'"];
  const params = [];

  const kw = String(keyword).trim();
  if (kw) {
    where.push('(p.title LIKE ? OR p.description LIKE ?)');
    params.push(`%${kw}%`, `%${kw}%`);
  }
  if (categoryId) {
    where.push('p.category_id = ?');
    params.push(Number(categoryId));
  }
  if (minPrice !== undefined && minPrice !== '' && Number.isFinite(Number(minPrice))) {
    where.push('p.price >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(Number(maxPrice))) {
    where.push('p.price <= ?');
    params.push(Number(maxPrice));
  }
  if (condition && CONDITIONS.includes(String(condition))) {
    where.push('p.condition = ?');
    params.push(String(condition));
  }

  const orderMap = {
    latest: 'p.created_at DESC, p.id DESC',
    price_asc: 'p.price ASC, p.id DESC',
    price_desc: 'p.price DESC, p.id DESC',
    hot: 'p.views DESC, p.id DESC'
  };
  const orderBy = orderMap[sort] || orderMap.latest;
  const whereSql = where.join(' AND ');

  const total = db.prepare(`SELECT COUNT(*) AS c FROM products p WHERE ${whereSql}`).get(...params).c;
  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, u.nickname AS seller_nickname, u.avatar AS seller_avatar
       FROM products p
       JOIN categories c ON c.id = p.category_id
       JOIN users u ON u.id = p.seller_id
       WHERE ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize);

  ok(res, { list: rows.map(parseProduct), total, page, pageSize });
});

/* ---------------- 我发布的商品 ---------------- */
// GET /api/products/mine?status=&page=&pageSize=
router.get('/mine', auth, (req, res) => {
  const { status = '' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(48, Math.max(1, parseInt(req.query.pageSize, 10) || 8));

  const where = ['p.seller_id = ?'];
  const params = [req.user.id];
  if (status) {
    where.push('p.status = ?');
    params.push(String(status));
  }
  const whereSql = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) AS c FROM products p WHERE ${whereSql}`).get(...params).c;
  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE ${whereSql}
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize);

  ok(res, { list: rows.map(parseProduct), total, page, pageSize });
});

/* ---------------- 商品详情 ---------------- */
// GET /api/products/:id
router.get('/:id', optionalAuth, (req, res) => {
  const id = Number(req.params.id);
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, u.nickname AS seller_nickname, u.avatar AS seller_avatar, u.created_at AS seller_joined_at
       FROM products p
       JOIN categories c ON c.id = p.category_id
       JOIN users u ON u.id = p.seller_id
       WHERE p.id = ?`
    )
    .get(id);
  if (!row) throw new HttpError(404, '商品不存在或已被删除');

  // 浏览量 +1
  db.prepare('UPDATE products SET views = views + 1 WHERE id = ?').run(id);
  const product = parseProduct(row);
  product.views += 1;

  const sellerOnSale = db.prepare("SELECT COUNT(*) AS c FROM products WHERE seller_id = ? AND status = 'on_sale'").get(row.seller_id).c;
  const seller = {
    id: row.seller_id,
    nickname: row.seller_nickname,
    avatar: row.seller_avatar,
    joined_at: row.seller_joined_at,
    on_sale_count: sellerOnSale
  };

  let favorited = false;
  if (req.user) {
    favorited = !!db.prepare('SELECT id FROM favorites WHERE user_id = ? AND product_id = ?').get(req.user.id, id);
  }

  const related = db
    .prepare(
      `SELECT p.*, c.name AS category_name, u.nickname AS seller_nickname, u.avatar AS seller_avatar
       FROM products p JOIN categories c ON c.id = p.category_id JOIN users u ON u.id = p.seller_id
       WHERE p.category_id = ? AND p.id != ? AND p.status = 'on_sale'
       ORDER BY p.created_at DESC LIMIT 4`
    )
    .all(row.category_id, id)
    .map(parseProduct);

  ok(res, { product, seller, favorited, related });
});

/* ---------------- 发布商品 ---------------- */
// POST /api/products
router.post('/', auth, (req, res) => {
  const data = validateProductBody(req.body);
  const info = db
    .prepare(
      `INSERT INTO products (title, category_id, price, original_price, condition, description, cover, images, trade_location, contact, seller_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.title,
      data.categoryId,
      data.price,
      data.originalPrice,
      data.condition,
      data.description,
      data.cover,
      JSON.stringify(data.images),
      data.tradeLocation,
      data.contact,
      req.user.id
    );
  const product = parseProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(Number(info.lastInsertRowid)));
  ok(res, product, '发布成功', 201);
});

/* ---------------- 编辑商品 ---------------- */
// PUT /api/products/:id
router.put('/:id', auth, (req, res) => {
  const id = Number(req.params.id);
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!product) throw new HttpError(404, '商品不存在');
  if (product.seller_id !== req.user.id) throw new HttpError(403, '只能编辑自己发布的商品');
  if (['locked', 'sold'].includes(product.status)) throw new HttpError(400, '商品正在交易中或已售出，无法编辑');
  if (product.status === 'violation') throw new HttpError(400, '商品已被违规下架，无法编辑');

  const data = validateProductBody(req.body);
  db.prepare(
    `UPDATE products SET title = ?, category_id = ?, price = ?, original_price = ?, condition = ?, description = ?,
       cover = ?, images = ?, trade_location = ?, contact = ?, updated_at = datetime('now', 'localtime')
     WHERE id = ?`
  ).run(
    data.title,
    data.categoryId,
    data.price,
    data.originalPrice,
    data.condition,
    data.description,
    data.cover,
    JSON.stringify(data.images),
    data.tradeLocation,
    data.contact,
    id
  );
  ok(res, parseProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(id)), '修改成功');
});

/* ---------------- 上架 / 下架 ---------------- */
// PUT /api/products/:id/status  { status: 'on_sale' | 'off_shelf' }
router.put('/:id/status', auth, (req, res) => {
  const id = Number(req.params.id);
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!product) throw new HttpError(404, '商品不存在');
  if (product.seller_id !== req.user.id) throw new HttpError(403, '只能操作自己发布的商品');

  const target = req.body?.status;
  if (!['on_sale', 'off_shelf'].includes(target)) throw new HttpError(400, '状态参数不正确');
  if (product.status === target) throw new HttpError(400, '商品已是该状态');
  if (!['on_sale', 'off_shelf'].includes(product.status)) {
    const msg = product.status === 'locked' ? '商品正在交易中，不能上下架' : product.status === 'sold' ? '商品已售出，不能上下架' : '商品已被违规下架，请联系管理员';
    throw new HttpError(400, msg);
  }

  db.prepare("UPDATE products SET status = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(target, id);
  ok(res, { id, status: target }, target === 'on_sale' ? '已重新上架' : '已下架');
});

/* ---------------- 删除商品 ---------------- */
// DELETE /api/products/:id
router.delete('/:id', auth, (req, res) => {
  const id = Number(req.params.id);
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!product) throw new HttpError(404, '商品不存在');
  if (product.seller_id !== req.user.id) throw new HttpError(403, '只能删除自己发布的商品');

  const orderCount = db.prepare('SELECT COUNT(*) AS c FROM orders WHERE product_id = ?').get(id).c;
  if (orderCount > 0) throw new HttpError(400, '该商品已有订单记录，无法删除，可将其下架');
  const active = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE product_id = ? AND status IN ('pending','confirmed')").get(id).c;
  if (active > 0) throw new HttpError(400, '该商品有进行中的订单，无法删除');

  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  ok(res, null, '已删除');
});

module.exports = router;
module.exports.CONDITIONS = CONDITIONS;
