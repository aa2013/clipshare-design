<script setup lang="ts">
import { computed, ref } from 'vue';
import CDialog from '../../components/cs/CDialog.vue';
import COverlay from '../../components/cs/COverlay.vue';
import CXferBar from '../../components/cs/CXferBar.vue';
import ClipCard from './ClipCard.vue';
import DesktopWindow from './DesktopWindow.vue';
import { useTheme } from '../../composables/useTheme';
import { useToast } from '../../composables/useToast';
import { useSidebarLabels } from './useSidebarLabels';
import { CLIPS, SIDEBAR_COUNTS, quickAllLabel, type ClipItem } from './sidebarData';

/* 桌面端侧栏，自上而下五段：
   1 品牌行：图标 + 名称，行尾二维码键 → 弹窗给出扫码链接与本机各网卡 IP；
   2 同步进度：同步中 + 百分比，进度轨下方给出「已完成 / 总数」，百分比由两者算出；
   3 快捷栏：可折叠，标题左侧图标、右侧折叠键，条目左侧色块、右侧不挂计数；
     面板底部「管理快捷栏」→ 管理弹窗（改色 / 拖动排序），「全部」固定首位且不进弹窗；
   4 空白区：吃掉剩余高度；
   5 侧栏底部固定：规则管理 / 设备管理 / 设置。
   在线设备与传输进度在主区底部状态条里，仅在有传输任务时展开。
   3 与 4 同处一个滚动容器（整体一起滚），其余各段固定不动。 */

/** 快捷栏条目键：'all' 固定首位，其余为标签（无计数） */
type QuickKey = 'all' | 'work' | 'link' | 'fav';

/** 条目色块：'all' 恒为品牌色且不可改；其余走 csidebar.css 为色块定义的中间明度档 */
type QuickTone = 'brand' | 'info' | 'success' | 'warning' | 'danger';

interface QuickItem {
  key: QuickKey;
  tone: QuickTone;
}

/** 可加入快捷栏的标签候选（管理弹窗的「添加」区） */
const AVAILABLE: ReadonlyArray<QuickKey> = ['work', 'link', 'fav'];

/** 除「全部」外允许的条目上限；达到后管理弹窗不再接受添加 */
const QUICK_MAX = 3;

/** 改色时的轮转顺序 */
const TONE_ORDER: ReadonlyArray<QuickTone> = ['info', 'success', 'warning', 'danger', 'brand'];

/** 演示用网卡清单：只示意「多网卡 + 各自 IPv4」，不做真实探测 */
const NICS: ReadonlyArray<{ key: string; ip: string }> = [
  { key: 'lan', ip: '192.168.1.24' },
  { key: 'wifi', ip: '10.8.0.6' },
];

/** 二维码点阵边长（11×11，示意用，不引入编码库） */
const QR_SIDE = 11;

const HOST_ID = 'desktop-sidebar';

const { t, clipText, clipMeta, tagLabel } = useSidebarLabels();
const { dark, toggle } = useTheme();
const { toast } = useToast(HOST_ID);

/** 同步进度：百分比 = 已完成 / 总数（用户口径） */
const syncDone = ref(SIDEBAR_COUNTS.history * 10 + 8);
const syncTotal = ref(syncDone.value + 12);
const syncPercent = computed(() => Math.round((syncDone.value / syncTotal.value) * 100));
const syncLeft = computed(() => syncTotal.value - syncDone.value);

/** 快捷栏：选中项 + 折叠态 + 条目（顺序即展示顺序，拖拽排序直接改这个数组） */
const quickActive = ref<QuickKey>('all');
const quickOpen = ref(true);
const quickItems = ref<QuickItem[]>([
  { key: 'all', tone: 'brand' },
  { key: 'work', tone: 'info' },
  { key: 'link', tone: 'success' },
  { key: 'fav', tone: 'warning' },
]);

/** 「全部」之外、可在管理弹窗里配置的条目 */
const managed = computed(() => quickItems.value.filter((item) => item.key !== 'all'));

