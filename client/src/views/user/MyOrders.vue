<template>
  <div class="card my-orders">
    <div class="head">
      <h2>我的订单</h2>
      <el-select v-model="status" placeholder="全部状态" clearable class="status-select" @change="onFilterChange">
        <el-option v-for="(v, k) in ORDER_STATUS" :key="k" :label="v.label" :value="k" />
      </el-select>
    </div>

    <el-tabs v-model="type" @tab-change="onTabChange">
      <el-tab-pane label="我买到的" name="buy" />
      <el-tab-pane label="我卖出的" name="sell" />
    </el-tabs>

    <!-- 待处理提醒：有需要当前用户操作的订单时置顶提示 -->
    <div v-if="type === 'buy' && todoConfirmed > 0" class="todo-banner">
      <div class="todo-icon"><el-icon :size="20"><Bell /></el-icon></div>
      <div class="todo-text">
        <strong>你有 {{ todoConfirmed }} 笔订单等待你「确认完成」</strong>
        <span>请按约定当面验货、付款无误后，点击下方订单卡片里的橙色「确认完成」按钮，交易即完成。</span>
      </div>
      <el-button type="warning" round @click="showOnlyTodo">只看待确认完成</el-button>
    </div>
    <div v-else-if="type === 'sell' && todoPending > 0" class="todo-banner">
      <div class="todo-icon"><el-icon :size="20"><Bell /></el-icon></div>
      <div class="todo-text">
        <strong>你有 {{ todoPending }} 笔新订单等待你「确认订单」</strong>
        <span>买家已下单并锁定商品，请及时确认或拒绝，确认后与买家约定时间当面交易。</span>
      </div>
      <el-button type="warning" round @click="showOnlyTodo">只看待确认订单</el-button>
    </div>

    <div v-loading="loading" class="list">
      <div v-for="o in list" :key="o.id" class="order-card" :class="{ actionable: isActionable(o) }">
        <div class="order-top">
          <span class="order-no">订单号：{{ o.order_no }}</span>
          <span class="text-muted time">{{ formatDateTime(o.created_at) }}</span>
          <span class="top-tags">
            <el-tag v-if="isActionable(o)" type="warning" effect="dark" round class="todo-tag">待你处理</el-tag>
            <el-tag :type="ORDER_STATUS[o.status]?.type" effect="light" round class="status-tag">{{ ORDER_STATUS[o.status]?.label || o.status }}</el-tag>
          </span>
        </div>

        <div class="order-body">
          <router-link :to="`/products/${o.product_id}`" class="cover">
            <img :src="fileUrl(o.product_cover)" :alt="o.product_title" />
          </router-link>
          <div class="order-info">
            <router-link :to="`/products/${o.product_id}`" class="title ellipsis-2">{{ o.product_title }}</router-link>
            <div class="rows">
              <span>成交价：<b class="price">{{ formatPrice(o.price) }}</b></span>
              <span>交易方式：{{ TRADE_TYPE[o.trade_type] || o.trade_type }}</span>
              <span v-if="type === 'buy'">卖家：{{ o.seller_nickname }}<template v-if="o.seller_phone">（{{ o.seller_phone }}）</template></span>
              <span v-else>买家：{{ o.buyer_nickname }}<template v-if="o.buyer_phone">（{{ o.buyer_phone }}）</template></span>
              <span v-if="o.remark">买家留言：{{ o.remark }}</span>
              <span v-if="o.status === 'cancelled'" class="cancel-reason">取消原因：{{ o.cancel_reason || '—' }}</span>
            </div>
          </div>
        </div>

        <div class="order-actions">
          <template v-if="type === 'buy'">
            <span v-if="o.status === 'pending'" class="hint text-muted">等待卖家确认，确认后请按约定当面交易</span>
            <span v-if="o.status === 'confirmed'" class="hint todo-hint">请当面验货、付款无误后，点击右侧橙色「确认完成」按钮</span>
            <span v-if="o.status === 'completed'" class="hint success">交易已完成，感谢你让好物流转起来</span>
            <el-button v-if="['pending', 'confirmed'].includes(o.status)" round @click="act(o, 'cancel')">取消订单</el-button>
            <el-button v-if="o.status === 'confirmed'" type="warning" size="large" round class="btn-confirm-done" @click="act(o, 'complete')">
              <el-icon style="margin-right: 5px"><CircleCheck /></el-icon>确认完成
            </el-button>
          </template>
          <template v-else>
            <span v-if="o.status === 'pending'" class="hint todo-hint">买家已下单，请尽快确认或拒绝</span>
            <span v-if="o.status === 'confirmed'" class="hint text-muted">等待买家当面验货后确认完成</span>
            <span v-if="o.status === 'completed'" class="hint success">交易已完成，成交金额 {{ formatPrice(o.price) }}</span>
            <el-button v-if="o.status === 'pending'" type="danger" plain round @click="act(o, 'cancel')">拒绝订单</el-button>
            <el-button v-if="o.status === 'confirmed'" round @click="act(o, 'cancel')">取消订单</el-button>
            <el-button v-if="o.status === 'pending'" type="primary" size="large" round class="btn-confirm-done primary" @click="act(o, 'confirm')">
              <el-icon style="margin-right: 5px"><CircleCheck /></el-icon>确认订单
            </el-button>
          </template>
        </div>
      </div>

      <EmptyState v-if="!loading && !list.length" icon="Tickets" :text="type === 'buy' ? '你还没有买到的订单' : '你还没有卖出的订单'" :description="type === 'buy' ? '去逛逛，把心仪的闲置带回家' : '发布闲置后，买家下单会显示在这里'">
        <el-button type="primary" round @click="router.push(type === 'buy' ? '/products' : '/publish')">{{ type === 'buy' ? '去逛逛' : '去发布闲置' }}</el-button>
      </EmptyState>
    </div>

    <el-pagination v-if="total > pageSize" :current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next, total" background @current-change="(p) => { page = p; fetchList() }" />
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '../../api';
import { fileUrl } from '../../api/request';
import { useUserStore } from '../../stores/user';
import { formatPrice, formatDateTime, ORDER_STATUS, TRADE_TYPE } from '../../utils/format';
import EmptyState from '../../components/EmptyState.vue';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const type = ref(route.query.type === 'sell' ? 'sell' : 'buy');
const status = ref('');
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 5;
const loading = ref(true);
// 待当前用户处理的订单数量（买家：待确认完成；卖家：待确认订单）
const todoConfirmed = ref(0);
const todoPending = ref(0);

