<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DesktopSidebar from './layout/DesktopSidebar.vue';

/* 桌面端侧栏原型页：以真实 1000×600 客户端窗口呈现侧栏结构，
   导航、弹窗、toast 都在窗内真实可交互。 */
const { t } = useI18n();
</script>

<template>
  <main class="sb-page">
    <header class="sb-head">
      <h2><span class="no">09</span>{{ t('nav.layout') }}</h2>
      <p>{{ t('sidebar.page.desc') }}</p>
      <p class="sb-note">{{ t('sidebar.page.note') }}</p>
    </header>

    <!-- 窗口按原生 1000×600 呈现，不缩放，文字与间距可直接判读 -->
    <section class="sb-stage">
      <DesktopSidebar />
    </section>
  </main>
</template>
