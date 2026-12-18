const express = require('express');
const { db, transaction } = require('../db');
const { HttpError, ok } = require('../utils/http');
const { auth, requireAdmin } = require('../middleware/auth');
const { notify } = require('../utils/notify');

const router = express.Router();
router.use(auth, requireAdmin);

function pad(n) {
  return String(n).padStart(2, '0');
}
function dateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* ======================= 数据看板 ======================= */
// GET /api/admin/stats
router.get('/stats', (req, res) => {
  const one = (sql, ...p) => db.prepare(sql).get(...p);
  const cards = {
    userCount: one("SELECT COUNT(*) AS c FROM users WHERE role = 'user'").c,
    productCount: one('SELECT COUNT(*) AS c FROM products').c,
    onSaleCount: one("SELECT COUNT(*) AS c FROM products WHERE status = 'on_sale'").c,
    orderCount: one("SELECT COUNT(*) AS c FROM orders WHERE status != 'cancelled'").c,
    completedCount: one("SELECT COUNT(*) AS c FROM orders WHERE status = 'completed'").c,
    totalAmount: one("SELECT COALESCE(SUM(price), 0) AS s FROM orders WHERE status = 'completed'").s
  };

  const categoryDist = db
    .prepare(
      `SELECT c.name, COUNT(p.id) AS value
       FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.status = 'on_sale'
       GROUP BY c.id ORDER BY value DESC, c.sort ASC`
    )
    .all()
    .filter((r) => r.value > 0);

  // 近 7 天（含今天）
  const days = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    days.push(dateStr(d));
  }
  const productMap = new Map(db.prepare("SELECT date(created_at) AS d, COUNT(*) AS c FROM products GROUP BY date(created_at)").all().map((r) => [r.d, r.c]));
  const orderMap = new Map(
    db
      .prepare("SELECT date(updated_at) AS d, COUNT(*) AS c, COALESCE(SUM(price), 0) AS amount FROM orders WHERE status = 'completed' GROUP BY date(updated_at)")
      .all()
      .map((r) => [r.d, r])
  );
  const trend = days.map((d) => ({
    date: d.slice(5),
    products: productMap.get(d) || 0,
    orders: orderMap.get(d)?.c || 0,
    amount: Math.round((orderMap.get(d)?.amount || 0) * 100) / 100
  }));

  const statusLabel = { pending: '待确认', confirmed: '待完成', completed: '已完成', cancelled: '已取消' };
  const statusDist = db
    .prepare('SELECT status, COUNT(*) AS value FROM orders GROUP BY status')
    .all()
    .map((r) => ({ name: statusLabel[r.status] || r.status, value: r.value }));

  ok(res, { cards, categoryDist, trend, statusDist });
});

