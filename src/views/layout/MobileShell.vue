<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CBottomNav from '../../components/cs/CBottomNav.vue';
import CChipRow from '../../components/cs/CChipRow.vue';
import CMobileBar from '../../components/cs/CMobileBar.vue';
import CRingProgress from '../../components/cs/CRingProgress.vue';
import CSeg from '../../components/cs/CSeg.vue';
import CSheet from '../../components/cs/CSheet.vue';
import CSkeleton from '../../components/cs/CSkeleton.vue';
import CXferBar from '../../components/cs/CXferBar.vue';
import { useSyncDemo } from '../../composables/useSyncDemo';
import { useToast } from '../../composables/useToast';
import DesktopWindow from './DesktopWindow.vue';
import { formatSize, stopXfer, xferItems } from '../pages/xferStore';

/* 小屏客户端壳：384×679（design.md 定案，与大屏适配下限同一口径，共用同一组 token）。
   按移动端惯例组织：顶栏标题跟随当前节（不放应用名，底部导航已承担节切换），
   快捷栏 chip 行是历史节的筛选条（只在该节出现），底部导航 = 历史/设备/传输/设置
   （规则为大屏侧栏专属，不进小屏）。
   主区只演示导航结构：历史/设备/设置为骨架占位，传输节直接呈现 xferStore 实时队列。 */

const HOST_ID = 'mobile-shell';
const { t } = useI18n();
const { toast } = useToast(HOST_ID);
const { syncPhase, syncDone, syncPercent, syncTotal, deviceSync } = useSyncDemo();

/* 底部导航：CBottomNav 吃下标，节名走 computed 双向换算 */
type MobileSection = 'history' | 'devices' | 'transfer' | 'settings';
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

/** 顶栏标题：跟随当前节名（移动端惯例），底部导航与主区不再重复出现节名 */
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

/* 传输节：发送/接收分段 + 队列清单（xferStore 循环演示，拖拽发起的一次性项同样出现在这里） */
const xferSeg = ref(0);
const xferSegItems = computed(() => xferItems.value.filter((item) => item.direction === (xferSeg.value ? 'receive' : 'send')));

/** 传输行右侧文案：running 速率 / stopped 已停止 / done 传输完成（✓ 停留 1s 后移除） */
function xferRight(item: (typeof xferItems.value)[number]): string {
  if (item.status === 'running') return `${item.mbps.toFixed(1)} MB/s`;
  return t(item.status === 'stopped' ? 'sidebar.side.status.stopped' : 'sidebar.side.status.done');
}

/** 停止单个文件：该行转为「已停止」，其余继续 */
function stopTransfer(id: number): void {
  stopXfer(id);
  toast(t('sidebar.side.status.stopped'), 'warn');
}

/* 同步 pill → 底部面板：各端同步进度 */
const syncSheetOpen = ref(false);
</script>

<template>
  <DesktopWindow host-id="mobile-shell" mobile win-class="sb-d-window">
    <div class="mb-root">
      <CMobileBar :title="sectionLabel" logo>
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

      <!-- 快捷栏 chip 行：历史节的筛选条，只在该节出现；显隐随节淡入淡出 -->
      <Transition name="mb-fade">
        <CChipRow v-if="section === 'history'" v-model="quickActive" :items="chipItems" />
      </Transition>

      <!-- 主区：随底部导航切换节（out-in 过渡）；底部悬浮条压住约 72px，滚动内容留出呼吸 -->
      <div class="mb-main">
        <Transition name="mb-sec" mode="out-in">
          <div :key="section" class="mb-sec">
            <template v-if="section === 'transfer'">
              <CSeg v-model="xferSeg" class="mb-xfer-seg" :options="[t('mobileLayout.send'), t('mobileLayout.receive')]" />
              <div v-if="xferSegItems.length" class="mb-xfer-list">
                <div v-for="item in xferSegItems" :key="item.id" class="mb-xfer-row">
                  <div class="mb-xfer-head">
                    <b>{{ item.name }}</b>
                    <span class="mb-xfer-peer">{{ t(`sidebar.device.${item.peerKey}`) }}</span>
                    <button
                      v-if="item.status === 'running'"
                      class="icon-btn icon-btn--sm"
                      type="button"
                      :aria-label="t('sidebar.side.status.stopped')"
                      @click="stopTransfer(item.id)"
                    >
                      <svg class="icon icon-sm" aria-hidden="true"><use href="#i-stop" /></svg>
                    </button>
                  </div>
                  <CXferBar
                    :value="item.progress"
                    :left="`${formatSize(Math.round((item.bytes * item.progress) / 100))} / ${item.size}`"
                    :right="xferRight(item)"
                  />
                </div>
              </div>
              <p v-else class="mb-empty">{{ t('mobileLayout.transferEmpty') }}</p>
            </template>

            <!-- 其余节：骨架占位（布局页同大屏——只演示导航结构，不搬页面内容） -->
            <div v-else class="mb-skels">
              <template v-if="section === 'history'">
                <div v-for="i in 3" :key="i" class="mb-skel-card">
                  <CSkeleton :width="36" :height="36" circle />
                  <div class="mb-skel-lines">
                    <CSkeleton width="70%" :height="12" />
                    <CSkeleton width="45%" :height="10" />
                  </div>
                </div>
              </template>
              <template v-else>
                <div v-for="i in section === 'devices' ? 2 : 4" :key="i" class="mb-skel-row">
                  <CSkeleton :width="28" :height="28" circle />
                  <CSkeleton width="55%" :height="12" />
                </div>
              </template>
            </div>
          </div>
        </Transition>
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

/* 主区：唯一滚动面；底部给足悬浮导航的空间；节内容 out-in 轻过渡（淡出后新节上浮进场） */
.mb-main {
  flex: 1;
  min-height: 0;
  padding: var(--sp-2) var(--sp-4) 88px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.mb-sec-enter-active,
.mb-sec-leave-active {
  transition: opacity var(--dur-micro) var(--ease), transform var(--dur-micro) var(--ease);
}
.mb-sec-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.mb-sec-leave-to {
  opacity: 0;
  transform: translateY(-4px);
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

/* 传输节 */
.mb-xfer-seg {
  margin-bottom: var(--sp-3);
}
.mb-xfer-list {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.mb-xfer-row {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r);
  background: color-mix(in srgb, var(--ink) 5%, transparent);
}
.mb-xfer-head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
}
.mb-xfer-head b {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
}
.mb-xfer-peer {
  flex: none;
  font-size: var(--fs-100);
  color: var(--muted);
}
.mb-empty {
  margin: 0;
  padding: var(--sp-6) 0;
  text-align: center;
  font-size: var(--fs-200);
  color: var(--faint);
}

/* 骨架占位 */
.mb-skels {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.mb-skel-card {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-3);
  border-radius: var(--r);
  background: color-mix(in srgb, var(--ink) 5%, transparent);
}
.mb-skel-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.mb-skel-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-3);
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
