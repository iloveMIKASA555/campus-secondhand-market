# 校园二手市场销售系统

> Web 前端开发实践 · 实验六 综合项目
> 技术栈：Vue 3（组合式 API）+ Vite + Element Plus + ECharts + Pinia + Vue Router ｜ Node.js + Express + SQLite（Node 内置 `node:sqlite`）

面向在校学生的闲置物品交易平台：学生既可以发布闲置当卖家，也可以浏览、搜索、收藏、下单当买家；管理员在后台进行用户、商品、分类、订单、公告与轮播图管理，并通过 ECharts 数据看板查看平台运营数据。

---

## 一、快速开始

> 环境要求：**Node.js ≥ 22.5**（本项目在 Node v26.13.0 上开发验证；数据库使用 Node 内置 `node:sqlite`，无需安装 MySQL 等数据库）

```bash
# 1. 安装依赖（根目录会依次安装 server 与 client 的依赖）
npm install

# 2. 初始化 / 重置演示数据（可选：首次启动会自动初始化，此命令可随时重置）
npm run seed

# 3. 开发模式（同时启动后端 :3000 与前端 :5173，前端热更新）
npm run dev
# 浏览器访问 http://localhost:5173

# 4. 演示 / 部署模式（推荐答辩现场使用：单进程同时提供页面与接口）
npm run build
npm start
# 浏览器访问 http://localhost:3000
```

> 如果 npm 安装缓慢，可先切换镜像：`npm config set registry https://registry.npmmirror.com`

### 演示账号（密码均为 `123456`）

| 角色 | 用户名 | 说明 |
|---|---|---|
| 管理员 | `admin` | 登录后进入管理后台 `/admin/dashboard` |
| 学生 | `zhangsan`（张三） | 发布了多件商品，有进行中/已完成订单与消息通知 |
| 学生 | `lisi`（李四） | 有收藏、订单记录 |
| 学生 | `wangwu`（王五） | 有在售自行车等商品 |
| 学生 | `zhaoliu`（赵六） | 普通学生账号 |

登录页提供"点击快速填充"演示账号。`npm run seed` 会生成：5 个账号、8 个分类、31 件带图商品、12 笔订单（近 7 天分布，供图表展示）、留言、收藏、公告与轮播图。

---

## 二、功能概览

### 前台（用户端）

- **首页**：轮播图、搜索框与热门搜索词、分类导航、平台数据统计（数字滚动动画）、热门闲置、最新发布、HTML5 视频播放平台指南、交易流程、平台公告、滚动渐入动效
- **全部闲置**：关键词搜索（标题+描述）、分类、价格区间、成色筛选、排序（最新/价格升/价格降/最多浏览）、分页；筛选条件同步到 URL
- **商品详情**：多图切换与大图预览、收藏、立即购买（弹窗选择交易方式与留言）、留言问答与卖家回复、相关推荐、卖家信息
- **发布 / 编辑闲置**：表单校验、多图上传（≤5 张、2MB 限制、格式白名单）、编辑、上下架、删除
- **登录 / 注册**：JWT 登录、图形验证码、表单校验
- **个人中心**：个人资料与头像上传、修改密码、我的发布、我的订单（我买到的/我卖出的，确认/取消/完成）、我的收藏、消息通知
- **404 页面**

### 后台（管理端）

- **数据看板**：统计卡片 + 4 个 ECharts 图表（分类在售占比饼图、订单状态环形图、近 7 天新增商品与完成订单折线图、近 7 天成交额柱状图）
- **用户管理**：搜索、分页、禁用/启用（禁用后旧 token 立即失效）
- **商品管理**：筛选、违规下架/恢复上架、删除
- **分类管理**：增删改、排序、删除保护
- **订单管理**：筛选、详情、异常取消
- **公告与轮播管理**：公告增删改；轮播图上传、排序、关联商品

---

## 三、项目结构

```
.
├── client/                     # 前端 Vue 3 + Vite
│   ├── public/video/           # 首页视频(CC0)与封面
│   └── src/
│       ├── api/                # Axios 封装与接口函数
│       ├── assets/styles/      # 全局样式与主题变量
│       ├── components/         # NavBar、FooterBar、ProductCard、ImageUpload、CountUp 等
│       ├── directives/         # v-reveal 滚动渐入指令
│       ├── layouts/            # FrontLayout、AdminLayout
│       ├── router/             # 路由与登录/管理员守卫
│       ├── stores/             # Pinia 用户状态
│       ├── utils/              # 格式化与状态映射
│       └── views/              # front / user / admin 页面
├── server/                     # 后端 Express + SQLite
│   ├── seed-assets/            # 演示实拍图片（来源见 SOURCES.md）与生成的头像 SVG
│   └── src/
│       ├── app.js              # 应用入口（中间件、路由、静态托管、错误处理）
│       ├── server.js           # 启动入口（空库自动初始化）
│       ├── db.js / schema.sql  # 数据库连接与 9 张表结构
│       ├── seed.js / gen-assets.js
│       ├── middleware/auth.js  # JWT 鉴权、管理员校验
│       └── routes/             # auth、home、products、categories、favorites、
│                               # comments、orders、messages、upload、admin
├── tests/api.test.js           # 后端接口自动化测试（node --test）
├── docs/                       # 课程文档（需求、设计、代码说明、测试、AI 记录）
├── 开发方案.md                  # 开发方案（含阶段计划与部署步骤）
├── package.json                # 根脚本：dev / build / start / seed / test
└── README.md
```

