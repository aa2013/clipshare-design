<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';

/* 单值滑块：起止刻度贴轨两侧，圆点中心即进度填充末端。
   拖动走 pointer capture，move 只更新 --cslider-pct 变量且拖动中关闭
   left/width 过渡，保证进度零延迟。数值气泡直接挂在圆点定位层内
   （absolute 恒居中于其上方），与圆点同帧移动，无 Teleport、无 JS 测量；
   悬停圆点 / 拖动 / 键盘聚焦时淡入。 */
const props = withDefaults(
  defineProps<{
    modelValue: number;
    /** 最小值（起点刻度） */
    min?: number;
    /** 最大值（终点刻度） */
    max?: number;
    /** 步进：方向键与拖动量化都用它 */
    step?: number;
    disabled?: boolean;
    /** 起点刻度（最小值标签）可独立隐藏 */
    showStartTick?: boolean;
    /** 终点刻度（最大值标签）可独立隐藏 */
    showEndTick?: boolean;
    /** 气泡与 aria-valuetext 的展示格式；缺省直接显示数值 */
    format?: (value: number) => string;
    /** 无障碍名称 */
    label?: string;
  }>(),
  { min: 0, max: 100, step: 1, disabled: false, showStartTick: true, showEndTick: true, label: '' },
);

const emit = defineEmits<{ 'update:modelValue': [value: number] }>();

const KNOB = 18; /* 圆点直径，与 .cslider 的 --cslider-knob 对应 */

const rootEl = ref<HTMLElement | null>(null);
const railEl = ref<HTMLElement | null>(null);

const hovering = ref(false);
const dragging = ref(false);
const focused = ref(false);
/* 悬停只认鼠标指针（触屏的合成 enter 不算，气泡归拖动管）；键盘聚焦期间保持显示。
   开关带 120ms 宽限期：点击跳值松手的瞬间圆点才转入悬停态，若立即落闸，
   气泡会「离场又进场」闪一下——宽限期内条件重新满足就直接续住 */
const BUBBLE_LINGER = 120;
const open = ref(false);
let hideTimer: ReturnType<typeof setTimeout> | null = null;

function syncOpen(): void {
  if (hovering.value || dragging.value || focused.value) {
    if (hideTimer !== null) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    open.value = true;
  } else if (hideTimer === null) {
    hideTimer = setTimeout(() => {
      hideTimer = null;
      open.value = false;
    }, BUBBLE_LINGER);
  }
}

watch([hovering, dragging, focused], syncOpen);

const span = computed(() => Math.max(props.max - props.min, 0));

/** 行程内百分比（0–1），写入 --cslider-pct 驱动填充宽与圆点位置 */
const pct = computed(() => {
  if (span.value <= 0) return 0;
  return clamp((props.modelValue - props.min) / span.value, 0, 1);
});

const displayValue = computed(() =>
  props.format ? props.format(props.modelValue) : String(props.modelValue),
);

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(Math.max(value, lo), hi);
}

/** 按 step 量化并夹回 [min, max]；toFixed 消掉 0.30000000000000004 这类浮点尾巴 */
function quantize(raw: number): number {
  if (props.step <= 0) return clamp(raw, props.min, props.max);
  const stepped = Math.round((raw - props.min) / props.step) * props.step + props.min;
  return clamp(Number(stepped.toFixed(10)), props.min, props.max);
}

function commit(raw: number): void {
  const next = quantize(raw);
  if (next !== props.modelValue) emit('update:modelValue', next);
}

/** 指针横坐标 → 行程内百分比；圆点中心行程 = [半径, 轨宽 − 半径] */
function pctFromPointer(x: number): number {
  const rail = railEl.value;
  if (!rail || span.value <= 0) return 0;
  const rect = rail.getBoundingClientRect();
  const travel = rect.width - KNOB;
  if (travel <= 0) return 0;
  return clamp((x - rect.left - KNOB / 2) / travel, 0, 1);
}

function onThumbEnter(event: PointerEvent): void {
  if (props.disabled || event.pointerType !== 'mouse') return;
  hovering.value = true;
}

function onThumbLeave(event: PointerEvent): void {
  if (event.pointerType !== 'mouse') return;
  hovering.value = false;
}

function onPointerDown(event: PointerEvent): void {
  if (props.disabled || event.button !== 0) return;
  focused.value = false; /* 指针交互期间气泡归拖动管，松手即隐藏 */
  dragging.value = true;
  rootEl.value?.setPointerCapture(event.pointerId);
  commit(props.min + pctFromPointer(event.clientX) * span.value);
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging.value) return;
  commit(props.min + pctFromPointer(event.clientX) * span.value);
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging.value) return;
  dragging.value = false;
  rootEl.value?.releasePointerCapture(event.pointerId);
}

function onKeydown(event: KeyboardEvent): void {
  if (props.disabled || span.value <= 0) return;
  let next: number | null = null;
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowDown': next = props.modelValue - props.step; break;
    case 'ArrowRight':
    case 'ArrowUp': next = props.modelValue + props.step; break;
    case 'Home': next = props.min; break;
    case 'End': next = props.max; break;
    default: return;
  }
  event.preventDefault();
  focused.value = rootEl.value?.matches(':focus-visible') ?? false;
  commit(next);
}

/* 只有键盘聚焦才点亮气泡；鼠标点击同样会聚焦，不能因此常显 */
function onFocusIn(): void {
  focused.value = rootEl.value?.matches(':focus-visible') ?? false;
}

function onFocusOut(): void {
  focused.value = false;
}

onBeforeUnmount(() => {
  if (hideTimer !== null) clearTimeout(hideTimer);
});
</script>

<template>
  <div
    ref="rootEl"
    class="cslider"
    :class="{ 'is-disabled': disabled, 'is-dragging': dragging }"
    :style="{ '--cslider-pct': pct }"
    role="slider"
    :tabindex="disabled ? undefined : 0"
    :aria-label="label || undefined"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="modelValue"
    :aria-valuetext="displayValue"
    :aria-disabled="disabled || undefined"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @keydown="onKeydown"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <span v-if="showStartTick" class="cslider-tick" aria-hidden="true">{{ min }}</span>
    <div ref="railEl" class="cslider-rail">
      <div class="cslider-fill" aria-hidden="true"></div>
      <span
        class="cslider-thumb"
        aria-hidden="true"
        @pointerenter="onThumbEnter"
        @pointerleave="onThumbLeave"
      >
        <span class="cslider-dot"></span>
        <span class="cslider-bubble">
          <Transition name="cslider-bubble">
            <span v-if="open" class="cslider-bubble-card">{{ displayValue }}<i class="cslider-bubble-tail"></i></span>
          </Transition>
        </span>
      </span>
    </div>
    <span v-if="showEndTick" class="cslider-tick" aria-hidden="true">{{ max }}</span>
  </div>
</template>
