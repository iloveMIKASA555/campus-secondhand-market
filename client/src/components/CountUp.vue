<template>
  <span>{{ display }}</span>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';

const props = defineProps({
  value: { type: Number, default: 0 },
  duration: { type: Number, default: 1200 },
  decimals: { type: Number, default: 0 }
});

const display = ref('0');
let rafId = 0;

function animate(from, to) {
  cancelAnimationFrame(rafId);
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / props.duration);
    const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
    const val = from + (to - from) * eased;
    display.value = Number(val).toFixed(props.decimals);
    if (p < 1) rafId = requestAnimationFrame(step);
    else display.value = Number(to).toFixed(props.decimals);
  };
  rafId = requestAnimationFrame(step);
}

onMounted(() => animate(0, props.value));
watch(
  () => props.value,
  (val, old) => animate(Number(old) || 0, val)
);
onBeforeUnmount(() => cancelAnimationFrame(rafId));
</script>
