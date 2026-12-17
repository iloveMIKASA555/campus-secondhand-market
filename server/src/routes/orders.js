const express = require('express');
const { db, transaction } = require('../db');
const { HttpError, ok, genOrderNo } = require('../utils/http');
const { auth } = require('../middleware/auth');
const { notify } = require('../utils/notify');

const router = express.Router();
router.use(auth);

const ORDER_SELECT = `
  SELECT o.*, p.title AS product_title, p.cover AS product_cover, p.status AS product_status,
         b.nickname AS buyer_nickname, b.avatar AS buyer_avatar, b.phone AS buyer_phone,
         s.nickname AS seller_nickname, s.avatar AS seller_avatar, s.phone AS seller_phone
  FROM orders o
  JOIN products p ON p.id = o.product_id
  JOIN users b ON b.id = o.buyer_id
  JOIN users s ON s.id = o.seller_id
`;

function getOrderById(id) {
  return db.prepare(`${ORDER_SELECT} WHERE o.id = ?`).get(id);
}

/* ---------------- 创建订单（下单） ---------------- */
// POST /api/orders  { productId, tradeType, remark }
router.post('/', (req, res) => {
  const productId = Number(req.body?.productId);
  const tradeType = ['meet', 'pickup'].includes(req.body?.tradeType) ? req.body.tradeType : 'meet';
  const remark = String(req.body?.remark || '').trim().slice(0, 200);
  if (!productId) throw new HttpError(400, '缺少商品信息');

  const order = transaction(() => {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    if (!product) throw new HttpError(404, '商品不存在或已被删除');
    if (product.seller_id === req.user.id) throw new HttpError(400, '不能购买自己发布的商品');
    if (product.status !== 'on_sale') {
      const msg = {
        locked: '手慢了，该商品正在交易中',
        sold: '该商品已售出',
        off_shelf: '该商品已下架',
        violation: '该商品已下架'
      }[product.status] || '该商品暂不可购买';
      throw new HttpError(400, msg);
    }

    // 条件更新：只有仍为“在售”时才能锁定，防止同一商品被两人同时下单
    const upd = db.prepare("UPDATE products SET status = 'locked', updated_at = datetime('now', 'localtime') WHERE id = ? AND status = 'on_sale'").run(productId);
    if (upd.changes === 0) throw new HttpError(400, '手慢了，商品刚刚被其他同学下单了');

    const orderNo = genOrderNo();
    const info = db
      .prepare('INSERT INTO orders (order_no, product_id, buyer_id, seller_id, price, trade_type, remark) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(orderNo, productId, req.user.id, product.seller_id, product.price, tradeType, remark);

    notify(product.seller_id, 'order', `${req.user.nickname} 对你的商品「${product.title}」发起了购买，请及时确认`, '/user/orders');
    return getOrderById(Number(info.lastInsertRowid));
  });

  ok(res, order, '下单成功，等待卖家确认', 201);
});

/* ---------------- 我的订单 ---------------- */
// GET /api/orders?type=buy|sell&status=&page=&pageSize=
router.get('/', (req, res) => {
  const { type = 'buy', status = '' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(48, Math.max(1, parseInt(req.query.pageSize, 10) || 6));

  const where = [type === 'sell' ? 'o.seller_id = ?' : 'o.buyer_id = ?'];
  const params = [req.user.id];
  if (status) {
    where.push('o.status = ?');
    params.push(String(status));
  }
  const whereSql = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) AS c FROM orders o WHERE ${whereSql}`).get(...params).c;
  const list = db
    .prepare(`${ORDER_SELECT} WHERE ${whereSql} ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, (page - 1) * pageSize);
  ok(res, { list, total, page, pageSize });
});

/* ---------------- 卖家确认订单 ---------------- */
// PUT /api/orders/:id/confirm
router.put('/:id/confirm', (req, res) => {
  const order = transaction(() => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.params.id));
    if (!o) throw new HttpError(404, '订单不存在');
    if (o.seller_id !== req.user.id) throw new HttpError(403, '只有卖家可以确认订单');
    if (o.status !== 'pending') throw new HttpError(400, '当前订单状态不能确认');
    db.prepare("UPDATE orders SET status = 'confirmed', updated_at = datetime('now', 'localtime') WHERE id = ?").run(o.id);
    notify(o.buyer_id, 'order', `卖家已确认你的订单「${o.order_no}」，请按约定完成交易后确认完成`, '/user/orders');
    return getOrderById(o.id);
  });
  ok(res, order, '已确认订单');
});

/* ---------------- 买家确认完成 ---------------- */
// PUT /api/orders/:id/complete
router.put('/:id/complete', (req, res) => {
  const order = transaction(() => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.params.id));
    if (!o) throw new HttpError(404, '订单不存在');
    if (o.buyer_id !== req.user.id) throw new HttpError(403, '只有买家可以确认完成');
    if (o.status !== 'confirmed') throw new HttpError(400, '卖家确认订单后才能确认完成');

    const upd = db.prepare("UPDATE products SET status = 'sold', updated_at = datetime('now', 'localtime') WHERE id = ? AND status = 'locked'").run(o.product_id);
    if (upd.changes === 0) throw new HttpError(400, '商品状态异常，无法完成订单');
    db.prepare("UPDATE orders SET status = 'completed', updated_at = datetime('now', 'localtime') WHERE id = ?").run(o.id);
    notify(o.seller_id, 'order', `买家已确认完成订单「${o.order_no}」，交易完成`, '/user/orders');
    return getOrderById(o.id);
  });
  ok(res, order, '交易完成');
});

/* ---------------- 取消订单（买家或卖家） ---------------- */
// PUT /api/orders/:id/cancel  { reason }
router.put('/:id/cancel', (req, res) => {
  const reason = String(req.body?.reason || '').trim().slice(0, 100);
  const order = transaction(() => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.params.id));
    if (!o) throw new HttpError(404, '订单不存在');
    const isBuyer = o.buyer_id === req.user.id;
    const isSeller = o.seller_id === req.user.id;
    if (!isBuyer && !isSeller) throw new HttpError(403, '无权操作该订单');
    if (!['pending', 'confirmed'].includes(o.status)) throw new HttpError(400, '当前订单状态不能取消');

    const finalReason = reason || (isSeller ? '卖家取消了订单' : '买家取消了订单');
    db.prepare("UPDATE orders SET status = 'cancelled', cancel_reason = ?, updated_at = datetime('now', 'localtime') WHERE id = ?").run(finalReason, o.id);
    // 释放商品：交易中 → 重新上架
    db.prepare("UPDATE products SET status = 'on_sale', updated_at = datetime('now', 'localtime') WHERE id = ? AND status = 'locked'").run(o.product_id);

    const target = isBuyer ? o.seller_id : o.buyer_id;
    notify(target, 'order', `订单「${o.order_no}」已取消：${finalReason}`, '/user/orders');
    return getOrderById(o.id);
  });
  ok(res, order, '订单已取消');
});

/* ---------------- 订单详情 ---------------- */
// GET /api/orders/:id
router.get('/:id', (req, res) => {
  const o = getOrderById(Number(req.params.id));
  if (!o) throw new HttpError(404, '订单不存在');
  if (o.buyer_id !== req.user.id && o.seller_id !== req.user.id && req.user.role !== 'admin') throw new HttpError(403, '无权查看该订单');
  ok(res, o);
});

module.exports = router;
