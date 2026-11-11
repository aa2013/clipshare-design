<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DesktopSidebar, { type SidebarPage } from './layout/DesktopSidebar.vue';

/* 页面原型入口：以真实 1000×600 客户端窗口承载各业务页面。
   侧栏底部三个入口与快捷栏都能切页，主区按 page 换内容——
   当前除「历史」给了一版示意列表外，其余页面留占位，后续逐个填充。 */
const { t } = useI18n();

const page = ref<SidebarPage>('history');

/** 页面标题与说明：占位页共用同一套版式 */
const PAGE_META: Record<SidebarPage, { titleKey: string; descKey: string }> = {
  history: { titleKey: 'pages.history.title', descKey: 'pages.history.desc' },
  rules: { titleKey: 'pages.rules.title', descKey: 'pages.rules.desc' },
  devices: { titleKey: 'pages.devices.title', descKey: 'pages.devices.desc' },
  settings: { titleKey: 'pages.settings.title', descKey: 'pages.settings.desc' },
};
</script>

<template>
  <main class="sb-page">
    <header class="sb-head">
      <h2><span class="no">10</span>{{ t('nav.pages') }}</h2>
      <p>{{ t('pagesPage.desc') }}</p>
      <p class="sb-note">{{ t('pagesPage.note') }}</p>
    </header>

    <!-- 窗口按原生 1000×600 呈现，不缩放，文字与间距可直接判读 -->
    <section class="sb-stage">
      <DesktopSidebar v-model:page="page">
        <template #page="{ page: current }">
          <div class="pg-head">
            <h4>{{ t(PAGE_META[current].titleKey) }}</h4>
            <p class="muted">{{ t(PAGE_META[current].descKey) }}</p>
          </div>

          <!-- 占位：后续每个页面替换成真实内容 -->
          <div class="pg-placeholder">
            <svg class="icon" aria-hidden="true"><use href="#i-description" /></svg>
            <span>{{ t('pages.placeholder') }}</span>
          </div>
        </template>
      </DesktopSidebar>
    </section>
  </main>
</template>

<style scoped>
.pg-head {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding-bottom: var(--sp-3);
}
.pg-head h4 {
  font-size: var(--fs-400);
  font-weight: var(--fw-semibold);
}
.pg-head p {
  font-size: var(--fs-200);
}
.pg-placeholder {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  color: var(--faint);
  font-size: var(--fs-200);
  border-radius: var(--r);
  border: 1px dashed var(--line-2);
}
.pg-placeholder .icon {
  width: 24px;
  height: 24px;
  opacity: 0.5;
}
</style>
