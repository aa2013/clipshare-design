<script setup lang="ts">
import { getCurrentInstance, ref } from 'vue';

/* 卡片只负责表面与基础交互：圆角、内边距、材质、水波纹、点击/长按/右键。
   选中态等业务语义仍留在页面 class。 */
type CardTag = 'div' | 'article' | 'section' | 'p' | 'li';

const props = withDefaults(
  defineProps<{
    /** 语义标签：列表卡用 article/li，整行提示用 p */
    as?: CardTag;
    /** 内边距：none 分组列表卡；sm 紧凑行卡；md 内容卡（默认） */
    padding?: 'none' | 'sm' | 'md';
    /** 材质：plain 实色；glass 毛玻璃（透出 mesh 背景，同历史卡） */
    tone?: 'plain' | 'glass';
    /** 水波纹：按下时从指针位置扩散；开启后自动补 position/overflow 裁剪 */
    ripple?: boolean;
  }>(),
  { as: 'div', padding: 'md', tone: 'plain', ripple: false },
);

const emit = defineEmits<{
  click: [event: MouseEvent];
  'long-press': [event: PointerEvent];
  contextmenu: [event: MouseEvent];
}>();

/** 长按阈值：与移动端「长按选择」一致，短于此仍算单击 */
const LONG_PRESS_MS = 500;
/** 按下后位移超过此值视为滚动/拖拽，取消长按 */
const MOVE_TOLERANCE = 8;

const rootEl = ref<HTMLElement | null>(null);
const instance = getCurrentInstance();
let pressTimer: number | null = null;
let startX = 0;
let startY = 0;
let longPressed = false;

/** 没有 @long-press 监听时不启动计时器，避免普通卡片误吞单击 */
function hasLongPress(): boolean {
  const attrs = instance?.vnode.props;
  return Boolean(attrs?.onLongPress ?? attrs?.['onLong-press']);
}

function clearPress(): void {
  if (pressTimer !== null) {
    window.clearTimeout(pressTimer);
    pressTimer = null;
  }
}

function spawnRipple(event: PointerEvent | KeyboardEvent): void {
  const host = rootEl.value;
  if (!host) return;
  const rect = host.getBoundingClientRect();
  const x = 'clientX' in event ? event.clientX - rect.left : rect.width / 2;
  const y = 'clientY' in event ? event.clientY - rect.top : rect.height / 2;
  const span = document.createElement('span');
  span.className = 'ripple';
  span.setAttribute('aria-hidden', 'true');
  const far = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
  const d = far * 2;
  span.style.width = `${d}px`;
  span.style.height = `${d}px`;
  span.style.left = `${x - d / 2}px`;
  span.style.top = `${y - d / 2}px`;
  host.appendChild(span);
  span.addEventListener('animationend', () => span.remove());
}

function onPointerDown(event: PointerEvent): void {
  if (props.ripple) spawnRipple(event);
  if (event.button !== 0 || !hasLongPress()) return;
  clearPress();
  longPressed = false;
  startX = event.clientX;
  startY = event.clientY;
  pressTimer = window.setTimeout(() => {
    pressTimer = null;
    longPressed = true;
    emit('long-press', event);
  }, LONG_PRESS_MS);
}

function onPointerMove(event: PointerEvent): void {
  if (pressTimer === null) return;
  if (Math.hypot(event.clientX - startX, event.clientY - startY) > MOVE_TOLERANCE) clearPress();
}

function onPointerUp(): void {
  clearPress();
  /* 长按已触发时吞掉随后的 click；用 0ms 让本轮 click 先执行再复位 */
  if (longPressed) window.setTimeout(() => { longPressed = false; }, 0);
}

function onPointerCancel(): void {
  clearPress();
  longPressed = false;
}

function onClick(event: MouseEvent): void {
  if (longPressed) {
    longPressed = false;
    return;
  }
  emit('click', event);
}

function onContextMenu(event: MouseEvent): void {
  clearPress();
  emit('contextmenu', event);
}

function onKeyDown(event: KeyboardEvent): void {
  if (!props.ripple) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  spawnRipple(event);
}
</script>

<template>
  <component
    :is="as"
    ref="rootEl"
    class="c-card"
    :class="[`c-card--pad-${padding}`, `c-card--${tone}`, { 'c-card--ripple': ripple }]"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @pointerleave="clearPress"
    @click="onClick"
    @contextmenu="onContextMenu"
    @keydown="onKeyDown"
  >
    <slot />
  </component>
</template>
