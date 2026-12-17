/**
 * v-reveal 滚动渐入指令
 * 用法：<div v-reveal>...</div> 或 <div v-reveal="{ delay: 150 }">
 * 元素进入视口后添加 reveal-visible 类，配合 base.css 中的 .reveal 过渡实现滚动特效。
 */
const observer =
  typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const delay = entry.target.dataset.revealDelay || 0;
              setTimeout(() => entry.target.classList.add('reveal-visible'), Number(delay));
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
      )
    : null;

export default {
  mounted(el, binding) {
    el.classList.add('reveal');
    if (binding.value?.delay) el.dataset.revealDelay = binding.value.delay;
    if (!observer) {
      el.classList.add('reveal-visible');
      return;
    }
    // 首屏已可见的元素立即显示
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setTimeout(() => el.classList.add('reveal-visible'), binding.value?.delay || 0);
    } else {
      observer.observe(el);
    }
  },
  unmounted(el) {
    if (observer) observer.unobserve(el);
  }
};
