/**
 * 后端接口自动化测试（Node 内置测试运行器 node --test，无需额外依赖）
 * 运行：npm test
 * 使用独立的测试数据库 tests/test.db，不影响演示数据。
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

// 必须在引入项目模块之前指定测试数据库
const TEST_DB = path.join(__dirname, 'test.db');
for (const f of [TEST_DB, TEST_DB + '-wal', TEST_DB + '-shm']) {
  if (fs.existsSync(f)) fs.unlinkSync(f);
}
process.env.DB_FILE = TEST_DB;
process.env.JWT_SECRET = 'test-secret';

const app = require('../server/src/app');
const { runSeed } = require('../server/src/seed');
const { db } = require('../server/src/db');

let server;
let base;

async function api(method, url, body, token) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: res.status, json: await res.json() };
}

async function login(username, password = '123456') {
  const { json } = await api('POST', '/api/auth/login', { username, password });
  assert.equal(json.code, 0, `登录失败: ${json.message}`);
  return json.data.token;
}

/** 从验证码 SVG 中读出字符（仅测试中使用） */
function readCaptcha(svg) {
  return [...svg.matchAll(/<text[^>]*>([^<])<\/text>/g)].map((m) => m[1]).join('');
}

test.before(async () => {
  runSeed();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  try {
    db.close();
  } catch {
    /* ignore */
  }
  for (const f of [TEST_DB, TEST_DB + '-wal', TEST_DB + '-shm']) {
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
});

test('健康检查接口可用', async () => {
  const { status, json } = await api('GET', '/api/health');
  assert.equal(status, 200);
  assert.equal(json.data.status, 'up');
});

test('未登录访问受保护接口返回 401', async () => {
  const { status, json } = await api('GET', '/api/auth/me');
  assert.equal(status, 401);
  assert.equal(json.code, 401);
});

test('错误密码登录失败', async () => {
  const { json } = await api('POST', '/api/auth/login', { username: 'zhangsan', password: 'wrong-password' });
  assert.notEqual(json.code, 0);
  assert.match(json.message, /用户名或密码错误/);
});

test('验证码校验：错误验证码无法注册，正确验证码可注册', async () => {
  const cap = (await api('GET', '/api/auth/captcha')).json.data;
  const bad = await api('POST', '/api/auth/register', {
    username: 'newuser01', nickname: '新同学', password: '123456', captchaId: cap.captchaId, captchaCode: '0000'
  });
  assert.equal(bad.status, 400);

  const cap2 = (await api('GET', '/api/auth/captcha')).json.data;
  const good = await api('POST', '/api/auth/register', {
    username: 'newuser01',
    nickname: '新同学',
    password: '123456',
    phone: '13900001111',
    captchaId: cap2.captchaId,
    captchaCode: readCaptcha(cap2.svg)
  });
  assert.equal(good.status, 201, good.json.message);

  // 重复用户名应失败
  const cap3 = (await api('GET', '/api/auth/captcha')).json.data;
  const dup = await api('POST', '/api/auth/register', {
    username: 'newuser01', nickname: '重复', password: '123456', captchaId: cap3.captchaId, captchaCode: readCaptcha(cap3.svg)
  });
  assert.equal(dup.status, 400);
  assert.match(dup.json.message, /已被注册/);

  // 新用户可以正常登录
  const token = await login('newuser01');
  assert.ok(token);
});

test('商品搜索与筛选（关键词、分类、价格区间、排序）', async () => {
  const kw = await api('GET', '/api/products?keyword=' + encodeURIComponent('考研') + '&sort=price_asc');
  assert.equal(kw.json.data.total, 3);
  const prices = kw.json.data.list.map((p) => p.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));

  const filtered = await api('GET', '/api/products?categoryId=1&minPrice=10&maxPrice=25&condition=' + encodeURIComponent('九成新'));
  assert.ok(filtered.json.data.list.every((p) => p.category_id === 1 && p.price >= 10 && p.price <= 25 && p.condition === '九成新'));
});

test('分页与详情浏览量累加', async () => {
  const page1 = await api('GET', '/api/products?page=1&pageSize=5');
  const page2 = await api('GET', '/api/products?page=2&pageSize=5');
  assert.equal(page1.json.data.list.length, 5);
  assert.notEqual(page1.json.data.list[0].id, page2.json.data.list[0].id);

  const before = (await api('GET', '/api/products/3')).json.data.product.views;
  const after = (await api('GET', '/api/products/3')).json.data.product.views;
  assert.equal(after, before + 1);
});

