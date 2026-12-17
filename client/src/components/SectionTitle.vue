<template>
  <div class="section-title">
    <div>
      <h2>{{ title }}<span v-if="subtitle" class="sub">{{ subtitle }}</span></h2>
    </div>
    <router-link v-if="to" :to="to" class="more">{{ moreText }} <el-icon><ArrowRight /></el-icon></router-link>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  moreText: { type: String, default: '查看更多' },
  to: { type: [String, Object], default: '' }
});
</script>

<style scoped>
.section-title {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 20px;
}
.section-title h2 {
  font-size: 24px;
  font-weight: 700;
  position: relative;
  padding-left: 14px;
}
.section-title h2::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 5px;
  height: 22px;
  border-radius: 3px;
  background: linear-gradient(180deg, var(--c-primary), var(--c-accent));
}
.section-title .sub {
  margin-left: 12px;
  font-size: 13px;
  font-weight: 400;
  color: var(--c-muted);
}
.more {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 13px;
  color: var(--c-muted);
  transition: color 0.2s;
  flex-shrink: 0;
}
.more:hover {
  color: var(--c-primary);
}
@media (max-width: 768px) {
  .section-title h2 {
    font-size: 19px;
  }
  .section-title .sub {
    display: none;
  }
}
</style>
