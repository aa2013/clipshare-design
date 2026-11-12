<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useOverlayStack } from '../../composables/useOverlayStack';

/* 单选下拉选择：轻量文本式触发器（透明底，hover 才出灰底）+ 毛玻璃选项面板。
   面板复用全站 .menu / .menu-item（右键菜单同款材质），只补定位、宽度与高亮。
   所有关闭路径（选项、外部点击、Esc、Tab、滚动、卸载）收敛到唯一出口 close()，
   浮层栈出栈与实例登记也只在 close() 里收尾。
   大屏小屏共用同一形态：面板相对触发器定位，并按所处窗口边缘翻转、夹取。 */

export type SelectValue = string | number;

export interface SelectOption {
  value: SelectValue;
  label: string;
  /** 前置 Material 图标名（雪碧图去掉 i- 前缀），如 'image' / 'folder' */
  icon?: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    modelValue: SelectValue | null;
    options: ReadonlyArray<SelectOption>;
    /** 无值时的触发器提示文本 */
    placeholder?: string;
    disabled?: boolean;
    /** 面板 Teleport 到 body：用于顶栏等带 backdrop-filter 的容器，避免其形成 backdrop root 吃掉面板模糊 */
    teleport?: boolean;
  }>(),
  { modelValue: null, placeholder: '', disabled: false, teleport: false },
);

const emit = defineEmits<{ 'update:modelValue': [value: SelectValue] }>();

defineSlots<{ trigger?: (props: { label: string; open: boolean }) => unknown }>();

/** 面板与触发器的垂直间隙 */
const POP_GAP = 4;
/** 面板距定位容器边缘的最小留白（与右键菜单翻转避让同值） */
const EDGE = 4;
/** 下方可用高度不足该值时优先向上翻转 */
const MIN_POP_HEIGHT = 120;
/** 面板最大高度，超出后内部滚动 */
const POP_MAX_HEIGHT = 280;
/** 面板最小宽度（用户定档 120px）；触发器更宽时以触发器为准 */
const POP_MIN_WIDTH = 120;
/** 内衬兜底值：元素尚未渲染时按 .menu / .menu-item 的样式声明取值，渲染后一律实测 */
const POP_CHROME_X = 12;
const OPT_ITEM_PADDING_X = 16;
/** 选项图标与文字之间的间距：.menu-item 的 12px 列间距 */
const OPT_GAP = 12;
/** 选中勾选标占用：12px 列间距 + 16px 图标，二者都在文字之外，需整列计入面板宽 */
const OPT_CHECK_SLOT = OPT_GAP + 16;
/** 勾选标距面板右缘的呼吸留白，避免图标贴边 */
const OPT_CHECK_INSET = 4;

const { t } = useI18n();
const { push, remove } = useOverlayStack();

const rootEl = ref<HTMLElement | null>(null);
const triggerEl = ref<HTMLButtonElement | null>(null);
const popEl = ref<HTMLElement | null>(null);

const open = ref(false);
/** 键盘当前高亮项下标；-1 表示无高亮（鼠标展开时初始无高亮） */
const active = ref(-1);
const popStyle = ref<Record<string, string>>({});

/** 每次挂载生成唯一 id，用于 aria-controls 关联，避免同页多实例冲突 */
const instanceId = `cselect-${Math.random().toString(36).slice(2)}`;

/* 实例互斥登记：同一时刻只允许一个面板展开，后展开者先关掉前一个。
   登记的是各实例的关闭函数，键为实例唯一 id，不按组件名或 DOM 顺序推断归属。 */
const openClosers = new Map<string, () => void>();

const selectedOption = computed(
  () => props.options.find((option) => option.value === props.modelValue) ?? null,
);

const triggerLabel = computed(() => selectedOption.value?.label ?? props.placeholder);

const popId = computed(() => `${instanceId}-pop`);

function isPickable(option: SelectOption | undefined): boolean {
  return !!option && !option.disabled;
}

/**
 * 从 from 出发按 step 方向找最近的可选项；越界用取模归一，形成闭环。
 * @param from 起始下标（-1 表示尚未高亮）
 * @param step +1 向下 / -1 向上
 */
