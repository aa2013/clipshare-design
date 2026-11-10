<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CSwitch from '../../components/cs/CSwitch.vue';

/* 输入与开关：focus 环 250ms 生长、M3 开关即时/5s 异步/失败演示 */
const { t } = useI18n();

const autoSync = ref(true);
const cloudBackup = ref(false);
const expChannel = ref(false);
</script>

<template>
  <DemoSection :title="t('component.inputs.title')" :desc="t('component.inputs.desc')">
    <div class="cols">
      <div class="col">
        <label class="search">
          <svg class="icon"><use href="#i-search" /></svg>
          <input class="input" type="text" :placeholder="t('component.inputs.searchPh')" />
        </label>
        <div class="field">
          <label>{{ t('component.inputs.ruleName') }}</label>
          <input class="input" type="text" :value="t('component.inputs.ruleNameValue')" />
        </div>
        <label class="sw-line">
          {{ t('component.inputs.autoSync') }}
          <CSwitch v-model="autoSync" />
        </label>
      </div>
      <div class="col">
        <div class="field">
          <label>{{ t('component.inputs.regex') }}</label>
          <input class="input input--mono" type="text" value="(https?://[^\s]+)" />
        </div>
        <label class="sw-line">
          {{ t('component.inputs.cloudBackup') }}
          <CSwitch v-model="cloudBackup" :async-ms="5000" />
        </label>
        <label class="sw-line">
          {{ t('component.inputs.expChannel') }}
          <CSwitch v-model="expChannel" :async-ms="1200" fail />
        </label>
        <p class="note">{{ t('component.switch.arcNote') }}</p>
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
  gap: var(--sp-3);
}
.sw-line {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  font-size: var(--fs-200);
}
.note {
  font-size: var(--fs-100);
  color: var(--muted);
}
</style>