/* ======================= 用户管理 ======================= */
// GET /api/admin/users?keyword=&page=&pageSize=
router.get('/users', (req, res) => {
  const keyword = String(req.query.keyword || '').trim();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 8));
  const where = ['1 = 1'];
  const params = [];
  if (keyword) {
    where.push('(u.username LIKE ? OR u.nickname LIKE ? OR u.phone LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  const whereSql = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) AS c FROM users u WHERE ${whereSql}`).get(...params).c;
  const list = db
    .prepare(
      `SELECT u.id, u.username, u.nickname, u.avatar, u.phone, u.email, u.role, u.status, u.created_at,
              (SELECT COUNT(*) FROM products p WHERE p.seller_id = u.id) AS product_count,
              (SELECT COUNT(*) FROM orders o WHERE o.buyer_id = u.id) AS buy_count,
              (SELECT COUNT(*) FROM orders o WHERE o.seller_id = u.id) AS sell_count
       FROM users u WHERE ${whereSql} ORDER BY u.id ASC LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize);
  ok(res, { list, total, page, pageSize });
});

// PUT /api/admin/users/:id/status  { status: 1 | 0 }
router.put('/users/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const status = Number(req.body?.status);
  if (![0, 1].includes(status)) throw new HttpError(400, '状态参数不正确');
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) throw new HttpError(404, '用户不存在');
  if (user.id === req.user.id) throw new HttpError(400, '不能禁用当前登录的管理员账号');
  if (user.role === 'admin') throw new HttpError(400, '不能禁用管理员账号');

  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);
  if (status === 0) notify(user.id, 'system', '你的账号已被管理员禁用，如有疑问请联系管理员', '');
  ok(res, { id, status }, status === 1 ? '已启用该用户' : '已禁用该用户');
});

/* ======================= 商品管理 ======================= */
// GET /api/admin/products?keyword=&categoryId=&status=&page=&pageSize=
router.get('/products', (req, res) => {
  const { keyword = '', categoryId = '', status = '' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 8));
  const where = ['1 = 1'];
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
  if (status) {
    where.push('p.status = ?');
    params.push(String(status));
  }
  const whereSql = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) AS c FROM products p WHERE ${whereSql}`).get(...params).c;
  const list = db
    .prepare(
      `SELECT p.*, c.name AS category_name, u.nickname AS seller_nickname, u.username AS seller_username
       FROM products p JOIN categories c ON c.id = p.category_id JOIN users u ON u.id = p.seller_id
       WHERE ${whereSql} ORDER BY p.created_at DESC, p.id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize)
    .map((r) => ({ ...r, images: JSON.parse(r.images || '[]') }));
  ok(res, { list, total, page, pageSize });
});

// PUT /api/admin/products/:id/violation  违规下架
router.put('/products/:id/violation', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));
  if (!product) throw new HttpError(404, '商品不存在');
  if (product.status === 'violation') throw new HttpError(400, '该商品已是违规下架状态');
  if (product.status === 'locked') throw new HttpError(400, '该商品有进行中的订单，请先在订单管理中处理');
  if (product.status === 'sold') throw new HttpError(400, '该商品已售出，不能违规下架');

  db.prepare("UPDATE products SET status = 'violation', updated_at = datetime('now', 'localtime') WHERE id = ?").run(product.id);
  notify(product.seller_id, 'audit', `你的商品「${product.title}」因违反平台规范已被管理员下架，如有疑问请联系管理员`, `/products/${product.id}`);
  ok(res, null, '已违规下架并通知卖家');
});

// PUT /api/admin/products/:id/restore  恢复上架（违规 → 在售）
router.put('/products/:id/restore', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));
  if (!product) throw new HttpError(404, '商品不存在');
  if (product.status !== 'violation') throw new HttpError(400, '只有违规下架的商品可以恢复上架');
  db.prepare("UPDATE products SET status = 'on_sale', updated_at = datetime('now', 'localtime') WHERE id = ?").run(product.id);
  notify(product.seller_id, 'audit', `你的商品「${product.title}」已恢复上架`, `/products/${product.id}`);
  ok(res, null, '已恢复上架');
});

// DELETE /api/admin/products/:id
router.delete('/products/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));
  if (!product) throw new HttpError(404, '商品不存在');
  const active = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE product_id = ? AND status IN ('pending','confirmed')").get(product.id).c;
  if (active > 0) throw new HttpError(400, '该商品有进行中的订单，请先处理订单');
  const orderCount = db.prepare('SELECT COUNT(*) AS c FROM orders WHERE product_id = ?').get(product.id).c;
  if (orderCount > 0) throw new HttpError(400, '该商品存在历史订单，无法删除，可使用违规下架');
  db.prepare('DELETE FROM products WHERE id = ?').run(product.id);
  ok(res, null, '商品已删除');
});

/* ======================= 分类管理 ======================= */
// POST /api/admin/categories  { name, icon, sort }
router.post('/categories', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const icon = String(req.body?.icon || 'CollectionTag').trim().slice(0, 20) || 'CollectionTag';
  const sort = Number(req.body?.sort) || 0;
  if (!name || name.length > 10) throw new HttpError(400, '分类名称不能为空且不超过 10 个字');
  if (db.prepare('SELECT id FROM categories WHERE name = ?').get(name)) throw new HttpError(400, '分类名称已存在');
  const info = db.prepare('INSERT INTO categories (name, icon, sort) VALUES (?, ?, ?)').run(name, icon, sort);
  ok(res, db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(info.lastInsertRowid)), '分类已添加', 201);
});

// PUT /api/admin/categories/:id
router.put('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!cat) throw new HttpError(404, '分类不存在');
  const name = String(req.body?.name || '').trim();
  const icon = String(req.body?.icon || cat.icon).trim().slice(0, 20) || 'CollectionTag';
  const sort = Number.isFinite(Number(req.body?.sort)) ? Number(req.body.sort) : cat.sort;
  if (!name || name.length > 10) throw new HttpError(400, '分类名称不能为空且不超过 10 个字');
  const dup = db.prepare('SELECT id FROM categories WHERE name = ? AND id != ?').get(name, id);
  if (dup) throw new HttpError(400, '分类名称已存在');
  db.prepare('UPDATE categories SET name = ?, icon = ?, sort = ? WHERE id = ?').run(name, icon, sort, id);
  ok(res, db.prepare('SELECT * FROM categories WHERE id = ?').get(id), '分类已更新');
});

// DELETE /api/admin/categories/:id
router.delete('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!cat) throw new HttpError(404, '分类不存在');
  const count = db.prepare('SELECT COUNT(*) AS c FROM products WHERE category_id = ?').get(id).c;
  if (count > 0) throw new HttpError(400, `该分类下还有 ${count} 件商品，无法删除`);
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  ok(res, null, '分类已删除');
});

/* ======================= 订单管理 ======================= */
// GET /api/admin/orders?keyword=&status=&page=&pageSize=
router.get('/orders', (req, res) => {
  const { keyword = '', status = '' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 8));
  const where = ['1 = 1'];
  const params = [];
  const kw = String(keyword).trim();
  if (kw) {
    where.push('(o.order_no LIKE ? OR p.title LIKE ? OR b.nickname LIKE ? OR s.nickname LIKE ?)');
    params.push(`%${kw}%`, `%${kw}%`, `%${kw}%`, `%${kw}%`);
  }
  if (status) {
    where.push('o.status = ?');
    params.push(String(status));
  }
  const whereSql = where.join(' AND ');
  const fromSql = `FROM orders o JOIN products p ON p.id = o.product_id JOIN users b ON b.id = o.buyer_id JOIN users s ON s.id = o.seller_id WHERE ${whereSql}`;
  const total = db.prepare(`SELECT COUNT(*) AS c ${fromSql}`).get(...params).c;
  const list = db
    .prepare(
      `SELECT o.*, p.title AS product_title, p.cover AS product_cover, b.nickname AS buyer_nickname, s.nickname AS seller_nickname
       ${fromSql} ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize);
  ok(res, { list, total, page, pageSize });
});

