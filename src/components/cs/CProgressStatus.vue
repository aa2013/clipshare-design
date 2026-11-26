<script setup lang="ts">
import { computed } from 'vue';
import CRingProgress from './CRingProgress.vue';

/* 环形进度状态：运行中 = 环 + 可选文案 + 读数插槽；完成 = 对勾 + 可选完成文案。
   同步（计数）与文件传输（速度）共用；完成后环与读数一起撤掉，
   满格再挂环只是零信息量的装饰。 */
const props = withDefaults(
  defineProps<{
    /** 进度 0-100 */
    percent: number;
    /** 是否已完成；缺省按 percent >= 100 判断。传输完成时平均进度会归 0，需显式传 */
    complete?: boolean;
    /** 环外径：14 默认，设备/文件行 16 */
    size?: number;
    /** 进行中可见文案（"同步中"/"文件传输中"）；空 = 只环 + 读数 */
    label?: string;
    /** 完成文案（"同步完成"/"传输完成"）；空 = 只对勾 */
    doneLabel?: string;
    /** 环的读屏标签（设备名/文件名），缺省用可见文案 */
    ariaLabel?: string;
  }>(),
  { complete: undefined, size: 14, label: '', doneLabel: '', ariaLabel: '' },
);

const done = computed(() => props.complete ?? props.percent >= 100);
const ringLabel = computed(() => props.ariaLabel || props.label);
</script>

<template>
  <span class="c-progress-status" :class="{ 'is-done': done }">
    <Transition name="c-progress-fade" mode="out-in">
      <span v-if="!done" key="run" class="c-progress-line">
        <CRingProgress :value="percent" :size="size" :label="ringLabel" />
        <span v-if="label" class="c-progress-name">{{ label }}</span>
        <span v-if="$slots.value" class="c-progress-value"><slot name="value" /></span>
      </span>
      <span v-else key="ok" class="c-progress-line">
        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check_circle" /></svg>
        <span v-if="doneLabel" class="c-progress-name">{{ doneLabel }}</span>
      </span>
    </Transition>
  </span>
</template>

<style scoped>
.c-progress-status {
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}
.c-progress-line {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
}
.c-progress-name {
  color: var(--muted);
}
/* 读数统一 500 + 等宽数字：计数与速度共用同一节奏 */
.c-progress-value {
  font-weight: var(--fw-medium);
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
}
.c-progress-status.is-done .icon {
  color: var(--online);
}
/* 运/完切换：与旧状态位同节奏的轻淡入出 */
.c-progress-fade-enter-active,
.c-progress-fade-leave-active {
  transition: opacity 160ms var(--ease);
}
.c-progress-fade-enter-from,
.c-progress-fade-leave-to {
  opacity: 0;
}
</style>
