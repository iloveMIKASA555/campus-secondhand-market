<template>
  <div class="nf-page">
    <header class="nf-header">
      <div class="container nf-header-inner">
        <router-link to="/" class="nf-logo"><el-icon :size="20"><PriceTag /></el-icon>校园二手市场销售系统</router-link>
        <nav>
          <router-link to="/">首页</router-link>
          <router-link to="/products">全部闲置</router-link>
          <router-link to="/publish">发布闲置</router-link>
        </nav>
      </div>
    </header>
    <main class="nf-main">
      <div class="nf-code">404</div>
      <h1>页面走丢了</h1>
      <p class="text-muted">你访问的页面不存在或已被移除，不如回首页逛逛其他闲置好物吧～</p>
      <div class="nf-actions">
        <el-button type="primary" size="large" round @click="router.push('/')">返回首页</el-button>
        <el-button size="large" round @click="router.push('/products')">逛逛全部闲置</el-button>
      </div>
    </main>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';
const router = useRouter();
</script>

<style scoped>
.nf-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: radial-gradient(circle at 50% 0%, #e8f6f3, #f5f7f8 60%);
}
.nf-header {
  background: #fff;
  border-bottom: 1px solid var(--c-border);
}
.nf-header-inner {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.nf-logo {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  color: var(--c-title);
}
.nf-header nav {
  display: flex;
  gap: 20px;
  font-size: 14px;
}
.nf-header nav a:hover {
  color: var(--c-primary);
}
.nf-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 40px 16px;
}
.nf-code {
  font-size: 120px;
  font-weight: 900;
  line-height: 1;
  background: linear-gradient(135deg, #16a085, #5eead4 60%, #ff8a3d);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  letter-spacing: 6px;
}
.nf-main h1 {
  font-size: 26px;
  margin-top: 10px;
}
.nf-main p {
  margin-top: 8px;
  max-width: 420px;
}
.nf-actions {
  margin-top: 24px;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}
</style>
