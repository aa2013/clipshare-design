<script setup lang="ts">
import COverlay from './COverlay.vue';

/* 底部面板（小屏）：实色，从下滑入，顶部把手指条 */
defineProps<{ open: boolean }>();

const emit = defineEmits<{ 'update:open': [value: boolean] }>();

function close(): void {
  emit('update:open', false);
}
</script>

<template>
  <COverlay :open="open" variant="sheet" @update:open="close">
    <div class="sheet" role="dialog" aria-modal="true">
      <i class="sheet-grip" aria-hidden="true"></i>
      <div class="sheet-body">
        <slot />
      </div>
    </div>
  </COverlay>
</template>