function stepTo(from: number, step: number): number {
  const total = props.options.length;
  if (!total) return -1;
  const start = from < 0 ? (step > 0 ? -1 : 0) : from;
  for (let offset = 1; offset <= total; offset++) {
    const candidate = (((start + step * offset) % total) + total) % total;
    if (isPickable(props.options[candidate])) return candidate;
  }
  return -1;
}

function firstPickable(): number {
  return stepTo(-1, 1);
}

function lastPickable(): number {
  return stepTo(props.options.length, -1);
}

/** 打开面板时的初始高亮：优先当前选中项，否则首项 */
function initialActive(): number {
  const index = props.options.findIndex((option) => option.value === props.modelValue);
  return isPickable(props.options[index]) ? index : firstPickable();
}

/**
 * 面板宽度 = max(最小宽 120px, 触发器宽度, 最长选项文字宽度 + 面板内衬 + 勾选标占用)。
 *
 * 内衬从真实元素量取，不靠常量估算：外层 .menu 的左右内边距 + 选项行 .menu-item 的左右内边距。
 * 两层内边距都要算进去，少算任一层勾选标就会压到面板边缘，看起来「宽度不够」。
 * 文字宽度只量文字节点本身（不含任何图标）；勾选标是文字之外的额外占用，
 * 按当前是否有选中项补一列。
 * clamp 为 true 时再夹取到右缘（window 内绝对定位的面板只能向右伸展）；
 * teleport 面板传 false 取期望宽度，由调用方平移 left 让面板整体留在视口内，
 * 否则窄屏下面板会被压到几十像素宽，选项挤压变形。
 */
function popWidth(triggerRect: DOMRect, right: number, left: number, clamp = true): number {
  const pop = popEl.value;
  const firstItem = pop?.querySelector<HTMLElement>('.cselect-opt');
  const paddingX = (pop ? horizontalPadding(pop) : POP_CHROME_X) + (firstItem ? horizontalPadding(firstItem) : OPT_ITEM_PADDING_X);
  const labelWidth = pop
    ? Math.max(0, ...Array.from(pop.querySelectorAll<HTMLElement>('.cselect-opt-label')).map((el) => el.scrollWidth))
    : 0;
  const hasCheck = props.modelValue != null && props.options.some((option) => option.value === props.modelValue);
  const contentWidth = labelWidth + paddingX + (hasCheck ? OPT_CHECK_SLOT + OPT_CHECK_INSET : 0);
  const width = Math.max(contentWidth, triggerRect.width, POP_MIN_WIDTH);
  if (!clamp) return width;
  const availableRight = right - EDGE - Math.max(triggerRect.left, left + EDGE);
  return Math.min(width, availableRight);
}

/** 元素左右内边距之和（px） */
function horizontalPadding(el: HTMLElement): number {
  const style = getComputedStyle(el);
  return Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
}

/**
 * 量测触发器在定位容器内的位置，决定面板向下/向上翻转与水平夹取。
 * 定位容器取最近的 .window（真实页面与演示窗），没有时退回视口。
 * 面板高度受 max-height 约束，量到的 scrollHeight 才是真实需要的高度。
 */
