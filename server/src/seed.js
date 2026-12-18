/**
 * 演示种子数据：npm run seed 一键重置
 * 账号：admin / 123456（管理员）；zhangsan、lisi、wangwu、zhaoliu / 123456（学生）
 * 商品图片为 server/seed-assets/ 下的实拍素材（来源见该目录 SOURCES.md）
 */
const bcrypt = require('bcryptjs');
const { db, initSchema, transaction } = require('./db');
const { ensureSeedAssets } = require('./gen-assets');

function pad(n) {
  return String(n).padStart(2, '0');
}
function fmt(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
/** 距现在 days 天前、再往前 hours 小时的时间字符串（本地时间） */
function ago(days, hours = 0) {
  return fmt(new Date(Date.now() - days * 86400000 - hours * 3600000));
}

// 分类图标使用图标名（前端映射为 Element Plus 图标组件）
const CATEGORIES = [
  ['教材书籍', 'Reading', 1],
  ['数码电子', 'Monitor', 2],
  ['生活用品', 'House', 3],
  ['运动户外', 'Basketball', 4],
  ['服饰鞋包', 'ShoppingBag', 5],
  ['美妆个护', 'Brush', 6],
  ['代步工具', 'Bicycle', 7],
  ['其他', 'CollectionTag', 8]
];

// 商品：title, 图片文件数组, 分类名, price, originalPrice, condition, seller, views, daysAgo, 地点, 描述
const PRODUCTS = [
  ['高等数学同济第七版上下册', ['p01-1.jpg', 'p01-2.jpg'], '教材书籍', 25, 89, '九成新', 'zhangsan', 268, 6, '东区3号宿舍楼', '大一用过的同济高数教材，内页笔记不多，重点已经用荧光笔标好，适合复习和考研打基础。', 2],
  ['考研英语黄皮书真题解析', ['p02-1.jpg', 'p02-2.jpg'], '教材书籍', 18, 68, '八成新', 'lisi', 156, 5, '图书馆东门', '黄皮书全套真题解析，做过一遍，答案部分没有涂写，适合二战同学。', 2],
  ['C语言程序设计教材+习题集', ['p03-1.jpg'], '教材书籍', 15, 59, '九成新', 'wangwu', 98, 4, '东区教学楼', '谭浩强 C 语言教材和配套习题集，书角略有磨损，内页干净。', 1],
  ['线性代数辅导讲义', ['p04-1.jpg', 'p04-2.jpg'], '教材书籍', 12, 45, '全新', 'zhaoliu', 64, 3, '图书馆门口', '买重了一本，全新未拆封，考研复习很好用。', 1],
  ['iPad 2021 64G 带原装保护壳', ['p05-1.jpg', 'p05-2.jpg', 'p05-3.jpg'], '数码电子', 950, 2499, '九成新', 'zhangsan', 412, 7, '南门奶茶店', '平时上网课和记笔记用的，屏幕无划痕，电池健康度 90% 左右，送钢化膜和磁吸保护壳。支持当面验机。', 3],
  ['罗技 M585 无线鼠标', ['p06-1.jpg', 'p06-2.jpg'], '数码电子', 55, 149, '九成新', 'lisi', 187, 4, '西区食堂', '双模无线鼠标，可同时连接两台设备，功能一切正常，换新鼠标所以出。', 2],
  ['索尼 WH-CH520 头戴式蓝牙耳机', ['p07-1.jpg'], '数码电子', 160, 399, '九成新', 'wangwu', 301, 5, '图书馆门口', '续航很顶，音质不错，耳罩无破损，附原装充电线和包装盒。', 1],
  ['小米手环 7 NFC 版', ['p08-1.jpg', 'p08-2.jpg'], '数码电子', 110, 279, '八成新', 'zhaoliu', 142, 2, '体育馆门口', '功能全部正常，表带有轻微使用痕迹，门禁和公交卡功能都正常。', 2],
  ['宿舍护眼台灯（三档调光）', ['p09-1.jpg', 'p09-2.jpg'], '生活用品', 30, 89, '九成新', 'zhangsan', 76, 3, '东区3号宿舍楼', '三档色温可调，USB 供电，宿舍看书学习不刺眼。', 2],
  ['可折叠收纳箱 大号两个装', ['p10-1.jpg', 'p10-2.jpg'], '生活用品', 20, 69, '八成新', 'lisi', 45, 6, '西区5号宿舍楼', '搬宿舍闲置，两个一起出，可折叠不占地方，无破损。', 2],
  ['网易严选乳胶枕头', ['p11-1.jpg', 'p11-2.jpg'], '生活用品', 45, 129, '九成新', 'wangwu', 58, 2, '东区2号宿舍楼', '买来只用过几次，一直套着枕套，干净无异味。', 2],
  ['小型桌面风扇 USB 充电', ['p12-1.jpg', 'p12-2.jpg'], '生活用品', 18, 49, '九成新', 'zhaoliu', 122, 1, '东区6号宿舍楼', '三档风速，静音效果不错，充一次电可以用一晚上。', 2],
  ['斯伯丁室外篮球 七号', ['p13-1.jpg'], '运动户外', 60, 159, '八成新', 'zhangsan', 133, 5, '体育馆', '室外场地打了一年，表皮有正常磨损，弹性还很好，充好气直接打。', 1],
  ['羽毛球拍双拍套装', ['p14-1.jpg'], '运动户外', 55, 139, '九成新', 'lisi', 89, 4, '体育馆门口', '两支球拍加三个球，买来没打几次，拍线完好。', 1],
  ['捷安特山地自行车 24 速', ['p15-1.jpg', 'p15-2.jpg', 'p15-3.jpg'], '代步工具', 380, 1299, '八成新', 'wangwu', 528, 7, '南门车棚', '大三买的通勤车，刹车灵敏，变速正常，送车锁和打气筒。毕业了带不走，低价出，仅限校内当面看车。', 3],
  ['折叠滑板车', ['p16-1.jpg', 'p16-2.jpg'], '代步工具', 120, 399, '八成新', 'zhaoliu', 176, 3, '南门', '从宿舍到教学楼通勤用，可折叠放宿舍，轮子有使用痕迹，刹车正常。', 2],
  ['优衣库冲锋衣 男款 L 码', ['p17-1.jpg'], '服饰鞋包', 99, 399, '九成新', 'zhangsan', 210, 6, '东区3号宿舍楼', '只穿过两次，尺码不合适，防风防水，无污渍无破损。', 1],
  ['耐克运动鞋 42 码', ['p18-1.jpg', 'p18-2.jpg'], '服饰鞋包', 180, 599, '九成新', 'lisi', 254, 5, '西区食堂', '正品专卖店入，鞋底磨损很轻，洗过晒干收起来了。', 2],
  ['帆布双肩包 大容量', ['p19-1.jpg', 'p19-2.jpg'], '服饰鞋包', 25, 89, '八成新', 'wangwu', 67, 2, '东区教学楼', '能装下 15 寸笔记本，拉链顺滑，无破洞。', 2],
  ['冬季加厚棉服 女款 M 码', ['p20-1.jpg'], '服饰鞋包', 80, 329, '九成新', 'zhaoliu', 91, 1, '西区3号楼', '去年冬天买的，穿过几次，已干洗，保暖效果好。', 1],
  ['兰蔻小黑瓶精华 30ml', ['p21-1.jpg'], '美妆个护', 150, 760, '八成新', 'lisi', 164, 4, '西区食堂', '专柜入，剩约 2/3，保质期到明年，介意勿拍。', 1],
  ['完美日记眼影盘 九宫格', ['p22-1.jpg', 'p22-2.jpg'], '美妆个护', 22, 79, '九成新', 'zhaoliu', 73, 6, '东区', '只试过两次色，已经消毒擦拭，日常通勤色系。', 2],
  ['桌面香薰加湿器', ['p23-1.jpg'], '美妆个护', 35, 99, '九成新', 'zhangsan', 54, 3, '东区3号宿舍楼', '小型桌面加湿器，带小夜灯，出雾细腻，宿舍用刚好。', 1],
  ['民谣木吉他 41 寸 送琴包', ['p24-1.jpg', 'p24-2.jpg', 'p24-3.jpg'], '其他', 260, 899, '八成新', 'wangwu', 342, 6, '大学生活动中心', '社团排练用的入门吉他，音色不错，送琴包、拨片和变调夹。', 3],
  ['考研政治全套资料（肖秀荣）', ['p25-1.jpg', 'p25-2.jpg'], '教材书籍', 20, 98, '九成新', 'lisi', 130, 2, '图书馆东门', '精讲精练 + 1000 题 + 冲刺卷，有少量笔记，不影响阅读。', 2],
  ['机械键盘 87 键 青轴', ['p26-1.jpg', 'p26-2.jpg'], '数码电子', 85, 239, '八成新', 'zhangsan', 198, 1, '东区3号宿舍楼', '手感清脆，键帽无打油，送拔键器和备用键帽，可试手感。', 2],
  ['保温杯 500ml 全新未拆封', ['p27-1.jpg', 'p27-2.jpg'], '生活用品', 25, 79, '全新', 'zhaoliu', 38, 1, '东区6号宿舍楼', '活动奖品，全新未拆封，316 不锈钢内胆。', 2],
  ['瑜伽垫 加厚防滑 10mm', ['p28-1.jpg', 'p28-2.jpg'], '运动户外', 28, 89, '九成新', 'lisi', 61, 2, '体育馆', '用过几次，已擦洗干净，送收纳绑带。', 2],
  ['便携蓝牙音箱 防水', ['p29-1.jpg', 'p29-2.jpg'], '数码电子', 70, 199, '九成新', 'wangwu', 108, 3, '东区2号宿舍楼', '音量大续航久，户外露营很好用，充电口无松动。', 2],
  ['多肉植物盆栽 带陶瓷盆', ['p30-1.jpg', 'p30-2.jpg'], '其他', 10, 25, '九成新', 'zhaoliu', 44, 0, '东区6号宿舍楼', '自己养的多肉，状态很好，带陶瓷花盆一起出，毕业带不走。', 2],
  ['英语四级真题试卷（含听力）', ['p31-1.jpg', 'p31-2.jpg'], '教材书籍', 9, 39, '八成新', 'zhangsan', 77, 0, '东区3号宿舍楼', '四级已过，真题只做过听力部分，答案解析完整。', 2]
];

// 已完成订单：[商品序号(1开始), 买家, 完成于几天前, 交易方式]
const COMPLETED_ORDERS = [
  [24, 'zhaoliu', 6, 'meet'],
  [5, 'lisi', 5, 'meet'],
  [1, 'wangwu', 4, 'pickup'],
  [14, 'zhangsan', 3, 'meet'],
  [18, 'wangwu', 2, 'meet'],
  [17, 'lisi', 1, 'meet'],
  [7, 'zhangsan', 0, 'meet'],
  [28, 'zhaoliu', 0, 'pickup']
];
// 进行中订单：[商品序号, 买家, 状态, 下单于几天前, 备注]
const ACTIVE_ORDERS = [
  [15, 'lisi', 'pending', 0, '周六下午方便看车吗？'],
  [26, 'wangwu', 'confirmed', 1, '今晚七点东区宿舍楼下当面交易'],
  [6, 'zhaoliu', 'pending', 0, '可以小刀吗？']
];

function runSeed() {
  initSchema();
  ensureSeedAssets();

  const hash = bcrypt.hashSync('123456', 10);

  transaction(() => {
    // 清空旧数据
    for (const t of ['messages', 'favorites', 'comments', 'orders', 'banners', 'notices', 'products', 'categories', 'users']) {
      db.exec(`DELETE FROM ${t}`);
    }
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('messages','favorites','comments','orders','banners','notices','products','categories','users')");

    /* ---------- 用户 ---------- */
    const insUser = db.prepare('INSERT INTO users (username, password, nickname, avatar, phone, email, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)');
    insUser.run('admin', hash, '平台管理员', '/uploads/seed/avatar-admin.svg', '13800000000', 'admin@campus.edu.cn', 'admin', ago(30));
    const users = {};
    const userRows = [
      ['zhangsan', '张三', '/uploads/seed/avatar-zhangsan.svg', '13811110001', 'zhangsan@campus.edu.cn', 28],
      ['lisi', '李四', '/uploads/seed/avatar-lisi.svg', '13811110002', 'lisi@campus.edu.cn', 25],
      ['wangwu', '王五', '/uploads/seed/avatar-wangwu.svg', '13811110003', 'wangwu@campus.edu.cn', 22],
      ['zhaoliu', '赵六', '/uploads/seed/avatar-zhaoliu.svg', '13811110004', 'zhaoliu@campus.edu.cn', 12]
    ];
    for (const [username, nickname, avatar, phone, email, days] of userRows) {
      const info = insUser.run(username, hash, nickname, avatar, phone, email, 'user', ago(days));
      users[username] = Number(info.lastInsertRowid);
    }

    /* ---------- 分类 ---------- */
    const catIds = {};
    const insCat = db.prepare('INSERT INTO categories (name, icon, sort, created_at) VALUES (?, ?, ?, ?)');
    CATEGORIES.forEach(([name, icon, sort]) => {
      const info = insCat.run(name, icon, sort, ago(30));
      catIds[name] = Number(info.lastInsertRowid);
    });

    /* ---------- 商品 ---------- */
    const insProduct = db.prepare(
      `INSERT INTO products (title, category_id, price, original_price, condition, description, cover, images, trade_location, contact, seller_id, views, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'on_sale', ?, ?)`
    );
    const productIds = [];
    PRODUCTS.forEach((p, idx) => {
      const [title, imgFiles, catName, price, originalPrice, condition, seller, views, days, location, desc] = p;
      const images = imgFiles.map((f) => `/uploads/seed/${f}`);
      const createdAt = ago(days, (idx % 5) * 2 + 1);
      const info = insProduct.run(title, catIds[catName], price, originalPrice, condition, desc, images[0], JSON.stringify(images), location, '站内留言或下单后查看联系方式', users[seller], views, createdAt, createdAt);
      productIds.push(Number(info.lastInsertRowid));
    });

    /* ---------- 订单 ---------- */
    const insOrder = db.prepare(
      `INSERT INTO orders (order_no, product_id, buyer_id, seller_id, price, trade_type, remark, status, cancel_reason, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const getProduct = db.prepare('SELECT price, seller_id FROM products WHERE id = ?');
    let orderSeq = 1;
    const orderNo = (days) => {
      const d = new Date(Date.now() - days * 86400000);
      return `SH${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(10 + (orderSeq % 8))}${pad((orderSeq * 7) % 60)}${pad((orderSeq * 13) % 60)}${String(orderSeq++).padStart(3, '0')}`;
    };

    // 已完成：商品 → sold
    for (const [pNo, buyer, doneDays, tradeType] of COMPLETED_ORDERS) {
      const pid = productIds[pNo - 1];
      const prod = getProduct.get(pid);
      insOrder.run(orderNo(doneDays), pid, users[buyer], prod.seller_id, prod.price, tradeType, '', 'completed', '', ago(doneDays, 26), ago(doneDays, 2));
      db.prepare("UPDATE products SET status = 'sold', updated_at = ? WHERE id = ?").run(ago(doneDays, 2), pid);
    }
    // 进行中：商品 → locked
    for (const [pNo, buyer, status, createdDays, remark] of ACTIVE_ORDERS) {
      const pid = productIds[pNo - 1];
      const prod = getProduct.get(pid);
      insOrder.run(orderNo(createdDays), pid, users[buyer], prod.seller_id, prod.price, 'meet', remark, status, '', ago(createdDays, 5), ago(createdDays, 1));
      db.prepare("UPDATE products SET status = 'locked', updated_at = ? WHERE id = ?").run(ago(createdDays, 1), pid);
    }
    // 一条已取消订单（商品保持/恢复在售）
    {
      const pid = productIds[9]; // 可折叠收纳箱
      const prod = getProduct.get(pid);
      insOrder.run(orderNo(2), pid, users.wangwu, prod.seller_id, prod.price, 'pickup', '', 'cancelled', '买家临时不需要了', ago(2, 8), ago(2, 5));
    }

    /* ---------- 收藏 ---------- */
    const insFav = db.prepare('INSERT INTO favorites (user_id, product_id, created_at) VALUES (?, ?, ?)');
    const favs = [
      ['lisi', 15, ago(1)],
      ['lisi', 24, ago(2)],
      ['lisi', 5, ago(3)],
      ['zhangsan', 6, ago(1)],
      ['zhangsan', 8, ago(2)],
      ['wangwu', 15, ago(0)],
      ['zhaoliu', 13, ago(1)],
      ['zhaoliu', 17, ago(2)]
    ];
    for (const [u, pNo, t] of favs) insFav.run(users[u], productIds[pNo - 1], t);

    /* ---------- 留言 ---------- */
    const insComment = db.prepare('INSERT INTO comments (product_id, user_id, content, parent_id, created_at) VALUES (?, ?, ?, ?, ?)');
    function addThread(pNo, items) {
      const pid = productIds[pNo - 1];
      let parentId = null;
      items.forEach(([u, content, isReply, t]) => {
        const info = insComment.run(pid, users[u], content, isReply ? parentId : null, t);
        // 顶层留言成为后续回复的父留言；再次出现的顶层留言会开启新的对话
        if (!isReply) parentId = Number(info.lastInsertRowid);
      });
    }
    addThread(15, [
      ['lisi', '请问车架是几寸的？可以小刀吗？', false, ago(1, 2)],
      ['wangwu', '17 寸车架，适合 165-180cm，诚心要可以小刀～', true, ago(1, 1)],
      ['zhangsan', '周末能约看车吗？', false, ago(0, 6)],
      ['wangwu', '可以，周六下午南门车棚见。', true, ago(0, 5)]
    ]);
    addThread(5, [
      ['wangwu', '电池健康度多少？', false, ago(6, 3)],
      ['zhangsan', '90% 左右，可以当面用软件测。', true, ago(6, 2)]
    ]);
    addThread(24, [
      ['lisi', '琴颈有没有变形？', false, ago(5, 4)],
      ['wangwu', '没有变形，一直放琴包里，弦距也正常。', true, ago(5, 3)]
    ]);
    addThread(7, [
      ['zhangsan', '耳罩有没有掉皮？', false, ago(4, 2)],
      ['wangwu', '没有掉皮，成色很新，可以当面看。', true, ago(4, 1)]
    ]);
    addThread(26, [['zhaoliu', '青轴会不会有点吵？宿舍用可以吗？', false, ago(0, 9)]]);

    /* ---------- 公告 ---------- */
    const insNotice = db.prepare('INSERT INTO notices (title, content, created_at) VALUES (?, ?, ?)');
    insNotice.run('欢迎来到校园二手市场', '毕业季、开学季闲置流转平台正式上线！教材、数码、生活用品、代步工具都能在这里找到新主人，让好物循环起来。', ago(7));
    insNotice.run('交易安全提示', '请优先选择校内公共场所当面交易、当面验货；切勿脱离平台向陌生人提前转账；遇到违规商品或可疑行为请及时在商品页留言或联系管理员。', ago(4));
    insNotice.run('毕业季闲置专场开启', '毕业季闲置专场上线，自行车、吉他、台灯等好物低至 3 折，发布闲置即可获得更多曝光，快来发布你的第一件闲置吧！', ago(1));

    /* ---------- 轮播图 ---------- */
    const insBanner = db.prepare('INSERT INTO banners (title, subtitle, image, product_id, sort, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    insBanner.run('毕业季闲置流转', '让闲置好物遇见新主人，教材、代步工具、生活用品低至 3 折起', '/uploads/seed/banner-1.jpg', null, 1, ago(7));
    insBanner.run('教材书籍专区', '学长学姐的课本和笔记，开学季省钱又环保', '/uploads/seed/banner-2.jpg', productIds[0], 2, ago(6));
    insBanner.run('数码好物 · 当面验货', '校内当面交易，看得见摸得着更放心', '/uploads/seed/banner-3.jpg', productIds[6], 3, ago(5));

    /* ---------- 站内消息 ---------- */
    const insMsg = db.prepare('INSERT INTO messages (user_id, type, content, link, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    insMsg.run(users.zhangsan, 'comment', '李四 在你的商品「罗技 M585 无线鼠标」下留言：请问可以小刀吗？', '/user/products', 1, ago(3));
    insMsg.run(users.zhangsan, 'order', '王五 对你的商品「机械键盘 87 键 青轴」发起了购买，请及时确认', '/user/orders', 1, ago(1, 1));
    insMsg.run(users.zhangsan, 'order', '订单「SH20261215...」已取消：买家临时不需要了', '/user/orders', 1, ago(2, 5));
    insMsg.run(users.lisi, 'order', '王五 对你的商品「耐克运动鞋 42 码」发起了购买，请及时确认', '/user/orders', 1, ago(3));
    insMsg.run(users.wangwu, 'order', '李四 对你的商品「捷安特山地自行车 24 速」发起了购买，请及时确认', '/user/orders?type=sell', 0, ago(0, 4));
    insMsg.run(users.wangwu, 'order', '卖家已确认你的订单「机械键盘 87 键 青轴」，请当面验货后点击「确认完成」', '/user/orders?type=buy', 0, ago(0, 6));
    insMsg.run(users.wangwu, 'comment', '李四 在你的商品「捷安特山地自行车 24 速」下留言：请问车架是几寸的？可以小刀吗？', '/products/15', 0, ago(1, 2));
    insMsg.run(users.lisi, 'order', '买家已确认完成订单，交易完成，成交金额 ¥180.00', '/user/orders', 0, ago(2, 2));
    insMsg.run(users.wangwu, 'system', '欢迎加入校园二手市场，发布闲置前请阅读交易安全提示。', '/products', 0, ago(5));
  });

  const counts = {
    用户: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
    分类: db.prepare('SELECT COUNT(*) AS c FROM categories').get().c,
    商品: db.prepare('SELECT COUNT(*) AS c FROM products').get().c,
    订单: db.prepare('SELECT COUNT(*) AS c FROM orders').get().c,
    留言: db.prepare('SELECT COUNT(*) AS c FROM comments').get().c
  };
  return counts;
}

if (require.main === module) {
  const counts = runSeed();
  console.log('演示数据已重置：', counts);
  console.log('账号：admin / 123456（管理员）  zhangsan、lisi、wangwu、zhaoliu / 123456（学生，密码均为 123456）');
}

module.exports = { runSeed };
