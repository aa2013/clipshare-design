<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  DAYS_PER_WEEK,
  FIRST_DAY_OF_WEEK,
  WEEKS_PER_MONTH,
  YEAR_MAX,
  YEAR_MIN,
  addMonths,
  compareMonths,
  formatFullDate,
  formatIso,
  formatMonthTitle,
  isInRange,
  monthGrid,
  monthOf,
  normalizeRange,
  parseIso,
  weekdayOrder,
  yearList,
  type DateRangeValue,
  type MonthRef,
} from '../../composables/dateRange';

/* 单个月份面板：日视图（周标签 + 6×7 网格）与年视图（1970–2100 滚动网格）。
   面板只负责「显示 + 抛事件」，月份归属、区间状态、左右月份先后由父级决定。 */

const props = defineProps<{
  /** 当前展示的年月 */
  month: MonthRef;
  /** 日视图 / 年视图 */
  mode: 'day' | 'year';
  /** 当前区间（可能只有一端，用于显示已点选的起点） */
  selection: DateRangeValue;
  /** 今天（yyyy-MM-dd），由上层的打开时机决定 */
  today: string;
  /** 面板语义名，如「起始月份」 */
  label: string;
  /** 本面板允许翻到的最早/最晚月份（由父级按左右月份先后给出） */
  minMonth: MonthRef;
  maxMonth: MonthRef;
}>();

const emit = defineEmits<{
  'update:month': [value: MonthRef];
  'update:mode': [value: 'day' | 'year'];
  select: [iso: string];
  'pick-year': [year: number];
}>();

const { t, tm, locale } = useI18n();

/** 年网格列数：与 CSS 的 3 列保持一致，方向键上下移动 3 年 */
const YEAR_COLUMNS = 3;

const titleEl = ref<HTMLButtonElement | null>(null);
const gridEl = ref<HTMLElement | null>(null);
const yearGridEl = ref<HTMLElement | null>(null);
/** 日网格的 roving tabindex：始终只有一个日期按钮在 Tab 序列里 */
const focusIso = ref('');
/** 年网格的 roving tabindex：与「当前展示年」分开，方向键只移动焦点不提交 */
const yearFocus = ref(props.month.y);

const range = computed(() => normalizeRange(props.selection));
const monthTitle = computed(() => formatMonthTitle(locale.value, props.month));
const title = computed(() => (props.mode === 'year' ? String(props.month.y) : monthTitle.value));
const currentYear = computed(() => parseIso(props.today)?.y ?? new Date().getFullYear());
const years = yearList();

/** 周标签按「周日起始」存储，展示时从配置的起始日（周一）开始取 */
const weekdays = computed<string[]>(() => {
  const raw = tm('component.dateRange.weekdays') as unknown;
  const labels = Array.isArray(raw) ? raw.map((item) => String(item)) : [];
  return weekdayOrder(FIRST_DAY_OF_WEEK).map((index) => labels[index] ?? '');
});

/** 6×7 网格；越界格保持 null，用于占位 */
const weeks = computed(() => {
  const cells = monthGrid(props.month);
  return Array.from({ length: WEEKS_PER_MONTH }, (_, index) =>
    cells.slice(index * DAYS_PER_WEEK, index * DAYS_PER_WEEK + DAYS_PER_WEEK),
  );
});

const canPrev = computed(() => compareMonths(props.month, props.minMonth) > 0);
const canNext = computed(() => compareMonths(props.month, props.maxMonth) < 0);

interface CellState {
  isStart: boolean;
  isEnd: boolean;
  isSingle: boolean;
  isInRange: boolean;
  isToday: boolean;
}

