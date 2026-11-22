<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CBottomNav from '../../components/cs/CBottomNav.vue';
import CChipRow from '../../components/cs/CChipRow.vue';
import CMobileBar from '../../components/cs/CMobileBar.vue';
import CRingProgress from '../../components/cs/CRingProgress.vue';
import CSheet from '../../components/cs/CSheet.vue';
import { useSyncDemo } from '../../composables/useSyncDemo';
import DesktopWindow from './DesktopWindow.vue';

/* 小屏客户端壳：384×679（design.md 定案，与大屏适配下限同一口径，共用同一组 token）。
   按移动端惯例组织：顶栏 = 节图标 + 节名（不放应用名，底部导航承担节切换），
   快捷栏 chip 行是历史节的筛选条（只在该节出现），底部导航 = 历史/设备/传输/设置
   （规则为大屏侧栏专属，不进小屏）。
   默认主区空占位（「布局」页只呈现导航结构，不搬页面内容）；
   提供 #main 插槽即进入内容模式：外部渲染真实页面内容（含自己的筛选 chip 行），
   内部装饰 chip 行让位；#overlays 透传给 DesktopWindow，页面浮层可进窗体。 */

const { t } = useI18n();
const { syncPhase, syncDone, syncPercent, syncTotal, deviceSync } = useSyncDemo();

/* 底部导航：CBottomNav 吃下标，节名/节图标走 computed 双向换算 */
export type MobileSection = 'history' | 'devices' | 'transfer' | 'settings';
const NAV_ITEMS: ReadonlyArray<{ key: MobileSection; icon: string }> = [
  { key: 'history', icon: '#i-history' },
  { key: 'devices', icon: '#i-devices' },
  { key: 'transfer', icon: '#i-swap_vert' },
  { key: 'settings', icon: '#i-settings' },
];
const section = ref<MobileSection>('history');
const sectionIndex = computed({
  get: () => NAV_ITEMS.findIndex((item) => item.key === section.value),
  set: (index: number) => {
    section.value = NAV_ITEMS[index].key;
  },
});
const navItems = computed(() => NAV_ITEMS.map((item) => ({ icon: item.icon, label: t(`mobileLayout.nav.${item.key}`) })));

/** 顶栏图标与标题：跟随当前节（移动端惯例），切换时随组件内过渡轻淡入出 */
const sectionIcon = computed(() => NAV_ITEMS[sectionIndex.value].icon);
const sectionLabel = computed(() => t(`mobileLayout.nav.${section.value}`));

/* 历史·快捷栏 chip：与桌面快捷栏同一组初始条目，只随历史节出现；
   色块走窗口作用域的中间明度档（--sb-d-*，见 sidebar.css .sb-window），品牌色用填充档 */
const quickActive = ref('all');
const chipItems = computed(() => [
  { key: 'all', label: t('sidebar.side.quick.all'), color: 'var(--brand-fill)' },
  { key: 'work', label: t('sidebar.tags.work'), color: 'var(--sb-d-info)' },
  { key: 'link', label: t('sidebar.tags.link'), color: 'var(--sb-d-success)' },
  { key: 'fav', label: t('sidebar.tags.fav'), color: 'var(--sb-d-warning)' },
]);

/* 同步 pill → 底部面板：各端同步进度 */
const syncSheetOpen = ref(false);

/** 插槽契约：#main 提供即进入内容模式（页面页），#overlays 透传页面浮层 */
defineSlots<{
  main?: (props: { section: MobileSection }) => unknown;
  overlays?: () => unknown;
}>();
</script>

