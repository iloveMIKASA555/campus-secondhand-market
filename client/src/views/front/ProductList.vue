<template>
  <div class="page product-list-page">
    <div class="container">
      <el-breadcrumb separator="/" class="crumb">
        <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
        <el-breadcrumb-item>全部闲置</el-breadcrumb-item>
        <el-breadcrumb-item v-if="currentCategoryName">{{ currentCategoryName }}</el-breadcrumb-item>
      </el-breadcrumb>

      <div class="list-head">
        <div>
          <h1>{{ currentCategoryName ? currentCategoryName : '全部闲置' }}</h1>
          <p class="text-muted">共找到 <b class="count">{{ total }}</b> 件在售商品<template v-if="filters.keyword">，关键词「{{ filters.keyword }}」</template></p>
        </div>
      </div>

      <!-- 搜索与筛选 -->
      <div class="filter-card card">
        <div class="filter-row">
          <el-input v-model="filters.keyword" placeholder="搜索标题或描述，如：自行车、教材、耳机" clearable size="large" class="keyword-input" @keyup.enter="applyFilters">
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
          <el-button type="primary" size="large" @click="applyFilters">搜索</el-button>
          <el-button size="large" @click="resetFilters">重置</el-button>
        </div>

        <div class="filter-tags">
          <span class="filter-label">分类：</span>
          <button class="tag-btn" :class="{ active: !filters.categoryId }" @click="pickCategory('')">全部</button>
          <button v-for="c in categories" :key="c.id" class="tag-btn" :class="{ active: String(filters.categoryId) === String(c.id) }" @click="pickCategory(c.id)">
            <CategoryIcon :name="c.icon" :size="14" />{{ c.name }}
          </button>
        </div>

        <div class="filter-row wraps">
          <div class="price-range">
            <span class="filter-label">价格：</span>
            <el-input v-model="filters.minPrice" placeholder="最低价" type="number" :min="0" clearable class="price-input" />
            <span class="dash">—</span>
            <el-input v-model="filters.maxPrice" placeholder="最高价" type="number" :min="0" clearable class="price-input" />
          </div>

          <div class="selects">
            <span class="filter-label">成色：</span>
            <el-select v-model="filters.condition" placeholder="全部成色" clearable class="w-130">
              <el-option v-for="c in conditions" :key="c" :label="c" :value="c" />
            </el-select>
            <span class="filter-label">排序：</span>
            <el-select v-model="filters.sort" class="w-140">
              <el-option label="最新发布" value="latest" />
              <el-option label="价格从低到高" value="price_asc" />
              <el-option label="价格从高到低" value="price_desc" />
              <el-option label="最多浏览" value="hot" />
            </el-select>
            <el-button type="primary" plain @click="applyFilters">应用筛选</el-button>
          </div>
        </div>
      </div>

      <!-- 商品列表 -->
      <div v-loading="loading" class="list-body">
        <div v-if="loading" class="product-grid">
          <div v-for="i in 8" :key="i" class="card sk-card">
            <el-skeleton animated>
              <template #template>
                <el-skeleton-item variant="image" style="width: 100%; aspect-ratio: 4/3; border-radius: 8px" />
                <div style="padding: 10px 0">
                  <el-skeleton-item variant="h3" style="width: 80%" />
                  <el-skeleton-item variant="text" style="width: 40%; margin-top: 10px" />
                </div>
              </template>
            </el-skeleton>
          </div>
        </div>

        <template v-else>
          <div v-if="list.length" class="product-grid">
            <div v-for="(p, i) in list" :key="p.id" v-reveal="{ delay: (i % 4) * 60 }">
              <ProductCard :product="p" />
            </div>
          </div>
          <EmptyState v-else icon="Search" text="没有找到符合条件的闲置" description="换个关键词或放宽筛选条件试试吧">
            <el-button type="primary" round @click="resetFilters">清空筛选条件</el-button>
          </EmptyState>

          <el-pagination
            v-if="total > pageSize"
            :current-page="page"
            :page-size="pageSize"
            :total="total"
            layout="prev, pager, next, jumper, total"
            background
            hide-on-single-page
            @current-change="changePage"
          />
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getProducts, getCategories } from '../../api';
import { CONDITION_LIST } from '../../utils/format';
import ProductCard from '../../components/ProductCard.vue';
import EmptyState from '../../components/EmptyState.vue';
import CategoryIcon from '../../components/CategoryIcon.vue';

const route = useRoute();
const router = useRouter();

const conditions = CONDITION_LIST;
const categories = ref([]);
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 12;
const loading = ref(true);

const filters = reactive({
  keyword: '',
  categoryId: '',
  minPrice: '',
  maxPrice: '',
  condition: '',
  sort: 'latest'
});

const currentCategoryName = computed(() => {
  const c = categories.value.find((x) => String(x.id) === String(filters.categoryId));
  return c ? c.name : '';
});

