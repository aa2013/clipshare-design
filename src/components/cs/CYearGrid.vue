<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { YEAR_MAX, YEAR_MIN, parseIso, yearList } from '../../composables/dateRange';

/* 年视图网格（1970–2100）：日期面板与月份面板共用的跳年视图。
   焦点用 roving tabindex，方向键只移动焦点不提交（回车/空格走按钮原生行为）；
   挂载时滚动到当前展示年并聚焦，供父级切到本视图时直接落焦点。 */

const props = defineProps<{
  /** 当前展示的年份（同时是本视图的高亮年） */
  year: number;
  /** 今天（yyyy-MM-dd），用于标出当前年份 */
  today: string;
}>();

const emit = defineEmits<{ 'pick-year': [year: number] }>();

/** 年网格列数：与 CSS 的 3 列保持一致，方向键上下移动 3 年 */
const YEAR_COLUMNS = 3;

const gridEl = ref<HTMLElement | null>(null);
/** roving tabindex：与「当前展示年」分开，方向键只移动焦点不提交 */
const yearFocus = ref(props.year);
const currentYear = computed(() => parseIso(props.today)?.y ?? new Date().getFullYear());
const years = yearList();

watch(
  () => props.year,
  (year) => {
    yearFocus.value = year;
  },
);

/** 年网格方向键：只在 1970–2100 内移动 */
function onGridKeydown(event: KeyboardEvent): void {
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
    gridEl.value?.querySelector<HTMLElement>(`[data-year="${target}"]`)?.focus({ preventScroll: true });
  });
}

/** 年网格滚动到指定年份（只动容器 scrollTop，不触发页面滚动） */
function scrollYearIntoView(year: number): void {
  const container = gridEl.value;
  const target = container?.querySelector<HTMLElement>(`[data-year="${year}"]`);
  if (!container || !target) return;
  const top = target.offsetTop - (container.clientHeight - target.offsetHeight) / 2;
  container.scrollTop = Math.max(0, top);
}

onMounted(() => {
  yearFocus.value = props.year;
  void nextTick(() => {
    scrollYearIntoView(props.year);
    gridEl.value?.querySelector<HTMLElement>(`[data-year="${props.year}"]`)?.focus({ preventScroll: true });
  });
});
</script>

<template>
  <div ref="gridEl" class="cdate-years" role="grid" :aria-label="String(year)" @keydown="onGridKeydown">
    <div v-for="item in years" :key="item" class="cdate-year-cell" role="gridcell">
      <button
        class="cdate-year"
        :class="{ 'is-on': item === year, 'is-current': item === currentYear }"
        type="button"
        data-ripple="center"
        :data-year="item"
        :tabindex="item === yearFocus ? 0 : -1"
        :aria-selected="item === year"
        @focus="yearFocus = item"
        @click="emit('pick-year', item)"
      >
        {{ item }}
      </button>
    </div>
  </div>
</template>
