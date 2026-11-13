<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CDatePanel from './CDatePanel.vue';
import { useAnchoredPopover } from '../../composables/useAnchoredPopover';
import {
  YEAR_MAX,
  YEAR_MIN,
  addMonths,
  clampMonth,
  compareMonths,
  currentMonth,
  emptyRange,
  isComplete,
  monthOf,
  normalizeRange,
  pickRange,
  todayIso,
  type DateRangeValue,
  type MonthRef,
} from '../../composables/dateRange';

/* 日期范围字段：两个触发框共用一个双月 popover。
   打开期间点日期只进草稿，底部「确定」才写回 modelValue，
   「取消」/Esc/外部点击丢弃草稿；两端不齐全时确定无效，值保持不变。 */

const props = defineProps<{ modelValue: DateRangeValue }>();
const emit = defineEmits<{ 'update:modelValue': [value: DateRangeValue] }>();

const { t } = useI18n();

const rootEl = ref<HTMLElement | null>(null);
const popEl = ref<HTMLElement | null>(null);
const triggerStart = ref<HTMLButtonElement | null>(null);

const popId = `cdate-range-${Math.random().toString(36).slice(2)}`;

const range = computed(() => normalizeRange(props.modelValue));
const hasAny = computed(() => !!(range.value.start || range.value.end));

const today = ref(todayIso());
const leftMonth = ref<MonthRef>(currentMonth());
const rightMonth = ref<MonthRef>(currentMonth());
const leftMode = ref<'day' | 'year'>('day');
const rightMode = ref<'day' | 'year'>('day');
/** 打开期间的选择草稿：点日期只改这里，确定才写回 modelValue */
const draft = ref<DateRangeValue>(emptyRange());

/** 面板显示用区间：草稿优先 */
const panelRange = computed<DateRangeValue>(() => draft.value);

/** 左右面板允许的月份边界：始终左早右晚，窗口保持连续两格 */
const leftMin = computed<MonthRef>(() => ({ y: YEAR_MIN, m: 1 }));
const leftMax = computed<MonthRef>(() => clampMonth(addMonths(rightMonth.value, -1)));
const rightMin = computed<MonthRef>(() => clampMonth(addMonths(leftMonth.value, 1)));
const rightMax = computed<MonthRef>(() => ({ y: YEAR_MAX, m: 12 }));

/** 打开时优先聚焦当前起点，其次终点，最后今天 */
const focusIso = computed(() => draft.value.start || draft.value.end || today.value);

const { open, popStyle, toggle, close } = useAnchoredPopover({
  rootEl,
  popEl,
  onOpen: resetForOpen,
  focusTarget: () =>
    popEl.value?.querySelector<HTMLElement>(`[data-iso="${focusIso.value}"]`) ??
    popEl.value?.querySelector<HTMLElement>('.cdate-day') ??
    null,
  restoreFocus: () => triggerStart.value,
});

/** 草稿是否已有任意一端：与值无关，草稿态下也能清掉重来 */
const draftHasAny = computed(() => !!(draft.value.start || draft.value.end));

/**
 * 重置双月窗口：无选择时左=今天所在月、右=下月；有选择时左=起点月、右=终点月。
 * 两端同月时右月顺延，避免两个面板重复显示同一个月。
 * 草稿从当前值起步，取消时直接丢弃草稿即可回到打开前的值。
 */
function resetForOpen(): void {
  today.value = todayIso();
  draft.value = normalizeRange(props.modelValue);
  const current = draft.value;
  const todayMonth = monthOf(today.value) ?? currentMonth();
  const startMonth = monthOf(current.start) ?? monthOf(current.end) ?? todayMonth;
  const endMonth = monthOf(current.end) ?? addMonths(startMonth, 1);
  let left = clampMonth(startMonth);
  let right = clampMonth(endMonth);
  if (compareMonths(right, left) <= 0) right = clampMonth(addMonths(left, 1));
  if (compareMonths(right, left) <= 0) left = clampMonth(addMonths(right, -1));
  leftMonth.value = left;
  rightMonth.value = right;
  leftMode.value = 'day';
  rightMode.value = 'day';
}

/** 左面板换月：越过右月时把右月顺延；到 2100-12 时退成 2100-11 / 2100-12 */
function setLeftMonth(next: MonthRef): void {
  const left = clampMonth(next);
  let right = rightMonth.value;
  if (compareMonths(left, right) >= 0) {
    const candidate = addMonths(left, 1);
    if (compareMonths(candidate, { y: YEAR_MAX, m: 12 }) <= 0) {
      right = candidate;
    } else {
      rightMonth.value = { y: YEAR_MAX, m: 12 };
      leftMonth.value = clampMonth(addMonths(rightMonth.value, -1));
      return;
    }
  }
  leftMonth.value = left;
  rightMonth.value = right;
}

