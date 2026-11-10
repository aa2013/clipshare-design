<script setup lang="ts">
import { useToast, type ToastType } from '../../composables/useToast';

/* 放在定位容器内（真实页面= .window，演示页= relative 舞台盒），每容器一个 */
const TOAST_ICONS: Record<ToastType | '', string> = {
  ok: 'check_circle-fill',
  err: 'error-fill',
  warn: 'warning-fill',
  '': 'info-fill',
};

const { items } = useToast();
</script>

<template>
  <div class="toast-wrap">
    <div
      v-for="item in items"
      :key="item.id"
      class="toast"
      :class="[item.type, { 'is-out': item.leaving }]"
      role="status"
    >
      <svg class="icon" aria-hidden="true">
        <use :href="`#i-${TOAST_ICONS[item.type ?? '']}`" />
      </svg>
      <span>{{ item.message }}</span>
    </div>
  </div>
</template>
