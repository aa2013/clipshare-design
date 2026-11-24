<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CBottomNav from '../../components/cs/CBottomNav.vue';

/* 移动端导航：只展示毛玻璃悬浮底部导航这一件；
   顶栏与标签行属于小屏壳布局，不在组件库单列。 */
const { t } = useI18n();

const nav = ref(0);
const navItems = computed(() => [
  { icon: '#i-history', label: t('mobileLayout.nav.history') },
  { icon: '#i-devices', label: t('mobileLayout.nav.devices') },
  { icon: '#i-swap_vert', label: t('mobileLayout.nav.transfer') },
  { icon: '#i-settings', label: t('mobileLayout.nav.settings') },
]);
</script>

<template>
  <DemoSection :title="t('component.mobileNav.title')" :desc="t('component.mobileNav.desc')">
    <!-- 悬浮条 absolute 锚定最近的定位祖先：给一块 384 宽的小屏台面，
         宽度与真实小屏壳一致，胶囊滑动与浮起高度才不会失真 -->
    <div class="mnav-stage">
      <CBottomNav v-model="nav" :items="navItems" />
    </div>
  </DemoSection>
</template>

<style scoped>
.mnav-stage {
  position: relative;
  width: 100%;
  max-width: 384px;
  height: 160px;
  border-radius: var(--r-lg);
  background: var(--bg);
}
</style>