/** 该订单是否正等待当前用户操作 */
function isActionable(o) {
  return type.value === 'buy' ? o.status === 'confirmed' : o.status === 'pending';
}

async function fetchTodoCounts() {
  try {
    const [confirmed, pending] = await Promise.all([
      api.getOrders({ type: 'buy', status: 'confirmed', page: 1, pageSize: 1 }),
      api.getOrders({ type: 'sell', status: 'pending', page: 1, pageSize: 1 })
    ]);
    todoConfirmed.value = confirmed.total;
    todoPending.value = pending.total;
  } catch {
    /* 忽略 */
  }
}

// 请求序号：快速切换标签时丢弃过期请求的返回，避免旧数据覆盖新数据
let reqSeq = 0;

/** 立即清空旧列表并进入加载态（防止切换标签的瞬间用上一个标签的数据套用新标签的按钮规则） */
function resetList() {
  reqSeq += 1;
  list.value = [];
  total.value = 0;
  loading.value = true;
}

async function fetchList() {
  const seq = ++reqSeq;
  loading.value = true;
  try {
    const data = await api.getOrders({ type: type.value, status: status.value, page: page.value, pageSize });
    if (seq !== reqSeq) return; // 已切换标签/筛选，丢弃旧请求结果
    list.value = data.list;
    total.value = data.total;
  } catch {
    if (seq === reqSeq) list.value = [];
  } finally {
    if (seq === reqSeq) loading.value = false;
  }
}

function onFilterChange() {
  page.value = 1;
  resetList();
  fetchList();
  fetchTodoCounts();
}

/** 切换"我买到的 / 我卖出的"标签：清空筛选与旧列表，并同步到地址栏 ?type= */
function onTabChange(name) {
  status.value = '';
  page.value = 1;
  resetList();
  fetchList();
  fetchTodoCounts();
  if (route.query.type !== name) {
    router.replace({ path: route.path, query: { ...route.query, type: name } });
  }
}

// 地址栏 ?type= 变化时（例如从消息通知跳转过来）同步当前标签
watch(
  () => route.query.type,
  (t) => {
    const target = t === 'sell' ? 'sell' : 'buy';
    if (target !== type.value) {
      type.value = target;
      status.value = '';
      onFilterChange();
    }
  }
);

/** 一键只看待处理的订单 */
function showOnlyTodo() {
  status.value = type.value === 'buy' ? 'confirmed' : 'pending';
  onFilterChange();
}

