<script setup lang="ts">
/* 可折叠侧栏壳：只负责宽度过渡与折叠状态，具体 UI 全部交给插槽。
   三个插槽（品牌行 / 主体 / 底部）都拿到 { collapsed, toggle }，
   调用方可以自己决定折叠按钮放在哪、某一项要不要自己触发 toggle。 */
const props = withDefaults(defineProps<{ collapsed?: boolean }>(), { collapsed: false });

const emit = defineEmits<{ 'update:collapsed': [value: boolean] }>();

function toggle(): void {
  emit('update:collapsed', !props.collapsed);
}
</script>

<template>
  <aside class="cs-sidebar" :class="{ 'is-collapsed': collapsed }">
    <slot name="brand" :collapsed="collapsed" :toggle="toggle" />

    <div class="cs-sidebar-scroll">
      <slot :collapsed="collapsed" :toggle="toggle" />
    </div>

    <slot name="footer" :collapsed="collapsed" :toggle="toggle" />
  </aside>
</template>

<style scoped>
/* 展开 240 / 折叠 64：只动宽度，内边距与材质由调用方控制 */
.cs-sidebar {
  flex: none;
  width: 240px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: width var(--dur-trans-lg) var(--ease);
}
.cs-sidebar.is-collapsed {
  width: 64px;
}
/* 主体滚动区：折叠时内容仍可纵向滚动，不把高度撑出窗口 */
.cs-sidebar-scroll {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overscroll-behavior: contain;
}
</style>
