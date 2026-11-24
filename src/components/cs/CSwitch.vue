<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToast } from '../../composables/useToast';

/* M3 开关：44×24 轨道 + 20px 圆钮。
   交互语义（2026-11 用户评审）：
   - 圆钮可拖拽：拖动中轨道/圆钮越过中点即预览目标态，但不提交；
     过中点松手等同一次点击取反，拖回原侧松手只回弹。
   - 异步档先落视觉：点击立即位移/换色并在圆钮内起不确定进度弧，
     失败才回弹原位并闪红，成功只收弧。 */
const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    /** 异步耗时 ms；0 表示立即切换 */
    asyncMs?: number;
    /** 演示失败：轨道闪红、状态还原 */
    fail?: boolean;
    disabled?: boolean;
  }>(),
  { asyncMs: 0, fail: false, disabled: false },
);

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const SWITCH_ERROR_RESET = 600;
/* 圆钮 20px、轨道两端内缩 2px → 行程 20px；拖拽位移用 CSS 变量跟手 */
const KNOB_SIZE = 20;
const KNOB_INSET = 2;
const KNOB_TRAVEL = 44 - KNOB_SIZE - KNOB_INSET * 2;
/** 指针位移超过该值才算拖拽，避免点击手抖吞掉 click */
const DRAG_THRESHOLD = 3;

const { t } = useI18n();
/* toast 在 setTimeout 回调里触发，那时已无组件上下文，
   所以 setup 阶段就把所在容器树的宿主槽解析并固定下来 */
const { toast } = useToast();

/** 显示态：异步进行中先取目标态（乐观视觉），失败才回落 */
const visual = ref(props.modelValue);
const loading = ref(false);
const error = ref(false);

watch(
  () => props.modelValue,
  (value) => {
    visual.value = value;
  },
);

/* 拖拽：dragRatio 0=左端 1=右端；拖动中越过 0.5 即按目标侧预览 */
const dragging = ref(false);
const dragRatio = ref(0);
let dragFromKnob = false;
let dragStartX = 0;
let dragStartLeft = 0;
/** 拖拽松手后浏览器还会补一个 click，必须吞掉避免二次取反 */
let swallowClick = false;

const shownOn = computed(() => (dragging.value ? dragRatio.value >= 0.5 : visual.value));

/** 拖动中把圆钮（连同内部进度弧）钉在指针位置；静态时由 is-on 类给 0/20px */
const knobStyle = computed<Record<string, string> | undefined>(() =>
  dragging.value ? { '--knob-x': `${dragRatio.value * KNOB_TRAVEL}px` } : undefined,
);

/** 提交目标态：即时档立刻改值；异步档先走视觉，完成后落值或回弹 */
function commit(target: boolean): void {
  if (props.disabled || loading.value) return;
  if (!props.asyncMs) {
    visual.value = target;
    emit('update:modelValue', target);
    return;
  }
  loading.value = true;
  visual.value = target;
  window.setTimeout(() => {
    loading.value = false;
    if (props.fail) {
      visual.value = props.modelValue;
      error.value = true;
      window.setTimeout(() => {
        error.value = false;
      }, SWITCH_ERROR_RESET);
      toast(t('component.switch.fail'), 'err');
    } else {
      emit('update:modelValue', target);
      toast(target ? t('component.switch.on') : t('component.switch.off'), 'ok');
    }
  }, props.asyncMs);
}

function onClick(event: MouseEvent): void {
  if (props.disabled) return;
  if (swallowClick) {
    swallowClick = false;
    /* 键盘触发的 click（detail 0）不是拖拽的尾音，照常处理 */
    if (event.detail !== 0) {
      event.preventDefault();
      return;
    }
  }
  /* 异步进行中锁住点击，也拦住原生勾选 */
  if (loading.value) {
    event.preventDefault();
    return;
  }
  /* 不拦原生勾选：原生先翻到目标态，visual/modelValue 随后同拍，
     若 preventDefault 反而会在激活收尾时把 checked 回退成旧值（与显示脱节） */
  commit(!props.modelValue);
}

function onPointerDown(event: PointerEvent): void {
  if (props.disabled || loading.value || event.button !== 0) return;
  swallowClick = false;
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const x = event.clientX - rect.left;
  /* 只有按在圆钮上才进入拖拽候选；按轨道仍保持普通点击 */
  const knobLeft = KNOB_INSET + (visual.value ? KNOB_TRAVEL : 0);
  if (x < knobLeft - 2 || x > knobLeft + KNOB_SIZE + 2) return;
  dragFromKnob = true;
  dragStartX = event.clientX;
  dragStartLeft = knobLeft;
}

function onPointerMove(event: PointerEvent): void {
  if (!dragFromKnob) return;
  const dx = event.clientX - dragStartX;
  if (!dragging.value) {
    if (Math.abs(dx) < DRAG_THRESHOLD) return;
    dragging.value = true;
    /* 鼠标拖出开关范围仍要跟手 */
    try {
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      /* 指针已结束：忽略，等 pointerup 收尾 */
    }
  }
  event.preventDefault();
  const left = Math.min(KNOB_INSET + KNOB_TRAVEL, Math.max(KNOB_INSET, dragStartLeft + dx));
  dragRatio.value = (left - KNOB_INSET) / KNOB_TRAVEL;
}

function onPointerUp(event: PointerEvent): void {
  if (!dragFromKnob) return;
  dragFromKnob = false;
  if (!dragging.value) return;
  dragging.value = false;
  swallowClick = true;
  const el = event.currentTarget as HTMLElement;
  if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
  /* 越过轨道中点 = 目标侧；回原侧松手不提交，视觉回弹 */
  const target = dragRatio.value >= 0.5;
  if (target !== props.modelValue) commit(target);
}

/** 指针被系统收走（如触摸转为页面滚动）按取消处理：回弹且不提交 */
function onPointerCancel(): void {
  if (!dragFromKnob) return;
  dragFromKnob = false;
  if (dragging.value) {
    dragging.value = false;
    swallowClick = true;
  }
}

/** 拖拽中丢失捕获（窗口失焦等）：按取消回弹，避免圆钮卡在半途 */
function onLostPointerCapture(): void {
  if (!dragging.value) return;
  dragging.value = false;
  dragFromKnob = false;
  swallowClick = true;
}
</script>

<template>
  <label
    class="switch"
    :class="{ 'is-on': shownOn, 'is-loading': loading, 'is-error': error, 'is-dragging': dragging }"
    :style="knobStyle"
  >
    <input
      type="checkbox"
      :checked="visual"
      :disabled="disabled"
      :aria-busy="loading || undefined"
      @click="onClick"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @lostpointercapture="onLostPointerCapture"
    />
    <i aria-hidden="true"></i>
    <span class="spinner" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <circle
          cx="12" cy="12" r="9" pathLength="100"
          fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"
        />
      </svg>
    </span>
  </label>
</template>