// PUT /api/admin/orders/:id/cancel  管理员取消异常订单
router.put('/orders/:id/cancel', (req, res) => {
  const reason = String(req.body?.reason || '').trim().slice(0, 100) || '管理员取消';
  transaction(() => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.params.id));
    if (!o) throw new HttpError(404, '订单不存在');
    if (!['pending', 'confirmed'].includes(o.status)) throw new HttpError(400, '当前订单状态不能取消');
    db.prepare("UPDATE orders SET status = 'cancelled', cancel_reason = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(reason, o.id);
    db.prepare("UPDATE products SET status = 'on_sale', updated_at = datetime('now', 'localtime') WHERE id = ? AND status = 'locked'").run(o.product_id);
    notify(o.buyer_id, 'order', `订单「${o.order_no}」已被管理员取消：${reason}`, '/user/orders');
    notify(o.seller_id, 'order', `订单「${o.order_no}」已被管理员取消：${reason}`, '/user/orders');
  });
  ok(res, null, '订单已取消');
});

/* ======================= 公告管理 ======================= */
router.get('/notices', (req, res) => {
  ok(res, db.prepare('SELECT * FROM notices ORDER BY created_at DESC, id DESC').all());
});

router.post('/notices', (req, res) => {
  const title = String(req.body?.title || '').trim();
  const content = String(req.body?.content || '').trim();
  if (!title || title.length > 50) throw new HttpError(400, '公告标题不能为空且不超过 50 个字');
  if (!content || content.length > 500) throw new HttpError(400, '公告内容不能为空且不超过 500 个字');
  const info = db.prepare('INSERT INTO notices (title, content) VALUES (?, ?)').run(title, content);
  ok(res, db.prepare('SELECT * FROM notices WHERE id = ?').get(Number(info.lastInsertRowid)), '公告已发布', 201);
});

