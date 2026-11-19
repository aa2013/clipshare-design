<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CSeg from '../components/cs/CSeg.vue';
import { useScreenMode } from '../composables/useScreenMode';
import DesktopSidebar from './layout/DesktopSidebar.vue';
import MobileShell from './layout/MobileShell.vue';

/* 桌面端侧栏原型页：以真实 1000×600 客户端窗口呈现侧栏结构，
   导航、弹窗、toast 都在窗内真实可交互。
   大屏/小屏页签：进入页面按视口宽度初始化（<720 视为小屏）；现有内容均为大屏形态。 */
const { t } = useI18n();
const screen = useScreenMode();
</script>

<template>
  <main class="sb-page">
    <header class="sb-head">
      <h2><span class="no">09</span>{{ t('nav.layout') }}</h2>
      <p>{{ t('sidebar.page.desc') }}</p>
      <p class="sb-note">{{ t('sidebar.page.note') }}</p>
    </header>

    <!-- 大屏/小屏页签：小屏壳按 384×679 呈现移动端布局（底部导航） -->
    <nav class="sb-mode" :aria-label="t('screenMode.label')">
      <CSeg
        tabs
        :options="[t('screenMode.large'), t('screenMode.small')]"
        :model-value="screen === 'small' ? 1 : 0"
        @update:model-value="screen = $event ? 'small' : 'large'"
      />
    </nav>

    <!-- 窗口按原生尺寸呈现，不缩放，文字与间距可直接判读 -->
    <section class="sb-stage">
      <DesktopSidebar v-if="screen === 'large'" />
      <MobileShell v-else />
    </section>
  </main>
</template>
