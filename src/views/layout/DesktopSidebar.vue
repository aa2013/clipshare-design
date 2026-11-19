<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CCheckbox from '../../components/cs/CCheckbox.vue';
import CDialog from '../../components/cs/CDialog.vue';
import CDeviceTag from '../../components/cs/CDeviceTag.vue';
import CFold from '../../components/cs/CFold.vue';
import COverlay from '../../components/cs/COverlay.vue';
import CPopover from '../../components/cs/CPopover.vue';
import CRingProgress from '../../components/cs/CRingProgress.vue';
import CSidebar from '../../components/cs/CSidebar.vue';
import CSidebarItem from '../../components/cs/CSidebarItem.vue';
import CSwatchRow from '../../components/cs/CSwatchRow.vue';
import DesktopWindow from './DesktopWindow.vue';
import { useTheme } from '../../composables/useTheme';
import { useToast } from '../../composables/useToast';
import { TAG_OPTIONS } from '../pages/historyData';
import { ONLINE_DEVICES, SIDEBAR_COUNTS, type SidebarSync } from './sidebarData';
import { stopXfer, xferItems, xferPhase } from '../pages/xferStore';

/** 主区当前页面：历史（快捷栏）与三个底部入口共用同一枚举；传输队列为弹窗不占枚举 */
export type SidebarPage = 'history' | 'rules' | 'devices' | 'settings';

const props = withDefaults(defineProps<{ page?: SidebarPage }>(), { page: 'history' });
const emit = defineEmits<{ 'update:page': [value: SidebarPage]; filter: [tag: string]; queue: [] }>();

/* 桌面端外壳（空壳）：只保留窗口顶栏、侧栏、主区底部状态条。
   主区内容区已整体移除，留空位等待后续按页面填充。
   侧栏自上而下五段：
   1 品牌行：图标 + 名称，行尾二维码键 → 弹窗给出扫码链接与本机各网卡 IP；
   2 同步进度：同步中 + 百分比，进度轨下方给出「已完成 / 总数」，百分比由两者算出；
   3 快捷栏：可折叠，标题左侧图标、右侧折叠键，条目左侧色块、右侧不挂计数；
     面板底部「管理快捷栏」→ 管理弹窗（改色 / 拖动排序），「全部」固定首位且不进弹窗；
   4 空白区：吃掉剩余高度；
   5 侧栏底部固定：规则管理 / 设备管理 / 设置。
   在线设备与传输进度在主区底部状态条里，仅在有传输任务时展开。
   3 与 4 同处一个滚动容器（整体一起滚），其余各段固定不动。 */

/** 快捷栏条目键：'all' 固定首位，其余直接使用标签字典键（sidebar.tags.*） */
type QuickKey = string;

/** 条目色块：预置色走 token 档；custom 为用户自选色（数据，不是设计 token） */
type QuickTone = 'brand' | 'info' | 'success' | 'warning' | 'danger';

interface QuickItem {
  key: QuickKey;
  tone: QuickTone;
  /** 自定义取色（input[type=color] 的 hex）；有值时优先于 tone */
  custom?: string;
}

/** 可加入快捷栏的标签候选：复用历史页的标签字典全集 */
const AVAILABLE: ReadonlyArray<QuickKey> = TAG_OPTIONS;

/** 颜色面板的预置色顺序：品牌色放最后，避免每个条目默认都像「全部」 */
const TONE_ORDER: ReadonlyArray<QuickTone> = ['info', 'success', 'warning', 'danger', 'brand'];

/** 预置色的无障碍名称 */
const TONE_LABEL_KEY: Record<QuickTone, string> = {
  brand: 'sidebar.side.manage.toneBrand',
  info: 'sidebar.side.manage.toneInfo',
  success: 'sidebar.side.manage.toneSuccess',
  warning: 'sidebar.side.manage.toneWarning',
  danger: 'sidebar.side.manage.toneDanger',
};

/** input[type=color] 无自定义色时的初值（品牌填充档 hex，仅作控件初值） */
const CUSTOM_COLOR_FALLBACK = '#4E71C6';

/** 拖拽排序：距列表上下缘该距离内自动滚动 */
const DRAG_EDGE = 24;
const DRAG_SCROLL_STEP = 12;

/** 演示用网卡清单：只示意「多网卡 + 各自 IPv4」，不做真实探测 */
const NICS: ReadonlyArray<{ key: string; ip: string }> = [
  { key: 'lan', ip: '192.168.1.24' },
  { key: 'wifi', ip: '10.8.0.6' },
];

/** 二维码点阵边长（11×11，示意用，不引入编码库） */
const QR_SIDE = 11;

/** 底栏版本号：空闲态用它平衡左右视觉重量 */
const APP_VERSION = 'v1.0.2';

