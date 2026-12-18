# 单服务镜像：同时提供前端页面、接口、图片与 SQLite 数据库（适用于 Zeabur / Koyeb / Railway / Render 等支持 Docker 的平台）
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production

# 先拷贝依赖清单，利用镜像层缓存
COPY package.json package-lock.json ./
COPY server/package.json server/package-lock.json ./server/
COPY client/package.json client/package-lock.json ./client/
RUN npm install --no-audit --no-fund

# 拷贝源码并构建前端
COPY . .
RUN npm run build

EXPOSE 3000
CMD ["node", "server/src/server.js"]
