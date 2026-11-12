<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CXferBar from '../../components/cs/CXferBar.vue';

/* 传输进度：双层进度条自动演示（两条错峰往返），文本位置两层一致 */
const XFER_STEP_MS = 120;
const XFER_MAX = 100;

const { t } = useI18n();

const a = ref(62);
const b = ref(14);
let dirA = -1;
let dirB = 1;
const timer = window.setInterval(() => {
  a.value += dirA * 2;
  if (a.value >= XFER_MAX) dirA = -1;
  if (a.value <= 12) dirA = 1;
  b.value += dirB * 1;
  if (b.value >= 86) dirB = -1;
  if (b.value <= 8) dirB = 1;
}, XFER_STEP_MS);
onUnmounted(() => window.clearInterval(timer));
</script>

<template>
  <DemoSection :title="t('component.xferBar.title')" :desc="t('component.xferBar.desc')">
    <div class="bars">
      <div>
        <div class="bar-head">
          <span>{{ t('component.xferBar.file1') }}</span>
          <span class="muted">{{ t('component.xferBar.file1From') }}</span>
        </div>
        <CXferBar :value="a" :left="t('component.xferBar.left1')" :right="t('component.xferBar.right1')" />
      </div>
      <div>
        <div class="bar-head">
          <span>{{ t('component.xferBar.file2') }}</span>
          <span class="muted">{{ t('component.xferBar.file2From') }}</span>
        </div>
        <CXferBar :value="b" :left="t('component.xferBar.left2')" :right="t('component.xferBar.right2')" />
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.bars {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  max-width: 480px;
}
.bar-head {
  display: flex;
  justify-content: space-between;
  font-size: var(--fs-200);
  margin-bottom: var(--sp-1);
}
</style>
