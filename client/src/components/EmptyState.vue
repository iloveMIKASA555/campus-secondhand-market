<template>
  <div class="empty">
    <div class="empty-icon">
      <el-icon :size="44"><component :is="resolvedIcon" /></el-icon>
    </div>
    <p class="empty-text">{{ text }}</p>
    <p v-if="description" class="empty-desc">{{ description }}</p>
    <div v-if="$slots.default" class="empty-action"><slot /></div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  icon: { type: String, default: 'Box' },
  text: { type: String, default: '暂无数据' },
  description: { type: String, default: '' }
});

const ALLOWED = ['Box', 'Tickets', 'Star', 'Bell', 'ChatDotRound', 'Search', 'Warning', 'Picture', 'Goods', 'Document', 'CollectionTag', 'ShoppingCart', 'User'];
const resolvedIcon = computed(() => (ALLOWED.includes(props.icon) ? props.icon : 'Box'));
</script>

<style scoped>
.empty {
  padding: 48px 16px;
  text-align: center;
  color: var(--c-muted);
}
.empty-icon {
  width: 84px;
  height: 84px;
  margin: 0 auto 12px;
  border-radius: 50%;
  background: #eef5f4;
  color: #9fb8b4;
  display: flex;
  align-items: center;
  justify-content: center;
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
