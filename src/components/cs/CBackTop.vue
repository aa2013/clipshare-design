<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

/* 回到顶部：全站挂载（App）。滚过 SHOW_AFTER 才淡入（不干扰首页首屏），
   点击平滑回顶。水平位置锚定正文右缘外侧（与侧边目录同款锚定），
   视口放不下时夹回右缘；小屏叠在调色盘 FAB 上方。 */
const SHOW_AFTER = 420;

const { t } = useI18n();
const rootEl = ref<HTMLElement | null>(null);
const visible = ref(false);

function update(): void {
  visible.value = window.scrollY >= SHOW_AFTER;
}

/** 锚定正文右缘外侧 12px；右边距不足时夹回视口内缘 */
function place(): void {
  const el = rootEl.value;
  const main = document.querySelector('main');
  if (!el || !main) return;
  const left = Math.min(
    main.getBoundingClientRect().right + 12,
    window.innerWidth - el.offsetWidth - 12,
  );
  el.style.left = `${Math.round(Math.max(left, 12))}px`;
  el.style.right = 'auto';
}

function toTop(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function onResize(): void {
  place();
}

onMounted(() => {
  update();
  place();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', update);
  window.removeEventListener('resize', onResize);
});
/* 按钮淡入后才有尺寸：出现时补一次锚定 */
watch(visible, (v) => {
  if (v) void nextTick(place);
});
</script>

<template>
  <Transition name="back-top">
    <button
      v-if="visible"
      ref="rootEl"
      class="back-top"
      type="button"
      :aria-label="t('common.backTop')"
      :title="t('common.backTop')"
      @click="toTop"
    >
      <svg class="icon" aria-hidden="true"><use href="#i-keyboard_arrow_up" /></svg>
    </button>
  </Transition>
</template>

<style scoped>
.back-top {
  position: fixed; right: 16px; bottom: 24px;
  z-index: calc(var(--z-nav) - 1);
  width: 44px; height: 44px;
  display: inline-flex; align-items: center; justify-content: center;
  border: none; border-radius: var(--r-full); cursor: pointer;
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--shadow-pop);
  color: var(--ink-2);
  transition: color var(--dur-micro) var(--ease);
}
.back-top:hover { color: var(--brand); }
.back-top .icon { width: 24px; height: 24px; }
/* 小屏右下角让位给调色盘 FAB：叠在其上方 */
@media (max-width: 480px) {
  .back-top { bottom: 68px; }
}
/* 出现/隐藏：淡入 + 轻微上浮 */
.back-top-enter-active,
.back-top-leave-active {
  transition: opacity var(--dur-micro-lg) var(--ease), transform var(--dur-micro-lg) var(--ease);
}
.back-top-enter-from,
.back-top-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
