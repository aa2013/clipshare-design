<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useOverlayStack } from '../../composables/useOverlayStack';

/* 文本选择菜单：宿主容器内选中文字松开后，在选区上方浮出毛玻璃菜单（移动端
   text selection menu 的网页对应物）。选区高亮交给 ::selection（brand-soft）；
   选择手柄与放大镜属于原生选区 UI，网页无法自绘，只在 Flutter 侧实现。
   定位用 fixed 吃选区的视口坐标（与 CContextMenu 同策略），边界按宿主就近的
   .window 可视矩形夹取，上方放不下翻到下方。 */

export interface SelectionAction {
  icon?: string;
  label?: string;
  /** i18n key：渲染时经 t() 翻译，语言切换即时生效 */
  labelKey?: string;
  danger?: boolean;
  onClick?: () => void;
}

defineProps<{ actions: ReadonlyArray<SelectionAction> }>();

/** 菜单与选区的间隙 */
const GAP = 8;
/** 距窗口边缘的最小留白（与 CContextMenu 同值） */
const EDGE = 4;
/** 选区停稳多久后由 selectionchange 兜底弹出（触屏长按/双击选词没有可靠的 pointerup） */
const SETTLE_MS = 400;

const { t } = useI18n();
const { push, remove } = useOverlayStack();

const hostEl = ref<HTMLElement | null>(null);
const menuEl = ref<HTMLElement | null>(null);
const open = ref(false);
const pos = ref({ x: 0, y: 0 });
/** 下方翻转态：变换原点与入场方向随之镜像 */
const below = ref(false);

let pointerDown = false;
/** 按下起点是否在宿主内：只有「在宿主里做的选择手势」松开才弹菜单，
    避免在别的控件上点击松手把已关的菜单又顶出来 */
let downInHost = false;
let settleTimer = 0;
/** 弹出时记录的选区矩形：selectionchange 用它识别「选区真的变了」，
    否则同一次选择的后续事件会先关再重开，肉眼可见地闪烁 */
let shownRect: DOMRect | null = null;

function labelOf(action: SelectionAction): string {
  return action.labelKey ? t(action.labelKey) : (action.label ?? '');
}

/** 当前选区非空且起点落在宿主内时返回它 */
function selectionInHost(): Range | null {
  const host = hostEl.value;
  if (!host) return null;
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const start = range.startContainer;
  if (start !== host && !host.contains(start)) return null;
  return range;
}

function sameRect(range: Range): boolean {
  const rect = range.getBoundingClientRect();
  return (
    shownRect !== null &&
    Math.abs(rect.left - shownRect.left) <= 1 &&
    Math.abs(rect.top - shownRect.top) <= 1 &&
    Math.abs(rect.width - shownRect.width) <= 1 &&
    Math.abs(rect.height - shownRect.height) <= 1
  );
}

async function place(range: Range): Promise<void> {
  await nextTick();
  const menu = menuEl.value;
  if (!menu) return;
  const rect = range.getBoundingClientRect();
  const w = menu.offsetWidth;
  const h = menu.offsetHeight;
  /* 边界优先取宿主就近 .window 的可视矩形：模拟的是客户端窗口，弹层不能越出窗体；
     窗体被舞台滚动裁掉的部分不可交互，夹到可见部分；无窗体时退回视口 */
  const win = hostEl.value?.closest<HTMLElement>('.window');
  const b = win?.getBoundingClientRect();
  const left = b?.left ?? 0;
  const top = b?.top ?? 0;
  const right = Math.min(b?.right ?? window.innerWidth, window.innerWidth);
  const bottom = Math.min(b?.bottom ?? window.innerHeight, window.innerHeight);

  let x = rect.left + rect.width / 2 - w / 2;
  x = Math.min(Math.max(x, left + EDGE), Math.max(right - w - EDGE, left + EDGE));

  const aboveY = rect.top - GAP - h;
  const belowY = rect.bottom + GAP;
  let y = aboveY;
  if (aboveY < top + EDGE && belowY + h <= bottom - EDGE) {
    y = belowY;
    below.value = true;
  } else {
    below.value = false;
    y = Math.min(Math.max(aboveY, top + EDGE), Math.max(bottom - h - EDGE, top + EDGE));
  }
  pos.value = { x, y };
}

