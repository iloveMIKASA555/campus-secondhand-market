# 后端接口文档

- 基础地址：`/api`（开发环境由 Vite 代理到 `http://localhost:3000`；线上通过 `VITE_API_BASE` 指定）
- 统一响应格式：`{ "code": 0, "message": "ok", "data": ... }`；`code = 0` 表示成功，出错时 `code` 为 HTTP 状态码、`message` 为错误说明
- 鉴权方式：登录后把 `token` 放入请求头 `Authorization: Bearer <token>`
- 角色：`user`（学生）、`admin`（管理员）

## 1. 认证 `/api/auth`

| 方法 | 路径 | 登录 | 说明 | 入参 |
|---|---|---|---|---|
| GET | `/captcha` | 否 | 获取图形验证码（SVG） | — |
| POST | `/register` | 否 | 注册 | `username, nickname, password, phone?, email?, captchaId, captchaCode` |
| POST | `/login` | 否 | 登录，返回 `{ token, user }` | `username, password` |
| GET | `/me` | 是 | 当前登录用户信息 | — |
| PUT | `/profile` | 是 | 修改资料 | `nickname, phone?, email?, avatar?` |
| PUT | `/password` | 是 | 修改密码 | `oldPassword, newPassword` |

## 2. 首页与分类

| 方法 | 路径 | 登录 | 说明 |
|---|---|---|---|
| GET | `/home` | 否 | 首页聚合：`banners, categories, hot, latest, notices, stats` |
| GET | `/categories` | 否 | 分类列表（含在售商品数 `product_count`） |

## 3. 商品 `/api/products`

| 方法 | 路径 | 登录 | 说明 |
|---|---|---|---|
| GET | `/products` | 否 | 在售商品列表。Query：`keyword, categoryId, minPrice, maxPrice, condition, sort(latest\|price_asc\|price_desc\|hot), page, pageSize`，返回 `{ list, total, page, pageSize }` |
| GET | `/products/mine` | 是 | 我发布的商品。Query：`status, page, pageSize` |
| GET | `/products/:id` | 可选 | 详情（浏览量 +1），返回 `{ product, seller, favorited, related }` |
| POST | `/products` | 是 | 发布商品：`title, categoryId, price, originalPrice?, condition, description, images[], tradeLocation?, contact?` |
| PUT | `/products/:id` | 是(本人) | 编辑商品（交易中/已售出/违规下架不可编辑） |
| PUT | `/products/:id/status` | 是(本人) | 上架/下架：`{ status: 'on_sale' \| 'off_shelf' }` |
| DELETE | `/products/:id` | 是(本人) | 删除商品（存在订单记录或进行中订单时禁止） |

商品状态 `status`：`on_sale` 在售 / `locked` 交易中 / `sold` 已售出 / `off_shelf` 已下架 / `violation` 违规下架。
成色取值：`全新 / 九成新 / 八成新 / 七成新及以下`。

## 4. 收藏 `/api/favorites`（均需登录）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/favorites` | 我的收藏列表（含商品信息） |
| POST | `/favorites/:productId` | 收藏 |
| DELETE | `/favorites/:productId` | 取消收藏 |

## 5. 留言

| 方法 | 路径 | 登录 | 说明 |
|---|---|---|---|
| GET | `/products/:id/comments` | 否 | 商品留言列表（扁平返回，`parent_id` 为空是留言，否则为回复；`is_seller` 标识卖家） |
| POST | `/products/:id/comments` | 是 | 发表留言/回复：`{ content, parentId? }`，自动给卖家或被回复者发站内通知 |
| DELETE | `/comments/:id` | 是 | 删除留言（本人、商品卖家或管理员），其下回复一并删除 |

## 6. 订单 `/api/orders`（均需登录）

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/orders` | 下单：`{ productId, tradeType: 'meet' \| 'pickup', remark? }`；事务内锁定商品，防重复下单 |
| GET | `/orders` | 我的订单：`type=buy\|sell, status?, page, pageSize` |
| GET | `/orders/:id` | 订单详情（买家、卖家或管理员） |
| PUT | `/orders/:id/confirm` | 卖家确认订单：`pending → confirmed` |
| PUT | `/orders/:id/complete` | 买家确认完成：`confirmed → completed`，商品 → `sold` |
| PUT | `/orders/:id/cancel` | 买家或卖家取消：`pending/confirmed → cancelled`，商品 `locked → on_sale`；入参 `{ reason? }` |

订单状态机：

```
          卖家确认               买家确认完成
pending ───────────▶ confirmed ─────────────▶ completed
   │                    │
   └──── 取消/拒绝 ──────┴──▶ cancelled（商品重新上架 on_sale）
```

## 7. 消息 `/api/messages`（均需登录）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/messages` | 列表与未读数：`page, pageSize` → `{ list, total, unread, page, pageSize }` |
| PUT | `/messages/read-all` | 全部标为已读 |
| PUT | `/messages/:id/read` | 单条已读 |

## 8. 上传

| 方法 | 路径 | 登录 | 说明 |
|---|---|---|---|
| POST | `/upload` | 是 | `multipart/form-data`，字段名 `file`；仅 jpg/jpeg/png/gif/webp，≤2MB；返回 `{ url, filename }`，URL 形如 `/uploads/xxx.png` |

## 9. 管理后台 `/api/admin`（均需管理员）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/stats` | 看板数据：`{ cards, categoryDist, trend(近7天), statusDist }` |
| GET | `/users` | 用户列表：`keyword, page, pageSize` |
| PUT | `/users/:id/status` | 禁用/启用用户：`{ status: 0 \| 1 }`（不能操作自己或管理员） |
| GET | `/products` | 全部商品：`keyword, categoryId, status, page, pageSize` |
| PUT | `/products/:id/violation` | 违规下架并通知卖家 |
| PUT | `/products/:id/restore` | 违规下架 → 恢复上架 |
| DELETE | `/products/:id` | 删除商品（有订单记录禁止） |
| POST / PUT / DELETE | `/categories` `/:id` | 分类增删改（`name, icon, sort`；分类下有商品禁止删除） |
| GET | `/orders` | 全部订单：`keyword, status, page, pageSize` |
| PUT | `/orders/:id/cancel` | 管理员取消进行中的订单（`reason?`），商品重新上架并通知双方 |
| GET / POST / PUT / DELETE | `/notices` `/:id` | 公告管理（`title, content`） |
| GET / POST / PUT / DELETE | `/banners` `/:id` | 轮播图管理（`title, image, productId?, sort`） |

## 10. 健康检查

`GET /api/health` → `{ code: 0, message: 'ok', data: { status: 'up', time } }`
