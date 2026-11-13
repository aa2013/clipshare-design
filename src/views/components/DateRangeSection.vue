<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CDatePicker from '../../components/cs/CDatePicker.vue';
import CDateRangePicker from '../../components/cs/CDateRangePicker.vue';
import DemoSection from '../../components/cs/DemoSection.vue';
import { emptyRange, type DateRangeValue } from '../../composables/dateRange';

/* 日期字段演示：范围（单月 popover，跨月翻月）与单日期（同一种单月 popover）各自独立。
   popover 是绝对定位浮层，展开时覆盖后续内容，演示区不需要预留高度。 */

const { t } = useI18n();

const range = ref<DateRangeValue>(emptyRange());
const single = ref('');

const rangeText = computed(() =>
  range.value.start && range.value.end
    ? `${range.value.start} → ${range.value.end}`
    : t('component.dateRange.none'),
);
</script>

<template>
  <DemoSection :title="t('component.dateRange.title')" :desc="t('component.dateRange.desc')">
    <div class="stage">
      <div class="col">
        <div class="field">
          <label>{{ t('component.dateRange.rangeLabel') }}</label>
          <CDateRangePicker v-model="range" />
        </div>
        <p class="readout">{{ t('component.dateRange.selected', { value: rangeText }) }}</p>
      </div>
      <div class="col">
        <div class="field">
          <label>{{ t('component.dateRange.singleLabel') }}</label>
          <CDatePicker v-model="single" />
        </div>
        <p class="readout">{{ t('component.dateRange.selected', { value: single || t('component.dateRange.none') }) }}</p>
      </div>
    </div>
    <p class="note">{{ t('component.dateRange.note') }}</p>
  </DemoSection>
</template>

<style scoped>
.stage {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--sp-6);
}
.col {
  flex: 1;
  max-width: 380px;
  min-width: 260px;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.readout {
  font-size: var(--fs-100);
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.note {
  margin-top: var(--sp-2);
  font-size: var(--fs-100);
  color: var(--muted);
}
</style>
