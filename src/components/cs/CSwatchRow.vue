<script setup lang="ts">
/* 色块行：行首色样 + 单行标签 + 可选尾部指示图标。
   组件只描述「色样 + 标签」的形态，不感知语义色档：color 收任意 CSS 颜色值。
   选中态由 active 表达；尾部图标走 #action 插槽，并回传 active 供调用方同步图标颜色
   （scoped 样式够不到插槽内容，颜色语义留在调用方）。 */
withDefaults(
  defineProps<{
    /** 行首色样颜色，通常传 var(--token) */
    color: string;
    /** 单行标签，超宽省略 */
    label: string;
    /** 选中态：品牌淡底 + 品牌字色 + 中等字重 */
    active?: boolean;
    /** 水波纹：由全局 ripple 插件按 data-ripple 接管 */
    ripple?: boolean;
  }>(),
  { active: false, ripple: false },
);

defineSlots<{
  /** 尾部指示图标（非交互）；slot prop active 与行选中态同步 */
  action?: (props: { active: boolean }) => unknown;
}>();
</script>

<template>
  <button
    class="c-swatch-row"
    :class="{ 'is-on': active }"
    type="button"
    :data-ripple="ripple ? '' : undefined"
  >
    <i class="c-swatch-row-swatch" :style="{ background: color }" aria-hidden="true"></i>
    <span class="c-swatch-row-label">{{ label }}</span>
    <span v-if="$slots.action" class="c-swatch-row-action">
      <slot name="action" :active="active" />
    </span>
  </button>
</template>

<style scoped>
.c-swatch-row {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  min-height: 36px;
  padding: 0 var(--sp-2);
  border: none;
  border-radius: var(--r);
  background: transparent;
  color: var(--ink-2);
  font-size: var(--fs-200);
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease), color var(--dur-micro) var(--ease);
}
/* 仅带波纹时裁切涟漪；无波纹时留给未来可能出现的行内浮层 */
.c-swatch-row[data-ripple] {
  position: relative;
  overflow: hidden;
}
.c-swatch-row:hover {
  background: var(--state-hover);
  color: var(--ink);
}
/* 选中：半透明品牌淡底，透出底材；靠填充色差分层，不描边 */
.c-swatch-row.is-on {
  background: color-mix(in srgb, var(--brand-soft) 70%, transparent);
  color: var(--brand-soft-ink);
  font-weight: var(--fw-medium);
}
.c-swatch-row-swatch {
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: 3px;
}
.c-swatch-row-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.c-swatch-row-action {
  flex: none;
  display: flex;
  align-items: center;
}
</style>