/** 右面板换月：越过左月时把左月前移；到 1970-01 时退成 1970-01 / 1970-02 */
function setRightMonth(next: MonthRef): void {
  const right = clampMonth(next);
  let left = leftMonth.value;
  if (compareMonths(right, left) <= 0) {
    const candidate = addMonths(right, -1);
    if (compareMonths(candidate, { y: YEAR_MIN, m: 1 }) >= 0) {
      left = candidate;
    } else {
      leftMonth.value = { y: YEAR_MIN, m: 1 };
      rightMonth.value = clampMonth(addMonths(leftMonth.value, 1));
      return;
    }
  }
  leftMonth.value = left;
  rightMonth.value = right;
}

/** 年视图选定年份：保留该面板原来的月份，再按左右先后钳制 */
function pickYear(side: 'left' | 'right', year: number): void {
  const current = side === 'left' ? leftMonth.value : rightMonth.value;
  const next = clampMonth({ y: year, m: current.m });
  if (side === 'left') {
    setLeftMonth(next);
    leftMode.value = 'day';
  } else {
    setRightMonth(next);
    rightMode.value = 'day';
  }
}

/** 点一天：只更新草稿；两端齐全也不自动收起，等用户点确定 */
function onSelect(iso: string): void {
  draft.value = pickRange(draft.value, iso);
}

/** 确定：草稿两端齐全才写回；不齐全视为无效操作，只收起不改值 */
function confirm(): void {
  const next = normalizeRange(draft.value);
  if (isComplete(next)) emit('update:modelValue', next);
  close(true);
}

/** 取消：丢弃草稿，值保持打开前不变 */
function cancel(): void {
  close(true);
}

/** 清除两端：立即写回空区间并收起（清除是显式意图，不需要再确认） */
function clear(): void {
  draft.value = emptyRange();
  emit('update:modelValue', emptyRange());
  if (open.value) close(false);
}

/** 打开期间清草稿：只清面板选择，不动已保存的值 */
function clearDraft(): void {
  draft.value = emptyRange();
}
</script>

<template>
  <div ref="rootEl" class="cdate-field">
    <button
      ref="triggerStart"
      class="cdate-trigger"
      :class="{ 'is-empty': !range.start, 'is-open': open }"
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="open ? popId : undefined"
      @click="toggle"
    >
      <svg class="icon icon-sm" aria-hidden="true"><use href="#i-calendar_month" /></svg>
      <span class="cdate-value">{{ range.start || t('component.dateRange.startPlaceholder') }}</span>
    </button>
    <span class="cdate-sep" aria-hidden="true">–</span>
    <button
      class="cdate-trigger"
      :class="{ 'is-empty': !range.end, 'is-open': open }"
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="open ? popId : undefined"
      @click="toggle"
    >
      <svg class="icon icon-sm" aria-hidden="true"><use href="#i-calendar_month" /></svg>
      <span class="cdate-value">{{ range.end || t('component.dateRange.endPlaceholder') }}</span>
    </button>
    <button
      v-if="hasAny"
      class="icon-btn icon-btn--sm cdate-clear"
      type="button"
      :aria-label="t('component.dateRange.clear')"
      @click="clear"
    >
      <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
    </button>
    <!-- 打开期间显示草稿：未保存的选择也能随时清掉 -->
    <button
      v-else-if="open && draftHasAny"
      class="icon-btn icon-btn--sm cdate-clear"
      type="button"
      :aria-label="t('component.dateRange.clear')"
      @click="clearDraft"
    >
      <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
    </button>

    <Transition name="cdate-pop">
      <div
        v-if="open"
        :id="popId"
        ref="popEl"
        class="cdate-pop cdate-pop--range"
        :style="popStyle"
        role="dialog"
        :aria-label="t('component.dateRange.title')"
      >
        <div class="cdate-panes">
          <CDatePanel
            :month="leftMonth"
            :mode="leftMode"
            :selection="panelRange"
            :today="today"
            :label="t('component.dateRange.fromCalendar')"
            :min-month="leftMin"
            :max-month="leftMax"
            @update:month="setLeftMonth"
            @update:mode="leftMode = $event"
            @select="onSelect"
            @pick-year="pickYear('left', $event)"
          />
          <span class="cdate-arrow" aria-hidden="true">
            <svg class="icon" aria-hidden="true"><use href="#i-arrow_forward" /></svg>
          </span>
          <CDatePanel
            :month="rightMonth"
            :mode="rightMode"
            :selection="panelRange"
            :today="today"
            :label="t('component.dateRange.toCalendar')"
            :min-month="rightMin"
            :max-month="rightMax"
            @update:month="setRightMonth"
            @update:mode="rightMode = $event"
            @select="onSelect"
            @pick-year="pickYear('right', $event)"
          />
        </div>
        <footer class="cdate-foot">
          <button class="btn tone-plain" type="button" @click="cancel">
            {{ t('common.cancel') }}
          </button>
          <button class="btn" type="button" @click="confirm">
            {{ t('common.confirm') }}
          </button>
        </footer>
      </div>
    </Transition>
  </div>
</template>
