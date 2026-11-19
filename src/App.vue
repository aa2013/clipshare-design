<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { LOCALES, setLocale, type AppLocale } from './i18n';
import { useTheme } from './composables/useTheme';
import { useGlass } from './composables/useGlass';
import ColorTuner from './components/tools/ColorTuner.vue';
import CBackTop from './components/cs/CBackTop.vue';
import CSelect from './components/cs/CSelect.vue';

const { t, locale } = useI18n();
const { dark, toggle } = useTheme();
/* 毛玻璃总开关：全局状态（html.glass-off），与窗口顶栏的按钮共用同一份 */
const { glass, toggle: toggleGlass } = useGlass();

/* 顶栏悬浮效果随滚动进度渐进出现：吸顶（scrollY=0）无阴影无玻璃底，
   下滚逐渐增强，滚过 SCROLL_RANGE 后达到满档并保持；上滚由 scrollY 双向映射自然渐隐。 */
/** 滚动距离达到该值（px）时悬浮效果满档 */
const SCROLL_RANGE = 150;
/** 悬浮进度系数 0–1，写入顶栏根元素 CSS 变量 --head-float 供样式插值 */
const headEl = ref<HTMLElement | null>(null);

function applyFloat(): void {
  const v = Math.min(1, Math.max(0, window.scrollY / SCROLL_RANGE));
  headEl.value?.style.setProperty('--head-float', v.toFixed(4));
}

