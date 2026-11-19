<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DesktopWindow from './DesktopWindow.vue';

/* 小屏客户端壳：384×679（design.md 定案，与大屏适配下限同一口径，共用同一组 token）。
   沿用大屏窗口的框架材质（win-class="sb-d-window"）与外观动作组；
   页面内容待后续按小屏独立布局填充，先给空态占位。 */
const { t } = useI18n();
</script>

<template>
  <DesktopWindow host-id="mobile-shell" mobile win-class="sb-d-window">
    <div class="mobile-empty">
      <svg class="icon mobile-empty-ico" aria-hidden="true"><use href="#i-tablet" /></svg>
      <p class="mobile-empty-title">{{ t('mobileShell.empty') }}</p>
      <p class="mobile-empty-note">{{ t('mobileShell.note') }}</p>
    </div>
  </DesktopWindow>
</template>

<style scoped>
/* 空态居中：占位说明，不模拟任何假交互 */
.mobile-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  padding: var(--sp-6);
  text-align: center;
}
.mobile-empty-ico {
  width: 28px;
  height: 28px;
  color: var(--faint);
}
.mobile-empty-title {
  margin: 0;
  font-size: var(--fs-300);
  font-weight: var(--fw-medium);
  color: var(--muted);
}
.mobile-empty-note {
  margin: 0;
  font-size: var(--fs-100);
  color: var(--faint);
  font-variant-numeric: tabular-nums;
}
</style>
