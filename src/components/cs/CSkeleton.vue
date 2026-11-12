<script setup lang="ts">
import { computed } from 'vue';

/* 骨架屏基础块：只负责一块会扫光的形状。
   尺寸/圆角走 props（写入 CSS 变量），复杂轮廓可用 class / style 直接覆盖；
   扫光伪元素被根元素的 overflow 与 clip-path 裁切，自动跟随任意形状。 */
const props = withDefaults(
  defineProps<{
    /** 数字按 px，字符串原样；默认 100% */
    width?: string | number;
    /** 数字按 px；默认 12 */
    height?: string | number;
    /** 任意 CSS 圆角值；默认 var(--r-sm) */
    radius?: string | number;
    /** 圆形，等价于 border-radius: 50% */
    circle?: boolean;
    /** 关闭扫光，用作静态占位 */
    animated?: boolean;
  }>(),
  { animated: true },
);

function toSize(value: string | number | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

const boxVars = computed<Record<string, string>>(() => {
  const vars: Record<string, string> = {};
  const width = toSize(props.width);
  const height = toSize(props.height);
  if (width) vars['--cs-skel-w'] = width;
  if (height) vars['--cs-skel-h'] = height;
  if (props.circle) {
    vars['--cs-skel-r'] = '50%';
  } else {
    const radius = toSize(props.radius);
    if (radius) vars['--cs-skel-r'] = radius;
  }
  return vars;
});
</script>

<template>
  <span class="cs-skeleton" :class="{ 'is-static': !animated }" :style="boxVars" aria-hidden="true"></span>
</template>

<style scoped>
/* 默认值放进 :where，父级普通 class 就能直接覆盖宽高与圆角 */
:where(.cs-skeleton) {
  position: relative;
  display: block;
  overflow: hidden;
  width: var(--cs-skel-w, 100%);
  height: var(--cs-skel-h, 12px);
  border-radius: var(--cs-skel-r, var(--r-sm));
  background: var(--surface-3);
}
:where(.cs-skeleton)::after {
  content: '';
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(90deg, transparent, var(--sheen), transparent);
  animation: cs-skeleton-shimmer 1.6s infinite;
}
:where(.cs-skeleton.is-static)::after {
  animation: none;
}
@keyframes cs-skeleton-shimmer {
  to {
    transform: translateX(100%);
  }
}
@media (prefers-reduced-motion: reduce) {
  :where(.cs-skeleton)::after {
    animation: none;
  }
}
</style>
