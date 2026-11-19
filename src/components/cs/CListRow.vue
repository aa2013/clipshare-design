<script setup lang="ts">
/* 列表行：图标 / 主内容 / 动作三槽。
   行只负责对齐与交互表面；标题/描述用 .c-list-row-title / -desc。
   整行可点用 as="button"；div 可点用 clickable 补指针与 hover；
   ripple 只负责按下反馈，不隐含可点语义。 */
type ListRowTag = 'div' | 'button';

withDefaults(
  defineProps<{
    /** 语义标签：整行可点且动作区无交互控件时用 button，否则 div */
    as?: ListRowTag;
    /** div 形态的整行点击：补 pointer 与 hover（button 天然具备） */
    clickable?: boolean;
    /** 仅行级 hover：非整行可点但需要扫描反馈（如设置开关行） */
    hoverable?: boolean;
    /** 水波纹：由全局 ripple 插件按 data-ripple 接管；同时裁剪行内涟漪 */
    ripple?: boolean;
  }>(),
  { as: 'div', clickable: false, hoverable: false, ripple: false },
);
</script>

<template>
  <component
    :is="as"
    class="c-list-row"
    :class="{ 'c-list-row--interactive': as === 'button' || clickable, 'c-list-row--hoverable': hoverable }"
    :type="as === 'button' ? 'button' : undefined"
    :data-ripple="ripple ? '' : undefined"
  >
    <span v-if="$slots.icon" class="c-list-row-icon"><slot name="icon" /></span>
    <span class="c-list-row-main"><slot /></span>
    <span v-if="$slots.action" class="c-list-row-action"><slot name="action" /></span>
  </component>
</template>
