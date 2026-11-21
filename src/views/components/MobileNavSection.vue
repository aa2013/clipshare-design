<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CBottomNav from '../../components/cs/CBottomNav.vue';
import CChipRow from '../../components/cs/CChipRow.vue';
import CMobileBar from '../../components/cs/CMobileBar.vue';

/* 移动端导航：小屏客户端壳的顶栏 / 标签行 / 底部导航三件套 */
const { t } = useI18n();

const nav = ref(0);
const navItems = computed(() => [
  { icon: '#i-history', label: t('mobileLayout.nav.history') },
  { icon: '#i-devices', label: t('mobileLayout.nav.devices') },
  { icon: '#i-swap_vert', label: t('mobileLayout.nav.transfer') },
  { icon: '#i-settings', label: t('mobileLayout.nav.settings') },
]);

const chip = ref('all');
const chipItems = computed(() => [
  { key: 'all', label: t('sidebar.side.quick.all'), color: 'var(--brand-fill)' },
  { key: 'work', label: t('sidebar.tags.work'), color: 'var(--info)' },
  { key: 'link', label: t('sidebar.tags.link'), color: 'var(--success)' },
  { key: 'fav', label: t('sidebar.tags.fav'), color: 'var(--warning)' },
]);
</script>

<template>
  <DemoSection :title="t('component.mobileNav.title')" :desc="t('component.mobileNav.desc')">
    <!-- 顶栏：品牌标形态（logo 渐变块）与节图标形态（图标 + 节名，小屏壳用法） -->
    <div class="demo-row">
      <CMobileBar :title="t('app.title')" class="mnav-bar" />
    </div>
    <div class="demo-row">
      <CMobileBar :title="t('mobileLayout.nav.history')" icon="#i-history" class="mnav-bar" />
    </div>

    <!-- 色点标签行：横向滚动，选中实色 brand-soft；演示在 .sb-window 作用域外，故用语义色 token -->
    <div class="demo-row">
      <CChipRow v-model="chip" :items="chipItems" />
    </div>

    <!-- 底部导航：毛玻璃悬浮条，需要相对定位容器呈现悬浮效果 -->
    <div class="demo-row">
      <div class="mnav-stage">
        <CBottomNav v-model="nav" :items="navItems" />
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.mnav-bar {
  border-radius: var(--r);
  background: var(--surface-2);
}
.mnav-stage {
  position: relative;
  width: 100%; /* demo-row 是 flex，显式撑满避免绝对定位的悬浮条把台面收缩到 0 宽 */
  height: 180px;
  border-radius: var(--r-lg);
  background: var(--bg);
}
</style>
