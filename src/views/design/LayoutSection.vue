<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DsSection from './DsSection.vue';

/* 10 布局与层级：窗口/导航尺寸、断点与 z-index 都是定值，不随页面缩放 */
const { t } = useI18n();

const NAV_SIZES = [
  { token: 'sidebar', value: '240px', label: 'ds.layout.sidebar' },
  { token: 'rail', value: '68 / 200px', label: 'ds.layout.rail' },
  { token: 'breakpoint', value: '960 / 560px', label: 'ds.layout.breaks' },
];

const Z_INDEX = [
  { token: '--z-sticky', value: 10, label: 'ds.layout.zSticky' },
  { token: '--z-nav', value: 20, label: 'ds.layout.zNav' },
  { token: '--z-dropdown', value: 100, label: 'ds.layout.zDropdown' },
  { token: '--z-drawer', value: 200, label: 'ds.layout.zDrawer' },
  { token: '--z-modal', value: 300, label: 'ds.layout.zModal' },
  { token: '--z-toast', value: 400, label: 'ds.layout.zToast' },
];
</script>

<template>
  <DsSection id="layout" no="10" :title="t('ds.sec.layout')" :note="t('ds.note.layout')">
    <div class="card">
      <h4 class="state-title">{{ t('ds.layout.title') }}</h4>
      <p class="state-desc">{{ t('ds.layout.desc') }}</p>
      <div class="layout-windows">
        <div class="layout-win layout-win--desktop">
          <b>1000 × 600</b>
          <small>{{ t('ds.layout.desktop') }}</small>
        </div>
        <div class="layout-win layout-win--mobile">
          <b>470 × 800</b>
          <small>{{ t('ds.layout.mobile') }}</small>
        </div>
      </div>
    </div>

    <div class="card card--mt">
      <div class="layout-cols">
        <div>
          <h4 class="state-title">{{ t('ds.layout.navTitle') }}</h4>
          <div class="layout-list">
            <div v-for="item in NAV_SIZES" :key="item.token" class="layout-item">
              <div>
                <code>{{ item.token }}</code>
                <span>{{ t(item.label) }}</span>
              </div>
              <b>{{ item.value }}</b>
            </div>
          </div>
        </div>
        <div>
          <h4 class="state-title">{{ t('ds.layout.zTitle') }}</h4>
          <p class="state-desc">{{ t('ds.layout.zDesc') }}</p>
          <div class="z-ladder">
            <div v-for="item in Z_INDEX" :key="item.token" class="z-row">
              <span>{{ t(item.label) }}</span>
              <i class="z-bar" :style="{ width: `${(item.value / 400) * 100}%` }"></i>
              <code>{{ item.value }}</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  </DsSection>
</template>