/* ---------- 底栏演示动画（同步） ----------
   同步独立循环：推进 → 充满 → 完成提示 → 淡出 → 停留 → 从头重播。
   传输的循环已移入 pages/xferStore（底栏 popover 与文件发送页共用一份状态）。 */

/** 动画节拍：80ms 够顺滑，也不至于让主线程过忙 */
const TICK_MS = 80;

/** 同步：充满耗时 / 完成提示停留 / 重播前间隔（传输的节奏已移入 pages/xferStore） */
const SYNC_FILL_MS = 8000;
const SYNC_DONE_MS = 2000;
const SYNC_RESTART_MS = 4000;

/** 同步的常驻总量：充满即「全部已同步」 */
const SYNC_TOTAL = 140;

/** 一条进度的相位：running 推进中 / done 已完成提示 / idle 已淡出待重播 */
type CyclePhase = 'running' | 'done' | 'idle';

/** 同步相位与进度（0–1）；传输的相位与清单来自 pages/xferStore（同名 xferPhase） */
const syncPhase = ref<CyclePhase>('running');
const syncProgress = ref(0);

/** 已完成 / 总数：随进度实时变化 */
const syncDone = computed(() => Math.round(syncProgress.value * SYNC_TOTAL));
const syncPercent = computed(() => Math.round(syncProgress.value * 100));

/** 各设备同步进度演示：140 条按端分摊，整体进度 × 各自系数，多端有先有后；
   某端到 100% 即切换完成态（对勾 + 同步完成），与状态栏同步行同款 */
const DEVICE_SYNC_SHARE = [1.15, 0.92, 1.28] as const;
const DEVICE_SYNC_TOTAL = [56, 46, 38] as const;
const deviceSync = computed(() =>
  ONLINE_DEVICES.map((device, i) => {
    const p = Math.min(1, syncProgress.value * DEVICE_SYNC_SHARE[i]);
    const total = DEVICE_SYNC_TOTAL[i];
    return {
      ...device,
      total,
      done: Math.round(p * total),
      percent: Math.round(p * 100),
      complete: p >= 1,
    };
  }),
);

/* 传输清单与相位在 pages/xferStore（拖拽提交的发送同源于此）；
   底栏维持只列发送向的现状，触发器只报发送的整体节奏：running 项的平均进度与平均速率 */
const xferSends = computed(() => xferItems.value.filter((item) => item.direction === 'send'));
const xferRunning = computed(() => xferSends.value.filter((item) => item.status === 'running'));
const xferAvgProgress = computed(() => {
  const running = xferRunning.value;
  return running.length ? running.reduce((sum, item) => sum + item.progress, 0) / running.length : 0;
});
const xferSpeed = computed(() => {
  const running = xferRunning.value;
  const mbps = running.length ? running.reduce((sum, item) => sum + item.mbps, 0) / running.length : 0;
  return `${mbps.toFixed(1)} MB/s`;
});

/** 停止单个文件：该行转为「已停止」，其余文件继续 */
function stopTransfer(id: number): void {
  stopXfer(id);
  toast(t('sidebar.side.status.stopped'), 'warn');
}

/* popover 入口行：先收面板再触发后续动作，避免面板悬在新面上 */
function openDevicesPage(close: () => void): void {
  close();
  goPage('devices');
}
function openQueue(close: () => void): void {
  close();
  emit('queue');
}

/** 同步的计时累加器（填充用时 / 停留计时） */
let syncElapsed = 0;
let syncHold = 0;
let ticker: ReturnType<typeof setInterval> | null = null;

/** 推进一条进度：running 累积填充，done 累积停留，idle 累积重播间隔 */
function advance(
  phase: CyclePhase,
  elapsed: number,
  hold: number,
  fillMs: number,
  doneMs: number,
  restartMs: number,
): { phase: CyclePhase; elapsed: number; hold: number; progress: number } {
  if (phase === 'running') {
    const next = elapsed + TICK_MS;
    const progress = Math.min(1, next / fillMs);
    return { phase: progress >= 1 ? 'done' : 'running', elapsed: progress >= 1 ? 0 : next, hold: 0, progress };
  }
  if (phase === 'done') {
    const next = hold + TICK_MS;
    return { phase: next >= doneMs ? 'idle' : 'done', elapsed: 0, hold: next, progress: 1 };
  }
  const next = hold + TICK_MS;
  return { phase: next >= restartMs ? 'running' : 'idle', elapsed: 0, hold: next, progress: next >= restartMs ? 0 : 1 };
}

