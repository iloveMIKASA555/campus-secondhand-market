const fs = require('node:fs');
const config = require('./config');
const { db } = require('./db');
const app = require('./app');

// 空库自动初始化：建种子资源并灌入演示数据（本地首次运行 / 线上首次启动）
const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
if (userCount === 0) {
  console.log('[初始化] 数据库为空，正在生成演示数据...');
  require('./seed').runSeed();
}

// 种子图片若不存在（如线上临时磁盘重启后）自动补齐文件
require('./gen-assets').ensureSeedAssets();

app.listen(config.PORT, () => {
  const distReady = fs.existsSync(config.CLIENT_DIST);
  console.log(`\n校园二手市场销售系统 服务已启动: http://localhost:${config.PORT}`);
  console.log(`接口地址: http://localhost:${config.PORT}/api/health`);
  if (distReady) console.log('已检测到前端构建产物 client/dist，可直接访问上面的地址进行演示');
  else console.log('未检测到 client/dist，开发模式请另行启动前端 (npm --prefix client run dev)');
});
