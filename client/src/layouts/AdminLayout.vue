<template>
  <div class="admin-layout">
    <!-- 侧边栏（桌面端） -->
    <aside class="admin-aside hide-mobile">
      <router-link to="/admin/dashboard" class="admin-logo">
        <span class="logo-badge"><el-icon :size="20"><Setting /></el-icon></span>
        <div>
          <strong>管理后台</strong>
          <small>校园二手市场</small>
        </div>
      </router-link>
      <el-menu :default-active="route.path" router class="admin-menu">
        <el-menu-item index="/admin/dashboard"><el-icon><DataAnalysis /></el-icon><span>数据看板</span></el-menu-item>
        <el-menu-item index="/admin/users"><el-icon><User /></el-icon><span>用户管理</span></el-menu-item>
        <el-menu-item index="/admin/products"><el-icon><Goods /></el-icon><span>商品管理</span></el-menu-item>
        <el-menu-item index="/admin/categories"><el-icon><Grid /></el-icon><span>分类管理</span></el-menu-item>
        <el-menu-item index="/admin/orders"><el-icon><Tickets /></el-icon><span>订单管理</span></el-menu-item>
        <el-menu-item index="/admin/notices"><el-icon><Bell /></el-icon><span>公告与轮播</span></el-menu-item>
      </el-menu>
    </aside>

    <div class="admin-main">
      <header class="admin-header">
        <div class="header-left">
          <!-- 移动端菜单 -->
          <el-dropdown class="only-mobile" trigger="click" @command="(p) => router.push(p)">
            <el-button text><el-icon :size="20"><Menu /></el-icon></el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="/admin/dashboard">数据看板</el-dropdown-item>
                <el-dropdown-item command="/admin/users">用户管理</el-dropdown-item>
                <el-dropdown-item command="/admin/products">商品管理</el-dropdown-item>
                <el-dropdown-item command="/admin/categories">分类管理</el-dropdown-item>
                <el-dropdown-item command="/admin/orders">订单管理</el-dropdown-item>
                <el-dropdown-item command="/admin/notices">公告与轮播</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/admin/dashboard' }">管理后台</el-breadcrumb-item>
            <el-breadcrumb-item>{{ route.meta.title }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <router-link to="/" class="back-link hide-mobile"><el-icon><HomeFilled /></el-icon>返回前台</router-link>
          <el-dropdown trigger="click" @command="handleCommand">
            <span class="admin-user">
              <el-avatar :size="30" :src="fileUrl(userStore.user?.avatar)">{{ userStore.user?.nickname?.slice(0, 1) }}</el-avatar>
              <span class="hide-mobile">{{ userStore.user?.nickname }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="front">返回前台首页</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="admin-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useUserStore } from '../stores/user';
import { fileUrl } from '../api/request';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

function handleCommand(cmd) {
  if (cmd === 'front') router.push('/');
  else if (cmd === 'logout') {
    userStore.logout();
    ElMessage.success('已退出登录');
    router.push('/');
  }
}
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
  background: var(--c-bg);
}
.admin-aside {
  width: 220px;
  flex-shrink: 0;
  background: #0f2b27;
  color: #fff;
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  height: 100vh;
}
.admin-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.logo-badge {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: linear-gradient(135deg, #16a085, #2bc0a0);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}
.admin-logo strong {
  display: block;
  color: #fff;
  font-size: 16px;
  line-height: 1.2;
}
.admin-logo small {
  font-size: 11px;
  color: #8fb3ad;
  letter-spacing: 1px;
}
.admin-menu {
  border-right: none;
  background: transparent;
  --el-menu-text-color: #cfe3df;
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.08);
  --el-menu-active-color: #ffffff;
  --el-menu-bg-color: transparent;
  padding-top: 8px;
}
.admin-menu .el-menu-item {
  margin: 4px 10px;
  border-radius: 8px;
  height: 46px;
}
.admin-menu .el-menu-item.is-active {
  background: linear-gradient(90deg, #16a085, #1fae92);
  font-weight: 600;
}
.admin-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.admin-header {
  height: 60px;
  background: #fff;
  border-bottom: 1px solid var(--c-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  position: sticky;
  top: 0;
  z-index: 50;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 18px;
}
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--c-muted);
  font-size: 13px;
}
.back-link:hover {
  color: var(--c-primary);
}
.admin-user {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;
}
.admin-content {
  padding: 22px 24px 40px;
  flex: 1;
}
@media (max-width: 768px) {
  .admin-header {
    padding: 0 12px;
  }
  .admin-content {
    padding: 14px 12px 32px;
  }
}
</style>