<template>
  <DesktopWindow host-id="mobile-shell" mobile win-class="sb-d-window">
    <div class="mb-root">
      <CMobileBar :title="sectionLabel" :icon="sectionIcon">
        <template #trailing>
          <!-- 同步 pill：点击展开各端同步进度（bottom sheet） -->
          <button class="mb-sync" type="button" :aria-label="t('sidebar.sync.label')" @click="syncSheetOpen = true">
            <Transition name="mb-fade" mode="out-in">
              <span v-if="syncPhase === 'running'" key="run" class="mb-sync-line">
                <CRingProgress :value="syncPercent" :label="t('sidebar.sync.label')" />
                <b class="mb-sync-num">{{ syncDone }}/{{ syncTotal }}</b>
              </span>
              <span v-else key="done" class="mb-sync-line mb-sync-ok">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check_circle" /></svg>
              </span>
            </Transition>
          </button>
        </template>
      </CMobileBar>

      <!-- 快捷栏 chip 行：历史节的筛选条，只在该节出现；内容模式（#main 插槽）由外部自渲染真筛选行 -->
      <Transition name="mb-fade">
        <CChipRow v-if="section === 'history' && !$slots.main" v-model="quickActive" :items="chipItems" />
      </Transition>

      <!-- 主区：默认空占位（布局页只演示导航结构）；提供 #main 插槽即渲染外部真实内容；
           底部悬浮条压住约 72px，留出滚动呼吸 -->
      <div class="mb-main">
        <slot v-if="$slots.main" name="main" :section="section" />
      </div>

      <CBottomNav v-model="sectionIndex" :items="navItems" />
    </div>

    <template #overlays>
      <!-- 同步进度面板：实色微渐变底部面板，与抽屉/sheet 材质规范一致 -->
      <CSheet :open="syncSheetOpen" @update:open="syncSheetOpen = $event">
        <div class="mb-sheet">
          <h3>{{ t('sidebar.sync.devices') }}</h3>
          <div v-for="device in deviceSync" :key="device.key" class="mb-sheet-row">
            <span class="app-ico mb-sheet-ico">
              <svg class="icon" aria-hidden="true"><use :href="`#b-${device.platform}`" /></svg>
            </span>
            <span class="mb-sheet-main">
              <b>{{ t(`sidebar.device.${device.key}`) }}</b>
              <span class="mb-sheet-sub">{{ t(`sidebar.devices.proto.${device.protocol}`) }}</span>
            </span>
            <Transition name="mb-fade" mode="out-in">
              <span v-if="!device.complete" key="run" class="mb-sync-line">
                <CRingProgress :value="device.percent" :size="16" :label="t(`sidebar.device.${device.key}`)" />
                <b class="mb-sync-num">{{ device.done }}/{{ device.total }}</b>
              </span>
              <span v-else key="ok" class="mb-sync-line mb-sync-ok">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check_circle" /></svg>
                <span>{{ t('sidebar.sync.done') }}</span>
              </span>
            </Transition>
          </div>
        </div>
      </CSheet>
      <!-- 页面浮层透传：调用方的 sheet/弹窗进同一窗体浮层宿主 -->
      <slot name="overlays" />
    </template>
  </DesktopWindow>
</template>

<style scoped>
/* 壳内容根：顶栏 / chip 行 / 主区竖排，win-body 是横向 flex，这里撑满成纵向 */
.mb-root {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* 主区：空占位滚动面；底部给足悬浮导航的空间 */
.mb-main {
  flex: 1;
  min-height: 0;
  padding: var(--sp-2) var(--sp-4) 88px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* 同步 pill：ink 8% 淡底胶囊（浮层内的次级按钮底规范），按压轻缩反馈 */
.mb-sync {
  display: inline-flex;
  align-items: center;
  padding: var(--sp-1) var(--sp-2);
  border: none;
  border-radius: var(--r-full);
  background: color-mix(in srgb, var(--ink) 8%, transparent);
  color: var(--ink);
  font-size: var(--fs-100);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease), transform var(--dur-micro) var(--ease);
}
.mb-sync:hover {
  background: color-mix(in srgb, var(--ink) 12%, transparent);
}
.mb-sync:active {
  transform: scale(0.94);
}
.mb-sync-line {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
}
.mb-sync-num {
  font-variant-numeric: tabular-nums;
}
.mb-sync-ok {
  color: var(--success);
}
.mb-fade-enter-active,
.mb-fade-leave-active {
  transition: opacity var(--dur-micro) var(--ease);
}
.mb-fade-enter-from,
.mb-fade-leave-to {
  opacity: 0;
}

/* 同步 sheet */
.mb-sheet {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-4) var(--sp-5);
}
.mb-sheet h3 {
  margin: 0;
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}
.mb-sheet-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.mb-sheet-ico {
  flex: none;
}
.mb-sheet-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: var(--lh-snug);
}
.mb-sheet-main b {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
}
.mb-sheet-sub {
  font-size: var(--fs-100);
  color: var(--muted);
}
</style>
