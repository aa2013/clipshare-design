<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useSlots, watch } from 'vue';
import CTooltip from './CTooltip.vue';

/* 侧栏条目：不规定按钮形态，只提供折叠 / 展开两套插槽 UI。
   折叠态：
   - 默认用 Tooltip 展示短标签（纯展示，不接交互）；
   - 传了 #popover 则换成可交互的富浮层（悬停移入不关闭，内容自定义）。
   插槽把 toggle 透传出去：需要时可以让某一项自己承担折叠动作。 */
const props = withDefaults(
  defineProps<{
    collapsed: boolean;
    /** 折叠态的短标签（Tooltip 文案） */
    label: string;
    /** 折叠 / 展开动作，调用方可放进任意一态的 UI 里 */
    toggle?: () => void;
  }>(),
  { toggle: undefined },
);

const slots = useSlots();
const hasPopover = !!slots.popover;

/* ---- 富浮层：只有传了 #popover 才启用 ---- */
const rootEl = ref<HTMLElement | null>(null);
const popEl = ref<HTMLElement | null>(null);
const open = ref(false);
const popStyle = ref<Record<string, string>>({});
let showTimer: ReturnType<typeof setTimeout> | null = null;
let hideTimer: ReturnType<typeof setTimeout> | null = null;

function clearTimers(): void {
  if (showTimer) {
    clearTimeout(showTimer);
    showTimer = null;
  }
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
}

function showPop(): void {
  if (!props.collapsed) return;
  clearTimers();
  showTimer = setTimeout(() => {
    open.value = true;
    window.addEventListener('scroll', hide, true);
    window.addEventListener('keydown', onKeydown);
    void nextTick(() => requestAnimationFrame(place));
  }, 120);
}

/** 离开触发器 / 浮层后延迟收起：留出跨过间隙移入浮层的时间 */
function scheduleHide(): void {
  if (showTimer) {
    clearTimeout(showTimer);
    showTimer = null;
  }
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(hide, 120);
}

function cancelHide(): void {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
}

function hide(): void {
  clearTimers();
  if (!open.value) return;
  open.value = false;
  window.removeEventListener('scroll', hide, true);
  window.removeEventListener('keydown', onKeydown);
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') hide();
}

/** 浮层右对齐触发器的顶端；贴视口上下缘时夹取 */
function place(): void {
  const root = rootEl.value;
  const pop = popEl.value;
  if (!root || !pop) return;
  const r = root.getBoundingClientRect();
  const p = pop.getBoundingClientRect();
  const top = Math.min(Math.max(r.top, 8), window.innerHeight - p.height - 8);
  popStyle.value = {
    position: 'fixed',
    left: `${Math.round(r.right + 8)}px`,
    top: `${Math.round(top)}px`,
  };
}

/* 展开状态下不保留浮层 */
watch(
  () => props.collapsed,
  (value) => {
    if (!value) hide();
  },
);

onBeforeUnmount(() => {
  clearTimers();
  window.removeEventListener('scroll', hide, true);
  window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <!-- 简单条目：Tooltip 负责标签；展开态禁用 -->
  <CTooltip
    v-if="!collapsed || !hasPopover"
    class="cs-sidebar-item"
    direction="right"
    :content="label"
    :disabled="!collapsed"
  >
    <slot v-if="collapsed" name="collapsed" :toggle="toggle" />
    <slot v-else name="expanded" :toggle="toggle" />
  </CTooltip>

  <!-- 富条目：hover / 聚焦打开可交互面板 -->
  <div
    v-else
    ref="rootEl"
    class="cs-sidebar-item"
    @mouseenter="showPop"
    @mouseleave="scheduleHide"
    @focusin="showPop"
    @focusout="scheduleHide"
  >
    <slot name="collapsed" :toggle="toggle" />

    <Teleport to="body">
      <Transition name="cs-pop">
        <div
          v-if="open"
          ref="popEl"
          class="menu cs-sidebar-pop"
          role="dialog"
          :style="popStyle"
          @mouseenter="cancelHide"
          @mouseleave="scheduleHide"
        >
          <slot name="popover" :close="hide" />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.cs-sidebar-item {
  width: 100%;
}
/* 富浮层：沿用 .menu 的毛玻璃与阴影，尺寸交给快捷栏内容 */
.cs-sidebar-pop {
  z-index: calc(var(--z-dropdown) + 5);
  width: 220px;
  padding: 6px;
  border-radius: var(--r);
}
.cs-pop-enter-active,
.cs-pop-leave-active {
  transition: opacity var(--dur-micro-lg) var(--ease), transform var(--dur-micro-lg) var(--ease);
}
.cs-pop-enter-from,
.cs-pop-leave-to {
  opacity: 0;
  transform: translateX(-4px);
}
</style>
