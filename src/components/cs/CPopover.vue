<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useOverlayStack } from '../../composables/useOverlayStack';

/* 轻量 Popover：点击触发器展开，面板 Teleport 到所属 .window（无窗则 body）。
   Teleport 的原因：底栏这类宿主自带 backdrop-filter，会把后代浮层的取样范围
   锁在自身内部，毛玻璃全部失效——挪到窗口层级后取样才正常。
   面板坐标相对窗口绝对定位（无窗退化为 fixed + 视口坐标），翻转/夹取与 CSelect 同源。
   关闭路径（外部点击、Esc、滚动、卸载）收敛到唯一出口 close()。 */

const props = withDefaults(
  defineProps<{
    /** 面板与触发器的垂直间隙 */
    gap?: number;
    /** 面板对齐方式：起点 / 终点（贴右缘时用 end） */
    align?: 'start' | 'end';
    /** 触发器附加类：调用方自定义外框形态 */
    triggerClass?: string;
    /** 面板附加类：调用方自定义宽度 / 内边距 */
    panelClass?: string;
    /** 触发器无障碍标签；只放图标时必填 */
    triggerLabel?: string;
    /** 触发方式：click 点击开合（默认）；hover 悬浮展开、移出后延时收起 */
    trigger?: 'click' | 'hover';
  }>(),
  { gap: 6, align: 'start', triggerClass: '', panelClass: '', triggerLabel: '', trigger: 'click' },
);

/** 面板距窗口边缘的最小留白 */
const EDGE = 8;
/** 下方可用高度不足该值时优先向上翻转 */
const MIN_POP_HEIGHT = 120;

const { push, remove } = useOverlayStack();

const rootEl = ref<HTMLElement | null>(null);
const triggerEl = ref<HTMLButtonElement | null>(null);
const popEl = ref<HTMLElement | null>(null);

const open = ref(false);
const popStyle = ref<Record<string, string>>({});
/** 面板挂载点：所属 .window；无窗页面退化为 body（fixed 定位） */
const teleportTarget = ref<Element | string | null>(null);
/** 触发器在浮层（抽屉/底部面板/弹窗）内：面板需高过遮罩层才可见 */
const inOverlay = ref(false);

function openPanel(): void {
  if (open.value) return;
  teleportTarget.value = triggerEl.value?.closest<HTMLElement>('.window') ?? 'body';
  inOverlay.value = !!triggerEl.value?.closest('.overlay');
  open.value = true;
  push(close);
  void placePop();
}

/**
 * 面板坐标：有 .window 时相对窗口绝对定位（受窗口圆角裁剪，与真实客户端一致）；
 * 无窗时 fixed + 视口坐标。水平按 align 对齐并夹取，垂直按下空间翻转。
 */
async function placePop(): Promise<void> {
  await nextTick();
  const trigger = triggerEl.value;
  const pop = popEl.value;
  if (!trigger || !pop) return;

  const triggerRect = trigger.getBoundingClientRect();
  const host = teleportTarget.value instanceof Element ? teleportTarget.value : null;
  const hostRect = host?.getBoundingClientRect() ?? null;
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  const boundsLeft = hostRect?.left ?? 0;
  const boundsWidth = hostRect?.width ?? viewW;

  const width = Math.min(pop.offsetWidth, boundsWidth - EDGE * 2);
  const height = Math.min(pop.scrollHeight, 320);
  const spaceBelow = (hostRect?.bottom ?? viewH) - triggerRect.bottom - EDGE;
  const spaceAbove = triggerRect.top - (hostRect?.top ?? 0) - EDGE;
  const flip = spaceBelow < Math.min(height, MIN_POP_HEIGHT) && spaceAbove > spaceBelow;

  /* 水平：align=start 左缘对齐触发器，align=end 右缘对齐触发器，再夹进容器 */
  let left =
    props.align === 'end' ? triggerRect.right - boundsLeft - width : triggerRect.left - boundsLeft;
  left = Math.max(EDGE, Math.min(left, boundsWidth - width - EDGE));

  const style: Record<string, string> = {
    position: host ? 'absolute' : 'fixed',
    width: `${Math.round(width)}px`,
    left: `${Math.round(left)}px`,
  };
  if (host && hostRect) {
    if (flip) {
      style.top = '';
      style.bottom = `${Math.round(hostRect.bottom - triggerRect.top + props.gap)}px`;
    } else {
      style.bottom = '';
      style.top = `${Math.round(triggerRect.bottom - hostRect.top + props.gap)}px`;
    }
  } else {
    if (flip) {
      style.top = '';
      style.bottom = `${Math.round(viewH - triggerRect.top + props.gap)}px`;
    } else {
      style.bottom = '';
      style.top = `${Math.round(triggerRect.bottom + props.gap)}px`;
    }
  }
  popStyle.value = style;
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

function onDocumentPointerDown(event: PointerEvent): void {
  if (!open.value) return;
  const target = event.target as Element | null;
  /* 触发器与面板都可能被 Teleport 走，两处都查 */
  if (!target || rootEl.value?.contains(target) || popEl.value?.contains(target)) return;
  close();
}

/** 面板展开期间页面滚动即收起，避免浮层与触发器脱位；
    面板自身滚动（长内容）不算页面滚动 */
function onPageScroll(event: Event): void {
  const target = event.target;
  if (target instanceof Node && popEl.value?.contains(target)) return;
  close();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && open.value) {
    event.preventDefault();
    close();
    triggerEl.value?.focus({ preventScroll: true });
  }
}

