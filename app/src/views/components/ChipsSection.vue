<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CSeg from '../../components/cs/CSeg.vue';

/* 徽标与胶囊 / 分段与页签：chip 单选组、静态标签、badge、滑动指示器 */
const { t } = useI18n();

const chip = ref(0);
const seg = ref(0);
const tab = ref(0);
</script>

<template>
  <DemoSection :title="t('component.chips.title')" :desc="t('component.chips.desc')">
    <div class="demo-row" role="group" :aria-label="t('component.chips.title')">
      <button
        v-for="(label, index) in [t('component.chips.all'), t('component.chips.text'), t('component.chips.images'), t('component.chips.files'), t('component.chips.sms')]"
        :key="label"
        class="chip"
        :class="{ 'is-on': chip === index }"
        type="button"
        @click="chip = index"
      >
        <svg v-if="index === 2" class="icon"><use href="#i-image" /></svg>
        <svg v-else-if="index === 3" class="icon"><use href="#i-folder" /></svg>
        <svg v-else-if="index === 4" class="icon"><use href="#i-sms" /></svg>
        {{ label }}
      </button>
      <span class="chip chip--static">#{{ t('component.chips.tagLink') }}</span>
      <span class="chip chip--static">#{{ t('component.chips.tagWork') }}</span>
      <span class="badge ok"><svg class="icon icon-sm"><use href="#i-check_circle-fill" /></svg>{{ t('component.chips.synced') }}</span>
      <span class="badge warn">{{ t('component.chips.unsynced') }}</span>
      <span class="badge err">{{ t('component.chips.failed') }}</span>
      <span class="badge">{{ t('component.chips.online3') }}</span>
    </div>
    <div class="demo-row seg-row">
      <CSeg v-model="seg" :options="[t('component.seg.a1'), t('component.seg.a2'), t('component.seg.a3')]" />
      <CSeg v-model="tab" tabs :options="[t('component.seg.t1'), t('component.seg.t2'), t('component.seg.t3')]" />
    </div>
  </DemoSection>
</template>

<style scoped>
.seg-row {
  margin-top: var(--sp-3);
}
</style>