router.put('/notices/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM notices WHERE id = ?').get(id)) throw new HttpError(404, '公告不存在');
  const title = String(req.body?.title || '').trim();
  const content = String(req.body?.content || '').trim();
  if (!title || title.length > 50) throw new HttpError(400, '公告标题不能为空且不超过 50 个字');
  if (!content || content.length > 500) throw new HttpError(400, '公告内容不能为空且不超过 500 个字');
  db.prepare('UPDATE notices SET title = ?, content = ? WHERE id = ?').run(title, content, id);
  ok(res, db.prepare('SELECT * FROM notices WHERE id = ?').get(id), '公告已更新');
});

router.delete('/notices/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM notices WHERE id = ?').get(id)) throw new HttpError(404, '公告不存在');
  db.prepare('DELETE FROM notices WHERE id = ?').run(id);
  ok(res, null, '公告已删除');
});

/* ======================= 轮播图管理 ======================= */
router.get('/banners', (req, res) => {
  ok(res, db.prepare('SELECT * FROM banners ORDER BY sort ASC, id ASC').all());
});

function validateBanner(body) {
  const title = String(body?.title || '').trim();
  const subtitle = String(body?.subtitle || '').trim().slice(0, 60);
  const image = String(body?.image || '').trim();
  const sort = Number(body?.sort) || 0;
  let productId = body?.productId ? Number(body.productId) : null;
  if (!title || title.length > 30) throw new HttpError(400, '轮播标题不能为空且不超过 30 个字');
  if (!image) throw new HttpError(400, '请上传轮播图片');
  if (productId) {
    const p = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!p) productId = null;
  }
  return { title, subtitle, image, sort, productId };
}

router.post('/banners', (req, res) => {
  const b = validateBanner(req.body);
  const info = db.prepare('INSERT INTO banners (title, subtitle, image, product_id, sort) VALUES (?, ?, ?, ?, ?)').run(b.title, b.subtitle, b.image, b.productId, b.sort);
  ok(res, db.prepare('SELECT * FROM banners WHERE id = ?').get(Number(info.lastInsertRowid)), '轮播图已添加', 201);
});

router.put('/banners/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM banners WHERE id = ?').get(id)) throw new HttpError(404, '轮播图不存在');
  const b = validateBanner(req.body);
  db.prepare('UPDATE banners SET title = ?, subtitle = ?, image = ?, product_id = ?, sort = ? WHERE id = ?').run(b.title, b.subtitle, b.image, b.productId, b.sort, id);
  ok(res, db.prepare('SELECT * FROM banners WHERE id = ?').get(id), '轮播图已更新');
});

router.delete('/banners/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM banners WHERE id = ?').get(id)) throw new HttpError(404, '轮播图不存在');
  db.prepare('DELETE FROM banners WHERE id = ?').run(id);
  ok(res, null, '轮播图已删除');
});

module.exports = router;
