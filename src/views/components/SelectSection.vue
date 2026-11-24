<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CSelect, { type SelectOption, type SelectValue } from '../../components/cs/CSelect.vue';
import { useToast } from '../../composables/useToast';

/* 下拉选择演示：基础单选（带图标）/ 禁用与空态 / 长列表滚动。
   大屏小屏共用同一形态，面板按触发点所处窗口边缘自动翻转避让。 */
const { t } = useI18n();
const { toast } = useToast();

const category = ref<SelectValue | null>('all');
const empty = ref<SelectValue | null>(null);
const device = ref<SelectValue | null>('d1');
const status = ref<SelectValue | null>('synced');

/* 选项均由语言包生成，切换语言时重新计算，已选值按 value 复用不受影响 */
const categoryOptions = computed<SelectOption[]>(() => [
  { value: 'all', label: t('component.select.cat.all'), icon: 'sort' },
  { value: 'text', label: t('component.select.cat.text'), icon: 'text_snippet' },
  { value: 'image', label: t('component.select.cat.image'), icon: 'image' },
  { value: 'file', label: t('component.select.cat.file'), icon: 'folder' },
  { value: 'sms', label: t('component.select.cat.sms'), icon: 'sms' },
]);

const emptyOptions: SelectOption[] = [];

const deviceOptions = computed<SelectOption[]>(() => [
  { value: 'd1', label: t('component.select.device.d1') },
  { value: 'd2', label: t('component.select.device.d2') },
  { value: 'd3', label: t('component.select.device.d3') },
  { value: 'd4', label: t('component.select.device.d4') },
  { value: 'd5', label: t('component.select.device.d5'), disabled: true },
]);

const statusOptions = computed<SelectOption[]>(() => [
  { value: 'all', label: t('component.select.status.all') },
  { value: 'synced', label: t('component.select.status.synced') },
  { value: 'pending', label: t('component.select.status.pending') },
  { value: 'failed', label: t('component.select.status.failed') },
]);

/* 长列表：面板 280px 上限内滚动、键盘高亮跟随滚动 */
const longOptions = computed<SelectOption[]>(() =>
  Array.from({ length: 24 }, (_, i) => ({
    value: `l${i}`,
    label: t('component.select.longItem', { n: String(i + 1).padStart(2, '0') }),
  })),
);
const long = ref<SelectValue | null>('l0');

function labelOf(options: SelectOption[], value: SelectValue | null): string {
  return options.find((option) => option.value === value)?.label ?? t('component.select.placeholder');
}

/** 选择结果落页级 toast，作为一次真实提交的可见证据 */
function announce(options: SelectOption[], value: SelectValue): void {
  toast(t('component.select.picked', { label: labelOf(options, value) }), 'ok');
}
</script>

<template>
  <DemoSection :title="t('component.select.title')" :desc="t('component.select.desc')">
    <div class="cols">
      <div class="col">
        <div class="field">
          <label>{{ t('component.select.title') }}</label>
          <CSelect
            :model-value="category"
            :options="categoryOptions"
            :placeholder="t('component.select.placeholder')"
            @update:model-value="(value) => { category = value; announce(categoryOptions, value); }"
          />
        </div>
        <div class="field">
          <label>{{ t('component.select.disabled') }}</label>
          <CSelect :model-value="'all'" :options="deviceOptions" :placeholder="t('component.select.disabledValue')" disabled />
        </div>
        <div class="field">
          <label>{{ t('component.select.noOptions') }}</label>
          <CSelect :model-value="empty" :options="emptyOptions" :placeholder="t('component.select.placeholder')" />
        </div>
        <div class="field">
          <label>{{ t('component.select.longTitle') }}</label>
          <CSelect
            :model-value="long"
            :options="longOptions"
            :placeholder="t('component.select.placeholder')"
            @update:model-value="(value) => { long = value; announce(longOptions, value); }"
          />
        </div>
      </div>
      <div class="col">
        <div class="field">
          <label>{{ t('component.select.deviceTitle') }}</label>
          <CSelect
            :model-value="device"
            :options="deviceOptions"
            :placeholder="t('component.select.disabledValue')"
            @update:model-value="(value) => { device = value; announce(deviceOptions, value); }"
          />
        </div>
        <div class="field">
          <label>{{ t('component.select.statusTitle') }}</label>
          <CSelect
            :model-value="status"
            :options="statusOptions"
            :placeholder="t('component.select.placeholder')"
            @update:model-value="(value) => { status = value; announce(statusOptions, value); }"
          />
        </div>
        <p class="note">{{ t('component.select.note') }}</p>
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.cols {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-6);
  align-items: flex-start;
}
.col {
  flex: 1;
  max-width: 300px;
  min-width: 240px;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.note {
  margin-top: var(--sp-1);
  font-size: var(--fs-100);
  color: var(--muted);
}
</style>
