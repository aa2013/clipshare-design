<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DsSection from './DsSection.vue';

/* 06 毛玻璃：克制使用 + 配方标注；弹窗/抽屉为实色面板 + 模糊遮罩 */
const { t } = useI18n();
</script>

<template>
  <DsSection id="glass" no="06" :title="t('ds.sec.glass')" :note="t('ds.note.glass')">
    <div class="glass-stage">
      <div class="glass-fake" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div>
      <div class="glass-card">
        <h5>{{ t('ds.glass.title') }}</h5>
        <p>{{ t('ds.glass.body') }}</p>
        <div class="glass-recipe"><code>blur 20px</code><code>alpha .22</code><code>1px hairline</code></div>
      </div>
    </div>
  </DsSection>
</template>
