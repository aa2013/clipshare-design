<script setup lang="ts">
/* 底部导航（小屏）：毛玻璃悬浮条（components.css .bottom-nav），
   absolute 锚定最近的 position:relative 祖先（客户端窗口壳 .window）。
   图标 + 文字两行组成条目，选中时整条落淡底胶囊；
   水波纹由插件宿主清单处理。 */
defineProps<{
  /** 条目：图标完整 href + 文案；下标即 modelValue */
  items: ReadonlyArray<{ icon: string; label: string }>;
  modelValue: number;
}>();

const emit = defineEmits<{ 'update:modelValue': [value: number] }>();
</script>

<template>
  <nav class="bottom-nav" role="tablist">
    <button
      v-for="(item, index) in items"
      :key="item.icon"
      type="button"
      role="tab"
      :class="{ 'is-on': index === modelValue }"
      :aria-selected="index === modelValue"
      @click="emit('update:modelValue', index)"
    >
      <svg class="icon" aria-hidden="true"><use :href="item.icon" /></svg>
      <span>{{ item.label }}</span>
    </button>
  </nav>
</template>
