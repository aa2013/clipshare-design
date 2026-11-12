<script setup lang="ts">
import COverlay from './COverlay.vue';

/* 弹窗：居中实色面板，纯淡入（对齐 App dialog.dart：无位移）。
   两个插槽：#body 放正文（标题/说明之下、按钮行之上），#default 只放按钮行；
   未传 #body 时按钮行贴底，与旧用法完全一致。 */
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
      <slot name="body" />
      <div class="dialog-actions">
        <slot :close="close" />
      </div>
    </div>
  </COverlay>
</template>
