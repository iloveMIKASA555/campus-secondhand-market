<template>
  <div class="card my-products">
    <div class="head">
      <h2>我的发布</h2>
      <el-button type="primary" round @click="router.push('/publish')"><el-icon style="margin-right: 4px"><Plus /></el-icon>发布闲置</el-button>
    </div>

    <el-tabs v-model="status" @tab-change="onTabChange">
      <el-tab-pane label="全部" name="" />
      <el-tab-pane label="在售" name="on_sale" />
      <el-tab-pane label="交易中" name="locked" />
      <el-tab-pane label="已售出" name="sold" />
      <el-tab-pane label="已下架" name="off_shelf" />
      <el-tab-pane label="违规下架" name="violation" />
    </el-tabs>

    <div v-loading="loading" class="list">
      <div v-for="p in list" :key="p.id" class="item">
        <router-link :to="`/products/${p.id}`" class="cover">
          <img :src="fileUrl(p.cover)" :alt="p.title" />
        </router-link>
        <div class="info">
          <router-link :to="`/products/${p.id}`" class="title ellipsis-2">{{ p.title }}</router-link>
          <div class="meta">
            <span class="price">{{ formatPrice(p.price) }}</span>
            <el-tag size="small" :type="PRODUCT_STATUS[p.status]?.type" effect="light" round>{{ productStatusLabel(p.status) }}</el-tag>
            <span class="text-muted">成色：{{ p.condition }}</span>
          </div>
          <div class="meta sub">
            <span><el-icon><View /></el-icon> {{ p.views }} 浏览</span>
            <span>{{ timeAgo(p.created_at) }}发布</span>
            <span>{{ p.category_name }}</span>
          </div>
        </div>
        <div class="actions">
          <el-button size="small" round @click="router.push(`/products/${p.id}`)">查看</el-button>
          <el-button v-if="['on_sale', 'off_shelf'].includes(p.status)" size="small" type="primary" plain round @click="router.push(`/publish?id=${p.id}`)">编辑</el-button>
          <el-button v-if="p.status === 'on_sale'" size="small" type="warning" plain round @click="changeStatus(p, 'off_shelf')">下架</el-button>
          <el-button v-if="p.status === 'off_shelf'" size="small" type="success" plain round @click="changeStatus(p, 'on_sale')">重新上架</el-button>
          <el-button v-if="!['locked'].includes(p.status)" size="small" type="danger" plain round @click="remove(p)">删除</el-button>
        </div>
      </div>

      <EmptyState v-if="!loading && !list.length" icon="Box" :text="emptyText" description="把闲置好物发布出来，让它遇见新主人">
        <el-button type="primary" round @click="router.push('/publish')">去发布闲置</el-button>
      </EmptyState>
    </div>

    <el-pagination v-if="total > pageSize" :current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next, total" background @current-change="(p) => { page = p; fetchList() }" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import * as api from '../../api';
import { fileUrl } from '../../api/request';
import { formatPrice, timeAgo, PRODUCT_STATUS, productStatusLabel } from '../../utils/format';
import EmptyState from '../../components/EmptyState.vue';

const router = useRouter();
const status = ref('');
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 5;
const loading = ref(true);

const emptyText = computed(() => (status.value ? '该状态下暂无商品' : '你还没有发布过闲置'));

async function fetchList() {
  loading.value = true;
  try {
    const data = await api.getMyProducts({ status: status.value, page: page.value, pageSize });
    list.value = data.list;
    total.value = data.total;
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

function onTabChange() {
  page.value = 1;
  fetchList();
}

async function changeStatus(p, target) {
  try {
    await api.updateProductStatus(p.id, target);
    ElMessage.success(target === 'on_sale' ? '已重新上架' : '已下架');
    fetchList();
  } catch {
    /* 已提示 */
  }
}

async function remove(p) {
  try {
    await ElMessageBox.confirm(`确定删除「${p.title}」吗？删除后不可恢复。`, '删除商品', { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '再想想' });
  } catch {
    return;
  }
  try {
    await api.deleteProduct(p.id);
    ElMessage.success('已删除');
    if (list.value.length === 1 && page.value > 1) page.value -= 1;
    fetchList();
  } catch {
    /* 已提示 */
  }
}

onMounted(fetchList);
</script>

<style scoped>
.my-products {
  min-height: 420px;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.head h2 {
  font-size: 19px;
}
.list {
  min-height: 200px;
}
.item {
  display: flex;
  gap: 14px;
  padding: 16px 0;
  border-bottom: 1px solid #f0f2f4;
  align-items: center;
}
.cover {
  width: 112px;
  height: 84px;
  border-radius: 10px;
  overflow: hidden;
  flex-shrink: 0;
  background: #eef2f1;
}
.cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.title {
  font-weight: 600;
  color: var(--c-title);
  font-size: 14.5px;
}
.title:hover {
  color: var(--c-primary);
}
.meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 13px;
}
.meta.sub {
  font-size: 12px;
  color: var(--c-muted);
  gap: 14px;
}
.meta.sub span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}
.actions .el-button {
  margin-left: 0;
  min-width: 82px;
}
@media (max-width: 768px) {
  .item {
    flex-wrap: wrap;
  }
  .actions {
    flex-direction: row;
    flex-wrap: wrap;
    width: 100%;
    padding-left: 126px;
  }
}
</style>