async function act(order, action) {
  const cfg = {
    confirm: { title: '确认订单', msg: `确认接受订单「${order.order_no}」吗？确认后请与买家按约定当面交易。`, ok: '确认订单' },
    complete: { title: '确认完成', msg: '请确认已当面验货并完成交易，确认后订单不可撤销，商品将标记为已售出。', ok: '确认完成' },
    cancel: { title: order.status === 'pending' && type.value === 'sell' ? '拒绝订单' : '取消订单', msg: '确定取消该订单吗？商品将重新上架。', ok: '确定取消' }
  }[action];

  let reason = '';
  try {
    if (action === 'cancel') {
      const res = await ElMessageBox.prompt(cfg.msg, cfg.title, {
        confirmButtonText: cfg.ok,
        cancelButtonText: '再想想',
        inputPlaceholder: '取消原因（选填）',
        type: 'warning'
      });
      reason = res.value || '';
    } else {
      await ElMessageBox.confirm(cfg.msg, cfg.title, { confirmButtonText: cfg.ok, cancelButtonText: '再想想', type: action === 'complete' ? 'success' : 'info' });
    }
  } catch {
    return;
  }

  try {
    if (action === 'confirm') {
      await api.confirmOrder(order.id);
      ElMessage.success('已确认订单，请与买家联系完成交易');
    } else if (action === 'complete') {
      await api.completeOrder(order.id);
      ElMessage.success('交易完成！');
    } else {
      await api.cancelOrder(order.id, reason);
      ElMessage.success('订单已取消，商品已重新上架');
    }
    resetList();
    fetchList();
    fetchTodoCounts();
    userStore.fetchUnread();
    window.dispatchEvent(new Event('orders-changed'));
  } catch {
    resetList();
    fetchList();
    fetchTodoCounts();
    window.dispatchEvent(new Event('orders-changed'));
  }
}

onMounted(() => {
  fetchList();
  fetchTodoCounts();
});
</script>

<style scoped>
.my-orders {
  min-height: 420px;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  gap: 10px;
}
.head h2 {
  font-size: 19px;
}
.status-select {
  width: 150px;
}
/* 待处理提醒条 */
.todo-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 12px;
  background: linear-gradient(90deg, #fff3e6, #fffaF4);
  border: 1px solid #ffd2a8;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.todo-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff9a4d, #ff7a26);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 10px rgba(255, 122, 38, 0.3);
}
.todo-text {
  flex: 1;
  min-width: 220px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.todo-text strong {
  color: #c2410c;
  font-size: 15.5px;
}
.todo-text span {
  font-size: 12.5px;
  color: #9a5b2e;
  line-height: 1.6;
}
.top-tags {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.todo-tag {
  animation: tag-blink 1.4s ease-in-out infinite;
}
@keyframes tag-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}
.list {
  min-height: 200px;
}
.order-card {
  border: 1px solid var(--c-border);
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 14px;
  transition: box-shadow 0.2s;
}
.order-card:hover {
  box-shadow: var(--shadow);
}
.order-top {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--c-border);
  font-size: 12.5px;
  flex-wrap: wrap;
}
.order-no {
  font-weight: 600;
  color: var(--c-title);
}
.status-tag {
  margin-left: 0;
}
.order-card.actionable {
  border-color: #ffb27a;
  background: #fffaf5;
  box-shadow: 0 4px 16px rgba(255, 138, 61, 0.14);
}
.btn-confirm-done {
  font-weight: 700;
  font-size: 15px;
  height: 44px;
  padding: 0 26px;
  animation: pulse-done 1.6s ease-in-out infinite;
}
.btn-confirm-done.primary {
  animation: pulse-done-primary 1.6s ease-in-out infinite;
}
@keyframes pulse-done {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255, 138, 61, 0.5); }
  50% { box-shadow: 0 0 0 9px rgba(255, 138, 61, 0); }
}
@keyframes pulse-done-primary {
  0%, 100% { box-shadow: 0 0 0 0 rgba(22, 160, 133, 0.45); }
  50% { box-shadow: 0 0 0 9px rgba(22, 160, 133, 0); }
}
.hint.todo-hint {
  color: #c2410c;
  font-weight: 600;
}
.order-body {
  display: flex;
  gap: 14px;
  padding: 12px 0;
}
.cover {
  width: 96px;
  height: 72px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
  background: #eef2f1;
}
.cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.order-info {
  flex: 1;
  min-width: 0;
}
.title {
  font-weight: 600;
  color: var(--c-title);
  font-size: 14.5px;
}
.title:hover {
  color: var(--c-primary);
}
.rows {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--c-muted);
}
.rows .price {
  font-size: 15px;
}
.cancel-reason {
  color: #b45309;
}
.order-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 10px;
  border-top: 1px dashed var(--c-border);
}
.order-actions .el-button {
  margin-left: 0;
}
.hint {
  font-size: 12.5px;
}
.hint.success {
  color: var(--c-primary);
}
@media (max-width: 600px) {
  .order-actions {
    justify-content: flex-start;
  }
}
</style>
