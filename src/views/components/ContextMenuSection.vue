<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CListRow from '../../components/cs/CListRow.vue';
import DemoSection from '../../components/cs/DemoSection.vue';

/* 右键菜单演示：触发区只标 data-context，菜单本体与注册都在页面级，
   避免每个分节重复挂载全局浮层宿主。 */
const { t } = useI18n();
</script>

<template>
  <DemoSection :title="t('component.contextMenu.title')" :desc="t('component.contextMenu.desc')">
    <div class="ctx-panel">
      <CListRow ripple clickable class="ctx-row" data-context="context-demo">
        <template #icon>
          <svg class="icon bc-wechat" aria-hidden="true"><use href="#b-wechat" /></svg>
        </template>
        <span class="c-list-row-title ellipsis">{{ t('component.contextMenu.triggerTitle') }}</span>
        <span class="c-list-row-desc">{{ t('component.contextMenu.triggerMeta') }}</span>
        <template #action>
          <span class="ctx-hint" aria-hidden="true">
            <svg class="icon icon-sm"><use href="#i-more_horiz" /></svg>
          </span>
        </template>
      </CListRow>
    </div>
    <p class="ctx-note">{{ t('component.contextMenu.note') }}</p>
  </DemoSection>
</template>

<style scoped>
.ctx-panel {
  max-width: 460px;
  padding: var(--sp-2);
  border-radius: var(--r);
  background: var(--surface-2);
}
.ctx-row {
  cursor: context-menu;
}
.ctx-hint {
  display: inline-flex;
  flex: none;
  color: var(--muted);
}
.ctx-note {
  margin-top: var(--sp-3);
  color: var(--muted);
  font-size: var(--fs-100);
}
</style>
