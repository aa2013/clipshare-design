<script setup lang="ts">
import { onMounted, ref } from 'vue';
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
    /** 消息落点：底部默认；底部被底栏/操作条占用时切顶部 */
    position?: 'bottom' | 'top';
  }>(),
  { hostId: PAGE_TOAST_HOST, position: 'bottom' },
);

const TOAST_ICONS: Record<ToastType | '', string> = {
  ok: 'check_circle-fill',
  err: 'error-fill',
  warn: 'warning-fill',
  '': 'info-fill',
};

const rootEl = ref<HTMLElement | null>(null);
const container = ref<HTMLElement | null>(null);
const inWindow = ref(false);

// 宿主归属承载容器，而非仅包含消息的 toast-wrap；兄弟按钮同样属于此容器。
onMounted(() => {
  const windowEl = rootEl.value?.closest<HTMLElement>('.window');
  container.value = windowEl ?? rootEl.value?.parentElement ?? null;
  inWindow.value = !!windowEl;
});
provideToastHost({
  hostId: props.hostId,
  el: () => container.value,
  show: (message: string, type?: ToastType) => pushToast(message, type, props.hostId),
});

const items = getToastQueue(props.hostId);
</script>

<template>
  <div
    ref="rootEl"
    class="toast-wrap"
    :class="{ 'toast-wrap--page': !inWindow, 'toast-wrap--top': position === 'top' }"
  >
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