onMounted(() => {
  applyFloat(); // 刷新时页面可能已处于滚动中段，挂载即同步一次
  window.addEventListener('scroll', applyFloat, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', applyFloat);
});
</script>

<template>
  <header ref="headEl" class="app-top">
    <div class="app-brand">
      <span class="app-logo" aria-hidden="true"></span>
      <div class="app-brand-text">
        <b>{{ t('app.title') }}</b>
        <span class="app-sub">{{ t('app.subtitle') }}</span>
      </div>
    </div>
    <nav class="app-nav">
      <RouterLink to="/design-system">
        <svg class="icon" aria-hidden="true"><use href="#i-palette" /></svg>
        <span class="app-nav-label">{{ t('nav.designSystem') }}</span>
      </RouterLink>
      <RouterLink to="/components">
        <svg class="icon" aria-hidden="true"><use href="#i-grid_view" /></svg>
        <span class="app-nav-label">{{ t('nav.components') }}</span>
      </RouterLink>
      <RouterLink to="/layout">
        <svg class="icon" aria-hidden="true"><use href="#i-layers" /></svg>
        <span class="app-nav-label">{{ t('nav.layout') }}</span>
      </RouterLink>
      <RouterLink to="/pages">
        <svg class="icon" aria-hidden="true"><use href="#i-description" /></svg>
        <span class="app-nav-label">{{ t('nav.pages') }}</span>
      </RouterLink>
    </nav>
    <div class="app-side">
      <!-- 毛玻璃总开关：一键切换全部浮层/面板的毛玻璃底，关闭后退为实色 -->
      <button
        class="theme-btn"
        type="button"
        :aria-pressed="glass"
        :title="t('glass.label')"
        @click="toggleGlass"
      >
        <svg class="icon icon--sm" aria-hidden="true">
          <use :href="glass ? '#i-visibility' : '#i-visibility_off'" />
        </svg>
        <span class="theme-btn-label">{{ t('glass.label') }}</span>
      </button>
      <button class="theme-btn" type="button" @click="toggle">
        <svg class="icon icon--sm" aria-hidden="true">
          <use :href="dark ? '#i-light_mode' : '#i-dark_mode'" />
        </svg>
        <span class="theme-btn-label">{{ dark ? t('theme.toLight') : t('theme.toDark') }}</span>
      </button>
      <!-- 语言切换：复用 CSelect 下拉；触发器补语言图标，小屏只留图标 -->
      <CSelect
        class="app-locale"
        teleport
        :model-value="locale"
        :options="LOCALES"
        :aria-label="t('locale.label')"
        @update:model-value="setLocale($event as AppLocale)"
      >
        <template #trigger="{ label }">
          <span class="app-locale-value">
            <svg class="icon icon-sm" viewBox="0 -960 960 960" aria-hidden="true">
              <path d="m476-80 182-480h84L924-80h-84l-43-122H603L560-80h-84ZM160-200l-56-56 202-202q-35-35-63.5-80T190-640h84q20 39 40 68t48 58q33-33 68.5-92.5T484-720H40v-80h280v-80h80v80h280v80H564q-21 72-63 148t-83 116l96 98-30 82-122-125-202 201Zm468-72h144l-72-204-72 204Z" />
            </svg>
            <span class="cselect-value">{{ label }}</span>
          </span>
        </template>
      </CSelect>
    </div>
  </header>
  <!-- 页面级转场：淡入 + 轻微上移，--dur-page 350ms（tokens 动效规范"页面级切换"档） -->
  <RouterView v-slot="{ Component }">
    <Transition name="page" mode="out-in">
      <component :is="Component" />
    </Transition>
  </RouterView>
  <!-- 品牌调色盘：评审工具，全页面右上角悬浮 -->
  <ColorTuner />
  <!-- 回到顶部：全站悬浮钮，滚过一屏后出现 -->
  <CBackTop />
</template>

<style scoped>
.app-top {
  --head-float: 0; /* 滚动进度系数 0–1，JS 写入；缺省 0 = 吸顶无悬浮 */
  --app-header-h: 60px; /* 自声明实际高度，供页面把内容区撑到视口剩余高度 */
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  /* 纵向 sp-3 使总高与评审页 pv-top（h1 自带 UA margin 撑高）一致，约 60px */
  padding: var(--sp-3) var(--sp-6);
  /* 悬浮效果随 --head-float（0–1，JS 按滚动进度写入）插值：
     吸顶时阴影与玻璃底全透明，滚过 160px 后达到满档（alpha 与 tokens.css 的
     --shadow-pop / --glass-bg 定案值一致）。色值 token 是逗号三元组，
     须用 rgba(var(--c), alpha) 旧式逗号语法——rgb(三元组 / alpha) 混写是无效 CSS */
  background: rgba(var(--glass-bg-c), calc(0.22 * var(--head-float)));
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  /* 默认无边框（design.md 第 8 条）：顶栏靠模糊与阴影与内容分层，不画下缘线 */
  box-shadow:
    0 4px 12px rgba(var(--shadow-pop-c), calc(var(--shadow-pop-a1) * var(--head-float))),
    0 12px 32px rgba(var(--shadow-pop-c), calc(var(--shadow-pop-a2) * var(--head-float)));
}
/* 毛玻璃关闭：顶栏失去模糊兜底，悬浮底色提到近实色，下滚内容经过时仍压得住文字 */
html.glass-off .app-top {
  background: rgba(var(--glass-bg-c), calc(0.96 * var(--head-float)));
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
/* 导航绝对定位居中：左右两侧（品牌区 / 主题+语言）体量不等，flex 挤压会导致偏移，
   定位居中保证三链接恒在顶栏水平中线；条目间距用 sp-4 拉开 */
.app-nav {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: var(--sp-4);
}
/* 右侧动作区：主题切换 + 语言下拉，flex 布局下 margin-left:auto 推到最右 */
.app-side {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}
/* 页面切换转场：旧页淡出、新页淡入并从下方 12px 浮起 */
.page-enter-active,
.page-leave-active {
  transition: opacity var(--dur-page) var(--ease), transform var(--dur-page) var(--ease);
}
.page-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.page-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
/* 导航条目：fs-500 页面标题档，图标与文字水平排列 */
.app-nav a {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
  color: var(--ink-2);
  text-decoration: none;
  font-size: var(--fs-400);
  font-weight: var(--fw-semibold);
  padding: var(--sp-1) var(--sp-3);
  border-radius: var(--r);
}
.app-nav a:hover {
  color: var(--brand);
  background: var(--brand-softer);
}
.app-nav a.router-link-active {
  color: var(--brand-soft-ink);
  background: color-mix(in srgb, var(--brand-soft) 70%, transparent);
  font-weight: var(--fw-semibold);
}

/* ---- 小屏适配 ----
   ≤960px：导航只留图标（文字溢出顶栏），副标题收起；
   ≤560px：主题钮只留图标，内边距收紧；
   ≤480px：品牌文字收起（logo 足以识别）——导航绝对居中，与品牌文字在 <424px 会相撞 */
@media (max-width: 960px) {
  .app-nav {
    gap: var(--sp-1);
  }
  .app-nav-label {
    display: none;
  }
  .app-nav a {
    padding: var(--sp-2);
  }
  .app-sub {
    display: none;
  }
  .app-top {
    padding: var(--sp-2) var(--sp-4);
  }
}
@media (max-width: 560px) {
  .app-top {
    gap: var(--sp-2);
    padding: var(--sp-2) var(--sp-3);
  }
  .app-brand-text b {
    font-size: var(--fs-300);
  }
  /* 主题钮只留图标，文字省给窄屏 */
  .theme-btn-label {
    display: none;
  }
  .theme-btn {
    padding: var(--sp-2);
  }
}
@media (max-width: 480px) {
  .app-brand-text {
    display: none;
  }
  /* 窄屏导航改随流左对齐：绝对居中会与右侧动作组相撞（384 基准只剩几像素），
     左对齐后 logo→导航→右侧图标自然排开，仍余 40px 以上 */
  .app-nav {
    position: static;
    transform: none;
  }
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
/* 语言切换下拉：收窄 CSelect 触发器，与顶栏文本钮体量一致 */
.app-locale {
  min-width: 0;
}
.app-locale-value {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  min-width: 0;
}
.app-locale :deep(.cselect-trigger) {
  min-width: 0;
  padding: 0 var(--sp-2);
}
/* 小屏只留语言图标：文字与下拉箭头收起，触发器收成方形图标钮 */
@media (max-width: 560px) {
  .app-locale :deep(.cselect-trigger) {
    width: 32px;
    min-width: 32px;
    padding: 0;
    justify-content: center;
  }
  .app-locale :deep(.cselect-value),
  .app-locale :deep(.cselect-arrow) {
    display: none;
  }
}
</style>