/* hover 触发：进入展开；离开触发器/面板后延时收起，
   从触发器移入面板的间隙不会误关（定时器被面板进入取消） */
const HOVER_CLOSE_MS = 160;
let hoverTimer: number | null = null;

function cancelHoverClose(): void {
  if (hoverTimer) {
    clearTimeout(hoverTimer);
    hoverTimer = null;
  }
}

function scheduleHoverClose(): void {
  if (props.trigger !== 'hover') return;
  cancelHoverClose();
  hoverTimer = window.setTimeout(() => {
    hoverTimer = null;
    close();
  }, HOVER_CLOSE_MS);
}

function onTriggerEnter(): void {
  if (props.trigger !== 'hover') return;
  cancelHoverClose();
  openPanel();
}

function onPanelEnter(): void {
  cancelHoverClose();
}

watch(open, (value) => {
  if (value) {
    document.addEventListener('pointerdown', onDocumentPointerDown, true);
    document.addEventListener('scroll', onPageScroll, true);
  } else {
    cancelHoverClose();
    document.removeEventListener('pointerdown', onDocumentPointerDown, true);
    document.removeEventListener('scroll', onPageScroll, true);
  }
});

onBeforeUnmount(() => {
  cancelHoverClose();
  close();
});

/* 调用方需要在打开更高层弹窗前统一收起时，可直接调 close */
defineExpose({ close });
</script>

<template>
  <div ref="rootEl" class="pop-root">
    <button
      ref="triggerEl"
      class="pop-trigger"
      :class="[triggerClass, { 'is-open': open }]"
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-label="triggerLabel || undefined"
      @click="toggle"
      @keydown="onKeydown"
      @mouseenter="onTriggerEnter"
      @mouseleave="scheduleHoverClose"
    >
      <slot name="trigger" :open="open" />
    </button>

    <Teleport :to="teleportTarget ?? 'body'" :disabled="!teleportTarget">
      <Transition name="pop">
        <div
          v-if="open"
          ref="popEl"
          class="menu pop-panel"
          :class="[panelClass, { 'pop-panel--overlay': inOverlay }]"
          role="dialog"
          :style="popStyle"
          @mouseenter="onPanelEnter"
          @mouseleave="scheduleHoverClose"
        >
          <slot :close="close" />
        </div>
      </Transition>
    </Teleport>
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
/* 面板材质沿用 .menu 的毛玻璃（--glass-bg + --glass-blur），与右键菜单同档；
   旧的 surface 52% + 14px 配方在亮色下读作实色卡片，已否（2026-11 用户评审） */
.pop-panel {
  min-width: 200px;
  max-height: 320px;
  overflow-y: auto;
}
/* 紧凑档：短菜单按内容收窄（图标 + 四字行），小屏不倒贴 200px */
.pop-panel--compact {
  width: max-content;
  min-width: 0;
  max-width: 240px;
}
/* 浮层内触发：面板 Teleport 到窗口后要盖过 --z-modal 的遮罩与面板 */
.pop-panel--overlay {
  z-index: calc(var(--z-modal) + 6);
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
