<template>
  <div class="card manage-page">
    <div class="page-head">
      <div>
        <h2>商品管理</h2>
        <p class="text-muted">查看平台全部商品，可对违规商品进行下架/恢复，或删除无订单记录的商品</p>
      </div>
    </div>

    <div class="toolbar">
      <el-input v-model="filters.keyword" placeholder="搜索商品标题 / 描述" clearable class="search-input" @keyup.enter="search">
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
      <el-select v-model="filters.categoryId" placeholder="全部分类" clearable class="w-150">
        <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id">
          <span class="cat-option"><CategoryIcon :name="c.icon" :size="15" />{{ c.name }}</span>
        </el-option>
      </el-select>
      <el-select v-model="filters.status" placeholder="全部状态" clearable class="w-130">
        <el-option v-for="(v, k) in PRODUCT_STATUS" :key="k" :label="v.label" :value="k" />
      </el-select>
      <el-button type="primary" @click="search">搜索</el-button>
      <el-button @click="reset">重置</el-button>
    </div>

    <el-table :data="list" v-loading="loading" stripe style="width: 100%">
      <el-table-column label="商品" min-width="260">
        <template #default="{ row }">
          <div class="product-cell">
            <img :src="fileUrl(row.cover)" :alt="row.title" class="cover" />
            <div class="p-text">
              <router-link :to="`/products/${row.id}`" target="_blank" class="p-title ellipsis-2">{{ row.title }}</router-link>
              <small class="text-muted">ID: {{ row.id }} · {{ row.condition }} · {{ row.views }} 次浏览</small>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="category_name" label="分类" width="96" />
      <el-table-column label="价格" width="110">
        <template #default="{ row }">
          <span class="price">{{ formatPrice(row.price) }}</span>
          <br />
          <small v-if="row.original_price" class="origin">{{ formatPrice(row.original_price) }}</small>
        </template>
      </el-table-column>
      <el-table-column label="卖家" width="120">
        <template #default="{ row }">
          <div>{{ row.seller_nickname }}</div>
          <small class="text-muted">@{{ row.seller_username }}</small>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="PRODUCT_STATUS[row.status]?.type" effect="light" round size="small">{{ productStatusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="发布时间" width="128">
        <template #default="{ row }">{{ formatDateTime(row.created_at) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200" align="center" fixed="right">
        <template #default="{ row }">
          <el-button size="small" round @click="router.push(`/products/${row.id}`)">查看</el-button>
          <el-button v-if="['on_sale', 'off_shelf'].includes(row.status)" size="small" type="danger" plain round @click="violate(row)">违规下架</el-button>
          <el-button v-if="row.status === 'violation'" size="small" type="success" plain round @click="restore(row)">恢复上架</el-button>
          <el-button v-if="!['locked'].includes(row.status)" size="small" type="danger" text @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination v-if="total > pageSize" :current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next, total" background @current-change="(p) => { page = p; fetchList() }" />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '../../api';
import { fileUrl } from '../../api/request';
import { formatPrice, formatDateTime, PRODUCT_STATUS, productStatusLabel } from '../../utils/format';
import CategoryIcon from '../../components/CategoryIcon.vue';

const router = useRouter();
const categories = ref([]);
const filters = reactive({ keyword: '', categoryId: '', status: '' });
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 8;
const loading = ref(true);

async function fetchList() {
  loading.value = true;
  try {
    const data = await api.getAdminProducts({ ...filters, keyword: filters.keyword.trim(), page: page.value, pageSize });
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
  Object.assign(filters, { keyword: '', categoryId: '', status: '' });
  search();
}

async function violate(row) {
  try {
    await ElMessageBox.confirm(`确定将商品「${row.title}」违规下架吗？下架后会通知卖家。`, '违规下架', { type: 'warning', confirmButtonText: '确定下架', cancelButtonText: '取消' });
  } catch {
    return;
  }
  try {
    await api.violationProduct(row.id);
    ElMessage.success('已违规下架并通知卖家');
    fetchList();
  } catch {
    /* 已提示 */
  }
}

async function restore(row) {
  try {
    await api.restoreProduct(row.id);
    ElMessage.success('已恢复上架');
    fetchList();
  } catch {
    /* 已提示 */
  }
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(`确定永久删除商品「${row.title}」吗？删除后不可恢复。`, '删除商品', { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' });
  } catch {
    return;
  }
  try {
    await api.deleteAdminProduct(row.id);
    ElMessage.success('商品已删除');
    fetchList();
  } catch {
    /* 已提示 */
  }
}

onMounted(async () => {
  fetchList();
  try {
    categories.value = await api.getCategories();
  } catch {
    /* 忽略 */
  }
});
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
  width: 230px;
}
.w-150 {
  width: 150px;
}
.w-130 {
  width: 130px;
}
.product-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}
.cat-option {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.cover {
  width: 64px;
  height: 48px;
  object-fit: cover;
  border-radius: 8px;
  flex-shrink: 0;
  background: #eef2f1;
}
.p-text {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.p-title {
  font-weight: 600;
  color: var(--c-title);
  font-size: 13.5px;
  line-height: 1.4;
}
.p-title:hover {
  color: var(--c-primary);
}
.p-text small {
  font-size: 12px;
}
.origin {
  color: #9ca3af;
  text-decoration: line-through;
}
@media (max-width: 768px) {
  .search-input {
    width: 100%;
  }
  .w-150,
  .w-130 {
    flex: 1;
    width: auto;
  }
}
</style>
