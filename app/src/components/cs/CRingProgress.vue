<script setup lang="ts">
import { computed } from 'vue';

/* 微型环形进度：底栏等紧凑场景专用。
   用 SVG stroke-dasharray 画环，周长归一为 100，轨道与进度同宽；
   尺寸与线宽都可调，默认 14px / 2px——与 11px 辅助文字同高，不抢视线。
   与横条进度（CXferBar）的分工：环形只表达「有进度」，不适合并列比较。 */
const props = withDefaults(
  defineProps<{
    /** 进度 0-100 */
    value: number;
    /** 外径（px） */
    size?: number;
    /** 环宽（px）；轨道与进度共用 */
    stroke?: number;
    /** 无障碍标签 */
    label?: string;
  }>(),
  { size: 14, stroke: 2, label: '' },
);

const clamped = computed(() => Math.min(100, Math.max(0, props.value)));

/** 圆心半径：扣除半个环宽，避免描边被 SVG 视口裁掉 */
const radius = computed(() => (props.size - props.stroke) / 2);

/** 视图盒随尺寸变化，保证描边完整落在画布内 */
const viewBox = computed(() => `0 0 ${props.size} ${props.size}`);

/** 周长：环面按 100 归一，dasharray 直接吃百分比 */
const circumference = computed(() => 2 * Math.PI * radius.value);

/** 进度弧长占周长的比例，换算成「实线段 / 空白段」 */
const dash = computed(() => {
  const c = circumference.value;
  return `${(c * clamped.value) / 100} ${c}`;
});
</script>

<template>
  <svg
    class="progress-ring"
    :width="size"
    :height="size"
    :viewBox="viewBox"
    role="progressbar"
    :aria-valuenow="clamped"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="label || undefined"
  >
    <!-- 轨道：整圈，极淡 -->
    <circle
      class="progress-ring-track"
      :cx="size / 2"
      :cy="size / 2"
      :r="radius"
      fill="none"
      :stroke-width="stroke"
    />
    <!-- 进度弧：从 12 点方向顺时针起画 -->
    <circle
      class="progress-ring-arc"
      :cx="size / 2"
      :cy="size / 2"
      :r="radius"
      fill="none"
      :stroke-width="stroke"
      stroke-linecap="round"
      :stroke-dasharray="dash"
    />
  </svg>
</template>

<style scoped>
.progress-ring {
  display: block;
  flex: none;
  /* 起点转到 12 点：SVG 默认从 3 点开始 */
  transform: rotate(-90deg);
}
.progress-ring-track {
  stroke: color-mix(in srgb, var(--ink) 16%, transparent);
}
.progress-ring-arc {
  stroke: var(--brand-fill);
  transition: stroke-dasharray var(--dur-trans) var(--ease);
}
</style>
