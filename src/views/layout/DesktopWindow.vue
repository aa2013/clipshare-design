<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CToastHost from '../../components/cs/CToastHost.vue';
import { useWindowBackdrop } from '../../composables/useWindowBackdrop';
import { useGlass } from '../../composables/useGlass';
import type { SidebarSync } from './sidebarData';

/* 客户端窗口壳：标题栏（窗口点 / 应用标识 / 同步状态 / 外观动作组）+ 主体 + 浮层槽 + toast 宿主。
   容器规格二选一：desktop 1000×600（默认）或 mobile 384×679（design.md 定案，小屏壳用）。
   背景切换只作用于本窗口内容区，网页舞台背景不受影响。 */
const props = withDefaults(
  defineProps<{
    /** toast 宿主槽位标识，同页唯一 */
    hostId: string;
    /** 标题栏同步状态汇总；小屏壳等无同步语义的用法可省略 */
    sync?: SidebarSync;
    /** 窗口根节点附加类：用于调整标题栏或窗口级样式 */
    winClass?: string;
    /** true = 小屏容器 384×679 */
    mobile?: boolean;
  }>(),
  { sync: () => ({ done: 0, pending: 0, percent: 0 }), winClass: '', mobile: false },
);

const { t } = useI18n();

/* 窗口背景：渐变光晕 ↔ 纯色底；框架底色清空：顶栏 / 侧栏 / 底栏一起去底；
   毛玻璃总开关：全局状态（html.glass-off），与网页顶栏的按钮共用同一份 */
const { backdrop, chromeClear, toggle: toggleBackdrop, toggleChrome } = useWindowBackdrop();
const { glass, toggle: toggleGlass } = useGlass();

/* 顶部状态文案：有未同步条目时说「N 条待同步」，全部同步后才说「全部已同步」 */
const syncText = computed(() =>
  props.sync.pending > 0 ? t('sidebar.sync.pending', { n: props.sync.pending }) : t('sidebar.sync.done'),
);
</script>

<template>
  <!-- 整个窗口共用一张 mesh 底：标题栏、侧栏、主区都在同一层光晕之上，
       半透明的侧栏与标题栏才能透出同一份渐变 -->
  <div class="window sb-window mesh-bg" :class="[mobile ? 'window--mobile' : 'window--desktop', winClass]">
    <header class="win-bar">
      <div class="win-dots" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="win-brand"><span class="win-logo"></span><b>ClipShare</b></div>
      <div class="win-tail">
        <div class="win-status">
          <span class="dot" :class="sync.pending > 0 ? '' : 'ok'"></span>{{ syncText }}
        </div>
        <!-- 窗口外观动作组：右对齐，背景切换 + 框架底色清空 + 毛玻璃总开关 + 调用方传入的主题切换 -->
        <div class="win-chrome">
          <button
            class="icon-btn icon-btn--sm win-bg-btn"
            :class="{ 'is-plain': backdrop === 'plain' }"
            type="button"
            :aria-pressed="backdrop === 'mesh'"
            :title="t('winBg.label')"
            :aria-label="backdrop === 'mesh' ? t('winBg.toPlain') : t('winBg.toMesh')"
            @click="toggleBackdrop"
          >
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-blur_on" /></svg>
          </button>
          <!-- 清空框架底色：顶栏 / 侧栏 / 底栏一起变透明，只留渐变或纯色底 -->
          <button
            class="icon-btn icon-btn--sm win-chrome-btn"
            :class="{ 'is-cleared': chromeClear }"
            type="button"
            :aria-pressed="chromeClear"
            :title="t('winChrome.label')"
            :aria-label="chromeClear ? t('winChrome.restore') : t('winChrome.clear')"
            @click="toggleChrome"
          >
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-layers" /></svg>
          </button>
          <!-- 毛玻璃总开关：关闭后弹窗/浮层/框架全部退为实色底，与背景模式互不干扰 -->
          <button
            class="icon-btn icon-btn--sm win-glass-btn"
            :class="{ 'is-off': !glass }"
            type="button"
            :aria-pressed="glass"
            :title="t('glass.label')"
            :aria-label="glass ? t('glass.toOff') : t('glass.toOn')"
            @click="toggleGlass"
          >
            <svg class="icon icon-sm" aria-hidden="true"><use :href="glass ? '#i-visibility' : '#i-visibility_off'" /></svg>
          </button>
          <slot name="bar-end" />
        </div>
      </div>
    </header>
    <!-- 主体：侧栏与主区共享同一张底（渐变挂在窗口根节点），此处不再重复铺 -->
    <div class="win-body">
      <slot />
    </div>
    <!-- 浮层宿主（抽屉/弹窗）：绝对定位覆盖整个窗口，与真实页面同构 -->
    <slot name="overlays" />
    <CToastHost :host-id="hostId" />
  </div>
</template>
