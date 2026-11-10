<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DsSection from './DsSection.vue';

/* 02 字体：七档阶梯样张（中英双行示例为设计夹具，跨语言保持） */
const { t } = useI18n();

const ROWS = [
  {
    token: 'display · 34', varName: '--fs-700 / 700',
    cn: '复制一次，处处粘贴', en: 'Sync everything you copy — across 5 platforms.',
    style: 'font-size: var(--fs-700); font-weight: var(--fw-bold); letter-spacing: -.01em; line-height: var(--lh-tight)',
  },
  {
    token: 'head-lg · 26', varName: '--fs-600 / 700',
    cn: '设备与信任，是同步的两端', en: 'Paired devices, encrypted channel.',
    style: 'font-size: var(--fs-600); font-weight: var(--fw-bold); line-height: var(--lh-tight)',
  },
  {
    token: 'head · 20', varName: '--fs-500 / 600',
    cn: '历史 · 今天共 128 条记录', en: 'Clipboard history · 128 items today',
    style: 'font-size: var(--fs-500); font-weight: var(--fw-semibold); line-height: var(--lh-snug)',
  },
  {
    token: 'title · 16', varName: '--fs-400 / 600',
    cn: '会议纪要_v3.txt', en: 'Rule: extract links → tag「链接」',
    style: 'font-size: var(--fs-400); font-weight: var(--fw-semibold)',
  },
  {
    token: 'body · 14', varName: '--fs-300 / 400',
    cn: '文本默认两行截断，高度固定不自适应；图片展示缩略图，文件展示图标与文件名。',
    en: 'Body text for previews, descriptions and dialogs.',
    style: 'font-size: var(--fs-300)',
  },
  {
    token: 'sub · 13', varName: '--fs-200 / 400',
    cn: '来自 微信 · MacBook Pro · 3 分钟前 · 42 字', en: 'From WeChat · MacBook Pro · 3 min ago',
    style: 'font-size: var(--fs-200); color: var(--ink-2)',
  },
];
</script>

<template>
  <DsSection id="type" no="02" :title="t('ds.sec.type')" :note="t('ds.note.type')">
    <div class="card">
      <div v-for="row in ROWS" :key="row.token" class="type-row">
        <div class="type-token"><b>{{ row.token }}</b>{{ row.varName }}</div>
        <div>
          <div class="type-sample-cn" :style="row.style">{{ row.cn }}</div>
          <div class="type-sample-en">{{ row.en }}</div>
        </div>
      </div>
      <div class="type-row">
        <div class="type-token"><b>caption · 12</b>--fs-100 / 400</div>
        <div>
          <div style="font-size: var(--fs-100); color: var(--muted)">{{ t('ds.type.caption') }}</div>
          <div class="type-sample-en mono-sample" style="font-size: var(--fs-100)">mono: /storage/emulated/0/Download/apk.md5</div>
        </div>
      </div>
    </div>
  </DsSection>
</template>
