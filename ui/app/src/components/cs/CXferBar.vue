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

const pct = computed(() => `${Math.min(100, Math.max(0, props.value))}%`);
</script>

<template>
  <div class="xfer-bar" :style="{ '--p': pct }">
    <i class="xfer-fill" aria-hidden="true"></i>
    <div class="m">
      <span>{{ left }}</span>
      <span>{{ pct }}</span>
      <span>{{ right }}</span>
    </div>
    <div class="m top">
      <span>{{ left }}</span>
      <span>{{ pct }}</span>
      <span>{{ right }}</span>
    </div>
  </div>
</template>
