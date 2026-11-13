<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CDatePanel from './CDatePanel.vue';
import { useAnchoredPopover } from '../../composables/useAnchoredPopover';
import {
  YEAR_MAX,
  YEAR_MIN,
  clampMonth,
  currentMonth,
  monthOf,
  parseIso,
  todayIso,
  type DateRangeValue,
  type MonthRef,
} from '../../composables/dateRange';

/* 单日期字段：一个触发框 + 一个日历 popover。
   打开期间点日期只进草稿，「确定」才写回并收起，
   「取消」/Esc/外部点击丢弃草稿；用于"单纯选一天"的场景。 */

const props = defineProps<{ modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const { t } = useI18n();

const rootEl = ref<HTMLElement | null>(null);
const popEl = ref<HTMLElement | null>(null);
const triggerEl = ref<HTMLButtonElement | null>(null);

const popId = `cdate-single-${Math.random().toString(36).slice(2)}`;

const value = computed(() => (parseIso(props.modelValue) ? props.modelValue : ''));
const hasValue = computed(() => !!value.value);
const today = ref(todayIso());
const month = ref<MonthRef>(currentMonth());
const mode = ref<'day' | 'year'>('day');
/** 打开期间的选择草稿：点日期只改这里，确定才写回 modelValue */
const draft = ref('');

/** 面板按"起止同一天"渲染：端点圆、不画区间带 */
const panelRange = computed<DateRangeValue>(() => ({ start: draft.value, end: draft.value }));
const focusIso = computed(() => draft.value || today.value);

const minMonth: MonthRef = { y: YEAR_MIN, m: 1 };
const maxMonth: MonthRef = { y: YEAR_MAX, m: 12 };

const { open, popStyle, toggle, close } = useAnchoredPopover({
  rootEl,
  popEl,
  onOpen: resetForOpen,
  focusTarget: () =>
    popEl.value?.querySelector<HTMLElement>(`[data-iso="${focusIso.value}"]`) ??
    popEl.value?.querySelector<HTMLElement>('.cdate-day') ??
    null,
  restoreFocus: () => triggerEl.value,
});

/** 打开时定位到已选日期，没有则今天；草稿从当前值起步 */
function resetForOpen(): void {
  today.value = todayIso();
  draft.value = value.value;
  month.value = clampMonth(monthOf(draft.value || today.value) ?? currentMonth());
  mode.value = 'day';
}

/** 点一天：只更新草稿，不收起 */
function onSelect(iso: string): void {
  draft.value = iso;
}

/** 确定：草稿合法才写回并收起 */
function confirm(): void {
  if (parseIso(draft.value)) emit('update:modelValue', draft.value);
  close(true);
}

/** 取消：丢弃草稿，值保持打开前不变 */
function cancel(): void {
  close(true);
}

function pickYear(year: number): void {
  month.value = clampMonth({ y: year, m: month.value.m });
  mode.value = 'day';
}

/** 清除已保存的值：立即写回空并收起（清除是显式意图，不需要再确认） */
function clear(): void {
  draft.value = '';
  emit('update:modelValue', '');
  if (open.value) close(false);
}

/** 打开期间清草稿：只清面板选择，不动已保存的值 */
function clearDraft(): void {
  draft.value = '';
}
</script>

<template>
  <div ref="rootEl" class="cdate-field cdate-field--single">
    <button
      ref="triggerEl"
      class="cdate-trigger"
      :class="{ 'is-empty': !hasValue, 'is-open': open }"
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="open ? popId : undefined"
      @click="toggle"
    >
      <svg class="icon icon-sm" aria-hidden="true"><use href="#i-calendar_month" /></svg>
      <span class="cdate-value">{{ value || t('component.dateRange.singlePlaceholder') }}</span>
    </button>
    <button
      v-if="hasValue"
      class="icon-btn icon-btn--sm cdate-clear"
      type="button"
      :aria-label="t('component.dateRange.clear')"
      @click="clear"
    >
      <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
    </button>
    <!-- 打开期间显示草稿：未保存的选择也能随时清掉 -->
    <button
      v-else-if="open && draft"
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
        class="cdate-pop cdate-pop--single"
        :style="popStyle"
        role="dialog"
        :aria-label="t('component.dateRange.singleTitle')"
      >
        <CDatePanel
          :month="month"
          :mode="mode"
          :selection="panelRange"
          :today="today"
          :label="t('component.dateRange.singleTitle')"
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
