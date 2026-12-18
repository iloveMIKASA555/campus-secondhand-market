<template>
  <el-icon :size="size" class="category-icon"><component :is="resolved" /></el-icon>
</template>

<script setup>
import { computed } from 'vue';

/** 后端分类表 icon 字段保存图标名（如 Reading、Bicycle），这里映射到 Element Plus 图标组件 */
const ALLOWED = ['Reading', 'Monitor', 'House', 'Basketball', 'ShoppingBag', 'Brush', 'Bicycle', 'CollectionTag', 'Box', 'Tickets', 'Star', 'Bell', 'ChatDotRound', 'Search', 'Picture', 'User', 'Goods', 'Money', 'Wallet', 'Setting', 'School', 'PriceTag', 'Van', 'Food', 'Football', 'Headset', 'Camera', 'Iphone', 'Notebook', 'Timer', 'Coffee', 'Key', 'Trophy', 'Document', 'Discount', 'Suitcase', 'Handbag', 'Lightning', 'Watch'];

const props = defineProps({
  name: { type: String, default: '' },
  size: { type: [Number, String], default: 18 }
});

const resolved = computed(() => (ALLOWED.includes(props.name) ? props.name : 'CollectionTag'));
</script>
