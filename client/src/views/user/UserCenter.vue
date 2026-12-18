<template>
  <div class="page user-page">
    <div class="container user-layout">
      <aside class="user-aside card">
        <div class="user-summary">
          <el-avatar :size="64" :src="fileUrl(userStore.user?.avatar)">{{ userStore.user?.nickname?.slice(0, 1) }}</el-avatar>
          <div class="summary-text">
            <strong>{{ userStore.user?.nickname || '同学' }}</strong>
            <span class="text-muted">@{{ userStore.user?.username }}</span>
            <el-tag v-if="userStore.isAdmin" type="danger" size="small" effect="light" round>管理员</el-tag>
          </div>
        </div>
        <el-menu :default-active="route.path" router class="user-menu">
          <el-menu-item index="/user/profile"><el-icon><User /></el-icon><span>个人资料</span></el-menu-item>
          <el-menu-item index="/user/products"><el-icon><Goods /></el-icon><span>我的发布</span></el-menu-item>
          <el-menu-item index="/user/orders">
            <el-icon><Tickets /></el-icon>
            <span>我的订单</span>
            <span v-if="todoCount" class="menu-badge">{{ todoCount }}</span>
          </el-menu-item>
          <el-menu-item index="/user/favorites"><el-icon><Star /></el-icon><span>我的收藏</span></el-menu-item>
          <el-menu-item index="/user/messages">
            <el-icon><Bell /></el-icon>
            <span>消息通知</span>
            <span v-if="userStore.unread" class="menu-badge">{{ userStore.unread }}</span>
          </el-menu-item>
        </el-menu>
        <el-button type="primary" class="publish-btn" round @click="router.push('/publish')"><el-icon style="margin-right: 4px"><Plus /></el-icon>发布闲置</el-button>
      </aside>

      <section class="user-main">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import * as api from '../../api';
import { useUserStore } from '../../stores/user';
import { fileUrl } from '../../api/request';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
// 待我处理的订单数量（买家待确认完成 + 卖家待确认订单）
const todoCount = ref(0);

async function fetchTodo() {
  try {
    const [a, b] = await Promise.all([
      api.getOrders({ type: 'buy', status: 'confirmed', page: 1, pageSize: 1 }),
      api.getOrders({ type: 'sell', status: 'pending', page: 1, pageSize: 1 })
    ]);
    todoCount.value = a.total + b.total;
  } catch {
    /* 忽略 */
  }
}

onMounted(() => {
  userStore.fetchMe().catch(() => {});
  userStore.fetchUnread();
  fetchTodo();
  // 子页面（我的订单）确认/取消订单后通知侧边栏刷新角标
  window.addEventListener('orders-changed', fetchTodo);
});

onBeforeUnmount(() => {
  window.removeEventListener('orders-changed', fetchTodo);
});

watch(
  () => route.path,
  () => {
    userStore.fetchUnread();
    fetchTodo();
  }
);
</script>

<style scoped>
.user-layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 20px;
  align-items: start;
}
.user-aside {
  padding: 18px 14px;
  position: sticky;
  top: 84px;
}
.user-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 6px 16px;
  border-bottom: 1px solid var(--c-border);
  margin-bottom: 10px;
}
.summary-text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
}
.summary-text strong {
  color: var(--c-title);
  font-size: 15px;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.summary-text span {
  font-size: 12px;
}
.user-menu {
  border-right: none;
  --el-menu-item-height: 44px;
  --el-menu-active-color: var(--c-primary);
}
.user-menu .el-menu-item {
  border-radius: 8px;
  margin: 2px 0;
}
.user-menu .el-menu-item.is-active {
  background: var(--c-primary-light);
  font-weight: 600;
}
.menu-badge {
  margin-left: auto;
  min-width: 18px;
  height: 18px;
  line-height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: #ef4444;
  color: #fff;
  font-size: 11px;
  text-align: center;
}
.publish-btn {
  width: 100%;
  margin-top: 12px;
}
.user-main {
  min-width: 0;
}
@media (max-width: 900px) {
  .user-layout {
    grid-template-columns: 1fr;
  }
  .user-aside {
    position: static;
    padding: 12px;
  }
  .user-summary {
    padding-bottom: 10px;
    margin-bottom: 6px;
  }
  .user-menu {
    display: flex;
    flex-wrap: nowrap;
    overflow-x: auto;
  }
  .user-menu :deep(.el-menu-item) {
    flex-shrink: 0;
    padding: 0 12px;
    margin: 0 2px;
    height: 40px;
  }
  .publish-btn {
    margin-top: 8px;
  }
}
</style>
