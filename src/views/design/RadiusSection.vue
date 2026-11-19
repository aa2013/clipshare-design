<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CCard from '../../components/cs/CCard.vue';
import DsSection from './DsSection.vue';

/* 03 圆角与间距：五档圆角（含浮层容器别名 --r-overlay）+ 4 的倍数间距标尺 */
const { t } = useI18n();

const RADII = [
  { css: 'var(--r-sm)', label: '--r-sm 6', use: 'ds.radius.rSm' },
  { css: 'var(--r)', label: '--r 8', use: 'ds.radius.r' },
  { css: 'var(--r-lg)', label: '--r-lg 12', use: 'ds.radius.rLg' },
  { css: 'var(--r-overlay)', label: '--r-overlay', use: 'ds.radius.rOverlay' },
  { css: 'var(--r-full)', label: 'full', use: 'ds.radius.rFull', narrow: true },
];
const SPACINGS = [
  ['--sp-1', '4'], ['--sp-2', '8'], ['--sp-3', '12'], ['--sp-4', '16'], ['--sp-5', '20'],
  ['--sp-6', '24'], ['--sp-8', '32'], ['--sp-10', '40'], ['--sp-12', '48'],
] as const;
</script>

<template>
  <DsSection id="radius" no="03" :title="t('ds.sec.radius')" :note="t('ds.note.radius')">
    <CCard>
      <div class="radius-row">
        <div v-for="r in RADII" :key="r.label">
          <div class="radius-demo" :style="{ borderRadius: r.css, width: r.narrow ? '72px' : undefined }">{{ r.label }}</div>
          <div class="demo-label">{{ t(r.use) }}</div>
        </div>
      </div>
      <div class="sp-ruler">
        <div v-for="[v, px] in SPACINGS" :key="v" class="sp-item">
          <div class="sp-bar" :style="{ width: `var(${v})` }"></div>
          <span>{{ px }}</span>
        </div>
      </div>
    </CCard>
  </DsSection>
</template>
