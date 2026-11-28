<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatMonthTitle, monthOf, type MonthRef } from '../../composables/dateRange';
import {
  formatMonth,
  formatMonthShort,
  isMonthInRange,
  normalizeMonthRange,
  parseMonth,
  type MonthRangeValue,
} from '../../composables/monthRange';
import CYearGrid from './CYearGrid.vue';

/* 单个年份面板：月视图（3×4 月格）与年视图（CYearGrid，1970–2100）。
   面板只负责「显示 + 抛事件」，区间状态、年份边界由父级决定。 */

const props = defineProps<{
  /** 当前展示的年份（m 仅作为焦点锚点，不参与显示） */
  month: MonthRef;
  /** 月视图 / 年视图 */
  mode: 'month' | 'year';
  /** 当前区间（可能只有一端，用于显示已点选的起点） */
  selection: MonthRangeValue;
  /** 今天（yyyy-MM-dd），用于标出当前月份与当前年份 */
  today: string;
  /** 面板语义名，如「月份范围」 */
  label: string;
  /** 本面板允许翻到的最早/最晚年（按年份比较） */
  minMonth: MonthRef;
  maxMonth: MonthRef;
}>();

const emit = defineEmits<{
  'update:month': [value: MonthRef];
  'update:mode': [value: 'month' | 'year'];
  select: [month: string];
  'pick-year': [year: number];
}>();

const { t, locale } = useI18n();

/** 月网格列数：与 CSS 的 3 列保持一致，方向键上下移动 3 个月 */
const MONTH_COLUMNS = 3;
const MONTH_ROWS = 4;

const titleEl = ref<HTMLButtonElement | null>(null);
const gridEl = ref<HTMLElement | null>(null);
/** 月格的 roving tabindex：始终只有一个月份按钮在 Tab 序列里 */
const focusMonth = ref('');

const range = computed(() => normalizeMonthRange(props.selection));
const title = computed(() => String(props.month.y));
const currentMonthIso = computed(() => {
  const parsed = monthOf(props.today);
  return parsed ? formatMonth(parsed.y, parsed.m) : '';
});

interface MonthCell {
  month: number;
  iso: string;
}

/** 4 行 × 3 列的月格（1–12 月），iso 预计算供模板直接用 */
const rows = computed<MonthCell[][]>(() =>
  Array.from({ length: MONTH_ROWS }, (_, rowIndex) =>
    Array.from({ length: MONTH_COLUMNS }, (_, colIndex) => {
      const month = rowIndex * MONTH_COLUMNS + colIndex + 1;
      return { month, iso: formatMonth(props.month.y, month) };
    }),
  ),
);

const canPrev = computed(() => props.month.y > props.minMonth.y);
const canNext = computed(() => props.month.y < props.maxMonth.y);

interface CellState {
  isStart: boolean;
  isEnd: boolean;
  isSingle: boolean;
  isInRange: boolean;
  isCurrent: boolean;
}

/** 某个月份的全部显示状态；避免模板里重复比较 */
function cellState(iso: string): CellState {
  const current = range.value;
  const isStart = current.start === iso;
  const isEnd = current.end === iso;
  return {
    isStart,
    isEnd,
    isSingle: isStart && isEnd,
    isInRange: isMonthInRange(current, iso),
    isCurrent: iso === currentMonthIso.value,
  };
}

function cellClass(iso: string): Record<string, boolean> {
  const state = cellState(iso);
  return {
    'is-start': state.isStart && !state.isSingle,
    'is-end': state.isEnd && !state.isSingle,
    'is-single': state.isSingle,
  };
}

function monthClass(iso: string): Record<string, boolean> {
  const state = cellState(iso);
  return {
    'is-current': state.isCurrent,
    'is-edge': state.isStart || state.isEnd,
    'is-in-range': state.isInRange,
  };
}

/** 只有两端齐全才画区间带：单端点（草稿常态）没有区间可言，不留半格色块 */
function showBand(iso: string): boolean {
  const current = range.value;
  if (!current.start || !current.end) return false;
  const state = cellState(iso);
  return !state.isSingle && (state.isStart || state.isEnd || state.isInRange);
}

function isSelected(iso: string): boolean {
  const state = cellState(iso);
  return state.isStart || state.isEnd || state.isInRange;
}

function monthLabel(month: number): string {
  return formatMonthShort(locale.value, month);
}

/** 月份按钮的完整读法，用于 aria-label（与月份标题同一格式） */
function fullMonth(iso: string): string {
  const parsed = parseMonth(iso);
  return parsed ? formatMonthTitle(locale.value, parsed) : iso;
}

