<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CMonthRangePicker from '../../components/cs/CMonthRangePicker.vue';
import DemoSection from '../../components/cs/DemoSection.vue';
import { emptyMonthRange, type MonthRangeValue } from '../../composables/monthRange';

/* 月份范围字段演示：单年面板，跨年区间靠翻年完成。
   popover 是绝对定位浮层，展开时覆盖后续内容，演示区不需要预留高度。 */

const { t } = useI18n();

const range = ref<MonthRangeValue>(emptyMonthRange());

const rangeText = computed(() =>
  range.value.start && range.value.end
    ? `${range.value.start} → ${range.value.end}`
    : t('component.monthRange.none'),
);
</script>

<template>
  <DemoSection :title="t('component.monthRange.title')" :desc="t('component.monthRange.desc')">
    <div class="stage">
      <div class="col">
        <div class="field">
          <label>{{ t('component.monthRange.rangeLabel') }}</label>
          <CMonthRangePicker v-model="range" />
        </div>
        <p class="readout">{{ t('component.monthRange.selected', { value: rangeText }) }}</p>
      </div>
    </div>
    <p class="note">{{ t('component.monthRange.note') }}</p>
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