function syncFromQuery() {
  const q = route.query;
  filters.keyword = q.keyword ? String(q.keyword) : '';
  filters.categoryId = q.categoryId ? String(q.categoryId) : '';
  filters.minPrice = q.minPrice !== undefined ? String(q.minPrice) : '';
  filters.maxPrice = q.maxPrice !== undefined ? String(q.maxPrice) : '';
  filters.condition = q.condition ? String(q.condition) : '';
  filters.sort = q.sort ? String(q.sort) : 'latest';
  page.value = Math.max(1, parseInt(q.page, 10) || 1);
}

function buildQuery(p = 1) {
  const q = {};
  if (filters.keyword.trim()) q.keyword = filters.keyword.trim();
  if (filters.categoryId) q.categoryId = filters.categoryId;
  if (filters.minPrice !== '' && filters.minPrice !== null) q.minPrice = filters.minPrice;
  if (filters.maxPrice !== '' && filters.maxPrice !== null) q.maxPrice = filters.maxPrice;
  if (filters.condition) q.condition = filters.condition;
  if (filters.sort && filters.sort !== 'latest') q.sort = filters.sort;
  if (p > 1) q.page = p;
  return q;
}

/** 把筛选条件写入 URL，由 watch(route.query) 统一触发查询（刷新/分享后条件不丢失） */
function applyFilters() {
  if (filters.minPrice !== '' && filters.maxPrice !== '' && Number(filters.minPrice) > Number(filters.maxPrice)) {
    ;[filters.minPrice, filters.maxPrice] = [filters.maxPrice, filters.minPrice];
  }
  router.push({ path: '/products', query: buildQuery(1) });
}

function pickCategory(id) {
  filters.categoryId = id;
  applyFilters();
}

function resetFilters() {
  filters.keyword = '';
  filters.categoryId = '';
  filters.minPrice = '';
  filters.maxPrice = '';
  filters.condition = '';
  filters.sort = 'latest';
  router.push({ path: '/products' });
}

function changePage(p) {
  router.push({ path: '/products', query: buildQuery(p) });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function fetchList() {
  loading.value = true;
  try {
    const params = {
      keyword: filters.keyword.trim(),
      categoryId: filters.categoryId,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      condition: filters.condition,
      sort: filters.sort,
      page: page.value,
      pageSize
    };
    Object.keys(params).forEach((k) => (params[k] === '' || params[k] === undefined) && delete params[k]);
    const data = await getProducts(params);
    list.value = data.list;
    total.value = data.total;
  } catch {
    list.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

watch(
  () => route.query,
  () => {
    if (route.path !== '/products') return;
    syncFromQuery();
    fetchList();
  }
);

// 关键词输入防抖：停止输入 400ms 后自动搜索（按回车或点击按钮则立即搜索）
let keywordTimer = null;
watch(
  () => filters.keyword,
  (val) => {
    if (route.path !== '/products') return;
    clearTimeout(keywordTimer);
    keywordTimer = setTimeout(() => {
      const current = String(route.query.keyword || '');
      if (val.trim() !== current) applyFilters();
    }, 400);
  }
);
onBeforeUnmount(() => clearTimeout(keywordTimer));

onMounted(async () => {
  syncFromQuery();
  try {
    categories.value = await getCategories();
  } catch {
    /* 忽略 */
  }
  fetchList();
});
</script>

<style scoped>
.crumb {
  margin-bottom: 14px;
}
.list-head {
  margin-bottom: 16px;
}
.list-head h1 {
  font-size: 26px;
}
.list-head p {
  margin-top: 4px;
  font-size: 13px;
}
.list-head .count {
  color: var(--c-accent);
  font-size: 16px;
}
.filter-card {
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.filter-row {
  display: flex;
  gap: 10px;
  align-items: center;
}
.filter-row.wraps {
  flex-wrap: wrap;
  justify-content: space-between;
}
.keyword-input {
  max-width: 520px;
  flex: 1;
}
.filter-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.filter-label {
  font-size: 13px;
  color: var(--c-muted);
  flex-shrink: 0;
}
.tag-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid var(--c-border);
  background: #fff;
  border-radius: 18px;
  padding: 5px 14px;
  font-size: 13px;
  color: var(--c-text);
  cursor: pointer;
  transition: all 0.18s;
  white-space: nowrap;
}
.tag-btn:hover {
  border-color: var(--c-primary);
  color: var(--c-primary);
}
.tag-btn.active {
  background: var(--c-primary);
  border-color: var(--c-primary);
  color: #fff;
  font-weight: 600;
}
.price-range,
.selects {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.price-input {
  width: 96px;
}
.dash {
  color: #9ca3af;
}
.w-130 {
  width: 130px;
}
.w-140 {
  width: 148px;
}
.list-body {
  min-height: 320px;
}
.sk-card {
  padding: 10px;
}
@media (max-width: 768px) {
  .list-head h1 {
    font-size: 21px;
  }
  .filter-row {
    flex-wrap: wrap;
  }
  .keyword-input {
    max-width: none;
    flex-basis: 100%;
  }
  .price-range {
    width: 100%;
  }
  .price-input {
    flex: 1;
    width: auto;
  }
  .selects {
    width: 100%;
  }
  .w-130,
  .w-140 {
    flex: 1;
    width: auto;
    min-width: 110px;
  }
}
</style>
