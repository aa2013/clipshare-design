<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DsSection from './DsSection.vue';

/* 06 毛玻璃：菜单/toast/导航与弹窗面板用毛玻璃；抽屉/底部面板是「遮罩模糊 + 实色微渐变面板」两层 */
const { t } = useI18n();
</script>

<template>
  <DsSection id="glass" no="06" :title="t('ds.sec.glass')" :note="t('ds.note.glass')">
    <div class="glass-stage">
      <div class="glass-fake" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div>
      <div class="glass-card">
        <h5>{{ t('ds.glass.title') }}</h5>
        <p>{{ t('ds.glass.body') }}</p>
        <div class="glass-recipe"><code>blur 20px</code><code>alpha .22</code><code>no border</code></div>
      </div>
    </div>

    <div class="scrim-stage">
      <div class="glass-fake" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
      <div class="scrim-layer" aria-hidden="true"></div>
      <div class="scrim-panel">
        <h5>{{ t('ds.glass.scrimTitle') }}</h5>
        <p>{{ t('ds.glass.scrimDesc') }}</p>
        <div class="glass-recipe"><code>{{ t('ds.glass.scrimSample') }}</code><code>{{ t('ds.glass.panelSample') }}</code></div>
      </div>
    </div>
  </DsSection>
</template>
