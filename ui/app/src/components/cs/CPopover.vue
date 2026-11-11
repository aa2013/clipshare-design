<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useOverlayStack } from '../../composables/useOverlayStack';

/* 轻量 Popover：点击触发器展开，面板相对触发器定位并按窗口边缘翻转/夹取。
   与 CSelect 的定位逻辑同源，但内容是任意插槽而非选项列表，也不带键盘导航——
   底栏状态条这类只读信息不需要列表语义。
   关闭路径（外部点击、Esc、滚动、卸载）收敛到唯一出口 close()。 */

const props = withDefaults(
  defineProps<{
    /** 面板与触发器的垂直间隙 */
    gap?: number;
    /** 面板对齐方式：起点 / 终点（贴右缘时用 end） */
    align?: 'start' | 'end';
    /** 触发器附加类：调用方自定义外框形态（如底栏的 tag 框） */
    triggerClass?: string;
    /** 触发器无障碍标签；只放图标时必填 */
    triggerLabel?: string;
    /** 面板附加类：调用方自定义面板底色 */
    panelClass?: string;
  }>(),
  { gap: 6, align: 'start', triggerClass: '', triggerLabel: '', panelClass: '' },
);

/** 面板距定位容器边缘的最小留白 */
const EDGE = 8;
/** 下方可用高度不足该值时优先向上翻转 */
const MIN_POP_HEIGHT = 120;

const { push, remove } = useOverlayStack();

const rootEl = ref<HTMLElement | null>(null);
const triggerEl = ref<HTMLElement | null>(null);
const popEl = ref<HTMLElement | null>(null);

const open = ref(false);
const popStyle = ref<Record<string, string>>({});

/** 触发器宽度是否撑满（由调用方决定是否铺满底栏命中区） */
const expanded = computed(() => open.value);

/**
 * 量测触发器在定位容器内的位置，决定面板向下/向上翻转与水平夹取。
 * 定位容器取最近的 .window（真实页面与演示窗），没有时退回视口。
 */
async function placePop(): Promise<void> {
  await nextTick();
  const trigger = triggerEl.value;
  const pop = popEl.value;
  if (!trigger || !pop) return;

  const host = trigger.closest<HTMLElement>('.window');
  const bounds = host?.getBoundingClientRect() ?? null;
  const triggerRect = trigger.getBoundingClientRect();
  const top = bounds?.top ?? 0;
  const left = bounds?.left ?? 0;
  const right = bounds?.right ?? window.innerWidth;
  const bottom = bounds?.bottom ?? window.innerHeight;

  const width = Math.min(pop.offsetWidth, right - left - EDGE * 2);
  const height = Math.min(pop.scrollHeight, 320);
  const spaceBelow = bottom - triggerRect.bottom - EDGE;
  const spaceAbove = triggerRect.top - top - EDGE;
  const flip = spaceBelow < Math.min(height, MIN_POP_HEIGHT) && spaceAbove > spaceBelow;

  /* 水平：align=start 时左缘对齐触发器，align=end 时右缘对齐；
     两种都夹取到窗口内，避免贴边溢出 */
  const preferredLeft =
    props.align === 'end' ? triggerRect.right - width : triggerRect.left;
  const maxLeft = right - EDGE - width;
  const clampedLeft = Math.max(left + EDGE, Math.min(preferredLeft, maxLeft));

  const style: Record<string, string> = {
    width: `${Math.round(width)}px`,
    left: `${Math.round(clampedLeft - triggerRect.left)}px`,
  };
  if (flip) {
    style.top = '';
    style.bottom = `${Math.round(triggerRect.height + props.gap)}px`;
  } else {
    style.bottom = '';
    style.top = `${Math.round(triggerRect.height + props.gap)}px`;
  }
  popStyle.value = style;
}

function openPanel(): void {
  if (open.value) return;
  open.value = true;
  push(close);
  void placePop();
}

/** 关闭面板的唯一出口：面板、浮层栈、document 监听一并收尾 */
function close(): void {
  if (!open.value) return;
  open.value = false;
  remove(close);
  document.removeEventListener('pointerdown', onDocumentPointerDown, true);
  document.removeEventListener('scroll', onPageScroll, true);
}

function toggle(): void {
  if (open.value) close();
  else openPanel();
}

/** 外部按下即收起：面板内与触发器由自身处理 */
function onDocumentPointerDown(event: PointerEvent): void {
  if (!open.value) return;
  const target = event.target as Element | null;
  if (!target || rootEl.value?.contains(target)) return;
  close();
}

/** 面板展开期间任一滚动容器滚动都收起，避免浮层与触发器脱位 */
function onPageScroll(): void {
  close();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && open.value) {
    event.preventDefault();
    close();
    triggerEl.value?.focus({ preventScroll: true });
  }
}

watch(open, (value) => {
  if (value) {
    document.addEventListener('pointerdown', onDocumentPointerDown, true);
    document.addEventListener('scroll', onPageScroll, true);
  } else {
    document.removeEventListener('pointerdown', onDocumentPointerDown, true);
    document.removeEventListener('scroll', onPageScroll, true);
  }
});

onBeforeUnmount(close);
</script>

<template>
  <div ref="rootEl" class="pop-root">
    <button
      ref="triggerEl"
      class="pop-trigger"
      :class="[triggerClass, { 'is-open': expanded }]"
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-label="triggerLabel || undefined"
      @click="toggle"
      @keydown="onKeydown"
    >
      <slot name="trigger" :open="open" />
    </button>

    <Transition name="pop">
      <div
        v-if="open"
        ref="popEl"
        class="menu pop-panel"
        :class="panelClass"
        role="dialog"
        :style="popStyle"
      >
        <slot :close="close" />
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.pop-root {
  position: relative;
  display: inline-flex;
}
/* 触发器：无底色无边框，hover 才轻提示。
   基础声明用 :where() 归零特异性，调用方传入的 triggerClass 才能覆盖外框形态
   （scoped 样式带 [data-v] 属性，直接写 .pop-trigger 会压过外部类名） */
:where(.pop-trigger) {
  display: inline-flex;
  align-items: center;
  gap: inherit;
  padding: 0;
  border: none;
  border-radius: var(--r-sm);
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
:where(.pop-trigger:hover, .pop-trigger.is-open) {
  background: var(--state-hover);
}
.pop-panel {
  min-width: 200px;
  max-height: 320px;
  overflow-y: auto;
}
/* 进出场：轻微上浮 + 淡入，与浮层家族的缓动一致 */
.pop-enter-active,
.pop-leave-active {
  transition: opacity 160ms var(--ease), transform 160ms var(--ease);
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
</style>
