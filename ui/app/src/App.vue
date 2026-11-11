<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { LOCALES, setLocale } from './i18n';
import { useTheme } from './composables/useTheme';
import ColorTuner from './components/tools/ColorTuner.vue';

const { t, locale } = useI18n();
const { dark, toggle } = useTheme();
</script>

<template>
  <header class="app-top">
    <div class="app-brand">
      <span class="app-logo" aria-hidden="true"></span>
      <div class="app-brand-text">
        <b>{{ t('app.title') }}</b>
        <span class="app-sub">{{ t('app.subtitle') }}</span>
      </div>
    </div>
    <nav class="app-nav">
      <RouterLink to="/design-system">{{ t('nav.designSystem') }}</RouterLink>
      <RouterLink to="/components">{{ t('nav.components') }}</RouterLink>
      <RouterLink to="/shell-variants">{{ t('nav.shellVariants') }}</RouterLink>
    </nav>
    <button class="theme-btn" type="button" @click="toggle">
      <svg class="icon icon--sm" aria-hidden="true">
        <use :href="dark ? '#i-light_mode' : '#i-dark_mode'" />
      </svg>
      <span>{{ dark ? t('theme.toLight') : t('theme.toDark') }}</span>
    </button>
    <div class="app-locale" role="group" :aria-label="t('locale.label')">
      <button
        v-for="l in LOCALES"
        :key="l.value"
        class="locale-btn"
        :class="{ 'is-on': locale === l.value }"
        type="button"
        :aria-pressed="locale === l.value"
        @click="setLocale(l.value)"
      >
        {{ l.label }}
      </button>
    </div>
  </header>
  <RouterView />
  <!-- 品牌调色盘：评审工具，全页面右上角悬浮 -->
  <ColorTuner />
</template>

<style scoped>
.app-top {
  --app-header-h: 60px; /* 自声明实际高度，供页面把内容区撑到视口剩余高度 */
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  /* 纵向 sp-3 使总高与评审页 pv-top（h1 自带 UA margin 撑高）一致，约 60px */
  padding: var(--sp-3) var(--sp-6);
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  /* 默认无边框（design.md 第 8 条）：顶栏靠模糊与阴影与内容分层，不画下缘线 */
  box-shadow: var(--shadow-pop);
}
.app-brand {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}
.app-logo {
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: var(--r-sm);
  background: linear-gradient(135deg, var(--grad-a), var(--grad-b));
}
/* 双行品牌区：大标题 + 副行，与评审页 pv-top 顶栏同构 */
.app-brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: var(--fs-400);
  font-weight: var(--fw-semibold);
  line-height: 1.2;
}
.app-sub {
  color: var(--muted);
  font-size: var(--fs-100);
  font-weight: var(--fw-medium);
}
.app-nav {
  margin-left: auto;
  display: flex;
  gap: var(--sp-1);
}
.app-nav a {
  color: var(--ink-2);
  text-decoration: none;
  font-size: var(--fs-200);
  padding: var(--sp-1) var(--sp-3);
  border-radius: var(--r);
}
.app-nav a:hover {
  color: var(--brand);
  background: var(--brand-softer);
}
.app-nav a.router-link-active {
  color: var(--brand);
  background: var(--brand-soft);
  font-weight: var(--fw-semibold);
}
/* 主题切换：与旧评审页 .theme-btn 同款（无边框文本钮，悬停 brand） */
.theme-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  border: none;
  background: transparent;
  color: var(--ink-2);
  font-size: var(--fs-200);
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--r);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease), color var(--dur-micro) var(--ease);
}
.theme-btn:hover {
  background: var(--surface-3);
  color: var(--brand);
}
/* 语言切换：文本按钮对（内嵌浏览器原生 select 弹层不可靠，改用自绘按钮） */
.app-locale {
  display: flex;
  gap: 2px;
  padding: 2px;
  background: var(--surface-2);
  border-radius: var(--r);
}
.locale-btn {
  border-radius: var(--r-sm);
  padding: 2px var(--sp-2);
  color: var(--ink-2);
  font-size: var(--fs-100);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease), color var(--dur-micro) var(--ease);
}
.locale-btn:hover {
  color: var(--brand);
  background: var(--surface-3);
}
.locale-btn.is-on {
  color: var(--brand);
  background: var(--surface);
  font-weight: var(--fw-semibold);
}
</style>