function tick(): void {
  const syncNext = advance(syncPhase.value, syncElapsed, syncHold, SYNC_FILL_MS, SYNC_DONE_MS, SYNC_RESTART_MS);
  syncPhase.value = syncNext.phase;
  syncElapsed = syncNext.elapsed;
  syncHold = syncNext.hold;
  syncProgress.value = syncNext.progress;
}

/* 进入页面即开始循环；离开时清掉定时器，避免卸载后改状态 */
ticker = setInterval(tick, TICK_MS);
onBeforeUnmount(() => {
  if (ticker) clearInterval(ticker);
  ticker = null;
});

/** 窗口标题栏的同步汇总：用同一份实时进度 */
const sync = computed<SidebarSync>(() => ({
  done: syncDone.value,
  pending: SYNC_TOTAL - syncDone.value,
  percent: syncPercent.value,
}));

const HOST_ID = 'desktop-sidebar';

const { t } = useI18n();
const { dark, toggle } = useTheme();
const { toast } = useToast(HOST_ID);

/** 快捷栏：折叠态 + 条目（顺序即展示顺序，拖拽排序直接改这个数组）。
   选中项由父级的 page 决定：快捷栏选中时 page 固定为 history，标签作为筛选条件。 */
const quickOpen = ref(true);
/** 侧栏整体折叠：展开 240 / 折叠 64，由 CSidebar 管宽度过渡 */
const collapsed = ref(false);
const quickItems = ref<QuickItem[]>([
  { key: 'all', tone: 'brand' },
  { key: 'work', tone: 'info' },
  { key: 'link', tone: 'success' },
  { key: 'fav', tone: 'warning' },
]);

/** 当前快捷栏选中项：只在 history 页有意义，切到其他页时保留上次筛选 */
const quickActive = ref<QuickKey>('all');

/** 侧栏底部三入口；传输队列页是低频查看面，不设侧栏入口（传输 popover 入口行 / 拖拽发起进入） */
const FOOT_ITEMS: ReadonlyArray<{ key: Exclude<SidebarPage, 'history'>; icon: string; labelKey: string }> = [
  { key: 'rules', icon: 'rule', labelKey: 'sidebar.side.foot.rules' },
  { key: 'devices', icon: 'devices', labelKey: 'sidebar.side.foot.devices' },
  { key: 'settings', icon: 'settings', labelKey: 'sidebar.side.foot.settings' },
];

/** 切页：写回父级；快捷栏回到 history */
function goPage(key: SidebarPage): void {
  if (key !== 'history') quickActive.value = 'all';
  emit('update:page', key);
}

/** 点快捷栏：选中即切回 history，标签作为筛选条件抛给父级 */
function pickQuick(key: QuickKey): void {
  quickActive.value = key;
  emit('filter', key);
  if (props.page !== 'history') emit('update:page', 'history');
}

/* 父级把 page 改到非 history 时清掉快捷栏高亮，避免「规则管理」页还亮着「全部」 */
watch(
  () => props.page,
  (value) => {
    if (value !== 'history') quickActive.value = 'all';
  },
);

/** 「全部」之外、可在管理弹窗里配置的条目 */
const managed = computed(() => quickItems.value.filter((item) => item.key !== 'all'));

/** 还能添加的标签 */
const addable = computed(() => AVAILABLE.filter((key) => !quickItems.value.some((item) => item.key === key)));

const qrOpen = ref(false);
const manageOpen = ref(false);
/** 管理列表滚动容器：拖拽到上下缘时自动滚动 */
const manageListEl = ref<HTMLElement | null>(null);
/** 各行的调色浮层实例：打开添加子弹窗前统一收起 */
const colorPops = ref<Array<{ close: () => void } | null>>([]);
/** 添加标签子弹窗：草稿确认后才写入快捷栏 */
const tagPickerOpen = ref(false);
const tagDraft = ref<QuickKey[]>([]);

/* 管理弹窗关闭时一并收起子弹窗，避免浮层栈里留下不可见的顶层 */
watch(manageOpen, (open) => {
  if (!open) tagPickerOpen.value = false;
});

/** 拖拽排序：from 为起点下标，to 为当前落点下标（都相对 managed 段） */
const dragFrom = ref<number | null>(null);
const dragTo = ref<number | null>(null);

/** 快捷栏条目展示名：'all' 单列，其余走标签字典 */
function quickLabel(key: QuickKey): string {
  return key === 'all' ? t('sidebar.side.quick.all') : t(`sidebar.tags.${key}`);
}

/** 色块取色：品牌色用填充档，其余用色块专用的中间明度档 */
function toneVar(tone: QuickTone): string {
  return tone === 'brand' ? 'var(--brand-fill)' : `var(--sb-d-${tone})`;
}

/** 条目实际色值：自定义色优先于预置色档 */
function itemColor(item: QuickItem): string {
  return item.custom ?? toneVar(item.tone);
}