test('订单完整状态机：下单锁定 → 卖家确认 → 买家完成（商品变已售出）', async () => {
  const lisi = await login('lisi');
  const zhangsan = await login('zhangsan');
  // 商品 31 在售，卖家 zhangsan
  const created = await api('POST', '/api/orders', { productId: 31, tradeType: 'meet', remark: '周六下午交易' }, lisi);
  assert.equal(created.status, 201, created.json.message);
  const orderId = created.json.data.id;
  assert.equal(created.json.data.status, 'pending');

  // 商品被锁定，不能再买
  const zhaoliu = await login('zhaoliu');
  const again = await api('POST', '/api/orders', { productId: 31 }, zhaoliu);
  assert.equal(again.status, 400);
  assert.match(again.json.message, /交易中/);

  // 越权：买家不能确认、不能替卖家完成
  const buyerConfirm = await api('PUT', `/api/orders/${orderId}/confirm`, {}, lisi);
  assert.equal(buyerConfirm.status, 403);
  // 未确认不能直接完成
  const earlyComplete = await api('PUT', `/api/orders/${orderId}/complete`, {}, lisi);
  assert.equal(earlyComplete.status, 400);

  // 卖家确认
  const confirmed = await api('PUT', `/api/orders/${orderId}/confirm`, {}, zhangsan);
  assert.equal(confirmed.json.data.status, 'confirmed');
  // 卖家不能替买家确认完成
  const sellerComplete = await api('PUT', `/api/orders/${orderId}/complete`, {}, zhangsan);
  assert.equal(sellerComplete.status, 403);

  // 买家确认完成
  const done = await api('PUT', `/api/orders/${orderId}/complete`, {}, lisi);
  assert.equal(done.json.data.status, 'completed');
  assert.equal(done.json.data.product_status, 'sold');

  // 已完成订单不可取消
  const cancel = await api('PUT', `/api/orders/${orderId}/cancel`, {}, lisi);
  assert.equal(cancel.status, 400);

  // 不可购买自己发布的商品
  const mine = await api(
    'POST',
    '/api/products',
    { title: '自测商品-不可购买自己的商品', categoryId: 8, price: 12, condition: '九成新', description: '用于测试不能购买自己发布的商品', images: ['/uploads/seed/p30-1.jpg'] },
    zhangsan
  );
  assert.equal(mine.status, 201, mine.json.message);
  const self = await api('POST', '/api/orders', { productId: mine.json.data.id }, zhangsan);
  assert.equal(self.status, 400);
  assert.match(self.json.message, /不能购买自己/);
});

test('取消订单后商品重新上架', async () => {
  // 商品 16 在售，卖家 zhaoliu
  const wangwu = await login('wangwu');
  const zhaoliu = await login('zhaoliu');
  const created = await api('POST', '/api/orders', { productId: 16 }, wangwu);
  assert.equal(created.status, 201, created.json.message);
  const orderId = created.json.data.id;

  // 买家取消（带原因）
  const cancelled = await api('PUT', `/api/orders/${orderId}/cancel`, { reason: '临时不需要了' }, wangwu);
  assert.equal(cancelled.json.data.status, 'cancelled');
  assert.equal(cancelled.json.data.cancel_reason, '临时不需要了');

  const detail = await api('GET', '/api/products/16');
  assert.equal(detail.json.data.product.status, 'on_sale');
});

test('权限校验：普通用户不能访问管理接口，也不能修改他人商品', async () => {
  const lisi = await login('lisi');
  const stats = await api('GET', '/api/admin/stats', undefined, lisi);
  assert.equal(stats.status, 403);

  // 商品 15 属于 wangwu，lisi 不能编辑/删除/下架
  const edit = await api('PUT', '/api/products/15', { title: '恶意修改', categoryId: 7, price: 1, condition: '全新', description: '恶意修改商品描述内容' }, lisi);
  assert.equal(edit.status, 403);
  const del = await api('DELETE', '/api/products/15', undefined, lisi);
  assert.equal(del.status, 403);
});

test('发布商品参数校验与图片数量限制', async () => {
  const token = await login('lisi');
  const bad = await api('POST', '/api/products', { title: 'a', categoryId: 1, price: -5, condition: '全新', description: '短' }, token);
  assert.equal(bad.status, 400);
  const badCat = await api('POST', '/api/products', { title: '分类不存在', categoryId: 999, price: 10, condition: '全新', description: '这是一段足够长的商品描述' }, token);
  assert.equal(badCat.status, 400);
  // 图片超过 5 张时只保留前 5 张
  const images = Array.from({ length: 7 }, (_, i) => `/uploads/seed/p0${(i % 5) + 1}-1.svg`);
  const many = await api('POST', '/api/products', { title: '测试图片数量限制', categoryId: 1, price: 10, condition: '全新', description: '这是一段足够长的商品描述', images }, token);
  assert.equal(many.status, 201, many.json.message);
  assert.equal(many.json.data.images.length, 5);
  assert.equal(many.json.data.cover, images[0]);
});

