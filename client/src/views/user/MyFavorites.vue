<template>
  <div class="card my-favorites">
    <div class="head">
      <h2>我的收藏 <small class="text-muted">（{{ list.length }}）</small></h2>
      <el-button text type="primary" @click="router.push('/products')">去逛逛更多闲置<el-icon style="margin-left: 2px"><ArrowRight /></el-icon></el-button>
    </div>

    <div v-loading="loading" class="content">
      <div v-if="list.length" class="product-grid fav-grid">
        <div v-for="p in list" :key="p.id" class="fav-item">
          <ProductCard :product="p" />
          <button class="remove-btn" title="取消收藏" @click="remove(p)"><el-icon><Close /></el-icon> 取消收藏</button>
        </div>
      </div>
      <EmptyState v-else-if="!loading" icon="Star" text="还没有收藏任何闲置" description="浏览商品时点击「收藏」，方便下次快速找到">
        <el-button type="primary" round @click="router.push('/products')">去逛逛</el-button>
      </EmptyState>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import * as api from '../../api';
import ProductCard from '../../components/ProductCard.vue';
import EmptyState from '../../components/EmptyState.vue';

const router = useRouter();
const list = ref([]);
const loading = ref(true);

async function fetchList() {
  loading.value = true;
  try {
    list.value = await api.getFavorites();
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

async function remove(p) {
  try {
    await api.removeFavorite(p.id);
    ElMessage.success('已取消收藏');
    list.value = list.value.filter((x) => x.id !== p.id);
  } catch {
    /* 已提示 */
  }
}

onMounted(fetchList);
</script>

<style scoped>
.my-favorites {
  min-height: 420px;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.head h2 {
  font-size: 19px;
}
.head small {
  font-size: 13px;
  font-weight: 400;
}
.content {
  min-height: 200px;
}
.fav-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.fav-item {
  position: relative;
}
.remove-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  border: none;
  border-radius: 14px;
  padding: 3px 10px;
  font-size: 12px;
  color: #fff;
  background: rgba(15, 23, 42, 0.62);
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s;
  backdrop-filter: blur(4px);
}
.fav-item:hover .remove-btn {
  opacity: 1;
}
.remove-btn:hover {
  background: #ef4444;
}
@media (max-width: 1024px) {
  .fav-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 768px) {
  .remove-btn {
    opacity: 1;
  }
}
@media (max-width: 560px) {
  .fav-grid {
    grid-template-columns: 1fr;
  }
}
</style>
