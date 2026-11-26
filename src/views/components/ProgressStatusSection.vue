<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CProgressStatus from '../../components/cs/CProgressStatus.vue';
import CSyncChip from '../../components/cs/CSyncChip.vue';
import { useToast } from '../../composables/useToast';

/* 进度状态：小屏顶栏同步 pill 与行内读数（同步 / 文件传输）共用同一内容件 */
const { t } = useI18n();
const { toast } = useToast();

function onChipClick(): void {
  toast(t('component.progressStatus.chipClick'), 'ok');
}
</script>

<template>
  <DemoSection :title="t('component.progressStatus.title')" :desc="t('component.progressStatus.desc')">
    <div class="ps-grid">
      <div class="ps-group">
        <span class="ps-cap">{{ t('component.progressStatus.chipCap') }}</span>
        <div class="ps-row">
          <CSyncChip :done="52" :total="140" :percent="37" @click="onChipClick" />
          <CSyncChip :done="140" :total="140" :percent="100" @click="onChipClick" />
        </div>
      </div>

      <div class="ps-group">
        <span class="ps-cap">{{ t('component.progressStatus.inlineCap') }}</span>
        <div class="ps-row">
          <CProgressStatus :percent="37" :label="t('sidebar.sync.label')" :aria-label="t('sidebar.sync.label')">
            <template #value>52/140</template>
          </CProgressStatus>
          <CProgressStatus :percent="100" :done-label="t('sidebar.sync.done')" :aria-label="t('sidebar.sync.label')" />
        </div>
      </div>

      <div class="ps-group">
        <span class="ps-cap">{{ t('component.progressStatus.rowCap') }}</span>
        <div class="ps-row">
          <CProgressStatus :percent="37" :size="16" :aria-label="t('sidebar.device.d2')">
            <template #value>52/140</template>
          </CProgressStatus>
          <CProgressStatus :percent="100" :size="16" :done-label="t('sidebar.sync.done')" :aria-label="t('sidebar.device.d2')" />
        </div>
      </div>

      <div class="ps-group">
        <span class="ps-cap">{{ t('component.progressStatus.transferCap') }}</span>
        <div class="ps-row">
          <CProgressStatus :percent="62" :label="t('sidebar.side.status.transfer')" :aria-label="t('sidebar.side.status.transfer')">
            <template #value><span class="ps-dot" aria-hidden="true">·</span>3.2 MB/s</template>
          </CProgressStatus>
          <CProgressStatus :percent="100" :complete="true" :done-label="t('sidebar.side.status.done')" :aria-label="t('sidebar.side.status.transfer')" />
        </div>
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.ps-grid {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-4) var(--sp-6);
}
.ps-group {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  min-width: 220px;
}
.ps-cap {
  font-size: var(--fs-100);
  color: var(--muted);
}
.ps-row {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  min-height: 24px;
}
.ps-dot {
  color: var(--faint);
}
</style>