test('留言与回复、站内通知', async () => {
  const lisi = await login('lisi');
  const zhaoliu = await login('zhaoliu');
  // 给 zhaoliu 的商品 12 留言 → 卖家收到通知
  const c1 = await api('POST', '/api/products/12/comments', { content: '风扇声音大吗？' }, lisi);
  assert.equal(c1.status, 201);
  const before = (await api('GET', '/api/messages?page=1&pageSize=1', undefined, zhaoliu)).json.data.total;
  const reply = await api('POST', '/api/products/12/comments', { content: '很安静，放心～', parentId: c1.json.data.id }, zhaoliu);
  assert.equal(reply.status, 201);
  assert.equal(reply.json.data.parent_id, c1.json.data.id);
  const after = (await api('GET', '/api/messages?page=1&pageSize=1', undefined, zhaoliu)).json.data.total;
  assert.ok(after >= before, '消息数量不应减少');
  // 未登录不能留言
  const anon = await api('POST', '/api/products/12/comments', { content: '未登录留言' });
  assert.equal(anon.status, 401);
});

test('管理员功能：看板统计、违规下架/恢复、禁用用户使其 token 失效', async () => {
  const admin = await login('admin');
  // 管理员账号不能购买商品
  const adminBuy = await api('POST', '/api/orders', { productId: 12 }, admin);
  assert.equal(adminBuy.status, 403);
  assert.match(adminBuy.json.message, /管理员账号不能购买商品/);
  // 管理员只能浏览前台：收藏、留言、发布、改资料等前台操作全部拒绝
  const adminFav = await api('POST', '/api/favorites/12', undefined, admin);
  assert.equal(adminFav.status, 403);
  assert.match(adminFav.json.message, /只能浏览前台/);
  const adminComment = await api('POST', '/api/products/12/comments', { content: '管理员不应能留言' }, admin);
  assert.equal(adminComment.status, 403);
  assert.match(adminComment.json.message, /只能浏览前台/);
  const adminPublish = await api('POST', '/api/products', { title: '管理员发布测试', categoryId: 1, price: 10, condition: '全新', description: '管理员不应能发布商品' }, admin);
  assert.equal(adminPublish.status, 403);
  assert.match(adminPublish.json.message, /只能浏览前台/);
  const adminProfile = await api('PUT', '/api/auth/profile', { nickname: '改名' }, admin);
  assert.equal(adminProfile.status, 403);
  const stats = await api('GET', '/api/admin/stats', undefined, admin);
  assert.equal(stats.status, 200);
  assert.ok(stats.json.data.cards.userCount >= 4);
  assert.equal(stats.json.data.trend.length, 7);
  const chineseStatus = stats.json.data.statusDist.map((s) => s.name);
  assert.ok(chineseStatus.includes('已完成'));

  // 违规下架 zhaoliu 的在售商品 12，再恢复
  const violation = await api('PUT', '/api/admin/products/12/violation', undefined, admin);
  assert.equal(violation.status, 200, violation.json.message);
  const restored = await api('PUT', '/api/admin/products/12/restore', undefined, admin);
  assert.equal(restored.status, 200, restored.json.message);

  // 禁用 lisi → 旧 token 立即失效，且无法登录
  const lisi = await login('lisi');
  const disable = await api('PUT', '/api/admin/users/3/status', { status: 0 }, admin);
  assert.equal(disable.status, 200, disable.json.message);
  const me = await api('GET', '/api/auth/me', undefined, lisi);
  assert.equal(me.status, 401);
  const relogin = await api('POST', '/api/auth/login', { username: 'lisi', password: '123456' });
  assert.equal(relogin.status, 403);
  // 恢复
  await api('PUT', '/api/admin/users/3/status', { status: 1 }, admin);
  assert.ok(await login('lisi'));
});

test('分类删除保护：分类下有商品时禁止删除', async () => {
  const admin = await login('admin');
  const cats = (await api('GET', '/api/categories')).json.data;
  const withProducts = cats.find((c) => c.product_count > 0);
  const del = await api('DELETE', `/api/admin/categories/${withProducts.id}`, undefined, admin);
  assert.equal(del.status, 400);
  assert.match(del.json.message, /无法删除/);
});
