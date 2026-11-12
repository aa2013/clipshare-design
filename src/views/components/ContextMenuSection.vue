<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';

/* 右键菜单演示：触发区只标 data-context，菜单本体与注册都在页面级，
   避免每个分节重复挂载全局浮层宿主。 */
const { t } = useI18n();
</script>

<template>
  <DemoSection :title="t('component.contextMenu.title')" :desc="t('component.contextMenu.desc')">
    <div class="ctx-panel">
      <div class="row row--click ctx-row" data-context="context-demo">
        <span class="app-ico"><svg class="icon bc-wechat" aria-hidden="true"><use href="#b-wechat" /></svg></span>
        <div class="grow">
          <div class="ellipsis ctx-title">{{ t('component.contextMenu.triggerTitle') }}</div>
          <div class="muted ctx-meta">{{ t('component.contextMenu.triggerMeta') }}</div>
        </div>
        <span class="ctx-hint" aria-hidden="true">
          <svg class="icon icon-sm"><use href="#i-more_horiz" /></svg>
        </span>
      </div>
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
.grow {
  flex: 1;
  min-width: 0;
}
.ctx-title {
  font-size: var(--fs-200);
}
.ctx-meta {
  font-size: var(--fs-100);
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