/** 弹出；已弹出时只重新定位（选区被程序扩选等场景） */
function show(range: Range): void {
  shownRect = range.getBoundingClientRect();
  if (open.value) {
    void place(range);
    return;
  }
  below.value = false;
  open.value = true;
  push(close);
  void place(range);
}

function close(): void {
  if (!open.value) return;
  open.value = false;
  shownRect = null;
  remove(close);
}

/** 菜单项：先关再执行，与 CContextMenu 一致 */
function run(action: SelectionAction): void {
  close();
  action.onClick?.();
}

function onPointerDown(event: PointerEvent): void {
  pointerDown = true;
  /* 菜单是宿主的 DOM 子元素，必须剔除：菜单上按下的指针不是选择手势，
     否则随后的 pointerup 会把刚关掉的菜单又顶回来 */
  downInHost =
    !!hostEl.value?.contains(event.target as Node) && !menuEl.value?.contains(event.target as Node);
  if (open.value && !menuEl.value?.contains(event.target as Node)) close();
}

/** 选区还在而浮层会脱位：滚动即关闭；之后的 selectionchange 不再触发，菜单不会自己回来 */
function onPageScroll(): void {
  close();
}

/** 指针松开：宿主内的选择手势就此定形，立即弹出 */
function onPointerUp(): void {
  pointerDown = false;
  if (!downInHost) return;
  const range = selectionInHost();
  if (range) show(range);
  else close();
}

/* 触屏长按选择时浏览器会接管手势并派发 pointercancel，pointerUp 不再来 */
function onPointerCancel(): void {
  pointerDown = false;
}

function onSelectionChange(): void {
  if (open.value) {
    const range = selectionInHost();
    if (!range || !sameRect(range)) close();
  }
  /* 拖动中反复触发，只在选区停稳且指针已松开时兜底弹出 */
  window.clearTimeout(settleTimer);
  settleTimer = window.setTimeout(() => {
    if (pointerDown) return;
    const range = selectionInHost();
    if (range) show(range);
  }, SETTLE_MS);
}

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('pointerup', onPointerUp, true);
  document.addEventListener('pointercancel', onPointerCancel, true);
  document.addEventListener('selectionchange', onSelectionChange);
  document.addEventListener('scroll', onPageScroll, true);
});

onBeforeUnmount(() => {
  window.clearTimeout(settleTimer);
  document.removeEventListener('pointerdown', onPointerDown, true);
  document.removeEventListener('pointerup', onPointerUp, true);
  document.removeEventListener('pointercancel', onPointerCancel, true);
  document.removeEventListener('selectionchange', onSelectionChange);
  document.removeEventListener('scroll', onPageScroll, true);
  close();
});
</script>

<template>
  <div ref="hostEl" class="cselmenu-host">
    <slot />
    <Transition name="csel-pop">
      <div
        v-if="open"
        ref="menuEl"
        class="menu cselmenu"
        :class="{ 'is-below': below }"
        role="menu"
        :style="{ left: pos.x + 'px', top: pos.y + 'px' }"
        @pointerdown.prevent
      >
        <div
          v-for="(action, index) in actions"
          :key="index"
          class="menu-item"
          :class="{ danger: action.danger }"
          role="menuitem"
          tabindex="0"
          @click="run(action)"
          @keydown.enter="run(action)"
        >
          <svg v-if="action.icon" class="icon" aria-hidden="true"><use :href="`#i-${action.icon}`" /></svg>
          <span>{{ labelOf(action) }}</span>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* fixed 定位直接吃选区视口坐标；z 抬到常规 dropdown 之上（与 CContextMenu 同级） */
.cselmenu {
  position: fixed;
  z-index: calc(var(--z-dropdown) + 5);
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 2px;
  min-width: 0;
  white-space: nowrap;
  transform-origin: center bottom;
}
.cselmenu.is-below {
  transform-origin: center top;
}

.csel-pop-enter-active {
  transition: opacity var(--dur-trans) var(--ease), transform var(--dur-trans) var(--ease);
}
.csel-pop-leave-active {
  transition: opacity var(--dur-micro) var(--ease), transform var(--dur-micro) var(--ease);
}
.csel-pop-enter-from,
.csel-pop-leave-to {
  opacity: 0;
  transform: translateY(4px) scale(0.96);
}
/* 翻到下方时从选区方向入场，方向感与位置一致 */
.cselmenu.is-below.csel-pop-enter-from,
.cselmenu.is-below.csel-pop-leave-to {
  transform: translateY(-4px) scale(0.96);
}
</style>
