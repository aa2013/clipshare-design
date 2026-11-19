<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CCard from '../../components/cs/CCard.vue';
import DsSection from './DsSection.vue';

/* 05 动效与交互：微交互/转场可操作演示 + 动效令牌总表 */
const { t } = useI18n();

const chipOn = ref(false);
const paneOpen = ref(false);

const TABLE: Array<{ token: string; value: string; use: string }> = [
  { token: '--dur-micro', value: '150ms', use: 'ds.motion.r1' },
  { token: '--dur-micro-lg', value: '200ms', use: 'ds.motion.r2' },
  { token: '--dur-trans', value: '250ms', use: 'ds.motion.r3' },
  { token: '--dur-overlay', value: '300ms', use: 'ds.motion.r4' },
  { token: '--dur-trans-lg', value: '300ms', use: 'ds.motion.r5' },
  { token: '--dur-indicator', value: '350ms', use: 'ds.motion.r6' },
  { token: '--dur-page', value: '350ms', use: 'ds.motion.r7' },
  { token: '--ease', value: 'cubic-bezier(.2,.8,.2,1)', use: 'ds.motion.r8' },
  { token: '--ease-pop', value: 'cubic-bezier(.34,1.56,.64,1)', use: 'ds.motion.r9' },
  { token: t('ds.motion.switchAsync'), value: t('ds.motion.indeterminate'), use: 'ds.motion.r10' },
  { token: '--dur-ripple', value: '500ms / alpha .16', use: 'ds.motion.r11' },
];
</script>

<template>
  <DsSection id="motion" no="05" :title="t('ds.sec.motion')" :note="t('ds.note.motion')">
    <div class="motion-grid">
      <CCard class="motion-card">
        <div class="motion-head"><b>{{ t('ds.motion.micro') }}</b><code>150ms / 200ms</code></div>
        <div class="demo-row">
          <button class="btn" type="button">{{ t('component.buttons.primary') }}</button>
          <button class="btn tone-plain" type="button">{{ t('component.buttons.plain') }}</button>
          <button class="btn tone-danger" type="button">{{ t('component.buttons.danger') }}</button>
          <button class="btn" type="button" disabled>{{ t('component.buttons.disabled') }}</button>
        </div>
        <button class="demo-chip" :class="{ 'is-on': chipOn }" type="button" @click="chipOn = !chipOn">
          {{ chipOn ? t('ds.motion.chipOn') : t('ds.motion.chipOff') }}
        </button>
        <div class="pair-list">
          <span class="pair-item">{{ t('ds.motion.pBtn') }} <b>{{ t('ds.motion.pBtnV') }}</b></span>
          <span class="pair-item">hover <b>150ms</b></span>
          <span class="pair-item">chip <b>200ms + pop</b></span>
          <span class="pair-item">toast <b>200ms</b></span>
        </div>
      </CCard>
      <CCard class="motion-card">
        <div class="motion-head"><b>{{ t('ds.motion.transition') }}</b><code>250–350ms</code></div>
        <button class="btn" type="button" @click="paneOpen = !paneOpen">{{ t('ds.motion.trigger') }}</button>
        <div class="demo-track" :class="{ 'is-open': paneOpen }">
          <div class="demo-pane">{{ t('ds.motion.pane') }}</div>
        </div>
      </CCard>
    </div>
    <CCard class="card-gap">
      <div class="table-scroll">
        <table class="motion-table">
        <thead>
          <tr><th>{{ t('ds.motion.thToken') }}</th><th>{{ t('ds.motion.thValue') }}</th><th>{{ t('ds.motion.thUse') }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in TABLE" :key="row.token + row.use">
            <td>{{ row.token }}</td>
            <td><code>{{ row.value }}</code></td>
            <td>{{ t(row.use) }}</td>
          </tr>
        </tbody>
        </table>
      </div>
    </CCard>
  </DsSection>
</template>

<style scoped>
.demo-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
  align-self: flex-start;
}
</style>
