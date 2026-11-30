<script setup lang="ts">
import { onMounted, ref } from 'vue';
import CRingProgress from './CRingProgress.vue';
import {
  getToastQueue,
  provideToastHost,
  pushToast,
  dismissToast,
  setToastPaused,
  PAGE_TOAST_HOST,
  type ToastType,
} from '../../composables/useToast';

/* 放在定位容器内（真实页面= .window，演示页= relative 舞台盒），每容器一个。
   hostId 标明这一槽的门牌：业务侧 toast() 按就近规则找到本宿主后只投这一槽，
   同页多个宿主不会再重复渲染同一条消息。
   带动作的交互 toast（撤销类）：头部是倒计时环（环内秒数），尾部挂动作按钮；
   悬停暂停倒计时，动作点击由业务回调自行决定是否关闭。 */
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

/** 动作点击：关不关由业务回调决定（dismiss 传给回调），这里只透传 */
function runAction(id: number, run: (ctx: { dismiss(): void }) => void): void {
  run({ dismiss: () => dismissToast(props.hostId, id) });
}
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
      :class="[item.type, { 'is-out': item.leaving, 'is-act': item.actions.length > 0 }]"
      role="status"
      @pointerenter="setToastPaused(item.id, true)"
      @pointerleave="setToastPaused(item.id, false)"
    >
      <!-- 头部：普通 toast 与常驻动作 toast（无时限）放语义图标；带动作且计时时换成倒计时环 -->
      <svg v-if="!item.actions.length || item.seconds === null" class="icon" aria-hidden="true">
        <use :href="`#i-${TOAST_ICONS[item.type ?? '']}`" />
      </svg>
      <span v-else class="toast-clock" aria-hidden="true">
        <CRingProgress :value="item.remain" :size="20" :stroke="2" />
        <span class="toast-clock-num" :class="`d${String(item.seconds ?? '').length}`">{{ item.seconds }}</span>
      </span>
      <span>{{ item.message }}</span>
      <button
        v-for="action in item.actions"
        :key="action.label"
        class="btn btn--sm tone-plain toast-act"
        type="button"
        @click="runAction(item.id, action.run)"
      >
        <svg v-if="action.icon" class="icon" aria-hidden="true"><use :href="action.icon" /></svg>
        {{ action.label }}
      </button>
    </div>
  </div>
</template>