/** 还能添加的标签 */
const addable = computed(() => AVAILABLE.filter((key) => !quickItems.value.some((item) => item.key === key)));

/** 是否已到条目上限 */
const full = computed(() => managed.value.length >= QUICK_MAX);

const qrOpen = ref(false);
const manageOpen = ref(false);
const pickedId = ref(CLIPS[0].id);

/** 拖拽排序：from 为起点下标，to 为当前落点下标（都相对 managed 段） */
const dragFrom = ref<number | null>(null);
const dragTo = ref<number | null>(null);

/** 快捷栏条目展示名：'all' 用短名「全部」，其余走标签文案 */
function quickLabel(key: QuickKey): string {
  return key === 'all' ? quickAllLabel(t) : tagLabel(key);
}

/** 色块取色：品牌色用填充档，其余用色块专用的中间明度档 */
function toneVar(tone: QuickTone): string {
  return tone === 'brand' ? 'var(--brand-fill)' : `var(--sb-d-${tone})`;
}

/** 主区列表：快捷栏选中「全部」时不过滤，选中标签时按 tags 过滤 */
const list = computed<ReadonlyArray<ClipItem>>(() =>
  quickActive.value === 'all' ? CLIPS : CLIPS.filter((clip) => clip.tags.includes(quickActive.value)),
);

/** 当前筛选说明（主区标题右侧）：全部时给条数，标签时给标签名 */
const listCaption = computed(() =>
  quickActive.value === 'all'
    ? t('sidebar.main.count', { n: list.value.length })
    : t('sidebar.side.main.tagged', { tag: quickLabel(quickActive.value), n: list.value.length }),
);

/** 改色：按语义色轮转，立即反映到侧栏色块 */
function cycleTone(item: QuickItem): void {
  item.tone = TONE_ORDER[(TONE_ORDER.indexOf(item.tone) + 1) % TONE_ORDER.length];
}

/** 加入候选标签；满额时只提示不添加 */
function addQuick(key: QuickKey): void {
  if (full.value) {
    toast(t('sidebar.side.manage.full', { n: QUICK_MAX }), 'warn');
    return;
  }
  quickItems.value = [...quickItems.value, { key, tone: 'info' }];
}

/** 移出快捷栏；若移除的正是当前选中项，选中态回落到「全部」 */
function removeQuick(key: QuickKey): void {
  quickItems.value = quickItems.value.filter((item) => item.key !== key);
  if (quickActive.value === key) quickActive.value = 'all';
}

function onDragStart(index: number): void {
  dragFrom.value = index;
}

