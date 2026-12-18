# 单服务镜像：同时提供前端页面、接口、图片与 SQLite 数据库（适用于 Railway / Koyeb / Zeabur / Render 等支持 Docker 的平台）
FROM node:24-slim
WORKDIR /app

# 先拷贝依赖清单，利用镜像层缓存
# 注意：此时不要设置 NODE_ENV=production，否则 npm install 会跳过 devDependencies，导致 vite 不会被安装、无法构建前端
COPY package.json package-lock.json ./
COPY server/package.json server/package-lock.json ./server/
COPY client/package.json client/package-lock.json ./client/
RUN npm install --no-audit --no-fund

# 拷贝源码并构建前端（此时 devDependencies 中的 vite 已安装）
COPY . .
RUN npm run build

# 构建完成后再设置生产环境变量
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server/src/server.js"]
