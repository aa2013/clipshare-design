<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CToc from '../components/cs/CToc.vue';
import ColorSection from './design/ColorSection.vue';
import TypeSection from './design/TypeSection.vue';
import RadiusSection from './design/RadiusSection.vue';
import ShadowSection from './design/ShadowSection.vue';
import MotionSection from './design/MotionSection.vue';
import GlassSection from './design/GlassSection.vue';
import IconsSection from './design/IconsSection.vue';
import StatesSection from './design/StatesSection.vue';
import ThemeCompareSection from './design/ThemeCompareSection.vue';
import LayoutSection from './design/LayoutSection.vue';

/* 设计系统页（对齐旧评审页 tokens-preview）：hero + 01–10 节全量平铺 */
const { t } = useI18n();

const STATS: Array<{ text: string; bold: string }> = [
  { text: 'ds.stat.s1', bold: 'ds.stat.s1b' },
  { text: 'ds.stat.s2', bold: 'ds.stat.s2b' },
  { text: 'ds.stat.s3', bold: 'ds.stat.s3b' },
  { text: 'ds.stat.s4', bold: 'ds.stat.s4b' },
  { text: 'ds.stat.s5', bold: 'ds.stat.s5b' },
  { text: 'ds.stat.s6', bold: 'ds.stat.s6b' },
  { text: 'ds.stat.s7', bold: 'ds.stat.s7b' },
];
</script>

<template>
  <main class="pv">
    <CToc />
    <section class="pv-hero">
      <div class="pv-eyebrow">DESIGN TOKENS · UI SYSTEM</div>
      <h2>{{ t('ds.hero.h2') }}</h2>
      <p>{{ t('ds.hero.desc') }}</p>
      <div class="pv-stats">
        <span v-for="s in STATS" :key="s.text" class="pv-stat">
          {{ t(s.text) }} <b>{{ t(s.bold) }}</b>
        </span>
      </div>
    </section>

    <ColorSection />
    <TypeSection />
    <RadiusSection />
    <ShadowSection />
    <MotionSection />
    <GlassSection />
    <IconsSection />
    <StatesSection />
    <ThemeCompareSection />
    <LayoutSection />
  </main>
</template>
