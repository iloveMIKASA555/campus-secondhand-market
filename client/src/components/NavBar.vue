<template>
  <header class="navbar">
    <div class="container navbar-inner">
      <router-link to="/" class="logo">
        <span class="logo-icon"><el-icon :size="22"><PriceTag /></el-icon></span>
        <span class="logo-text">
          <strong>校园二手市场</strong>
          <small>销售系统</small>
        </span>
      </router-link>

      <!-- 桌面端导航 -->
      <nav class="nav-links hide-mobile" aria-label="主导航">
        <router-link to="/" class="nav-link" :class="{ active: route.path === '/' }">首页</router-link>
        <router-link to="/products" class="nav-link" :class="{ active: route.path.startsWith('/products') }">全部闲置</router-link>
        <router-link to="/publish" class="nav-link" :class="{ active: route.path === '/publish' }">发布闲置</router-link>
        <router-link v-if="userStore.isAdmin" to="/admin/dashboard" class="nav-link" :class="{ active: route.path.startsWith('/admin') }">管理后台</router-link>
      </nav>

      <div class="nav-right">
        <template v-if="userStore.isLogin && userStore.user">
          <button class="icon-btn hide-mobile" title="消息通知" @click="router.push('/user/messages')">
            <el-badge :value="userStore.unread" :hidden="!userStore.unread" :max="99">
              <el-icon :size="20"><Bell /></el-icon>
            </el-badge>
          </button>
          <el-dropdown trigger="click" class="hide-mobile" @command="handleCommand">
            <span class="user-trigger">
              <el-avatar :size="32" :src="fileUrl(userStore.user.avatar)">{{ userStore.user.nickname?.slice(0, 1) }}</el-avatar>
              <span class="user-name">{{ userStore.user.nickname }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile"><el-icon><User /></el-icon>个人中心</el-dropdown-item>
                <el-dropdown-item command="orders"><el-icon><List /></el-icon>我的订单</el-dropdown-item>
                <el-dropdown-item v-if="userStore.isAdmin" command="admin" divided><el-icon><Setting /></el-icon>管理后台</el-dropdown-item>
                <el-dropdown-item command="logout" divided><el-icon><SwitchButton /></el-icon>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <template v-else>
          <router-link to="/login" class="hide-mobile"><el-button text>登录</el-button></router-link>
          <router-link to="/register" class="hide-mobile"><el-button type="primary" round>免费注册</el-button></router-link>
        </template>

        <button class="icon-btn only-mobile" aria-label="打开菜单" @click="drawerVisible = true">
          <el-icon :size="22"><Menu /></el-icon>
        </button>
      </div>
    </div>

    <!-- 移动端抽屉菜单 -->
    <el-drawer v-model="drawerVisible" direction="rtl" size="260px" :with-header="false">
      <div class="drawer-body">
        <div class="drawer-user">
          <template v-if="userStore.isLogin && userStore.user">
            <el-avatar :size="44" :src="fileUrl(userStore.user.avatar)">{{ userStore.user.nickname?.slice(0, 1) }}</el-avatar>
            <div>
              <strong>{{ userStore.user.nickname }}</strong>
              <p class="text-muted">{{ userStore.user.username }}</p>
            </div>
          </template>
          <template v-else>
            <el-avatar :size="44" class="drawer-avatar"><el-icon :size="22"><User /></el-icon></el-avatar>
            <div>
              <strong>欢迎来到校园二手市场</strong>
              <p class="text-muted">登录后即可发布闲置、下单购买</p>
            </div>
          </template>
        </div>
        <nav class="drawer-nav">
          <router-link to="/" @click="drawerVisible = false"><el-icon><HomeFilled /></el-icon>首页</router-link>
          <router-link to="/products" @click="drawerVisible = false"><el-icon><Goods /></el-icon>全部闲置</router-link>
          <router-link to="/publish" @click="drawerVisible = false"><el-icon><Plus /></el-icon>发布闲置</router-link>
          <template v-if="userStore.isLogin">
            <router-link to="/user/profile" @click="drawerVisible = false"><el-icon><User /></el-icon>个人中心</router-link>
            <router-link to="/user/orders" @click="drawerVisible = false"><el-icon><Tickets /></el-icon>我的订单</router-link>
            <router-link to="/user/messages" @click="drawerVisible = false"><el-icon><Bell /></el-icon>消息通知<span v-if="userStore.unread" class="dot">{{ userStore.unread }}</span></router-link>
            <router-link v-if="userStore.isAdmin" to="/admin/dashboard" @click="drawerVisible = false"><el-icon><Setting /></el-icon>管理后台</router-link>
            <a href="javascript:;" @click="handleLogout"><el-icon><SwitchButton /></el-icon>退出登录</a>
          </template>
          <template v-else>
            <router-link to="/login" @click="drawerVisible = false"><el-icon><Key /></el-icon>登录</router-link>
            <router-link to="/register" @click="drawerVisible = false"><el-icon><CircleCheck /></el-icon>免费注册</router-link>
          </template>
        </nav>
      </div>
    </el-drawer>
  </header>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useUserStore } from '../stores/user';