/** 预置色：选中后清掉自定义色 */
function pickTone(item: QuickItem, tone: QuickTone): void {
  item.tone = tone;
  item.custom = undefined;
}

/** 自定义取色：input[type=color] 只给 hex，写入条目即生效 */
function pickCustom(item: QuickItem, event: Event): void {
  item.custom = (event.target as HTMLInputElement).value;
}

/** color input 的当前值：无自定义色时回落到品牌填充档初值 */
function customInputValue(item: QuickItem): string {
  return item.custom ?? CUSTOM_COLOR_FALLBACK;
}

/** 打开标签选择子弹窗：先收起可能开着的调色浮层，避免悬在新弹窗上方 */
function openTagPicker(): void {
  colorPops.value.forEach((pop) => pop?.close());
  tagDraft.value = [];
  tagPickerOpen.value = true;
}

function toggleTagDraft(key: QuickKey, on: boolean): void {
  tagDraft.value = on ? [...tagDraft.value, key] : tagDraft.value.filter((k) => k !== key);
}

/** 确认添加：新标签排到末尾，默认信息蓝，进去后再调色 */
function confirmAddTags(close: () => void): void {
  if (!tagDraft.value.length) return;
  quickItems.value = [
    ...quickItems.value,
    ...tagDraft.value.map((key): QuickItem => ({ key, tone: 'info' })),
  ];
  tagDraft.value = [];
  close();
}

/** 移出快捷栏；若移除的正是当前选中项，选中态回落到「全部」 */
function removeQuick(key: QuickKey): void {
  quickItems.value = quickItems.value.filter((item) => item.key !== key);
  if (quickActive.value === key) quickActive.value = 'all';
}

function onDragStart(index: number): void {
  dragFrom.value = index;
}

function onDragOver(event: DragEvent, index: number): void {
  if (dragFrom.value === null) return;
  dragTo.value = index;
  /* 靠近列表上下缘时按 dragover 节奏滚动，长列表也能拖到可视区外 */
  const list = manageListEl.value;
  if (!list) return;
  const rect = list.getBoundingClientRect();
  if (event.clientY < rect.top + DRAG_EDGE) list.scrollTop -= DRAG_SCROLL_STEP;
  else if (event.clientY > rect.bottom - DRAG_EDGE) list.scrollTop += DRAG_SCROLL_STEP;
}

/** 落下时重排 managed 段，'all' 始终钉在首位 */
function onDrop(): void {
  const from = dragFrom.value;
  const to = dragTo.value;
  dragFrom.value = null;
  dragTo.value = null;
  if (from === null || to === null || from === to) return;

  const rest = [...managed.value];
  const [moved] = rest.splice(from, 1);
  rest.splice(to, 0, moved);
  quickItems.value = [quickItems.value[0], ...rest];
}

/** 扫码弹窗里的连接串：只作示意，指向本机中转端口 */
const connectUri = 'clipshare://connect?ip=192.168.1.24&port=5279';

/** 二维码点阵：按行列算一个确定性图案，避免引入真实编码库 */
const qrCells = Array.from({ length: QR_SIDE * QR_SIDE }, (_, i) => i);
</script>

