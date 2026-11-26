<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue';

type TooltipDirection = 'top' | 'right' | 'bottom' | 'left';

/* 轻量 Tooltip：hover / 聚焦触发，内容只读（pointer-events: none）。
   方向可指 top / right / bottom / left，空间不足时自动翻到对侧；
   内容支持纯文本或 #content 插槽，背景沿用全站毛玻璃。 */
const props = withDefaults(
  defineProps<{
    direction?: TooltipDirection;
    /** 纯文本内容；需要富内容时用 #content 插槽 */
    content?: string;
    /** 悬浮多久后出现（ms） */
    delay?: number;
    /** 禁用时不响应悬浮 */
    disabled?: boolean;
  }>(),
  { direction: 'top', content: '', delay: 120, disabled: false },
);

const GAP = 8;
const EDGE = 8;

const rootEl = ref<HTMLElement | null>(null);
const tipEl = ref<HTMLElement | null>(null);
const open = ref(false);
const tipStyle = ref<Record<string, string>>({});
let showTimer: ReturnType<typeof setTimeout> | null = null;

function clearShowTimer(): void {
  if (showTimer) {
    clearTimeout(showTimer);
    showTimer = null;
  }
}

function show(): void {
  if (props.disabled) return;
  clearShowTimer();
  showTimer = setTimeout(() => {
    open.value = true;
    window.addEventListener('scroll', hide, true);
    window.addEventListener('keydown', onKeydown);
    void nextTick(() => requestAnimationFrame(place));
  }, props.delay);
}

function hide(): void {
  clearShowTimer();
  if (!open.value) return;
  open.value = false;
  window.removeEventListener('scroll', hide, true);
  window.removeEventListener('keydown', onKeydown);
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') hide();
}

/** 按方向定位；贴边时翻到对侧，最后夹进视口 */
function place(): void {
  const root = rootEl.value;
  const tip = tipEl.value;
  if (!root || !tip) return;
  const r = root.getBoundingClientRect();
  const t = tip.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const space = { top: r.top, bottom: vh - r.bottom, left: r.left, right: vw - r.right };
  let direction = props.direction;
  if (direction === 'top' && space.top < t.height + GAP + EDGE && space.bottom > space.top) direction = 'bottom';
  else if (direction === 'bottom' && space.bottom < t.height + GAP + EDGE && space.top > space.bottom) direction = 'top';
  else if (direction === 'left' && space.left < t.width + GAP + EDGE && space.right > space.left) direction = 'right';
  else if (direction === 'right' && space.right < t.width + GAP + EDGE && space.left > space.right) direction = 'left';

  let left = 0;
  let top = 0;
  if (direction === 'top') {
    left = r.left + (r.width - t.width) / 2;
    top = r.top - t.height - GAP;
  } else if (direction === 'bottom') {
    left = r.left + (r.width - t.width) / 2;
    top = r.bottom + GAP;
  } else if (direction === 'left') {
    left = r.left - t.width - GAP;
    top = r.top + (r.height - t.height) / 2;
  } else {
    left = r.right + GAP;
    top = r.top + (r.height - t.height) / 2;
  }

  left = Math.min(Math.max(left, EDGE), vw - t.width - EDGE);
  top = Math.min(Math.max(top, EDGE), vh - t.height - EDGE);
  tipStyle.value = {
    position: 'fixed',
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
  };
}

onBeforeUnmount(() => {
  clearShowTimer();
  window.removeEventListener('scroll', hide, true);
  window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <span
    ref="rootEl"
    class="ct-tooltip"
    @mouseenter="show"
    @mouseleave="hide"
    @focusin="show"
    @focusout="hide"
  >
    <slot />

    <Teleport to="body">
      <Transition name="ct-fade">
        <div v-if="open" ref="tipEl" class="menu ct-tooltip-panel" role="tooltip" :style="tipStyle">
          <slot name="content">{{ content }}</slot>
        </div>
      </Transition>
    </Teleport>
  </span>
</template>

<style scoped>
.ct-tooltip {
  display: inline-flex;
  max-width: 100%;
}
/* 面板：沿用 .menu 的毛玻璃与阴影；宽度由内容决定，超长时换行。
   z 必须高于遮罩层（.overlay = --z-modal），否则抽屉/底部面板内的 tooltip 会被面板盖住 */
.ct-tooltip-panel {
  z-index: calc(var(--z-modal) + 6);
  min-width: 0;
  width: max-content;
  max-width: 240px;
  padding: 6px var(--sp-3);
  border-radius: var(--r-sm);
  font-size: var(--fs-100);
  color: var(--ink);
  line-height: var(--lh-snug);
  pointer-events: none;
}
.ct-fade-enter-active,
.ct-fade-leave-active {
  transition: opacity var(--dur-micro-lg) var(--ease);
}
.ct-fade-enter-from,
.ct-fade-leave-to {
  opacity: 0;
}
</style>