async function placePop(): Promise<void> {
  await nextTick();
  const trigger = triggerEl.value;
  const pop = popEl.value;
  if (!trigger || !pop) return;

  const triggerRect = trigger.getBoundingClientRect();

  /* Teleport 到 body 时用视口坐标：面板已不在 .window / 顶栏的层叠上下文里。
     宽度取期望值不夹取，靠 left 平移保证面板整体落在视口内 */
  if (props.teleport) {
    const width = popWidth(triggerRect, window.innerWidth, 0, false);
    const height = Math.min(pop.scrollHeight, POP_MAX_HEIGHT);
    const spaceBelow = window.innerHeight - triggerRect.bottom - EDGE;
    const spaceAbove = triggerRect.top - EDGE;
    const flip = spaceBelow < Math.min(height, MIN_POP_HEIGHT) && spaceAbove > spaceBelow;
    const left = Math.min(
      Math.max(triggerRect.left, EDGE),
      Math.max(window.innerWidth - width - EDGE, EDGE),
    );
    popStyle.value = {
      position: 'fixed',
      width: `${Math.round(width)}px`,
      minWidth: '',
      maxWidth: '',
      left: `${Math.round(left)}px`,
      top: flip ? '' : `${Math.round(triggerRect.bottom + POP_GAP)}px`,
      bottom: flip ? `${Math.round(window.innerHeight - triggerRect.top + POP_GAP)}px` : '',
    };
    await nextTick();
    scrollActiveIntoView();
    return;
  }

  const host = trigger.closest<HTMLElement>('.window');
  const bounds = host?.getBoundingClientRect() ?? null;
  const top = bounds?.top ?? 0;
  const left = bounds?.left ?? 0;
  const right = bounds?.right ?? window.innerWidth;
  const bottom = bounds?.bottom ?? window.innerHeight;

  const width = popWidth(triggerRect, right, left);

  const height = Math.min(pop.scrollHeight, POP_MAX_HEIGHT);
  const spaceBelow = bottom - triggerRect.bottom - EDGE;
  const spaceAbove = triggerRect.top - top - EDGE;
  const flip = spaceBelow < Math.min(height, MIN_POP_HEIGHT) && spaceAbove > spaceBelow;

  const maxLeft = right - EDGE - triggerRect.left - width;
  const leftOffset = Math.max(left + EDGE - triggerRect.left, Math.min(0, maxLeft));

  const style: Record<string, string> = {
    width: `${Math.round(width)}px`,
    minWidth: '',
    maxWidth: '',
    left: `${Math.round(leftOffset)}px`,
  };
  if (flip) {
    style.top = '';
    style.bottom = `${Math.round(triggerRect.height + POP_GAP)}px`;
  } else {
    style.bottom = '';
    style.top = `${Math.round(triggerRect.height + POP_GAP)}px`;
  }
  popStyle.value = style;

  await nextTick();
  scrollActiveIntoView();
}

/** 高亮项滚入可视区；block:nearest 不打断面板外的页面滚动 */
function scrollActiveIntoView(): void {
  if (!open.value || active.value < 0) return;
  const item = popEl.value?.querySelectorAll<HTMLElement>('[role="option"]')[active.value];
  item?.scrollIntoView({ block: 'nearest' });
}

/**
 * 展开面板：先关掉其他已展开实例，再登记并压入浮层栈。
 * @param source 键盘展开时预置高亮，鼠标展开时不高亮（跟随指针 hover）
 */
function openPanel(source: 'pointer' | 'keyboard'): void {
  if (props.disabled || open.value) return;
  openClosers.forEach((closeOther, key) => {
    if (key !== instanceId) closeOther();
  });
  active.value = source === 'keyboard' ? initialActive() : -1;
  open.value = true;
  openClosers.set(instanceId, () => close(true));
  push(close);
  void placePop();
}

/**
 * 关闭面板的唯一出口：面板、浮层栈、实例登记、scroll 监听一并收尾。
 * 幂等：未展开时调用无副作用，卸载兜底与用户操作共用。
 * @param restoreFocus 是否把焦点还给触发器；键盘路径与浮层栈（Esc）需要，鼠标点击默认 false
 */
function close(restoreFocus = false): void {
  if (!open.value) return;
  open.value = false;
  active.value = -1;
  remove(close);
  document.removeEventListener('scroll', onPageScroll, true);
  openClosers.delete(instanceId);
  if (restoreFocus) triggerEl.value?.focus({ preventScroll: true });
}

/**
 * 提交选项：单选语义下点选即收起；是否真正改值由父级 v-model 决定。
 * @param option 被点选的选项
 */
function pick(option: SelectOption): void {
  if (option.disabled) return;
  const viaKeyboard = active.value >= 0 && option === props.options[active.value];
  emit('update:modelValue', option.value);
  close(viaKeyboard);
}

function onTriggerClick(): void {
  if (open.value) close();
  else openPanel('pointer');
}

/** 触发器键盘：方向键/回车/空格展开并预置高亮，阻止默认避免页面滚动 */
function onTriggerKeydown(event: KeyboardEvent): void {
  if (props.disabled) return;
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp':
    case 'Enter':
    case ' ':
      event.preventDefault();
      if (!open.value) openPanel('keyboard');
      return;
    case 'Escape':
      if (open.value) {
        event.preventDefault();
        close(true);
      }
      return;
    default:
  }
}

/**
 * 展开后的键盘导航：方向键闭环移动并跳过禁用项、Home/End 跳首尾、
 * 回车/空格提交、Esc 收起并归还焦点、Tab 收起后放行默认焦点流转。
 * 焦点始终停在触发器上，面板只做展示，因此导航只在触发器 keydown 里处理。
 */