---

## 四、常用脚本

| 命令 | 说明 |
|---|---|
| `npm install` | 安装根、server、client 全部依赖 |
| `npm run dev` | 开发模式：Express(`:3000`, `node --watch`) + Vite(`:5173`) |
| `npm run build` | 构建前端到 `client/dist` |
| `npm start` | 启动 Express 单进程（检测到 `client/dist` 时同时托管前端页面） |
| `npm run seed` | 重置演示数据（清空并重新生成） |
| `npm test` | 运行后端接口自动化测试（13 个用例，使用独立测试库） |

---

## 五、文档索引（`docs/`）

| 文件 | 对应 docx 要求 |
|---|---|
| [01-需求规格说明书](docs/01-需求规格说明书.md) | 项目立项、需求分析与设计（功能清单、界面需求、社会价值） |
| [02-技术方案与架构设计](docs/02-技术方案与架构设计.md) | 技术选型理由、页面架构、样式风格指南、交互设计、Git 里程碑 |
| [03-代码说明文档](docs/03-代码说明文档.md) | 核心模块与算法逻辑（JWT、订单状态机与事务、动态 SQL、上传、ECharts、v-reveal） |
| [04-测试分析报告](docs/04-测试分析报告.md) | 功能测试用例、自动化测试、BUG 记录、兼容性与性能、线上验证（P7 待补） |
| [05-AI使用记录](docs/05-AI使用记录.md) | AI 辅助开发记录（提示词、生成结果、审查修改） |
| [06-答辩讲解手册](docs/06-答辩讲解手册.md) | 答辩用：逐功能讲解代码位置、实现原理、知识点、高频问答与演示流程 |
| [api.md](docs/api.md) | 后端 REST 接口文档（约 45 个接口） |
| 开发方案.md（根目录） | 阶段计划与最后阶段 P7 的线上部署步骤 |

> 说明：课程要求的《综合项目报告》需按老师提供的模板整理，本仓库已提供可直接拆入的素材文档；目前文件夹中没有报告模板文件，请向老师确认。

---

## 六、线上部署（已上线）

| 项 | 内容 |
|---|---|
| **线上地址** | **https://zhangruiyangzhenshuai.up.railway.app** |
| 代码仓库 | https://github.com/iloveMIKASA555/campus-secondhand-market |
| 托管平台 | Railway（免费套餐，无需绑定信用卡；使用根目录 `Dockerfile` 单服务部署） |
| 部署方式 | 推送 `main` 分支 → Railway 自动拉取代码、`docker build`（安装依赖 → `vite build`）→ 启动 `node server/src/server.js`；一个服务同时提供前端页面、接口、图片与 SQLite 数据库，空库首次启动自动写入演示数据 |
| 访问说明 | 免费实例无访问约几分钟后自动休眠，下次打开需等待数秒唤醒；视频文件约 15MB，国内首次加载可能稍慢 |
| 已知限制 | 免费实例为临时磁盘，重新部署/重启后 SQLite 数据与用户上传图片会回到初始演示数据（启动时自动 seed，答辩演示不受影响）；如需持久化可在 Railway 挂载 Volume 或换云数据库 |

> 备选部署文件：`render.yaml`（Render Blueprint，需绑定银行卡验证身份）、`Dockerfile`（任意支持 Docker 的平台如 Koyeb 等均可直接使用）。部署配置与踩坑记录见 `docs/04-测试分析报告.md` 第 9 节。

线上验证截图见 `docs/screenshots/online-*.png`（首页、搜索、详情、我的订单待确认完成、确认完成、管理后台看板）。

---

## 七、开发过程说明

- 使用 Git 管理，提交信息遵循 `chore:/feat:/docs:/fix:` 等规范；仓库保留了从项目初始化 → 后端完成 → 前端完成 → 文档与测试的真实提交记录。
- 素材说明：
  - 商品图片（31 件商品共 57 张）、首页轮播图（3 张）、视频封面（1 张）均为实拍照片，来自免费图库 **Pixabay**（Pixabay Content License，可免费使用），已下载到本地 `server/seed-assets/`，逐张来源地址见 [`server/seed-assets/SOURCES.md`](server/seed-assets/SOURCES.md)；
  - 首页视频 `client/public/video/guide.mp4` 为本项目自制的平台介绍短片（约 1 分 36 秒，1280×720）：画面取自系统真实界面截图与项目实拍图片，配中文合成旁白和轻背景音乐；封面 `poster.jpg` 取自视频标题画面；
  - 用户头像为 `server/src/gen-assets.js` 生成的姓氏首字 SVG；
  - 界面图标统一使用 Element Plus 线性图标（不使用 Emoji 充当图片或图标）。
