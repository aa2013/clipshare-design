<script setup lang="ts">
import COverlay from './COverlay.vue';

/* 抽屉：右侧 400px 实色面板四周 8px 内缩滑入；wide 展开至 80%（对齐 multi_drawer.dart） */
withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    wide?: boolean;
  }>(),
  { wide: false },
);

const emit = defineEmits<{ 'update:open': [value: boolean] }>();

function close(): void {
  emit('update:open', false);
}
</script>

<template>
  <COverlay :open="open" variant="drawer" @update:open="close">
    <aside class="drawer" :class="{ 'is-wide': wide }" role="dialog" aria-modal="true">
      <header class="drawer-head">
        <h3>{{ title }}</h3>
        <button class="icon-btn icon-btn--sm" type="button" aria-label="close" @click="close">
          <svg class="icon"><use href="#i-close" /></svg>
        </button>
      </header>
      <div class="drawer-body">
        <slot />
      </div>
      <footer v-if="$slots.footer" class="drawer-foot">
        <slot name="footer" :close="close" />
      </footer>
    </aside>
  </COverlay>
</template>

<style scoped>
.drawer-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-5) var(--sp-4);
}
</style>
