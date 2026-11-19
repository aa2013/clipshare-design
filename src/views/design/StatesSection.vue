<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CCard from '../../components/cs/CCard.vue';
import DsSection from './DsSection.vue';

/* 08 状态：把 hover / pressed / selected / disabled / focus 的取值摆在一起，
   并展示同一个半透明 hover 在白卡片与蓝紫面板上的合成差异 */
const { t } = useI18n();

const ROWS: Array<{ key: string; label: string; use: string; style: Record<string, string> }> = [
  { key: 'default', label: 'ds.states.default', use: 'ds.states.useDefault', style: { background: 'transparent', color: 'var(--brand)' } },
  { key: 'hover', label: 'ds.states.hover', use: 'ds.states.useHover', style: { background: 'var(--brand-hover-bg)', color: 'var(--brand-soft-ink)' } },
  { key: 'pressed', label: 'ds.states.pressed', use: 'ds.states.usePressed', style: { background: 'var(--state-pressed)', color: 'var(--ink)' } },
  { key: 'selected', label: 'ds.states.selected', use: 'ds.states.useSelected', style: { background: 'var(--brand-soft)', color: 'var(--brand-soft-ink)' } },
  { key: 'selectedNav', label: 'ds.states.selectedNav', use: 'ds.states.useSelectedNav', style: { background: 'color-mix(in srgb, var(--brand-soft) 70%, transparent)', color: 'var(--brand-soft-ink)' } },
  { key: 'disabled', label: 'ds.states.disabled', use: 'ds.states.useDisabled', style: { color: 'var(--faint)' } },
  { key: 'focus', label: 'ds.states.focus', use: 'ds.states.useFocus', style: { color: 'var(--brand)', outline: '2px solid var(--brand)', outlineOffset: '2px' } },
];
</script>

<template>
  <DsSection id="states" no="08" :title="t('ds.sec.states')" :note="t('ds.note.states')">
    <CCard>
      <h4 class="state-title">{{ t('ds.states.title') }}</h4>
      <div class="state-grid">
        <div v-for="row in ROWS" :key="row.key" class="state-cell">
          <span class="state-label">{{ t(row.label) }}</span>
          <span class="state-sample" :style="row.style">Aa</span>
          <span class="state-use">{{ t(row.use) }}</span>
        </div>
      </div>
    </CCard>

    <CCard class="card-gap">
      <h4 class="state-title">{{ t('ds.states.hoverTitle') }}</h4>
      <p class="state-desc">{{ t('ds.states.hoverDesc') }}</p>
      <div class="state-duo">
        <div class="state-panel state-panel--plain">
          <span class="state-panel-label">{{ t('ds.states.plain') }}</span>
          <span class="state-btn">{{ t('ds.color.hoverSample') }}</span>
        </div>
        <div class="state-panel state-panel--tint">
          <span class="state-panel-label">{{ t('ds.states.tint') }}</span>
          <span class="state-btn">{{ t('ds.color.hoverSample') }}</span>
        </div>
      </div>
    </CCard>

    <CCard class="card-gap">
      <h4 class="state-title">{{ t('ds.states.btnTitle') }}</h4>
      <p class="state-desc">{{ t('ds.states.btnDesc') }}</p>
      <div class="demo-row">
        <button class="btn" type="button">{{ t('common.confirm') }}</button>
        <button class="btn tone-danger" type="button">{{ t('common.delete') }}</button>
        <button class="btn" type="button" disabled>{{ t('ds.states.disabled') }}</button>
      </div>
    </CCard>
  </DsSection>
</template>
