<template>
  <div class="card my-messages">
    <div class="head">
      <h2>消息通知</h2>
    </div>

    <div v-loading="loading" class="list">
      <div v-for="m in list" :key="m.id" class="msg-item" @click="go(m)">
        <span class="dot" v-if="!m.is_read"></span>
        <span class="msg-icon"><el-icon :size="18"><component :is="typeMap[m.type]?.icon || 'Bell'" /></el-icon></span>
        <div class="msg-body">
          <div class="msg-top">
            <el-tag size="small" effect="plain" round :type="typeMap[m.type]?.tag || 'info'">{{ typeMap[m.type]?.label || '通知' }}</el-tag>
            <span class="text-muted time">{{ timeAgo(m.created_at) }}</span>
          </div>
          <p class="msg-content">{{ m.content }}</p>
        </div>
        <el-button v-if="m.link" text type="primary" size="small" class="go-btn" @click.stop="go(m)">查看<el-icon style="margin-left: 2px"><ArrowRight /></el-icon></el-button>
      </div>

      <EmptyState v-if="!loading && !list.length" icon="Bell" text="暂时没有消息" description="订单状态变化、留言回复、商品审核结果都会在这里通知你" />
    </div>

    <el-pagination v-if="total > pageSize" :current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next, total" background @current-change="(p) => { page = p; fetchList() }" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import * as api from '../../api';
import { useUserStore } from '../../stores/user';
import { timeAgo } from '../../utils/format';
import EmptyState from '../../components/EmptyState.vue';

const router = useRouter();
const userStore = useUserStore();

const typeMap = {
  order: { icon: 'Tickets', label: '订单', tag: 'warning' },
  comment: { icon: 'ChatDotRound', label: '留言', tag: 'success' },
  audit: { icon: 'Warning', label: '审核', tag: 'danger' },
  system: { icon: 'Bell', label: '系统', tag: 'info' }
};

const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 8;
const loading = ref(true);

async function fetchList() {
  loading.value = true;
  try {
    const data = await api.getMessages({ page: page.value, pageSize });
    // 进入消息页即视为已读：有未读时先全部标记已读，再清掉铃铛/侧边栏红标
    if (data.unread > 0) {
      await api.readAllMessages();
      data.list.forEach((m) => (m.is_read = 1));
      userStore.unread = 0;
    } else {
      userStore.unread = 0;
    }
    list.value = data.list;
    total.value = data.total;
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

function go(m) {
  if (!m.link) return;
  router.push(m.link);
}

onMounted(fetchList);
</script>

<style scoped>
.my-messages {
  min-height: 420px;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.head h2 {
  font-size: 19px;
}
.unread-text {
  font-size: 12.5px;
  color: #ef4444;
  font-weight: 500;
  margin-left: 6px;
}
.list {
  min-height: 200px;
}
.msg-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 12px;
  border-radius: 10px;
  border-bottom: 1px solid #f0f2f4;
  cursor: pointer;
  transition: background 0.18s;
  position: relative;
}
.msg-item:hover {
  background: #f8fafb;
}
.msg-item.unread {
  background: #f0faf8;
}
.msg-item.unread:hover {
  background: #e6f6f2;
}
.dot {
  position: absolute;
  left: 4px;
  top: 22px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ef4444;
}
.msg-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: #fff;
  color: var(--c-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 19px;
  flex-shrink: 0;
  box-shadow: var(--shadow);
}
.msg-body {
  flex: 1;
  min-width: 0;
}
.msg-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.time {
  font-size: 12px;
}
.msg-content {
  margin-top: 4px;
  font-size: 13.5px;
  color: var(--c-text);
  line-height: 1.6;
  word-break: break-word;
}
.go-btn {
  flex-shrink: 0;
  align-self: center;
}
</style>