import { fileUrl } from '../api/request';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const drawerVisible = ref(false);

function handleCommand(cmd) {
  if (cmd === 'profile') router.push('/user/profile');
  else if (cmd === 'orders') router.push('/user/orders');
  else if (cmd === 'admin') router.push('/admin/dashboard');
  else if (cmd === 'logout') handleLogout();
}

function handleLogout() {
  drawerVisible.value = false;
  userStore.logout();
  ElMessage.success('已退出登录');
  if (route.meta.requiresAuth) router.push('/');
}

watch(
  () => [route.fullPath, userStore.token],
  () => {
    if (userStore.token) userStore.fetchUnread();
  },
  { immediate: true }
);
</script>

<style scoped>
.navbar {
  position: sticky;
  top: 0;
  z-index: 100;
  height: var(--header-h);
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--c-border);
}
.navbar-inner {
  height: 100%;
  display: flex;
  align-items: center;
  gap: 28px;
}
.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.logo-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: linear-gradient(135deg, #16a085, #2bc0a0);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
}
.drawer-avatar {
  background: var(--c-primary-light);
  color: var(--c-primary);
}
.logo-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}
.logo-text strong {
  font-size: 17px;
  color: var(--c-title);
  letter-spacing: 0.5px;
}
.logo-text small {
  font-size: 11px;
  color: var(--c-muted);
  letter-spacing: 2px;
}
.nav-links {
  display: flex;
  gap: 6px;
  flex: 1;
}
.nav-link {
  position: relative;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 15px;
  color: var(--c-text);
  transition: all 0.2s;
}
.nav-link:hover {
  color: var(--c-primary);
  background: var(--c-primary-light);
}
.nav-link.active {
  color: #fff;
  background: var(--c-primary);
  font-weight: 600;
}
.nav-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 14px;
}
.icon-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  color: var(--c-text);
  display: flex;
  align-items: center;
  padding: 6px;
  border-radius: 8px;
  transition: background 0.2s;
}
.icon-btn:hover {
  background: var(--c-bg);
  color: var(--c-primary);
}
.user-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;
}
.user-name {
  max-width: 90px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.drawer-body {
  padding: 8px 4px;
}
.drawer-user {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--c-border);
}
.drawer-user p {
  font-size: 12px;
}
.drawer-nav {
  display: flex;
  flex-direction: column;
  margin-top: 12px;
}
.drawer-nav a {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 10px;
  border-radius: 8px;
  font-size: 15px;
  color: var(--c-text);
}
.drawer-nav a:hover {
  background: var(--c-primary-light);
  color: var(--c-primary);
}
.dot {
  display: inline-block;
  margin-left: 6px;
  min-width: 18px;
  padding: 0 5px;
  height: 18px;
  line-height: 18px;
  font-size: 11px;
  text-align: center;
  color: #fff;
  background: #ef4444;
  border-radius: 9px;
}
</style>
