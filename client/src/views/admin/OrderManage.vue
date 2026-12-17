<template>
  <div class="card manage-page">
    <div class="page-head">
      <div>
        <h2>订单管理</h2>
        <p class="text-muted">查看平台全部订单；对异常订单（进行中）可执行取消操作，取消后商品会重新上架</p>
      </div>
    </div>

    <div class="toolbar">
      <el-input v-model="filters.keyword" placeholder="搜索订单号 / 商品 / 买家 / 卖家" clearable class="search-input" @keyup.enter="search">
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
      <el-select v-model="filters.status" placeholder="全部状态" clearable class="w-140">
        <el-option v-for="(v, k) in ORDER_STATUS" :key="k" :label="v.label" :value="k" />
      </el-select>
      <el-button type="primary" @click="search">搜索</el-button>
      <el-button @click="reset">重置</el-button>
    </div>

    <el-table :data="list" v-loading="loading" stripe style="width: 100%">
      <el-table-column label="订单号 / 下单时间" min-width="170">
        <template #default="{ row }">
          <div class="mono">{{ row.order_no }}</div>
          <small class="text-muted">{{ formatDateTime(row.created_at) }}</small>
        </template>
      </el-table-column>
      <el-table-column label="商品" min-width="220">
        <template #default="{ row }">
          <div class="product-cell">
            <img :src="fileUrl(row.product_cover)" :alt="row.product_title" class="cover" />
            <router-link :to="`/products/${row.product_id}`" target="_blank" class="p-title ellipsis-2">{{ row.product_title }}</router-link>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="买家" width="100">
        <template #default="{ row }">{{ row.buyer_nickname }}</template>
      </el-table-column>
      <el-table-column label="卖家" width="100">
        <template #default="{ row }">{{ row.seller_nickname }}</template>
      </el-table-column>
      <el-table-column label="金额" width="100">
        <template #default="{ row }"><span class="price">{{ formatPrice(row.price) }}</span></template>
      </el-table-column>
      <el-table-column label="交易方式" width="92" align="center">
        <template #default="{ row }">{{ TRADE_TYPE[row.trade_type] || row.trade_type }}</template>
      </el-table-column>
      <el-table-column label="状态" width="112" align="center">
        <template #default="{ row }">
          <el-tag :type="ORDER_STATUS[row.status]?.type" effect="light" round size="small">{{ ORDER_STATUS[row.status]?.label || row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" align="center" fixed="right">
        <template #default="{ row }">
          <el-button size="small" round @click="openDetail(row)">详情</el-button>
          <el-button v-if="['pending', 'confirmed'].includes(row.status)" size="small" type="danger" plain round @click="cancel(row)">取消</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination v-if="total > pageSize" :current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next, total" background @current-change="(p) => { page = p; fetchList() }" />

    <el-dialog v-model="detailVisible" title="订单详情" width="560px">
      <el-descriptions v-if="current" :column="2" border>
        <el-descriptions-item label="订单号" :span="2">{{ current.order_no }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="ORDER_STATUS[current.status]?.type" effect="light" round size="small">{{ ORDER_STATUS[current.status]?.label }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="成交金额"><span class="price">{{ formatPrice(current.price) }}</span></el-descriptions-item>
        <el-descriptions-item label="商品" :span="2">
          <router-link :to="`/products/${current.product_id}`" target="_blank" class="link">{{ current.product_title }}</router-link>
        </el-descriptions-item>
        <el-descriptions-item label="买家">{{ current.buyer_nickname }}<template v-if="current.buyer_phone"><br /><small class="text-muted">{{ current.buyer_phone }}</small></template></el-descriptions-item>
        <el-descriptions-item label="卖家">{{ current.seller_nickname }}<template v-if="current.seller_phone"><br /><small class="text-muted">{{ current.seller_phone }}</small></template></el-descriptions-item>
        <el-descriptions-item label="交易方式">{{ TRADE_TYPE[current.trade_type] || current.trade_type }}</el-descriptions-item>
        <el-descriptions-item label="买家留言">{{ current.remark || '—' }}</el-descriptions-item>
        <el-descriptions-item label="下单时间">{{ formatDateTime(current.created_at) }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ formatDateTime(current.updated_at) }}</el-descriptions-item>
        <el-descriptions-item v-if="current.cancel_reason" label="取消原因" :span="2">{{ current.cancel_reason }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button v-if="current && ['pending', 'confirmed'].includes(current.status)" type="danger" @click="cancel(current)">取消该订单</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '../../api';
import { fileUrl } from '../../api/request';
import { formatPrice, formatDateTime, ORDER_STATUS, TRADE_TYPE } from '../../utils/format';

const filters = reactive({ keyword: '', status: '' });
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 8;
const loading = ref(true);
const detailVisible = ref(false);
const current = ref(null);

async function fetchList() {
  loading.value = true;
  try {
    const data = await api.getAdminOrders({ keyword: filters.keyword.trim(), status: filters.status, page: page.value, pageSize });
    list.value = data.list;
    total.value = data.total;
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

function search() {
  page.value = 1;
  fetchList();
}

function reset() {
  Object.assign(filters, { keyword: '', status: '' });
  search();
}

function openDetail(row) {
  current.value = row;
  detailVisible.value = true;
}

async function cancel(row) {
  let reason = '';
  try {
    const res = await ElMessageBox.prompt(`确定取消订单「${row.order_no}」吗？取消后商品将重新上架并通知买卖双方。`, '取消订单', {
      confirmButtonText: '确定取消',
      cancelButtonText: '再想想',
      inputPlaceholder: '取消原因（选填）',
      type: 'warning'
    });
    reason = res.value || '';
  } catch {
    return;
  }
  try {
    await api.cancelAdminOrder(row.id, reason);
    ElMessage.success('订单已取消');
    detailVisible.value = false;
    fetchList();
  } catch {
    /* 已提示 */
  }
}

onMounted(fetchList);
</script>

<style scoped>
.manage-page {
  min-height: 460px;
}
.page-head {
  margin-bottom: 14px;
}
.page-head h2 {
  font-size: 19px;
}
.page-head p {
  font-size: 13px;
  margin-top: 2px;
}
.toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.search-input {
  width: 260px;
}
.w-140 {
  width: 140px;
}
.mono {
  font-weight: 600;
  color: var(--c-title);
  font-size: 12.5px;
}
.product-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}
.cover {
  width: 56px;
  height: 42px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
  background: #eef2f1;
}
.p-title {
  font-weight: 600;
  color: var(--c-title);
  font-size: 13.5px;
  line-height: 1.4;
}
.p-title:hover,
.link {
  color: var(--c-primary);
}
@media (max-width: 768px) {
  .search-input {
    width: 100%;
  }
  .w-140 {
    flex: 1;
    width: auto;
  }
}
</style>
