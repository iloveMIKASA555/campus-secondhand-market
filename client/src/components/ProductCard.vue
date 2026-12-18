<template>
  <router-link :to="`/products/${product.id}`" class="pcard">
    <div class="pcard-img">
      <el-image :src="fileUrl(product.cover || product.images?.[0])" fit="cover" lazy class="pcard-image" :alt="product.title">
        <template #error>
          <div class="img-fallback"><el-icon :size="40"><Picture /></el-icon></div>
        </template>
      </el-image>
      <span class="condition-tag">{{ product.condition }}</span>
      <span v-if="product.status && product.status !== 'on_sale'" class="status-mask">
        <el-tag :type="PRODUCT_STATUS[product.status]?.type || 'info'" effect="dark" round>{{ productStatusLabel(product.status) }}</el-tag>
      </span>
    </div>
    <div class="pcard-body">
      <h3 class="pcard-title ellipsis-2">{{ product.title }}</h3>
      <div class="pcard-price">
        <span class="price">{{ formatPrice(product.price) }}</span>
        <span v-if="product.original_price > product.price" class="origin">{{ formatPrice(product.original_price) }}</span>
      </div>
      <div class="pcard-meta">
        <span class="seller">
          <el-avatar :size="20" :src="fileUrl(product.seller_avatar)">{{ product.seller_nickname?.slice(0, 1) }}</el-avatar>
          <span class="ellipsis">{{ product.seller_nickname }}</span>
        </span>
        <span class="views"><el-icon><View /></el-icon>{{ product.views }}</span>
      </div>
    </div>
  </router-link>
</template>

<script setup>
import { fileUrl } from '../api/request';
import { formatPrice, PRODUCT_STATUS, productStatusLabel } from '../utils/format';

defineProps({
  product: { type: Object, required: true }
});
</script>

<style scoped>
.pcard {
  display: flex;
  flex-direction: column;
  background: var(--c-card);
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--shadow);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
  height: 100%;
}
.pcard:hover {
  transform: translateY(-5px);
  box-shadow: var(--shadow-hover);
}
.pcard-img {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: #eef2f1;
}
.pcard-image {
  width: 100%;
  height: 100%;
  transition: transform 0.4s ease;
}
.pcard:hover .pcard-image {
  transform: scale(1.05);
}
.img-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eef2f1;
  color: #a9bcb8;
}
.condition-tag {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 2px 10px;
  font-size: 12px;
  color: #fff;
  background: rgba(15, 43, 39, 0.72);
  border-radius: 20px;
  backdrop-filter: blur(4px);
}
.status-mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.35);
}
.pcard-body {
  padding: 12px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}
.pcard-title {
  font-size: 14.5px;
  font-weight: 600;
  color: var(--c-title);
  min-height: 42px;
}
.pcard-price {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.pcard-price .price {
  font-size: 20px;
}
.origin {
  font-size: 12px;
  color: #9ca3af;
  text-decoration: line-through;
}
.pcard-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--c-muted);
  margin-top: auto;
}
.seller {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.views {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
}
</style>