/** 面板内初始焦点：区间端点 > 当前月份 > 当年 1 月 */
function initialFocusMonth(year: number): string {
  const current = range.value;
  for (const iso of [current.start, current.end]) {
    const parsed = parseMonth(iso);
    if (parsed && parsed.y === year) return iso;
  }
  const todayMonth = monthOf(props.today);
  if (todayMonth && todayMonth.y === year) return formatMonth(todayMonth.y, todayMonth.m);
  return formatMonth(year, 1);
}

watch(
  () => props.month,
  (month) => {
    focusMonth.value = initialFocusMonth(month.y);
  },
  { immediate: true },
);

watch(
  () => props.selection,
  () => {
    focusMonth.value = initialFocusMonth(props.month.y);
  },
);

function toggleMode(): void {
  emit('update:mode', props.mode === 'month' ? 'year' : 'month');
}

function shiftYear(delta: number): void {
  emit('update:month', { y: props.month.y + delta, m: props.month.m });
}

function selectYear(year: number): void {
  emit('pick-year', year);
  void nextTick(() => titleEl.value?.focus({ preventScroll: true }));
}

/** 月格方向键：只在当年 12 个月内移动，越界就不动 */
function onGridKeydown(event: KeyboardEvent): void {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  if (!keys.includes(event.key)) return;

  const parsed = parseMonth(focusMonth.value);
  if (!parsed || parsed.y !== props.month.y) return;
  const currentIndex = parsed.m - 1;

  let targetIndex = currentIndex;
  switch (event.key) {
    case 'ArrowLeft':
      targetIndex = currentIndex - 1;
      break;
    case 'ArrowRight':
      targetIndex = currentIndex + 1;
      break;
    case 'ArrowUp':
      targetIndex = currentIndex - MONTH_COLUMNS;
      break;
    case 'ArrowDown':
      targetIndex = currentIndex + MONTH_COLUMNS;
      break;
    case 'Home':
      targetIndex = 0;
      break;
    case 'End':
      targetIndex = MONTH_COLUMNS * MONTH_ROWS - 1;
      break;
  }
  if (targetIndex < 0 || targetIndex >= MONTH_COLUMNS * MONTH_ROWS) return;

  const target = formatMonth(props.month.y, targetIndex + 1);
  event.preventDefault();
  focusMonth.value = target;
  void nextTick(() => {
    gridEl.value?.querySelector<HTMLElement>(`[data-month="${target}"]`)?.focus({ preventScroll: true });
  });
}
</script>

<template>
  <div class="cdate-panel" role="group" :aria-label="label">
    <header class="cdate-head">
      <button
        ref="titleEl"
        class="cdate-title"
        type="button"
        :aria-expanded="mode === 'year'"
        :aria-label="mode === 'year' ? title : t('component.monthRange.switchYearAria', { year: title })"
        @click="toggleMode"
      >
        <span class="cdate-title-text">{{ title }}</span>
        <svg class="icon icon-sm cdate-caret" :class="{ 'is-open': mode === 'year' }" aria-hidden="true">
          <use href="#i-keyboard_arrow_down" />
        </svg>
      </button>
      <div v-if="mode === 'month'" class="cdate-nav">
        <button
          class="icon-btn icon-btn--sm"
          type="button"
          :disabled="!canPrev"
          :aria-label="t('component.monthRange.prevYear')"
          @click="shiftYear(-1)"
        >
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_left" /></svg>
        </button>
        <button
          class="icon-btn icon-btn--sm"
          type="button"
          :disabled="!canNext"
          :aria-label="t('component.monthRange.nextYear')"
          @click="shiftYear(1)"
        >
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
        </button>
      </div>
    </header>

    <Transition name="cdate-view" mode="out-in">
      <div
        v-if="mode === 'month'"
        ref="gridEl"
        class="cmonth-grid"
        role="grid"
        :aria-label="title"
        @keydown="onGridKeydown"
      >
        <div v-for="(row, rowIndex) in rows" :key="rowIndex" class="cmonth-row" role="row">
          <div
            v-for="cell in row"
            :key="cell.month"
            class="cmonth-cell"
            :class="cellClass(cell.iso)"
            role="gridcell"
          >
            <span v-if="showBand(cell.iso)" class="cmonth-band" aria-hidden="true"></span>
            <button
              class="cmonth-btn"
              :class="monthClass(cell.iso)"
              type="button"
              data-ripple="center"
              :data-month="cell.iso"
              :tabindex="cell.iso === focusMonth ? 0 : -1"
              :aria-label="fullMonth(cell.iso)"
              :aria-selected="isSelected(cell.iso)"
              :aria-current="cell.iso === currentMonthIso ? 'date' : undefined"
              @focus="focusMonth = cell.iso"
              @click="emit('select', cell.iso)"
            >
              {{ monthLabel(cell.month) }}
            </button>
          </div>
        </div>
      </div>

      <CYearGrid v-else class="cmonth-years" :year="month.y" :today="today" @pick-year="selectYear" />
    </Transition>
  </div>
</template>
