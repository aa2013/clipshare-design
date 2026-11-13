<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CSlider from '../../components/cs/CSlider.vue';

/* 滑块演示：基础音量 / 带单位的温度（负值行程）/ 禁用态。
   悬停圆点或拖动时气泡常显，方向键步进、Home/End 到端点。 */
const { t } = useI18n();

const volume = ref(32);
const temp = ref(22);
const bare = ref(56);
const tempFormat = (value: number): string => `${value}°C`;
</script>

<template>
  <DemoSection :title="t('component.slider.title')" :desc="t('component.slider.desc')">
    <div class="cols">
      <div class="col">
        <div class="field">
          <label>{{ t('component.slider.volume') }}</label>
          <CSlider v-model="volume" :min="0" :max="100" :label="t('component.slider.volume')" />
        </div>
        <div class="field">
          <label>{{ t('component.slider.temp') }}</label>
          <CSlider v-model="temp" :min="-10" :max="40" :format="tempFormat" :label="t('component.slider.temp')" />
        </div>
      </div>
      <div class="col">
        <div class="field">
          <label>{{ t('component.slider.disabled') }}</label>
          <CSlider :model-value="64" disabled :label="t('component.slider.disabled')" />
        </div>
        <div class="field">
          <label>{{ t('component.slider.noTicks') }}</label>
          <CSlider
            v-model="bare"
            :show-start-tick="false"
            :show-end-tick="false"
            :label="t('component.slider.noTicks')"
          />
        </div>
        <p class="note">{{ t('component.slider.note') }}</p>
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