function onOpenKeydown(event: KeyboardEvent): void {
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      active.value = active.value < 0 ? firstPickable() : stepTo(active.value, 1);
      scrollActiveIntoView();
      return;
    case 'ArrowUp':
      event.preventDefault();
      active.value = active.value < 0 ? lastPickable() : stepTo(active.value, -1);
      scrollActiveIntoView();
      return;
    case 'Home':
      event.preventDefault();
      active.value = firstPickable();
      scrollActiveIntoView();
      return;
    case 'End':
      event.preventDefault();
      active.value = lastPickable();
      scrollActiveIntoView();
      return;
    case 'Enter':
    case ' ': {
      const option = props.options[active.value];
      if (!option) return;
      event.preventDefault();
      pick(option);
      return;
    }
    case 'Escape':
      event.preventDefault();
      close(true);
      return;
    case 'Tab':
      close();
      return;
    default:
  }
}

/** 展开态的键盘输入走导航，收起态走展开入口 */
function onTriggerKeydownAll(event: KeyboardEvent): void {
  if (open.value) onOpenKeydown(event);
  else onTriggerKeydown(event);
}

/**
 * 外部按下即收起：面板内点击由选项自身处理，触发器由 click 切换。
 * 触发器与面板同在一个定位容器内，命中 rootEl 的部分交给各自处理器。
 */
function onDocumentPointerDown(event: PointerEvent): void {
  if (!open.value) return;
  const target = event.target as Element | null;
  if (!target || rootEl.value?.contains(target) || popEl.value?.contains(target)) return;
  close();
}

/** 面板展开期间任一滚动容器滚动都收起，避免浮层与触发器脱位 */
function onPageScroll(): void {
  close();
}

function onItemEnter(index: number): void {
  active.value = index;
}

/* 展开期间挂 document 级监听；收起时的摘除统一在 close() 内完成 */
watch(open, (value) => {
  if (value) {
    document.addEventListener('pointerdown', onDocumentPointerDown, true);
    document.addEventListener('scroll', onPageScroll, true);
  } else {
    document.removeEventListener('pointerdown', onDocumentPointerDown, true);
  }
});

/* 选项内容在展开态变化（语言切换、数据刷新）时重新量测，避免面板尺寸停在旧值 */
watch(
  () => props.options.map((option) => option.label).join('\u0000'),
  () => {
    if (open.value) void placePop();
  },
);

onBeforeUnmount(() => {
  close();
});
</script>

<template>
  <div ref="rootEl" class="cselect">
    <button
      ref="triggerEl"
      class="btn cselect-trigger"
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="open ? popId : undefined"
      :disabled="disabled"
      @click="onTriggerClick"
      @keydown="onTriggerKeydownAll"
    >
      <slot name="trigger" :label="triggerLabel" :open="open">
        <span class="cselect-value" :class="{ 'is-placeholder': !selectedOption }">{{ triggerLabel }}</span>
      </slot>
      <svg class="icon icon-sm cselect-arrow" :class="{ 'is-open': open }" aria-hidden="true">
        <use href="#i-keyboard_arrow_down" />
      </svg>
    </button>

    <Teleport to="body" :disabled="!teleport">
      <Transition name="cselect-pop">
        <div
          v-if="open"
          :id="popId"
          ref="popEl"
          class="menu cselect-pop"
          :class="{ 'is-empty': !options.length }"
          role="listbox"
          :style="popStyle"
        >
          <div v-if="!options.length" class="cselect-empty">{{ t('component.select.noOptions') }}</div>
          <template v-else>
            <div
              v-for="(option, index) in options"
              :key="option.value"
              class="menu-item cselect-opt"
              :class="{ 'is-active': index === active, 'is-on': option.value === modelValue, 'is-disabled': option.disabled }"
              role="option"
              :aria-selected="option.value === modelValue"
              :aria-disabled="option.disabled"
              @click="pick(option)"
              @pointerenter="onItemEnter(index)"
            >
              <svg v-if="option.icon" class="icon" aria-hidden="true"><use :href="`#i-${option.icon}`" /></svg>
              <span class="cselect-opt-label">{{ option.label }}</span>
              <svg v-if="option.value === modelValue" class="icon icon-sm cselect-check" aria-hidden="true">
                <use href="#i-check" />
              </svg>
            </div>
          </template>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
