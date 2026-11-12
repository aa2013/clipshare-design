<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DsSection from './DsSection.vue';

/* 04 浮层阴影：卡片扁平，阴影只用于真正悬浮层 */
const { t } = useI18n();

const SHADOWS = [
  { cls: 's-pop', token: '--shadow-pop', use: 'ds.shadow.pop' },
  { cls: 's-overlay', token: '--shadow-overlay', use: 'ds.shadow.overlay' },
  { cls: 's-window', token: '--shadow-window', use: 'ds.shadow.window' },
] as const;
</script>

<template>
  <DsSection id="shadow" no="04" :title="t('ds.sec.shadow')" :note="t('ds.note.shadow')">
    <div class="shadow-row">
      <div v-for="s in SHADOWS" :key="s.cls">
        <div class="shadow-demo" :class="s.cls">{{ s.token }}</div>
        <div class="demo-label">{{ t(s.use) }}</div>
      </div>
    </div>
  </DsSection>
</template>