<template>
  <DesktopWindow :host-id="HOST_ID" :sync="sync" win-class="sb-d-window">
    <!-- 标题栏尾部：主题切换（与组件库演示窗同款图标钮） -->
    <template #bar-end>
      <button
        class="icon-btn icon-btn--sm"
        type="button"
        :aria-label="t('theme.toDark') + ' / ' + t('theme.toLight')"
        @click="toggle"
      >
        <svg class="icon icon-sm"><use :href="dark ? '#i-light_mode' : '#i-dark_mode'" /></svg>
      </button>
    </template>

    <CSidebar class="sb-d" :collapsed="collapsed" @update:collapsed="collapsed = $event">
      <!-- 1 品牌行：展开态给 logo + 名称 + 扫码 + 折叠钮；折叠态只留一个展开钮 -->
      <template #brand="{ collapsed: folded, toggle }">
        <header class="sb-d-brand" :class="{ 'is-rail': folded }">
          <template v-if="!folded">
            <span class="sb-d-logo" aria-hidden="true"></span>
            <b>ClipShare</b>
            <span class="spacer"></span>
            <button class="icon-btn" type="button" :aria-label="t('sidebar.side.qr.title')" @click="qrOpen = true">
              <svg class="icon"><use href="#i-qr_code_2" /></svg>
            </button>
            <button class="icon-btn" type="button" :aria-label="t('sidebar.side.collapse')" @click="toggle">
              <svg class="icon"><use href="#i-chevron_left" /></svg>
            </button>
          </template>

          <CSidebarItem v-else :collapsed="folded" :label="t('sidebar.side.expand')">
            <template #collapsed>
              <button class="sb-d-rail-btn" type="button" :aria-label="t('sidebar.side.expand')" @click="toggle">
                <svg class="icon"><use href="#i-menu" /></svg>
              </button>
            </template>
          </CSidebarItem>
        </header>
      </template>

      <!-- 2 展开：快捷栏保留折叠分组；折叠：整组收成图标轨 -->
      <template #default="{ collapsed: folded }">
        <template v-if="!folded">
          <CFold v-model:open="quickOpen" :title="t('sidebar.side.quick.title')" icon="bolt">
            <div class="sb-d-quick-list">
              <CSidebarItem
                v-for="item in quickItems"
                :key="item.key"
                :collapsed="false"
                :label="quickLabel(item.key)"
              >
                <template #expanded>
                  <CSwatchRow
                    :label="quickLabel(item.key)"
                    :color="itemColor(item)"
                    :active="props.page === 'history' && quickActive === item.key"
                    ripple
                    @click="pickQuick(item.key)"
                  >
                    <!-- 「全部」是不可配置的固定项，用锁标示意而非计数 -->
                    <template v-if="item.key === 'all'" #action="{ active }">
                      <svg class="icon icon-sm sb-d-lock" :class="{ 'is-on': active }" aria-hidden="true"><use href="#i-lock" /></svg>
                    </template>
                  </CSwatchRow>
                </template>
              </CSidebarItem>
            </div>

            <CSidebarItem :collapsed="false" :label="t('sidebar.side.quick.manage')">
              <template #expanded>
                <button class="sb-d-manage" type="button" @click="manageOpen = true">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-tune" /></svg>
                  {{ t('sidebar.side.quick.manage') }}
                </button>
              </template>
            </CSidebarItem>
          </CFold>
        </template>

        <div v-else class="sb-d-rail">
          <!-- 折叠态：快捷栏收成一枚闪电图标，hover 出完整面板（条目 + 管理） -->
          <CSidebarItem :collapsed="folded" :label="t('sidebar.side.quick.title')">
            <template #collapsed>
              <button
                class="sb-d-rail-btn"
                :class="{ 'is-on': props.page === 'history' }"
                type="button"
                :aria-label="t('sidebar.side.quick.title')"
              >
                <svg class="icon"><use href="#i-bolt" /></svg>
              </button>
            </template>

            <template #popover="{ close }">
              <div class="sb-d-quick-list">
                <CSwatchRow
                  v-for="item in quickItems"
                  :key="item.key"
                  :label="quickLabel(item.key)"
                  :color="itemColor(item)"
                  :active="props.page === 'history' && quickActive === item.key"
                  ripple
                  @click="pickQuick(item.key); close()"
                >
                  <template v-if="item.key === 'all'" #action="{ active }">
                    <svg class="icon icon-sm sb-d-lock" :class="{ 'is-on': active }" aria-hidden="true"><use href="#i-lock" /></svg>
                  </template>
                </CSwatchRow>
              </div>

              <button class="sb-d-manage" type="button" @click="manageOpen = true; close()">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-tune" /></svg>
                {{ t('sidebar.side.quick.manage') }}
              </button>
            </template>
          </CSidebarItem>
        </div>

        <!-- 4 空白区：吃掉剩余高度 -->
        <div class="sb-d-blank" aria-hidden="true"></div>
      </template>

      <!-- 5 侧栏底部固定：展开态图标 + 文字，折叠态只留图标 -->
      <template #footer="{ collapsed: folded }">
        <footer class="sb-d-foot">
          <CSidebarItem
            v-for="item in FOOT_ITEMS"
            :key="item.key"
            :collapsed="folded"
            :label="t(item.labelKey)"
          >
            <template #expanded>
              <button
                class="sb-d-foot-item"
                :class="{ 'is-on': props.page === item.key }"
                type="button"
                :aria-current="props.page === item.key ? 'page' : undefined"
                @click="goPage(item.key)"
              >
                <svg class="icon" aria-hidden="true"><use :href="`#i-${item.icon}`" /></svg>
                <span>{{ t(item.labelKey) }}</span>
              </button>
            </template>

            <template #collapsed>
              <button
                class="sb-d-rail-btn"
                :class="{ 'is-on': props.page === item.key }"
                type="button"
                :aria-label="t(item.labelKey)"
                :aria-current="props.page === item.key ? 'page' : undefined"
                @click="goPage(item.key)"
              >
                <svg class="icon" aria-hidden="true"><use :href="`#i-${item.icon}`" /></svg>
              </button>
            </template>
          </CSidebarItem>
        </footer>
      </template>
    </CSidebar>

    <!-- 主区：页面内容由调用方按当前 page 传入；未传时留空壳 -->
    <div class="sb-d-shell">
      <main class="main sb-d-main">
        <slot name="page" :page="props.page" />
      </main>

      <!-- 状态条：左在线设备（点击弹设备列表）｜同步（进行中）…… 右：传输状态 / 版本号。
           同步与传输各自是独立状态位，传输结束会先变「✓ 传输完成」再淡出，
           底栏随之回到「在线设备 + 版本号」的空闲形态。 -->
      <footer class="sb-d-status">
        <span class="sb-d-status-left">
          <!-- 在线设备：2px 微圆角 tag 框，内含通用设备图标 + 数量；
               悬浮展开设备清单（hover 触发）。无设备时只剩图标，外框转浅灰表示离线 -->
          <CPopover
            align="start"
            trigger="hover"
            trigger-class="sb-d-online-trigger"
            
            :trigger-label="t('sidebar.side.status.online', { n: SIDEBAR_COUNTS.devices })"
          >
            <template #trigger>
              <CDeviceTag :count="SIDEBAR_COUNTS.devices" />
            </template>

            <template #default="{ close }">
              <!-- 设备清单：品牌图标 + 名称/平台；底部「管理设备」跳设备页（曾随 e0a86d5 删除，本次恢复并接真实跳转） -->
              <div class="pop-devices">
                <div class="pop-devices-head">{{ t('sidebar.devices.title') }}</div>
                <div v-for="device in ONLINE_DEVICES" :key="device.key" class="pop-device">
                  <span class="app-ico pop-device-ico">
                    <svg class="icon" aria-hidden="true"><use :href="`#b-${device.platform}`" /></svg>
                  </span>
                  <span class="pop-device-main">
                    <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                    <span class="muted">{{ t(`sidebar.devices.proto.${device.protocol}`) }}</span>
                  </span>
                </div>
                <button class="pop-more" type="button" data-ripple @click="openDevicesPage(close)">
                  {{ t('sidebar.devices.manage') }}
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
                </button>
              </div>
            </template>
          </CPopover>

          <!-- 竖向分隔线：仅在两侧都有内容时才有意义 -->
          <span class="sb-d-status-sep" aria-hidden="true"></span>

          <!-- 同步：进行中显示「环 + 同步中 + 计数」；完成后环与计数一起撤掉，
               只留对勾与「全部已同步」——满格之后再挂个环等于零信息量的装饰。
               悬浮展开各设备同步进度（平台图标 + 进度条），与在线设备清单同构 -->
          <CPopover
            align="start"
            trigger="hover"
            trigger-class="sb-d-sync-trigger"
            panel-class="pop-sync-panel"
            :trigger-label="t('sidebar.sync.label')"
          >
            <template #trigger>
              <span class="sb-d-status-item">
                <Transition name="sb-sync-text" mode="out-in">
                  <span v-if="syncPhase === 'running'" key="run" class="sb-d-status-line">
                    <CRingProgress :value="syncPercent" :label="t('sidebar.sync.label')" />
                    <span class="sb-d-status-name">{{ t('sidebar.sync.label') }}</span>
                    <b class="sb-d-status-num">{{ syncDone }}/{{ SYNC_TOTAL }}</b>
                  </span>
                  <span v-else key="done" class="sb-d-status-line sb-d-status-ok">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check_circle" /></svg>
                    <span>{{ t('sidebar.sync.done') }}</span>
                  </span>
                </Transition>
              </span>
            </template>

            <div class="pop-sync">
              <div class="pop-devices-head">{{ t('sidebar.sync.devices') }}</div>
              <div v-for="device in deviceSync" :key="device.key" class="pop-device">
                <span class="app-ico pop-device-ico">
                  <svg class="icon" aria-hidden="true"><use :href="`#b-${device.platform}`" /></svg>
                </span>
                <span class="pop-device-main">
                  <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                  <span class="muted">{{ t(`sidebar.devices.proto.${device.protocol}`) }}</span>
                </span>
                <Transition name="sb-sync-text" mode="out-in">
                  <span v-if="!device.complete" key="run" class="pop-sync-line">
                    <CRingProgress :value="device.percent" :size="16" :label="t(`sidebar.device.${device.key}`)" />
                    <span class="pop-sync-state">{{ t('sidebar.sync.label') }}</span>
                    <b class="pop-sync-num">{{ device.done }}/{{ device.total }}</b>
                  </span>
                  <span v-else key="ok" class="pop-sync-line pop-sync-ok">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check_circle" /></svg>
                    <span>{{ t('sidebar.sync.done') }}</span>
                  </span>
                </Transition>
              </div>
            </div>
          </CPopover>
        </span>

        <!-- 右侧：传输进行中 → 完成提示 → 版本号，随后循环重播（清单与相位来自 xferStore）。
             悬浮展开传输文件清单（文件名 + 环形进度 / 传输完成），底部入口跳文件发送页 -->
        <CPopover
          align="end"
          trigger="hover"
          trigger-class="sb-d-xfer-trigger"
          panel-class="pop-sync-panel"
          :trigger-label="t('sidebar.side.status.transfer')"
        >
          <template #trigger>
            <span class="sb-d-status-right">
              <Transition name="sb-xfer" mode="out-in">
                <!-- 传输进行中：环形进度 + 实时速率 -->
                <span v-if="xferPhase === 'running'" key="running" class="sb-d-status-item">
                  <CRingProgress :value="Math.round(xferAvgProgress)" :label="t('sidebar.side.status.transfer')" />
                  <span class="sb-d-status-name">{{ t('sidebar.side.status.transfer') }}</span>
                  <span class="sb-d-status-dot" aria-hidden="true">·</span>
                  <b class="sb-d-status-num">{{ xferSpeed }}</b>
                </span>

                <!-- 传输完成：绿色对勾 + 文案，停留后自动淡出 -->
                <span v-else-if="xferPhase === 'done'" key="done" class="sb-d-status-item sb-d-status-done">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check_circle" /></svg>
                  <span>{{ t('sidebar.side.status.done') }}</span>
                </span>

                <!-- 空闲：极淡版本号，只用来平衡左右视觉重量 -->
                <span v-else key="idle" class="sb-d-version">{{ APP_VERSION }}</span>
              </Transition>
            </span>
          </template>

          <template #default="{ close }">
            <div class="pop-sync">
              <div class="pop-devices-head">{{ t('sidebar.side.status.files') }}</div>
              <div v-for="file in xferSends" :key="file.id" class="pop-device">
                <span class="app-ico pop-device-ico">
                  <svg class="icon" aria-hidden="true"><use href="#i-description" /></svg>
                </span>
                <span class="pop-device-main"><b>{{ file.name }}</b></span>
                <Transition name="sb-xfer" mode="out-in">
                  <span v-if="file.status === 'stopped'" key="stop" class="pop-sync-line pop-xfer-stopped">
                    {{ t('sidebar.side.status.stopped') }}
                  </span>
                  <span v-else-if="file.status === 'running'" key="run" class="pop-sync-line">
                    <CRingProgress :value="file.progress" :size="16" :label="file.name" />
                    <b class="pop-sync-num">{{ file.mbps.toFixed(1) }} MB/s</b>
                    <button
                      class="icon-btn icon-btn--sm pop-xfer-stop"
                      type="button"
                      :title="t('common.stop')"
                      :aria-label="t('common.stop')"
                      @click="stopTransfer(file.id)"
                    >
                      <svg class="icon icon-sm" aria-hidden="true"><use href="#i-stop" /></svg>
                    </button>
                  </span>
                  <span v-else key="ok" class="pop-sync-line pop-sync-ok">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-check_circle" /></svg>
                    <span>{{ t('sidebar.side.status.done') }}</span>
                  </span>
                </Transition>
              </div>
              <button class="pop-more" type="button" data-ripple @click="openQueue(close)">
                {{ t('sidebar.side.status.toQueue') }}
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
              </button>
            </div>
          </template>
        </CPopover>
      </footer>
    </div>

    <!-- 扫码连接弹窗：左二维码、右连接串与本机网卡 IP -->
    <COverlay v-model:open="qrOpen" variant="dialog">
      <div class="dialog sb-d-qr" role="dialog" aria-modal="true">
        <h3>{{ t('sidebar.side.qr.title') }}</h3>
        <p>{{ t('sidebar.side.qr.desc') }}</p>
        <div class="sb-d-qr-body">
          <!-- 二维码点阵：确定性图案，仅示意扫码入口 -->
          <div class="sb-d-qr-code" aria-hidden="true">
            <i v-for="cell in qrCells" :key="cell" :class="{ 'is-fill': (cell * 7 + 3) % 11 < 5 }"></i>
          </div>
          <div class="sb-d-qr-side">
            <div class="sb-d-qr-row">
              <span class="muted">{{ t('sidebar.side.qr.link') }}</span>
              <b class="sb-d-mono">{{ connectUri }}</b>
            </div>
            <div v-for="nic in NICS" :key="nic.key" class="sb-d-qr-row">
              <span class="muted">{{ t(`sidebar.side.qr.${nic.key}`) }}</span>
              <b class="sb-d-mono">{{ nic.ip }}</b>
            </div>
          </div>
        </div>
        <div class="dialog-actions">
          <button class="btn tone-plain" type="button" @click="qrOpen = false">{{ t('common.close') }}</button>
          <button
            class="btn"
            type="button"
            @click="
              qrOpen = false;
              toast(t('sidebar.side.qr.copied'), 'ok');
            "
          >
            {{ t('sidebar.side.qr.copy') }}
          </button>
        </div>
      </div>
    </COverlay>

    <!-- 管理快捷栏弹窗：只列可配置项，「全部」不进列表（它固定在侧栏首位）。
         标题/底部动作固定，仅中间列表滚动；行底纹统合拖拽柄、色块、名称与删除键 -->
    <CDialog v-model:open="manageOpen" :title="t('sidebar.side.manage.title')" panel-class="sb-manage-dialog">
      <template #body>
        <div class="sb-manage-body">
          <div ref="manageListEl" class="sb-manage-list">
            <div
              v-for="(item, index) in managed"
              :key="item.key"
              class="sb-manage-row"
              :class="{ 'is-drag': dragFrom === index }"
              draggable="true"
              @dragstart="onDragStart(index)"
              @dragover.prevent="onDragOver($event, index)"
              @drop="onDrop"
              @dragend="onDrop"
            >
              <svg class="icon icon-sm sb-d-grip" aria-hidden="true"><use href="#i-drag_indicator" /></svg>

              <!-- 改色：点击色块开调色 Popover，选色即时写回侧栏 -->
              <CPopover
                ref="colorPops"
                trigger-class="sb-d-swatch-btn"
                panel-class="sb-color-pop"
                :trigger-label="t('sidebar.side.manage.color')"
              >
                <template #trigger>
                  <i class="sb-d-swatch" :style="{ background: itemColor(item) }" aria-hidden="true"></i>
                </template>
                <template #default="{ close }">
                  <div class="sb-color-presets">
                    <button
                      v-for="tone in TONE_ORDER"
                      :key="tone"
                      class="sb-color-preset"
                      type="button"
                      :style="{ background: toneVar(tone) }"
                      :aria-label="t(TONE_LABEL_KEY[tone])"
                      :title="t(TONE_LABEL_KEY[tone])"
                      @click="pickTone(item, tone); close()"
                    >
                      <svg v-if="!item.custom && item.tone === tone" class="icon" aria-hidden="true"><use href="#i-check" /></svg>
                    </button>
                  </div>
                  <label class="sb-color-custom">
                    <span>{{ t('sidebar.side.manage.customColor') }}</span>
                    <input
                      type="color"
                      :value="customInputValue(item)"
                      :aria-label="t('sidebar.side.manage.customColor')"
                      @input="pickCustom(item, $event)"
                      @change="close()"
                    />
                  </label>
                </template>
              </CPopover>

              <span class="sb-d-manage-name">{{ quickLabel(item.key) }}</span>
              <button
                class="icon-btn icon-btn--sm sb-manage-remove"
                type="button"
                :aria-label="t('sidebar.side.manage.remove')"
                @click="removeQuick(item.key)"
              >
                <svg class="icon icon-sm"><use href="#i-close" /></svg>
              </button>
            </div>
          </div>

          <button class="btn tone-plain btn--block sb-manage-add" type="button" @click="openTagPicker">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
            {{ t('sidebar.side.manage.add') }}
          </button>
        </div>
      </template>
      <button class="btn" type="button" @click="manageOpen = false">{{ t('common.confirm') }}</button>
    </CDialog>

    <!-- 添加标签：独立子弹窗多选，确认后回写管理列表；无候选时给出置灰空态 -->
    <CDialog v-model:open="tagPickerOpen" :title="t('sidebar.side.manage.add')" panel-class="sb-tag-picker-dialog">
      <template #body>
        <div v-if="addable.length" class="sb-tag-picker-list">
          <CCheckbox
            v-for="key in addable"
            :key="key"
            class="sb-tag-pick"
            :model-value="tagDraft.includes(key)"
            @update:model-value="(value) => toggleTagDraft(key, value)"
          >
            {{ quickLabel(key) }}
          </CCheckbox>
        </div>
        <p v-else class="sb-tag-picker-empty">{{ t('sidebar.side.manage.tagPickerEmpty') }}</p>
      </template>
      <template #default="{ close }">
        <button class="btn tone-plain" type="button" @click="close">{{ t('common.cancel') }}</button>
        <button class="btn" type="button" :disabled="!tagDraft.length" @click="confirmAddTags(close)">
          {{ t('sidebar.side.manage.addConfirm') }}
        </button>
      </template>
    </CDialog>

    <!-- 调用方浮层（确认弹窗/高级筛选）转发进窗体：.overlay 以 .window 为定位容器，遮罩只罩住客户端窗口 -->
    <template #overlays>
      <slot name="overlays" />
    </template>
  </DesktopWindow>
</template>
