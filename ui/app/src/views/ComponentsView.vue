<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ButtonsSection from './components/ButtonsSection.vue';
import ChipsSection from './components/ChipsSection.vue';
import InputsSection from './components/InputsSection.vue';
import XferSection from './components/XferSection.vue';
import RowsSection from './components/RowsSection.vue';
import MiniWindowSection from './components/MiniWindowSection.vue';
import CContextMenu from '../components/cs/CContextMenu.vue';
import CToastHost from '../components/cs/CToastHost.vue';
import { useContextMenu } from '../composables/useContextMenu';
import { useToast } from '../composables/useToast';

/* 组件库平铺页：全组件一页呈现（对齐旧 08 节），浮层/Toast/右键挂在页级或迷你窗宿主 */
const { t } = useI18n();
const { toast } = useToast();

/* 右键菜单只注册 labelKey，渲染时翻译——语言切换即时生效，无需重建注册表 */
useContextMenu({
  card: [
    { icon: 'open_in_new', labelKey: 'common.open', onClick: () => toast(t('component.menu.opened'), 'ok') },
    { icon: 'content_copy', labelKey: 'common.copy', onClick: () => toast(t('common.copied'), 'ok') },
    { icon: 'keep', labelKey: 'component.menu.pin', onClick: () => toast(t('component.menu.pinned'), 'ok') },
    { sep: true },
    { icon: 'delete', labelKey: 'common.delete', danger: true, onClick: () => toast(t('component.menu.deleted'), 'err') },
  ],
});
</script>

<template>
  <main class="cp">
    <header class="cp-head">
      <h2><span class="no">08</span>{{ t('nav.components') }}</h2>
      <p class="cp-note">{{ t('componentsPage.note') }}</p>
    </header>
    <div class="cp-stack">
      <ButtonsSection />
      <ChipsSection />
      <InputsSection />
      <XferSection />
      <RowsSection />
      <MiniWindowSection />
    </div>
    <CContextMenu />
    <CToastHost host-id="page" />
  </main>
</template>

<style scoped>
.cp {
  position: relative; /* 页级右键菜单/toast 的定位容器 */
  max-width: 1100px;
  margin: 0 auto;
  padding: var(--sp-8) var(--sp-6);
}
.cp-head h2 {
  font-size: var(--fs-500);
  font-weight: var(--fw-semibold);
}
.cp-head .no {
  color: var(--brand);
  margin-right: var(--sp-2);
  font-variant-numeric: tabular-nums;
}
.cp-note {
  margin-top: var(--sp-2);
  color: var(--muted);
  font-size: var(--fs-200);
  max-width: 72ch;
}
.cp-stack {
  margin-top: var(--sp-6);
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
</style>