/** 某个日期的全部显示状态；避免模板里重复比较 */
function cellState(iso: string): CellState {
  const current = range.value;
  const isStart = current.start === iso;
  const isEnd = current.end === iso;
  return {
    isStart,
    isEnd,
    isSingle: isStart && isEnd,
    isInRange: isInRange(current, iso),
    isToday: iso === props.today,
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

function dayClass(iso: string): Record<string, boolean> {
  const state = cellState(iso);
  return {
    'is-today': state.isToday,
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

function fullDate(iso: string): string {
  return formatFullDate(locale.value, iso);
}

/** 面板内初始焦点：端点 > 今天 > 当月 1 日 */
function initialFocusIso(month: MonthRef): string {
  const current = range.value;
  const candidates = [current.start, current.end, props.today];
  for (const iso of candidates) {
    const parsed = monthOf(iso);
    if (parsed && compareMonths(parsed, month) === 0) return iso;
  }
  return formatIso(month.y, month.m, 1);
}

watch(
  () => props.month,
  (month) => {
    focusIso.value = initialFocusIso(month);
    yearFocus.value = month.y;
  },
  { immediate: true },
);

watch(
  () => props.selection,
  () => {
    focusIso.value = initialFocusIso(props.month);
  },
);

function toggleMode(): void {
  emit('update:mode', props.mode === 'day' ? 'year' : 'day');
}

function shiftMonth(delta: number): void {
  emit('update:month', addMonths(props.month, delta));
}

function selectYear(year: number): void {
  emit('pick-year', year);
  void nextTick(() => titleEl.value?.focus({ preventScroll: true }));
}

/** 日网格方向键：只在当月内移动，撞到越界格就不动 */
function onGridKeydown(event: KeyboardEvent): void {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  if (!keys.includes(event.key)) return;

  const cells = monthGrid(props.month);
  const currentIndex = cells.findIndex((cell) => cell?.iso === focusIso.value);
  if (currentIndex < 0) return;

  let targetIndex = currentIndex;
  switch (event.key) {
    case 'ArrowLeft':
      targetIndex = currentIndex - 1;
      break;
    case 'ArrowRight':
      targetIndex = currentIndex + 1;
      break;
    case 'ArrowUp':
      targetIndex = currentIndex - DAYS_PER_WEEK;
      break;
    case 'ArrowDown':
      targetIndex = currentIndex + DAYS_PER_WEEK;
      break;
    case 'Home':
      targetIndex = cells.findIndex((cell) => !!cell);
      break;
    case 'End': {
      const reversed = [...cells].reverse().findIndex((cell) => !!cell);
      targetIndex = reversed < 0 ? -1 : cells.length - 1 - reversed;
      break;
    }
  }

  const target = cells[targetIndex];
  if (!target) return;
  event.preventDefault();
  focusIso.value = target.iso;
  void nextTick(() => {
    gridEl.value?.querySelector<HTMLElement>(`[data-iso="${target.iso}"]`)?.focus({ preventScroll: true });
  });
}

/** 年网格方向键：只移动焦点，回车/空格才提交（按钮原生行为） */
function onYearKeydown(event: KeyboardEvent): void {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  if (!keys.includes(event.key)) return;

  let target = yearFocus.value;
  switch (event.key) {
    case 'ArrowLeft':
      target -= 1;
      break;
    case 'ArrowRight':
      target += 1;
      break;
    case 'ArrowUp':
      target -= YEAR_COLUMNS;
      break;
    case 'ArrowDown':
      target += YEAR_COLUMNS;
      break;
    case 'Home':
      target = YEAR_MIN;
      break;
    case 'End':
      target = YEAR_MAX;
      break;
  }
  target = Math.min(YEAR_MAX, Math.max(YEAR_MIN, target));
  if (target === yearFocus.value) return;
  event.preventDefault();
  yearFocus.value = target;
  void nextTick(() => {
    scrollYearIntoView(target);
    yearGridEl.value?.querySelector<HTMLElement>(`[data-year="${target}"]`)?.focus({ preventScroll: true });
  });
}

/** 年网格滚动到指定年份（只动容器 scrollTop，不触发页面滚动） */
function scrollYearIntoView(year: number): void {
  const container = yearGridEl.value;
  const target = container?.querySelector<HTMLElement>(`[data-year="${year}"]`);
  if (!container || !target) return;
  const top = target.offsetTop - (container.clientHeight - target.offsetHeight) / 2;
  container.scrollTop = Math.max(0, top);
}

watch(
  () => props.mode,
  (mode) => {
    if (mode !== 'year') return;
    yearFocus.value = props.month.y;
    void nextTick(() => {
      scrollYearIntoView(props.month.y);
      yearGridEl.value?.querySelector<HTMLElement>(`[data-year="${props.month.y}"]`)?.focus({ preventScroll: true });
    });
  },
);
</script>

<template>
  <div class="cdate-panel" role="group" :aria-label="label">
    <header class="cdate-head">
      <button
        ref="titleEl"
        class="cdate-title"
        type="button"
        :aria-expanded="mode === 'year'"
        :aria-label="mode === 'year' ? title : t('component.dateRange.switchYearAria', { month: title })"
        @click="toggleMode"
      >
        <span class="cdate-title-text">{{ title }}</span>
        <svg class="icon icon-sm cdate-caret" :class="{ 'is-open': mode === 'year' }" aria-hidden="true">
          <use href="#i-keyboard_arrow_down" />
        </svg>
      </button>
      <div v-if="mode === 'day'" class="cdate-nav">
        <button
          class="icon-btn icon-btn--sm"
          type="button"
          :disabled="!canPrev"
          :aria-label="t('component.dateRange.prevMonth')"
          @click="shiftMonth(-1)"
        >
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_left" /></svg>
        </button>
        <button
          class="icon-btn icon-btn--sm"
          type="button"
          :disabled="!canNext"
          :aria-label="t('component.dateRange.nextMonth')"
          @click="shiftMonth(1)"
        >
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
        </button>
      </div>
    </header>

    <template v-if="mode === 'day'">
      <div class="cdate-weekdays" aria-hidden="true">
        <span v-for="(weekday, index) in weekdays" :key="index">{{ weekday }}</span>
      </div>
      <div ref="gridEl" class="cdate-grid" role="grid" :aria-label="title" @keydown="onGridKeydown">
        <div v-for="(week, weekIndex) in weeks" :key="weekIndex" class="cdate-row" role="row">
          <div
            v-for="(cell, cellIndex) in week"
            :key="cellIndex"
            class="cdate-cell"
            :class="cell ? cellClass(cell.iso) : undefined"
            role="gridcell"
          >
            <template v-if="cell">
              <span v-if="showBand(cell.iso)" class="cdate-band" aria-hidden="true"></span>
              <button
                class="cdate-day"
                :class="dayClass(cell.iso)"
                type="button"
                :data-iso="cell.iso"
                :tabindex="cell.iso === focusIso ? 0 : -1"
                :aria-label="fullDate(cell.iso)"
                :aria-selected="isSelected(cell.iso)"
                :aria-current="cell.iso === today ? 'date' : undefined"
                @focus="focusIso = cell.iso"
                @click="emit('select', cell.iso)"
              >
                {{ cell.day }}
              </button>
            </template>
          </div>
        </div>
      </div>
    </template>

    <div v-else ref="yearGridEl" class="cdate-years" role="grid" :aria-label="title" @keydown="onYearKeydown">
      <div v-for="year in years" :key="year" class="cdate-year-cell" role="gridcell">
        <button
          class="cdate-year"
          :class="{ 'is-on': year === month.y, 'is-current': year === currentYear }"
          type="button"
          :data-year="year"
          :tabindex="year === yearFocus ? 0 : -1"
          :aria-selected="year === month.y"
          @focus="yearFocus = year"
          @click="selectYear(year)"
        >
          {{ year }}
        </button>
      </div>
    </div>
  </div>
</template>
