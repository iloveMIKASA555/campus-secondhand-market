<template>
  <div class="card my-orders">
    <div class="head">
      <h2>我的订单</h2>
      <el-select v-model="status" placeholder="全部状态" clearable class="status-select" @change="onFilterChange">
        <el-option v-for="(v, k) in ORDER_STATUS" :key="k" :label="v.label" :value="k" />
      </el-select>
    </div>

    <el-tabs v-model="type" @tab-change="onFilterChange">
      <el-tab-pane label="我买到的" name="buy" />
      <el-tab-pane label="我卖出的" name="sell" />
    </el-tabs>

    <div v-loading="loading" class="list">
      <div v-for="o in list" :key="o.id" class="order-card">
        <div class="order-top">
          <span class="order-no">订单号：{{ o.order_no }}</span>
          <span class="text-muted time">{{ formatDateTime(o.created_at) }}</span>
          <el-tag :type="ORDER_STATUS[o.status]?.type" effect="light" round class="status-tag">{{ ORDER_STATUS[o.status]?.label || o.status }}</el-tag>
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
            <el-button v-if="o.status === 'confirmed'" type="primary" round @click="act(o, 'complete')">确认完成</el-button>
            <el-button v-if="['pending', 'confirmed'].includes(o.status)" round @click="act(o, 'cancel')">取消订单</el-button>
            <span v-if="o.status === 'pending'" class="hint text-muted">等待卖家确认，确认后请按约定当面交易</span>
            <span v-if="o.status === 'confirmed'" class="hint text-muted">请当面验货无误后点击「确认完成」</span>
            <span v-if="o.status === 'completed'" class="hint success">交易已完成，感谢你让好物流转起来</span>
          </template>
          <template v-else>
            <el-button v-if="o.status === 'pending'" type="primary" round @click="act(o, 'confirm')">确认订单</el-button>
            <el-button v-if="o.status === 'pending'" type="danger" plain round @click="act(o, 'cancel')">拒绝订单</el-button>
            <el-button v-if="o.status === 'confirmed'" round @click="act(o, 'cancel')">取消订单</el-button>
            <span v-if="o.status === 'pending'" class="hint text-muted">买家已下单，请尽快确认或拒绝</span>
            <span v-if="o.status === 'confirmed'" class="hint text-muted">等待买家当面验货后确认完成</span>
            <span v-if="o.status === 'completed'" class="hint success">交易已完成，成交金额 {{ formatPrice(o.price) }}</span>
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
import { ref, onMounted } from 'vue';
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

async function fetchList() {
  loading.value = true;
  try {
    const data = await api.getOrders({ type: type.value, status: status.value, page: page.value, pageSize });
    list.value = data.list;
    total.value = data.total;
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

function onFilterChange() {
  page.value = 1;
  fetchList();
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
    fetchList();
    userStore.fetchUnread();
  } catch {
    fetchList();
  }
}

onMounted(fetchList);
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
  margin-left: auto;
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
