<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CCheckbox from '../../components/cs/CCheckbox.vue';
import CCheckboxGroup from '../../components/cs/CCheckboxGroup.vue';
import CRadio from '../../components/cs/CRadio.vue';
import CRadioGroup from '../../components/cs/CRadioGroup.vue';

/* 单选/复选：选中 pop 回弹 + 勾标描画；单选组靠原生同名 radio 的方向键切换 */
const { t } = useI18n();

/* 单选组：规则触发时机 */
const trigger = ref<string | null>('after_copy');

/* 复选组：同步内容类型；全选框在组外按 indeterminate 联动 */
const CONTENT_KEYS = ['text', 'image', 'file'] as const;
const content = ref<string[]>(['text', 'image']);
const allChecked = computed(() => content.value.length === CONTENT_KEYS.length);
const contentIndeterminate = computed(() => content.value.length > 0 && !allChecked.value);
function toggleAll(next: boolean): void {
  content.value = next ? [...CONTENT_KEYS] : [];
}

/* 独立状态演示 */
const plain = ref(true);
</script>

<template>
  <DemoSection :title="t('component.choice.title')" :desc="t('component.choice.desc')">
    <div class="cols">
      <div class="col">
        <p class="lbl">{{ t('component.choice.radioLabel') }}</p>
        <CRadioGroup v-model="trigger">
          <CRadio value="after_copy">{{ t('component.choice.radioAfterCopy') }}</CRadio>
          <CRadio value="notify">{{ t('component.choice.radioNotify') }}</CRadio>
          <CRadio value="manual">{{ t('component.choice.radioManual') }}</CRadio>
          <CRadio value="off" disabled>{{ t('component.choice.radioDisabled') }}</CRadio>
        </CRadioGroup>
      </div>
      <div class="col">
        <p class="lbl">{{ t('component.choice.checkLabel') }}</p>
        <CCheckbox
          :model-value="allChecked"
          :indeterminate="contentIndeterminate"
          @update:model-value="toggleAll"
        >{{ t('component.choice.selectAll') }}</CCheckbox>
        <CCheckboxGroup v-model="content">
          <CCheckbox value="text">{{ t('component.choice.cText') }}</CCheckbox>
          <CCheckbox value="image">{{ t('component.choice.cImage') }}</CCheckbox>
          <CCheckbox value="file">{{ t('component.choice.cFile') }}</CCheckbox>
        </CCheckboxGroup>
      </div>
      <div class="col">
        <p class="lbl">{{ t('component.choice.statesLabel') }}</p>
        <CCheckbox v-model="plain">{{ t('component.choice.plainOn') }}</CCheckbox>
        <CCheckbox :model-value="false" disabled>{{ t('component.choice.disabledOff') }}</CCheckbox>
        <CCheckbox :model-value="true" disabled>{{ t('component.choice.disabledOn') }}</CCheckbox>
        <CCheckbox :model-value="false" indeterminate>{{ t('component.choice.indet') }}</CCheckbox>
        <p class="note">{{ t('component.choice.note') }}</p>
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
  max-width: 280px;
  min-width: 240px;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.lbl {
  font-size: var(--fs-100);
  font-weight: var(--fw-medium);
  color: var(--muted);
}
.note {
  font-size: var(--fs-100);
  color: var(--muted);
}
</style>
