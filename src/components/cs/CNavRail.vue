<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

/* 导航 Rail（对齐 App MyNavigationRail：WinUI 式左侧胶囊指示条）。
   逐帧对齐 Flutter 时序：拉伸=AnimatedContainer 180ms 线性（50ms 后被打断），
   移动=AnimatedPositioned 180ms Curves.easeInOut(0.42,0,1,1)；
   向下：先拉伸(50ms linear)→移动+收缩(180ms)；向上：移动+拉伸(180ms)→收缩(180ms)。 */
export interface RailItem {
  icon: string;
  label: string;
}

const props = defineProps<{
  items: ReadonlyArray<RailItem>;
  modelValue: number;
  extended?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: number];
  'update:extended': [value: boolean];
}>();

const BAR_H = 20;
const ITEM_GAP = 2;
/* Curves.easeInOut 精确同值（末段不减速，避免与高度线性收缩叠加出顿挫） */
const EASE_INOUT_FL = 'cubic-bezier(0.42, 0, 1, 1)';
const STRETCH_HOLD = 50;
const PILL_ANIM = 180;

const railEl = ref<HTMLElement | null>(null);
const pillEl = ref<HTMLElement | null>(null);
let pendingTimer = 0;

function pillTopFor(index: number): number {
  const rail = railEl.value;
  if (!rail) return 0;
  const items = rail.querySelectorAll<HTMLElement>('.rail-item');
  let top = 0;
  for (let i = 0; i < items.length; i++) {
    const h = items[i].getBoundingClientRect().height;
    if (i < index) top += h + ITEM_GAP * 2;
    if (i === index) {
      top += (h - BAR_H) / 2 + ITEM_GAP;
      break;
    }
  }
  return top;
}

function movePill(index: number): void {
  const rail = railEl.value;
  const pill = pillEl.value;
  if (!rail || !pill) return;
  const items = rail.querySelectorAll<HTMLElement>('.rail-item');
  if (!items[index]) return;
  window.clearTimeout(pendingTimer);
  const newTop = items[0].offsetTop + pillTopFor(index);
  const oldTop = Number.parseFloat(pill.style.top) || newTop;
  if (newTop === oldTop) return;
  const stretch = newTop > oldTop ? newTop - oldTop + BAR_H : oldTop - newTop + BAR_H;
  if (newTop > oldTop) {
    /* 向下：拉伸(50ms 线性，未走完即被打断) → 移动+收缩(180ms) */
    pill.style.transition = 'height 180ms linear';
    pill.style.height = `${stretch}px`;
    pendingTimer = window.setTimeout(() => {
      pill.style.transition = `top ${PILL_ANIM}ms ${EASE_INOUT_FL}, height ${PILL_ANIM}ms linear`;
      pill.style.top = `${newTop}px`;
      pill.style.height = `${BAR_H}px`;
    }, STRETCH_HOLD);
  } else {
    /* 向上：移动+拉伸(180ms 同步开始) → 50ms 后收缩(180ms 线性) */
    pill.style.transition = `top ${PILL_ANIM}ms ${EASE_INOUT_FL}, height ${PILL_ANIM}ms linear`;
    pill.style.top = `${newTop}px`;
    pill.style.height = `${stretch}px`;
    pendingTimer = window.setTimeout(() => {
      pill.style.transition = 'height 180ms linear';
      pill.style.height = `${BAR_H}px`;
    }, STRETCH_HOLD);
  }
}

/** 瞬时落位（挂载/尺寸变化时），不出动画 */
function syncPill(): void {
  const rail = railEl.value;
  const pill = pillEl.value;
  if (!rail || !pill) return;
  const items = rail.querySelectorAll<HTMLElement>('.rail-item');
  let index = Array.prototype.indexOf.call(items, rail.querySelector('.rail-item.is-on'));
  if (index < 0) index = 0;
  pill.style.transition = 'none';
  pill.style.top = `${items[0].offsetTop + pillTopFor(index)}px`;
  pill.style.height = `${BAR_H}px`;
  void pill.offsetWidth; /* 强制回流，避免 nextTick 过渡把落位动画化 */
  pill.style.transition = '';
}

function select(index: number): void {
  if (index === props.modelValue) return;
  emit('update:modelValue', index);
  movePill(index);
}

onMounted(() => {
  syncPill();
  document.fonts?.ready.then(syncPill);
  window.addEventListener('resize', syncPill);
});

onBeforeUnmount(() => {
  window.clearTimeout(pendingTimer);
  window.removeEventListener('resize', syncPill);
});

defineExpose({ syncPill });
</script>

<template>
  <nav ref="railEl" class="rail" :class="{ 'is-extended': extended }">
    <!-- 顶部前置位（如展开/收敛按钮），不参与胶囊几何计算 -->
    <slot name="prepend"></slot>
    <button
      v-for="(item, index) in items"
      :key="item.icon"
      class="rail-item"
      :class="{ 'is-on': index === modelValue }"
      type="button"
      :title="item.label"
      @click="select(index)"
    >
      <svg class="icon" aria-hidden="true"><use :href="`#i-${item.icon}`" /></svg>
      <span>{{ item.label }}</span>
    </button>
    <i ref="pillEl" class="rail-pill" aria-hidden="true"></i>
  </nav>
</template>
