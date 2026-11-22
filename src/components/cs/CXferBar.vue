<script setup lang="ts">
import { computed } from 'vue';

/* 双层传输进度条：底/muted 层 + 品牌层(clip-path 反色)，文本位置两层一致 */
const props = withDefaults(
  defineProps<{
    /** 进度 0-100 */
    value: number;
    left?: string;
    right?: string;
  }>(),
  { left: '', right: '' },
);

/* 几何与文本分离：--p 用小数保证填充平滑，中段百分比文本取整 */
const clamped = computed(() => Math.min(100, Math.max(0, props.value)));
const pct = computed(() => `${clamped.value}%`);
const pctText = computed(() => `${Math.round(clamped.value)}%`);
</script>

<template>
  <div class="xfer-bar" :style="{ '--p': pct }">
    <i class="xfer-fill" aria-hidden="true"></i>
    <div class="m">
      <span>{{ left }}</span>
      <span>{{ pctText }}</span>
      <span>{{ right }}</span>
    </div>
    <div class="m top">
      <span>{{ left }}</span>
      <span>{{ pctText }}</span>
      <span>{{ right }}</span>
    </div>
  </div>
</template>
