<script setup lang="ts">
import COverlay from './COverlay.vue';

/* 弹窗：居中实色面板，纯淡入（对齐 App dialog.dart：无位移） */
defineProps<{
  open: boolean;
  title: string;
  message?: string;
}>();

const emit = defineEmits<{ 'update:open': [value: boolean] }>();

function close(): void {
  emit('update:open', false);
}
</script>

<template>
  <COverlay :open="open" variant="dialog" @update:open="close">
    <div class="dialog" role="alertdialog" aria-modal="true">
      <h3>{{ title }}</h3>
      <p v-if="message">{{ message }}</p>
      <div class="dialog-actions">
        <slot :close="close" />
      </div>
    </div>
  </COverlay>
</template>