function onDragOver(index: number): void {
  if (dragFrom.value !== null) dragTo.value = index;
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

function onCopy(): void {
  toast(t('common.copied'), 'ok');
}

/** 扫码弹窗里的连接串：只作示意，指向本机中转端口 */
const connectUri = 'clipshare://connect?ip=192.168.1.24&port=5279';

/** 二维码点阵：按行列算一个确定性图案，避免引入真实编码库 */
const qrCells = Array.from({ length: QR_SIDE * QR_SIDE }, (_, i) => i);
</script>

<template>
  <DesktopWindow
    :host-id="HOST_ID"
    :sync="{ done: syncDone, pending: syncLeft, percent: syncPercent }"
    :fab-label="t('component.mini.new')"
    fab-offset="62px"
    win-class="sb-d-window"
    @new="toast(t('sidebar.action.done'), 'ok')"
  >
    <!-- 标题栏尾部：主题切换（与组件库演示窗同款图标钮），替代原来的同步待办文案 -->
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

    <aside class="sb-d">
      <!-- 1 品牌行：图标 + 名称，行尾二维码键 -->
      <header class="sb-d-brand">
        <span class="sb-d-logo" aria-hidden="true"></span>
        <b>ClipShare</b>
        <span class="spacer"></span>
        <button class="icon-btn" type="button" :aria-label="t('sidebar.side.qr.title')" @click="qrOpen = true">
          <svg class="icon"><use href="#i-qr_code_2" /></svg>
        </button>
      </header>

      <!-- 2 同步进度：毛玻璃胶囊，轨下给已完成 / 总数 -->
      <div class="sb-d-sync">
        <div class="sb-d-sync-top">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-cloud_sync" /></svg>
          <b>{{ t('sidebar.sync.label') }}</b>
          <span class="spacer"></span>
          <span class="sb-d-pct">{{ syncPercent }}%</span>
        </div>
        <span class="sb-d-bar" role="progressbar" :aria-valuenow="syncPercent" aria-valuemin="0" aria-valuemax="100">
          <i :style="{ width: `${syncPercent}%` }"></i>
        </span>
        <div class="sb-d-sync-num">
          <span>{{ syncDone }}/{{ syncTotal }}</span>
          <span class="muted">{{ t('sidebar.side.sync.left', { n: syncLeft }) }}</span>
        </div>
      </div>

      <!-- 3 + 4 快捷栏与空白区同处一个滚动容器，整体一起滚 -->
      <div class="sb-d-scroll">
        <section class="sb-d-quick">
          <button class="sb-d-quick-head" type="button" :aria-expanded="quickOpen" @click="quickOpen = !quickOpen">
            <svg class="icon icon-sm sb-d-quick-icon" aria-hidden="true"><use href="#i-bolt" /></svg>
            <span class="sb-d-quick-title">{{ t('sidebar.side.quick.title') }}</span>
            <span class="spacer"></span>
            <svg class="icon icon-sm sb-d-caret" :class="{ 'is-open': quickOpen }" aria-hidden="true">
              <use href="#i-keyboard_arrow_down" />
            </svg>
          </button>

          <!-- 展开收起的动画交给 grid 的 0fr ↔ 1fr：不需要 JS 量高度，也不留 height 抖动 -->
          <div class="sb-d-fold" :class="{ 'is-open': quickOpen }">
            <div class="sb-d-fold-inner">
              <div class="sb-d-quick-list">
                <button
                  v-for="item in quickItems"
                  :key="item.key"
                  class="sb-d-item"
                  :class="{ 'is-on': quickActive === item.key }"
                  type="button"
                  @click="quickActive = item.key"
                >
                  <i class="sb-d-swatch" :style="{ background: toneVar(item.tone) }" aria-hidden="true"></i>
                  <span class="sb-d-item-name">{{ quickLabel(item.key) }}</span>
                  <!-- 「全部」是不可配置的固定项，用锁标示意而非计数 -->
                  <svg v-if="item.key === 'all'" class="icon icon-sm sb-d-lock" aria-hidden="true"><use href="#i-lock" /></svg>
                </button>
              </div>

              <button class="sb-d-manage" type="button" @click="manageOpen = true">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-tune" /></svg>
                {{ t('sidebar.side.quick.manage') }}
              </button>
            </div>
          </div>
        </section>

        <!-- 4 空白区：吃掉剩余高度 -->
        <div class="sb-d-blank" aria-hidden="true"></div>
      </div>

      <!-- 5 侧栏底部固定：三个入口；在线设备与传输任务在主区状态条里 -->
      <footer class="sb-d-foot">
        <button class="sb-d-foot-item" type="button" @click="toast(t('sidebar.action.done'), 'ok')">
          <svg class="icon" aria-hidden="true"><use href="#i-rule" /></svg>
          <span>{{ t('sidebar.side.foot.rules') }}</span>
        </button>
        <button class="sb-d-foot-item" type="button" @click="toast(t('sidebar.action.done'), 'ok')">
          <svg class="icon" aria-hidden="true"><use href="#i-devices" /></svg>
          <span>{{ t('sidebar.side.foot.devices') }}</span>
        </button>
        <button class="sb-d-foot-item" type="button" @click="toast(t('sidebar.action.done'), 'ok')">
          <svg class="icon" aria-hidden="true"><use href="#i-settings" /></svg>
          <span>{{ t('sidebar.side.foot.settings') }}</span>
        </button>
      </footer>
    </aside>

    <!-- 主区 + 底部状态条：状态条横跨主区，不含侧栏 -->
    <div class="sb-d-shell">
      <main class="main sb-d-main">
        <div class="sb-main-head sb-main-head--flush">
          <h4>{{ t('component.rail.history') }}</h4>
          <span class="spacer"></span>
          <span class="muted">{{ listCaption }}</span>
        </div>
        <ClipCard
          v-for="item in list"
          :key="item.id"
          :item="item"
          :meta="clipMeta(item)"
          :text="clipText(item)"
          :tags="item.tags.map((tag) => tagLabel(tag))"
          :active="item.id === pickedId"
          copyable
          @select="pickedId = item.id"
          @copy="onCopy"
        />
        <p v-if="!list.length" class="sb-d-empty muted">{{ t('sidebar.side.main.empty') }}</p>
      </main>

      <!-- 状态条：左「在线 N 台」，右「N 个传输任务 + 传输进度」，两端 space-between；
           没有传输任务时右侧整段不渲染，也不留进度条 -->
      <footer class="sb-d-status">
        <span class="sb-d-status-online">
          <span class="dot ok" aria-hidden="true"></span>
          <span>{{ t('sidebar.side.status.online', { n: SIDEBAR_COUNTS.devices }) }}</span>
        </span>
        <span v-if="SIDEBAR_COUNTS.files > 0" class="sb-d-status-xfer">
          <span class="sb-d-status-tasks">{{ t('sidebar.side.status.transfer', { n: SIDEBAR_COUNTS.files }) }}</span>
          <span class="sb-d-status-bar">
            <CXferBar :value="61" :left="t('component.xferBar.left1')" :right="t('component.xferBar.right1')" />
          </span>
        </span>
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

    <!-- 管理快捷栏弹窗：只列可配置项，「全部」不进列表（它固定在侧栏首位） -->
    <CDialog v-model:open="manageOpen" :title="t('sidebar.side.manage.title')" :message="t('sidebar.side.manage.desc')">
      <div class="sb-d-manage-body">
        <div class="sb-d-manage-list">
          <div
            v-for="(item, index) in managed"
            :key="item.key"
            class="sb-d-manage-row"
            :class="{ 'is-drag': dragFrom === index }"
            draggable="true"
            @dragstart="onDragStart(index)"
            @dragover.prevent="onDragOver(index)"
            @drop="onDrop"
            @dragend="onDrop"
          >
            <svg class="icon icon-sm sb-d-grip" aria-hidden="true"><use href="#i-drag_indicator" /></svg>
            <button class="sb-d-swatch-btn" type="button" :aria-label="t('sidebar.side.manage.color')" @click="cycleTone(item)">
              <i class="sb-d-swatch" :style="{ background: toneVar(item.tone) }" aria-hidden="true"></i>
            </button>
            <span class="sb-d-manage-name">{{ quickLabel(item.key) }}</span>
            <button class="icon-btn icon-btn--sm" type="button" :aria-label="t('sidebar.side.manage.remove')" @click="removeQuick(item.key)">
              <svg class="icon icon-sm"><use href="#i-close" /></svg>
            </button>
          </div>
        </div>

        <div class="sb-d-manage-add">
          <span class="muted">{{ t('sidebar.side.manage.add') }}</span>
          <div class="sb-d-chips">
            <button v-for="key in addable" :key="key" class="chip" type="button" @click="addQuick(key)">
              <svg class="icon icon-sm"><use href="#i-add" /></svg>
              {{ tagLabel(key) }}
            </button>
            <span v-if="!addable.length" class="muted">{{ t('sidebar.side.manage.none') }}</span>
          </div>
        </div>
      </div>
      <button class="btn" type="button" @click="manageOpen = false">{{ t('common.confirm') }}</button>
    </CDialog>
  </DesktopWindow>
</template>
