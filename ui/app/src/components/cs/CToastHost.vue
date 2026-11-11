<script setup lang="ts">
import { ref } from 'vue';
import {
  getToastQueue,
  provideToastHost,
  pushToast,
  PAGE_TOAST_HOST,
  type ToastType,
} from '../../composables/useToast';

/* 放在定位容器内（真实页面= .window，演示页= relative 舞台盒），每容器一个。
   hostId 标明这一槽的门牌：业务侧 toast() 按就近规则找到本宿主后只投这一槽，
   同页多个宿主不会再重复渲染同一条消息。 */
const props = withDefaults(
  defineProps<{
    /** 宿主槽位标识，同页唯一 */
    hostId?: string;
  }>(),
  { hostId: PAGE_TOAST_HOST },
);

const TOAST_ICONS: Record<ToastType | '', string> = {
  ok: 'check_circle-fill',
  err: 'error-fill',
  warn: 'warning-fill',
  '': 'info-fill',
};

const rootEl = ref<HTMLElement | null>(null);

/* 本宿主登记到自身组件树：子组件的 useToast 会解析到这一槽 */
provideToastHost({
  hostId: props.hostId,
  el: () => rootEl.value,
  show: (message: string, type?: ToastType) => pushToast(message, type, props.hostId),
});

const items = getToastQueue(props.hostId);
</script>

<template>
  <div ref="rootEl" class="toast-wrap">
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
