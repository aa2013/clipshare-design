<script setup lang="ts">
import { computed } from 'vue';

/* 设备在线数状态标签：8px 圆角外框，内含通用设备图标 + 在线数量。
   数量为 0 时数字与右侧那段留白一并消失，只留图标与更浅的外框，
   用来表达「无设备连接」，而不是简单地显示 0。

   根节点是 span 而非 button：它只描述状态，是否可点由外层决定
   （放在 CPopover 里就是可点触发器，放在列表里就是纯展示）。 */
const props = withDefaults(
  defineProps<{
    /** 在线设备数量；0 表示无设备连接 */
    count: number;
    /** 无障碍标签，放在可点容器里时必填 */
    label?: string;
  }>(),
  { label: '' },
);

/** 有设备才渲染数字，0 时整段不占位 */
const hasCount = computed(() => props.count > 0);
</script>

<template>
  <span class="device-tag" :class="{ 'is-empty': !hasCount }" :aria-label="label || undefined">
    <svg class="icon" aria-hidden="true"><use href="#i-devices" /></svg>
    <span v-if="hasCount" class="device-tag-num">{{ count }}</span>
  </span>
</template>

<style scoped>
.device-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 20px;
  padding: 0 6px 0 4px;
  border-radius: 8px;
  background: var(--brand-softer);
  color: var(--brand);
  white-space: nowrap;
}
.device-tag .icon {
  width: 13px;
  height: 13px;
}
/* 数字用等宽字：位数变化时宽度不抖 */
.device-tag-num {
  font-size: 11px;
  font-weight: var(--fw-semibold);
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
/* 无设备：右侧内边距收回到与左侧一致，整体转浅灰 */
.device-tag.is-empty {
  padding-right: 4px;
  background: color-mix(in srgb, var(--ink) 6%, transparent);
  color: var(--faint);
}
</style>
