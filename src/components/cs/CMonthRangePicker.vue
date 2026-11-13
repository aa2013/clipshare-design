<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CMonthPanel from './CMonthPanel.vue';
import { useAnchoredPopover } from '../../composables/useAnchoredPopover';
import { YEAR_MAX, YEAR_MIN, clampMonth, currentMonth, todayIso, type MonthRef } from '../../composables/dateRange';
import {
  emptyMonthRange,
  formatMonth,
  isComplete,
  normalizeMonthRange,
  parseMonth,
  pickMonthRange,
  type MonthRangeValue,
} from '../../composables/monthRange';

/* 月份范围字段：两个触发框共用一个单年 popover。
   起止在同一面板上点选，跨年区间用面板翻年完成。
   打开期间点月份只进草稿，底部「确定」才写回 modelValue，
   「取消」/Esc/外部点击丢弃草稿；两端不齐全时确定无效，值保持不变。 */

const props = defineProps<{ modelValue: MonthRangeValue }>();
const emit = defineEmits<{ 'update:modelValue': [value: MonthRangeValue] }>();

const { t } = useI18n();

const rootEl = ref<HTMLElement | null>(null);
const popEl = ref<HTMLElement | null>(null);
const triggerStart = ref<HTMLButtonElement | null>(null);

const popId = `cmonth-range-${Math.random().toString(36).slice(2)}`;

const range = computed(() => normalizeMonthRange(props.modelValue));
const hasAny = computed(() => !!(range.value.start || range.value.end));

const today = ref(todayIso());
const month = ref<MonthRef>(currentMonth());
const mode = ref<'month' | 'year'>('month');
const draft = ref<MonthRangeValue>(emptyMonthRange());

const panelRange = computed<MonthRangeValue>(() => draft.value);

const minMonth: MonthRef = { y: YEAR_MIN, m: 1 };
const maxMonth: MonthRef = { y: YEAR_MAX, m: 12 };

/** 打开时优先聚焦起点，其次终点，最后显示中的月份（resetForOpen 已定位到锚点） */
const focusMonth = computed(
  () => draft.value.start || draft.value.end || formatMonth(month.value.y, month.value.m),
);

const { open, popStyle, toggle, close } = useAnchoredPopover({
  rootEl,
  popEl,
  onOpen: resetForOpen,
  focusTarget: () =>
    popEl.value?.querySelector<HTMLElement>(`[data-month="${focusMonth.value}"]`) ??
    popEl.value?.querySelector<HTMLElement>('.cmonth-btn') ??
    null,
  restoreFocus: () => triggerStart.value,
});

/** 打开时定位到起点所在年（无选择回退当前月），草稿从当前值起步，取消时直接丢弃 */
function resetForOpen(): void {
  today.value = todayIso();
  draft.value = normalizeMonthRange(props.modelValue);
  const anchor = draft.value.start || draft.value.end || formatMonth(currentMonth().y, currentMonth().m);
  month.value = clampMonth(parseMonth(anchor) ?? currentMonth());
  mode.value = 'month';
}

/** 点一个月：只更新草稿；两端齐全也不自动收起，等用户点确定 */
function onSelect(next: string): void {
  draft.value = pickMonthRange(draft.value, next);
}

/** 年视图选定年份：保留当前月份，回到月视图 */
function pickYear(year: number): void {
  month.value = clampMonth({ y: year, m: month.value.m });
  mode.value = 'month';
}

/** 确定：草稿两端齐全才写回；不齐全视为无效操作，只收起不改值 */
function confirm(): void {
  const next = normalizeMonthRange(draft.value);
  if (isComplete(next)) emit('update:modelValue', next);
  close(true);
}

/** 取消：丢弃草稿，值保持打开前不变 */
function cancel(): void {
  close(true);
}

/** 清除两端：立即写回空区间并收起（清除是显式意图，不需要再确认） */
function clear(): void {
  draft.value = emptyMonthRange();
  emit('update:modelValue', emptyMonthRange());
  if (open.value) close(false);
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
      <span class="cdate-value">{{ range.start || t('component.monthRange.startPlaceholder') }}</span>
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
      <span class="cdate-value">{{ range.end || t('component.monthRange.endPlaceholder') }}</span>
    </button>
    <button
      v-if="hasAny"
      class="icon-btn icon-btn--sm cdate-clear"
      type="button"
      :aria-label="t('component.monthRange.clear')"
      @click="clear"
    >
      <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
    </button>

    <Transition name="cdate-pop">
      <div
        v-if="open"
        :id="popId"
        ref="popEl"
        class="cdate-pop"
        :style="popStyle"
        role="dialog"
        :aria-label="t('component.monthRange.title')"
      >
        <CMonthPanel
          :month="month"
          :mode="mode"
          :selection="panelRange"
          :today="today"
          :label="t('component.monthRange.title')"
          :min-month="minMonth"
          :max-month="maxMonth"
          @update:month="month = $event"
          @update:mode="mode = $event"
          @select="onSelect"
          @pick-year="pickYear"
        />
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
