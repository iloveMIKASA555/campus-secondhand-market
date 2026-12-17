<template>
  <div class="empty">
    <div class="empty-icon">{{ icon }}</div>
    <p class="empty-text">{{ text }}</p>
    <p v-if="description" class="empty-desc">{{ description }}</p>
    <div v-if="$slots.default" class="empty-action"><slot /></div>
  </div>
</template>

<script setup>
defineProps({
  icon: { type: String, default: '📭' },
  text: { type: String, default: '暂无数据' },
  description: { type: String, default: '' }
});
</script>

<style scoped>
.empty {
  padding: 48px 16px;
  text-align: center;
  color: var(--c-muted);
}
.empty-icon {
  font-size: 52px;
  margin-bottom: 8px;
}
.empty-text {
  font-size: 15px;
  color: var(--c-text);
}
.empty-desc {
  font-size: 13px;
  margin-top: 4px;
}
.empty-action {
  margin-top: 16px;
}
</style>
