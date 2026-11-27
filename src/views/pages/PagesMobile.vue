<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CCard from '../../components/cs/CCard.vue';
import CChipRow from '../../components/cs/CChipRow.vue';
import CHistoryCard, { type HistoryCardItem } from '../../components/cs/CHistoryCard.vue';
import CListRow from '../../components/cs/CListRow.vue';
import CPopover from '../../components/cs/CPopover.vue';
import CSelect from '../../components/cs/CSelect.vue';
import CSeg from '../../components/cs/CSeg.vue';
import CSheet from '../../components/cs/CSheet.vue';
import CSkeleton from '../../components/cs/CSkeleton.vue';
import CSwitch from '../../components/cs/CSwitch.vue';
import CTooltip from '../../components/cs/CTooltip.vue';
import CXferBar from '../../components/cs/CXferBar.vue';
import { LOCALES, setLocale } from '../../i18n';
import { useClipboard } from '../../composables/useClipboard';
import { useSyncDemo } from '../../composables/useSyncDemo';
import { useTheme } from '../../composables/useTheme';
import { useToast } from '../../composables/useToast';
import MobileShell from '../layout/MobileShell.vue';
import AddDeviceDialog from './AddDeviceDialog.vue';
import HistoryFilterForm from './HistoryFilterForm.vue';
import { HISTORY_ITEMS } from './historyData';
import { cloneFilters, emptyFilters, hasActiveFilters, matchesHistoryFilters, type HistoryFilters } from './historyFilters';
import { downloadHistory } from './historyExport';
import { sourceName } from './sourceData';
import {
  FOUND_DEVICES,
  OS_CYCLE,
  PAIRED_DEVICES,
  osIcon,
  PROTO_OFFLINE_ICON,
  protoIcon,
  type FoundDevice,
  type PairedDevice,
} from './devicesData';
import { formatSize, stopXfer, xferItems } from './xferStore';

/* 页面页小屏形态：MobileShell 内容模式（#main 插槽），四节填真实页面内容（布局壳才空占位）。
   历史 = 类别 chip + 搜索 + 卡片（design.md 1.1-1.3：点卡片开 bottom sheet，编辑整面切视图）；
   设备 = 我的设备（筛选/卡片）+ 发现（阶段演示/配对并入清单）；传输 = 队列直呈（分段/停止）；
   设置 = 分组单页列表（组头 + 组内行，整页滚动）+ 页首常驻搜索框（实时过滤、跳转滚动 + 底色脉冲闪烁，对齐桌面）；桌面仍为弹窗形态不动。
   全部为固定演示数据，状态不持久化（原型口径）。 */

const { t, locale } = useI18n();
const { toast } = useToast('mobile-shell');
const { copy } = useClipboard();
useSyncDemo();

/* ---------- 历史 ---------- */

/** 置顶演示态（HISTORY_ITEMS.pinned 的可变副本）；置顶排最前 */
const pins = ref<Record<number, boolean>>(Object.fromEntries(HISTORY_ITEMS.map((item) => [item.id, item.pinned ?? false])));

const tagLabel = (key: string): string => t(`sidebar.tags.${key}`);

/** 本地化后的卡片清单（与桌面 PagesView.items 同构，无覆盖层演示态） */
const items = computed<HistoryCardItem[]>(() =>
  HISTORY_ITEMS.map((def) => ({
    ...def,
    pinned: pins.value[def.id] ?? false,
    device: t(`sidebar.device.${def.deviceKey}`),
    time: t(`pages.time.${def.timeKey}`),
    size: t(`pages.size.${def.sizeKey}`),
    text: t(`pages.item.${def.textKey}`),
    raw: t(`pages.item.${def.rawKey}`),
    tagKeys: def.tags,
    tags: def.tags.map(tagLabel),
  })).sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false)),
);

/** 类别筛选：快捷栏同源（全部/工作/链接/收藏）；色块与布局壳 chips 同一窗口作用域档 */
const quick = ref('all');
const quickItems = computed(() => [
  { key: 'all', label: t('sidebar.side.quick.all'), color: 'var(--brand-fill)' },
  { key: 'work', label: t('sidebar.tags.work'), color: 'var(--sb-d-info)' },
  { key: 'link', label: t('sidebar.tags.link'), color: 'var(--sb-d-success)' },
  { key: 'fav', label: t('sidebar.tags.fav'), color: 'var(--sb-d-warning)' },
]);

/* 搜索页（小屏）：入口在顶栏同步 pill 右侧；草稿与已生效筛选分离，搜索 = 应用并返回列表 */
const keyword = ref('');
const appliedFilters = ref<HistoryFilters>(emptyFilters());
const searchOpen = ref(false);
const searchKeyword = ref('');
const filterDraft = ref<HistoryFilters>(emptyFilters());
const mobileCustomTags = ref<string[]>([]);
const searchInput = ref<HTMLInputElement | null>(null);

/** 顶栏搜索钮提示点：有关键词或筛选生效 */
const searchActive = computed(() => !!keyword.value.trim() || hasActiveFilters(appliedFilters.value));

const visibleItems = computed(() =>
  items.value.filter((item) => {
    if (quick.value !== 'all' && !item.tagKeys.includes(quick.value)) return false;
    const kw = keyword.value.trim().toLowerCase();
    if (kw && !(item.text + ' ' + item.raw).toLowerCase().includes(kw)) return false;
    return matchesHistoryFilters(item, appliedFilters.value);
  }),
);

/** 搜索页导出范围：快捷类别 + 草稿关键词 + 草稿筛选（与表单所见一致） */
const draftItems = computed(() =>
  items.value.filter((item) => {
    if (quick.value !== 'all' && !item.tagKeys.includes(quick.value)) return false;
    const kw = searchKeyword.value.trim().toLowerCase();
    if (kw && !(item.text + ' ' + item.raw).toLowerCase().includes(kw)) return false;
    return matchesHistoryFilters(item, filterDraft.value);
  }),
);

function scrollMainTop(): void {
  document.querySelector<HTMLElement>('.window--mobile .mb-main')?.scrollTo({ top: 0 });
}

function openSearch(): void {
  searchKeyword.value = keyword.value;
  filterDraft.value = cloneFilters(appliedFilters.value);
  searchOpen.value = true;
  scrollMainTop();
  void nextTick(() => searchInput.value?.focus());
}

function closeSearch(): void {
  searchOpen.value = false;
}

function applySearch(): void {
  keyword.value = searchKeyword.value;
  appliedFilters.value = cloneFilters(filterDraft.value);
  searchOpen.value = false;
  scrollMainTop();
}

function resetSearchDraft(): void {
  searchKeyword.value = '';
  filterDraft.value = emptyFilters();
}

/** 筛选表单内新建的标签：登记进本页字典后回流为选项 */
function registerMobileTags(keys: string[]): void {
  mobileCustomTags.value = [...keys, ...mobileCustomTags.value];
}

function exportSearch(): void {
  downloadHistory(draftItems.value);
  toast(t('pages.history.exported'), 'ok');
}

/** 卡片 bottom sheet（design.md 1.3.2）：首行来源图标+标签+「+」图标，行末「更多」收拢动作菜单；再接全内容 */
const sheetOpen = ref(false);
const sheetId = ref<number | null>(null);
const sheetItem = computed(() => items.value.find((item) => item.id === sheetId.value) ?? null);

function openSheet(id: number): void {
  sheetId.value = id;
  sheetOpen.value = true;
}

async function copySheetText(): Promise<void> {
  if (!sheetItem.value) return;
  const ok = await copy(sheetItem.value.raw);
  toast(t('common.copied'), ok ? 'ok' : 'warn');
}

/** 卡片常态复制键：与 sheet 复制同一语义（复制原始串） */
async function copyCard(item: HistoryCardItem): Promise<void> {
  const ok = await copy(item.raw);
  toast(t('common.copied'), ok ? 'ok' : 'warn');
}

/** 编辑态（design.md 1.3.3 小屏跳新页近似）：整面编辑视图，保存 toast 不回写 */
const editing = ref(false);
const editId = ref<number | null>(null);
const editText = ref('');

function startEdit(): void {
  if (!sheetItem.value) return;
  editId.value = sheetItem.value.id;
  editText.value = sheetItem.value.text;
  sheetOpen.value = false;
  editing.value = true;
}

function saveEdit(): void {
  toast(t('pages.detail.saved'), 'ok');
  editing.value = false;
}

function togglePin(id: number): void {
  pins.value = { ...pins.value, [id]: !pins.value[id] };
}

function todo(): void {
  toast(t('mobilePages.todo'), 'warn');
}

/** 离开历史节：收起搜索页与编辑态，避免切节后回到历史仍是子页面；设置搜索词一并复位 */
function onSectionChange(section: string): void {
  if (section === 'history') return;
  searchOpen.value = false;
  editing.value = false;
  setKeyword.value = '';
}

/* ---------- 设备 ---------- */

/** 已配对设备（本机不列）；配对/筛选都改这份本地清单 */
const paired = ref<PairedDevice[]>(PAIRED_DEVICES.filter((device) => !device.current).map((device) => ({ ...device })));

/** 手动添加设备：输入/连接演示复用桌面同一弹窗组件，成功回写清单 */
const addOpen = ref(false);
function onManualAdded(device: PairedDevice): void {
  paired.value = [...paired.value, device];
}

/** 我的设备筛选：与桌面 DEVICE_FILTERS 同款（全部/在线/离线） */
type DeviceFilter = 'all' | 'online' | 'offline';
const DEVICE_FILTERS: ReadonlyArray<{ key: DeviceFilter; labelKey: string }> = [
  { key: 'all', labelKey: 'pages.devices.filter.all' },
  { key: 'online', labelKey: 'pages.devices.filter.online' },
  { key: 'offline', labelKey: 'pages.devices.filter.offline' },
];
const devFilter = ref<DeviceFilter>('all');
const devFilterItems = computed(() => DEVICE_FILTERS.map((opt) => ({ key: opt.key, label: t(opt.labelKey) })));
const visibleDevices = computed(() =>
  paired.value.filter((device) => devFilter.value === 'all' || (devFilter.value === 'online') === device.online),
);

/** 卡片右侧列：在线 = 协议图标+协议名；离线 = 离线图标+文案 */
function protoMeta(device: PairedDevice): { icon: string; label: string } {
  if (device.online) return { icon: protoIcon(device.protocol), label: t(`sidebar.devices.proto.${device.protocol}`) };
  return { icon: PROTO_OFFLINE_ICON, label: t('pages.devices.offline') };
}

/* ---------- 发现设备（阶段演示 → 配对并入清单，逻辑与桌面一致） ---------- */

type DiscoverPhase = 'idle' | 'searching' | 'found';
const discover = ref<DiscoverPhase>('idle');
const found = ref<FoundDevice[]>([]);
const pairingKeys = ref<string[]>([]);
const relayStatus = ref<'connected' | 'failed'>('connected');

const DISCOVERY_PHASES: ReadonlyArray<{ key: string; labelKey: string; duration: number }> = [
  { key: 'paired', labelKey: 'pages.devices.disc.paired', duration: 1200 },
  { key: 'broadcast', labelKey: 'pages.devices.disc.broadcast', duration: 1400 },
  { key: 'subnet', labelKey: 'pages.devices.disc.subnet', duration: 1600 },
  { key: 'relay', labelKey: 'pages.devices.disc.relay', duration: 1200 },
];
const phaseIndex = ref(-1);
const dotsCount = ref(1);
let phaseTimer: number | null = null;
let dotsTimer: number | null = null;

function clearDiscoverTimers(): void {
  if (phaseTimer !== null) {
    clearTimeout(phaseTimer);
    phaseTimer = null;
  }
  if (dotsTimer !== null) {
    clearInterval(dotsTimer);
    dotsTimer = null;
  }
}

/** 发现按钮旋转方向：每次点击重开取反（再次点击 = 逆向旋转） */
const discoverReversed = ref(false);

function restartDiscover(): void {
  discoverReversed.value = !discoverReversed.value;
  startDiscover();
}

function startDiscover(): void {
  clearDiscoverTimers();
  discover.value = 'searching';
  found.value = [];
  phaseIndex.value = 0;
  dotsCount.value = 1;
  dotsTimer = window.setInterval(() => {
    dotsCount.value = (dotsCount.value % 3) + 1;
  }, 420);
  schedulePhase(0);
}

function schedulePhase(index: number): void {
  phaseTimer = window.setTimeout(() => {
    phaseTimer = null;
    if (index < DISCOVERY_PHASES.length - 1) {
      phaseIndex.value = index + 1;
      schedulePhase(index + 1);
      return;
    }
    phaseIndex.value = -1;
    if (dotsTimer !== null) {
      clearInterval(dotsTimer);
      dotsTimer = null;
    }
    found.value = FOUND_DEVICES.filter((device) => !paired.value.some((p) => p.key === device.key));
    discover.value = found.value.length ? 'found' : 'idle';
    relayStatus.value = 'connected';
  }, DISCOVERY_PHASES[index].duration);
}

function stopDiscover(): void {
  clearDiscoverTimers();
  phaseIndex.value = -1;
  discover.value = 'idle';
  relayStatus.value = 'failed';
}

const currentPhase = computed(() => (phaseIndex.value >= 0 ? DISCOVERY_PHASES[phaseIndex.value] : null));

/** 配对：进行中 → 并入我的设备（默认中转）→ toast；发现空了回空态 */
function pairDevice(device: FoundDevice): void {
  if (pairingKeys.value.includes(device.key)) return;
  pairingKeys.value = [...pairingKeys.value, device.key];
  window.setTimeout(() => {
    pairingKeys.value = pairingKeys.value.filter((key) => key !== device.key);
    paired.value = [...paired.value, { key: device.key, os: device.os, protocol: 'relay', online: true, deviceId: device.deviceId, ip: null }];
    found.value = found.value.filter((item) => item.key !== device.key);
    if (!found.value.length && discover.value === 'found') discover.value = 'idle';
    toast(t('pages.devices.paired', { name: t(`sidebar.device.${device.key}`) }), 'ok');
  }, 900);
}

/** 空态卡的平台图标五系统轮换 */
const cycleIndex = ref(0);
let cycleTimer: number | null = null;
onMounted(() => {
  cycleTimer = window.setInterval(() => {
    cycleIndex.value = (cycleIndex.value + 1) % OS_CYCLE.length;
  }, 1600);
});
onBeforeUnmount(() => {
  if (cycleTimer !== null) clearInterval(cycleTimer);
  clearDiscoverTimers();
});

/* ---------- 传输 ---------- */

const xferSeg = ref(0);
const sends = computed(() => xferItems.value.filter((item) => item.direction === 'send'));
const receives = computed(() => xferItems.value.filter((item) => item.direction === 'receive'));
const segOptions = computed(() => [
  t('pages.files.queue.tabSend', { n: sends.value.length }),
  t('pages.files.queue.tabRecv', { n: receives.value.length }),
]);
const segItems = computed(() => (xferSeg.value ? receives.value : sends.value));

/** 行右侧文案：running 速率 / stopped 已停止 / done 完成（✓ 停留 1s 后移除） */
function xferRight(item: (typeof xferItems.value)[number]): string {
  if (item.status === 'running') return `${item.mbps.toFixed(1)} MB/s`;
  return t(item.status === 'stopped' ? 'sidebar.side.status.stopped' : 'sidebar.side.status.done');
}

function stopTransfer(id: number): void {
  stopXfer(id);
  toast(t('sidebar.side.status.stopped'), 'warn');
}

/* ---------- 设置 ---------- */

/** 分类与行清单：与桌面设置同源（PagesView SET_CATS/SET_ROWS）；小屏不做数据清理入口（桌面 720 弹窗不适配 384 壳） */
type SetCat = 'general' | 'sync' | 'privacy' | 'hotkey' | 'appearance' | 'about';

interface SetRow {
  id: string;
  icon: string;
  cat: SetCat;
}

const SET_CATS: ReadonlyArray<SetCat> = ['general', 'sync', 'privacy', 'hotkey', 'appearance', 'about'];

const SET_ROWS: ReadonlyArray<SetRow> = [
  { id: 'autostart', icon: 'i-bolt', cat: 'general' },
  { id: 'minimize', icon: 'i-desktop_windows', cat: 'general' },
  { id: 'lang', icon: 'i-public', cat: 'general' },
  { id: 'notify', icon: 'i-notifications', cat: 'general' },
  { id: 'syncClip', icon: 'i-cloud_sync', cat: 'sync' },
  { id: 'syncRate', icon: 'i-schedule', cat: 'sync' },
  { id: 'syncMetered', icon: 'i-wifi', cat: 'sync' },
  { id: 'conflict', icon: 'i-swap_vert', cat: 'sync' },
  { id: 'skipEmpty', icon: 'i-block', cat: 'sync' },
  { id: 'retention', icon: 'i-history', cat: 'privacy' },
  { id: 'sensitive', icon: 'i-lock', cat: 'privacy' },
  { id: 'hkPanel', icon: 'i-open_in_new', cat: 'hotkey' },
  { id: 'hkPlain', icon: 'i-content_paste', cat: 'hotkey' },
  { id: 'theme', icon: 'i-dark_mode', cat: 'appearance' },
  { id: 'winFace', icon: 'i-blur_on', cat: 'appearance' },
  { id: 'version', icon: 'i-info', cat: 'about' },
  { id: 'update', icon: 'i-download', cat: 'about' },
  { id: 'license', icon: 'i-code', cat: 'about' },
];

const rowTitle = (id: string): string => t(`pages.settings.item.${id}.title`);
const rowDesc = (id: string): string => t(`pages.settings.item.${id}.desc`);

/** 组内行：数据清理桌面专属（大弹窗），小屏不出现 */
function rowsOfCat(cat: SetCat): ReadonlyArray<SetRow> {
  return SET_ROWS.filter((row) => row.cat === cat && row.id !== 'clean');
}

/** 演示开关与值：视觉真实、状态不接后端（与桌面同一组默认值） */
const setFlags = reactive<Record<string, boolean>>({
  autostart: true,
  minimize: false,
  notify: true,
  syncClip: true,
  syncMetered: false,
  skipEmpty: false,
  sensitive: true,
});

const setRate = ref('realtime');
const setConflict = ref('latest');
const setWinFace = ref('glass');
const setRetention = ref('d30');

/** 设置搜索：常驻搜索框置于页首（与历史搜索的顶栏接管形态区分，避免混淆），关键词实时过滤 */
const setKeyword = ref('');
watch(setKeyword, (value) => {
  if (value.trim()) scrollMainTop();
});

/** 主题分段直接接全局主题单例（真实可用） */
const { dark, toggle: toggleTheme } = useTheme();
const themeOpts = computed(() => [t('pages.settings.opt.theme.light'), t('pages.settings.opt.theme.dark')]);
const themeSeg = computed(() => (dark.value ? 1 : 0));
function setThemeSeg(idx: number): void {
  if ((idx === 1) !== dark.value) toggleTheme();
}

/** 值下拉：语言真实切 locale，其余演示值 */
const langOptions = LOCALES.map((l) => ({ value: l.value, label: l.label }));
const rateOptions = computed(() => ['realtime', 'r10', 'r30', 'manual'].map((key) => ({ value: key, label: t(`pages.settings.opt.rate.${key}`) })));
const conflictOptions = computed(() => ['latest', 'merge'].map((key) => ({ value: key, label: t(`pages.settings.opt.conflict.${key}`) })));
const winFaceOptions = computed(() => ['glass', 'clear', 'solid'].map((key) => ({ value: key, label: t(`pages.settings.opt.winface.${key}`) })));
const retentionOptions = computed(() => ['d7', 'd30', 'd90', 'forever'].map((key) => ({ value: key, label: t(`pages.settings.opt.retention.${key}`) })));

function rowSelectValue(id: string): string | null {
  if (id === 'lang') return locale.value;
  if (id === 'syncRate') return setRate.value;
  if (id === 'conflict') return setConflict.value;
  if (id === 'winFace') return setWinFace.value;
  if (id === 'retention') return setRetention.value;
  return null;
}
function rowSelectOptions(id: string): ReadonlyArray<{ value: string; label: string }> {
  if (id === 'lang') return langOptions;
  if (id === 'syncRate') return rateOptions.value;
  if (id === 'conflict') return conflictOptions.value;
  if (id === 'winFace') return winFaceOptions.value;
  if (id === 'retention') return retentionOptions.value;
  return [];
}
function commitRowSelect(id: string, value: unknown): void {
  const key = String(value);
  if (id === 'lang') {
    if (key === 'zh-CN' || key === 'en-US') setLocale(key);
    return;
  }
  if (id === 'syncRate') setRate.value = key;
  else if (id === 'conflict') setConflict.value = key;
  else if (id === 'winFace') setWinFace.value = key;
  else if (id === 'retention') setRetention.value = key;
}

/** 值下拉行的 id 清单：模板按 id 分派动作形态用 */
const SET_VALUE_IDS: ReadonlyArray<string> = ['lang', 'syncRate', 'conflict', 'winFace', 'retention'];

/** 搜索：匹配标题+描述（与桌面同源）；数据清理桌面专属不进结果 */
const setResults = computed(() => {
  const kw = setKeyword.value.trim().toLowerCase();
  if (!kw) return [];
  return SET_ROWS.filter((row) => row.id !== 'clean' && `${rowTitle(row.id)} ${rowDesc(row.id)}`.toLowerCase().includes(kw));
});

/** 搜索跳转定位：清词回到分组列表 → 滚动居中 → 底色脉冲闪烁两次（对齐桌面 jumpTo） */
const setFlashId = ref<string | null>(null);
let setFlashTimer: number | null = null;
function jumpToRow(row: SetRow): void {
  setKeyword.value = '';
  void nextTick(() => {
    document.querySelector(`[data-set-row="${row.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setFlashId.value = row.id;
    if (setFlashTimer !== null) clearTimeout(setFlashTimer);
    setFlashTimer = window.setTimeout(() => {
      setFlashId.value = null;
    }, 1300);
  });
}
onBeforeUnmount(() => {
  if (setFlashTimer !== null) clearTimeout(setFlashTimer);
});
</script>

<template>
  <MobileShell @section-change="onSectionChange">
    <!-- 顶栏动作：同步 pill 右侧的搜索入口（仅历史节；子页面/编辑态时收起） -->
    <template #bar="{ section }">
      <button
        v-if="section === 'history' && !searchOpen && !editing"
        class="icon-btn icon-btn--sm pm-search-btn"
        type="button"
        :title="t('common.search')"
        :aria-label="t('common.search')"
        @click="openSearch"
      >
        <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
        <i v-if="searchActive" class="pm-search-dot" aria-hidden="true"></i>
      </button>
    </template>

    <!-- 搜索页接管整条节栏：节标题与同步 pill 让位，顶栏化身搜索行（历史/设置各自搜索态） -->
    <template v-if="searchOpen" #bar-override>
      <header class="pm-searchbar">
        <button
          class="icon-btn icon-btn--sm pm-search-back"
          type="button"
          :title="t('common.back')"
          :aria-label="t('common.back')"
          @click="closeSearch"
        >
          <svg class="icon" aria-hidden="true"><use href="#i-chevron_left" /></svg>
        </button>
        <label class="pm-search-field">
          <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
          <input
            ref="searchInput"
            v-model="searchKeyword"
            type="text"
            :placeholder="t('pages.history.search')"
            autocomplete="off"
            @keydown.enter="applySearch"
          />
          <button v-if="searchKeyword" class="pm-search-clear" type="button" :aria-label="t('pages.history.clearSearch')" @click="searchKeyword = ''">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
          </button>
        </label>
        <button
          class="icon-btn icon-btn--sm pm-search-go"
          type="button"
          :title="t('common.search')"
          :aria-label="t('common.search')"
          @click="applySearch"
        >
          <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
        </button>
      </header>
    </template>

    <!-- 历史快捷栏：固定在节栏下方，不随列表滚动；搜索/编辑子页面时让位 -->
    <template #subbar="{ section }">
      <CChipRow v-if="section === 'history' && !searchOpen && !editing" v-model="quick" :items="quickItems" />
    </template>

    <template #main="{ section }">
      <!-- 编辑态（design.md 1.3.3 小屏跳新页近似）：仅输入与保存，整面替换 -->
      <div v-if="editing" class="pm-edit">
        <textarea v-model="editText" class="pm-edit-area" rows="9" :aria-label="t('pages.detail.edit')"></textarea>
        <div class="pm-edit-actions">
          <button class="btn btn--sm tone-plain" type="button" @click="editing = false">{{ t('common.cancel') }}</button>
          <button class="btn btn--sm" type="button" @click="saveEdit">{{ t('pages.detail.save') }}</button>
        </div>
      </div>

      <div v-else :key="section" class="pm-sec">
          <!-- 历史：类别 chip + 卡片；搜索/筛选/导出进顶栏搜索页（design.md 1.1-1.3） -->
          <template v-if="section === 'history'">
            <div v-if="searchOpen" class="pm-search-page">
              <div class="pm-search-acts">
                <button class="btn btn--sm tone-plain" type="button" @click="resetSearchDraft">{{ t('pages.f.reset') }}</button>
                <button class="btn btn--sm tone-plain" type="button" @click="exportSearch">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-download" /></svg>
                  {{ t('pages.history.export') }}
                </button>
              </div>

              <HistoryFilterForm v-model="filterDraft" :custom-tags="mobileCustomTags" @create-tags="registerMobileTags" />
            </div>

            <template v-else>
              <div class="pm-list" role="list">
                <CHistoryCard
                  v-for="item in visibleItems"
                  :key="item.id"
                  :item="item"
                  role="listitem"
                  @select="openSheet(item.id)"
                  @copy="copyCard(item)"
                />
                <p v-if="!visibleItems.length" class="pm-empty">
                  <svg class="icon" aria-hidden="true"><use href="#i-search_off" /></svg>
                  <span>{{ t('pages.history.empty') }}</span>
                </p>
              </div>
            </template>
          </template>

          <!-- 设备：我的设备（筛选/卡片）+ 发现（阶段演示/配对） -->
          <template v-else-if="section === 'devices'">
            <h5 class="pm-sec-title">{{ t('pages.devices.myDevices') }}<span class="pm-count">{{ paired.length }}</span></h5>
            <CChipRow v-model="devFilter" :items="devFilterItems" class="pm-chips" />
            <div class="pm-dev-list" role="list">
              <CCard
                v-for="device in visibleDevices"
                :key="device.key"
                as="article"
                class="pm-dev-card"
                :class="{ 'is-off': !device.online }"
                role="listitem"
              >
                <span class="app-ico pm-dev-ico" aria-hidden="true">
                  <svg class="icon"><use :href="osIcon(device.os)" /></svg>
                </span>
                <span class="pm-dev-main">
                  <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                  <span class="pm-dev-os">{{ t(`pages.devices.os.${device.os}`) }}</span>
                </span>
                <span class="pm-dev-proto">
                  <svg class="icon" aria-hidden="true"><use :href="protoMeta(device).icon" /></svg>
                  <span>{{ protoMeta(device).label }}</span>
                </span>
              </CCard>
              <CCard v-if="!visibleDevices.length" as="p" class="pm-dev-none">{{ t('pages.devices.filterEmpty') }}</CCard>
            </div>

            <h5 class="pm-sec-title pm-sec-title--gap">{{ t('pages.devices.foundTitle') }}</h5>
            <div class="pm-found">
              <div class="pm-found-head">
                <span
                  class="pm-relay"
                  :class="relayStatus === 'failed' ? 'is-fail' : 'is-ok'"
                  role="img"
                  :aria-label="t(relayStatus === 'failed' ? 'pages.devices.disc.relayFail' : 'pages.devices.disc.relayOk')"
                  :title="t(relayStatus === 'failed' ? 'pages.devices.disc.relayFail' : 'pages.devices.disc.relayOk')"
                >
                  <svg class="icon" aria-hidden="true"><use href="#i-hub" /></svg>
                </span>
                <button
                  class="icon-btn icon-btn--sm pm-discover"
                  :class="{ 'is-running': discover === 'searching', 'is-rev': discoverReversed }"
                  type="button"
                  :title="t('pages.devices.discover')"
                  :aria-label="t('pages.devices.discover')"
                  @click="restartDiscover"
                >
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-sync" /></svg>
                </button>
                <button
                  class="icon-btn icon-btn--sm"
                  type="button"
                  :title="t('pages.devices.disc.add')"
                  :aria-label="t('pages.devices.disc.add')"
                  @click="addOpen = true"
                >
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
                </button>
                <button
                  v-if="discover === 'searching'"
                  class="icon-btn icon-btn--sm"
                  type="button"
                  :title="t('pages.devices.disc.stop')"
                  :aria-label="t('pages.devices.disc.stop')"
                  @click="stopDiscover"
                >
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-stop" /></svg>
                </button>
                <span v-if="discover === 'searching' && currentPhase" class="pm-phase" role="status">
                  {{ t(currentPhase.labelKey) }}<span>{{ '.'.repeat(dotsCount) }}</span>
                </span>
              </div>
              <div v-if="discover !== 'found'" class="pm-dev-list">
                <CCard class="pm-dev-card pm-scan" aria-hidden="true">
                  <span class="app-ico pm-dev-ico">
                    <svg :key="cycleIndex" class="icon"><use :href="osIcon(OS_CYCLE[cycleIndex])" /></svg>
                  </span>
                  <span class="pm-scan-lines">
                    <CSkeleton width="128px" height="14px" />
                    <CSkeleton width="72px" height="12px" />
                  </span>
                </CCard>
              </div>
              <div v-else class="pm-dev-list" role="list">
                <CCard
                  v-for="device in found"
                  :key="device.key"
                  as="article"
                  class="pm-dev-card pm-dev-card--found"
                  :class="{ 'is-pairing': pairingKeys.includes(device.key) }"
                  role="listitem"
                  @click="pairDevice(device)"
                >
                  <span class="app-ico pm-dev-ico" aria-hidden="true">
                    <svg class="icon"><use :href="osIcon(device.os)" /></svg>
                  </span>
                  <span class="pm-dev-main">
                    <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                    <span class="pm-dev-os">{{ pairingKeys.includes(device.key) ? t('pages.devices.pairing') : t(`pages.devices.os.${device.os}`) }}</span>
                  </span>
                </CCard>
              </div>
            </div>
          </template>

          <!-- 传输：队列直呈（分段/停止），发起流程小屏未定案不设入口 -->
          <template v-else-if="section === 'transfer'">
            <CSeg v-model="xferSeg" class="pm-xfer-seg" :options="segOptions" />
            <div v-if="segItems.length" class="pm-xfer-list">
              <div v-for="item in segItems" :key="item.id" class="pm-xfer-row">
                <div class="pm-xfer-head">
                  <b>{{ item.name }}</b>
                  <span class="pm-xfer-peer">{{ t(item.direction === 'send' ? 'pages.files.queue.to' : 'pages.files.queue.from', { name: t(`sidebar.device.${item.peerKey}`) }) }}</span>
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
            <p v-else class="pm-empty">{{ t('mobilePages.transferEmpty') }}</p>
          </template>

          <!-- 设置：分组单页列表——组头直接连设置行、整页垂直滚动（2026-11-27 小屏定案）；
               不做分类页签（底部已有导航，再叠页签是双层导航，且 6 个 chip 384 下放不下）；
               搜索框常驻页首（与历史搜索的顶栏接管形态区分，避免混淆），结果行点击跳转滚动 + 底色脉冲闪烁；桌面仍为弹窗形态不动 -->
          <template v-else>
            <!-- 搜索框：常驻首行，关键词实时过滤 -->
            <label class="pm-search-field pm-set-search">
              <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
              <input
                v-model="setKeyword"
                type="text"
                :placeholder="t('pages.settings.search')"
                autocomplete="off"
                @keydown.enter="setResults.length && jumpToRow(setResults[0]!)"
              />
              <button v-if="setKeyword" class="pm-search-clear" type="button" :aria-label="t('pages.history.clearSearch')" @click="setKeyword = ''">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
              </button>
            </label>

            <!-- 搜索结果：行 = 图标 + 标题/描述 + 所属分类（对齐桌面搜索结果，同用列表行） -->
            <div v-if="setKeyword.trim()" class="pm-set-list" role="list">
              <CListRow
                v-for="row in setResults"
                :key="row.id"
                as="button"
                ripple
                role="listitem"
                @click="jumpToRow(row)"
              >
                <template #icon>
                  <span class="pm-set-ico" aria-hidden="true">
                    <svg class="icon"><use :href="`#${row.icon}`" /></svg>
                  </span>
                </template>
                <span class="c-list-row-title">{{ rowTitle(row.id) }}</span>
                <span class="c-list-row-desc">{{ rowDesc(row.id) }}</span>
                <template #action>
                  <span class="pm-set-cat">{{ t(`pages.settings.nav.${row.cat}`) }}</span>
                </template>
              </CListRow>
              <p v-if="!setResults.length" class="pm-empty">
                <svg class="icon" aria-hidden="true"><use href="#i-search_off" /></svg>
                <span>{{ t('pages.settings.searchEmpty') }}</span>
              </p>
            </div>

            <div v-else class="pm-set-page">
              <div v-for="cat in SET_CATS" :key="cat" class="pm-set-group">
                <h5 class="pm-sec-title">{{ t(`pages.settings.nav.${cat}`) }}</h5>
                <div class="pm-set-list">
                  <!-- 列表行基元承载设置行：图标槽放 28px 底色 tile，行本身无 hover（触屏无行级反馈） -->
                  <CListRow
                    v-for="row in rowsOfCat(cat)"
                    :key="row.id"
                    :class="{ 'is-flash': setFlashId === row.id }"
                    :data-set-row="row.id"
                  >
                    <template #icon>
                      <span class="pm-set-ico" aria-hidden="true">
                        <svg class="icon"><use :href="`#${row.icon}`" /></svg>
                      </span>
                    </template>
                    <span class="c-list-row-title">{{ rowTitle(row.id) }}</span>
                    <span class="c-list-row-desc">{{ rowDesc(row.id) }}</span>
                    <template #action>
                      <CSwitch
                        v-if="row.id in setFlags"
                        :model-value="setFlags[row.id]"
                        :aria-label="rowTitle(row.id)"
                        @update:model-value="setFlags[row.id] = $event"
                      />
                      <CSeg
                        v-else-if="row.id === 'theme'"
                        class="pm-set-seg"
                        :model-value="themeSeg"
                        :options="themeOpts"
                        :aria-label="rowTitle(row.id)"
                        @update:model-value="setThemeSeg"
                      />
                      <CSelect
                        v-else-if="SET_VALUE_IDS.includes(row.id)"
                        class="pm-set-select"
                        :model-value="rowSelectValue(row.id)"
                        :options="rowSelectOptions(row.id)"
                        :aria-label="rowTitle(row.id)"
                        @update:model-value="commitRowSelect(row.id, $event)"
                      />
                      <span v-else-if="row.id === 'version'" class="pm-set-static">v2.4.1</span>
                      <button v-else class="pm-set-more" type="button" :aria-label="rowTitle(row.id)" @click="todo">
                        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
                      </button>
                    </template>
                  </CListRow>
                </div>
              </div>
            </div>
          </template>
        </div>
    </template>

    <template #overlays>
      <!-- 历史 bottom sheet（design.md 1.3.2）：首行来源图标+标签+「+」图标，行末「更多」收拢动作菜单；再接全内容 -->
      <CSheet :open="sheetOpen" @update:open="sheetOpen = $event">
        <div v-if="sheetItem" class="pm-sheet">
          <div class="pm-sheet-head">
            <div class="pm-sheet-tags">
              <CTooltip :content="sheetItem.source ? sourceName(sheetItem.source) : t('pages.card.noSource')">
                <span
                  class="pm-sheet-src"
                  :class="{ 'is-none': !sheetItem.source }"
                  role="img"
                  :aria-label="sheetItem.source ? sourceName(sheetItem.source) : t('pages.card.noSource')"
                >
                  <svg v-if="sheetItem.source" class="icon" aria-hidden="true"><use :href="`#b-${sheetItem.source}`" /></svg>
                  <svg v-else class="icon" aria-hidden="true"><use href="#i-content_paste" /></svg>
                </span>
              </CTooltip>
              <span v-for="tag in sheetItem.tags" :key="tag" class="chip chip--static">{{ tag }}</span>
              <button
                class="icon-btn icon-btn--sm"
                type="button"
                :title="t('pages.detail.addTag')"
                :aria-label="t('pages.detail.addTag')"
                @click="todo"
              >
                <svg class="icon" aria-hidden="true"><use href="#i-add" /></svg>
              </button>
            </div>
            <CPopover
              class="pm-sheet-more"
              align="end"
              trigger-class="icon-btn icon-btn--sm"
              panel-class="pop-panel--compact"
              :trigger-label="t('pages.card.more')"
            >
              <template #trigger>
                <svg class="icon" aria-hidden="true"><use href="#i-more_horiz" /></svg>
              </template>
              <template #default="{ close }">
                <button class="menu-item" type="button" @click="close(); copySheetText()">
                  <svg class="icon" aria-hidden="true"><use href="#i-content_copy" /></svg>
                  {{ t('pages.card.copy') }}
                </button>
                <button class="menu-item" type="button" @click="close(); togglePin(sheetItem.id)">
                  <svg class="icon" aria-hidden="true"><use :href="sheetItem.pinned ? '#i-keep-fill' : '#i-keep'" /></svg>
                  {{ t(sheetItem.pinned ? 'pages.menu.unpin' : 'pages.menu.pin') }}
                </button>
                <button class="menu-item" type="button" @click="close(); startEdit()">
                  <svg class="icon" aria-hidden="true"><use href="#i-edit" /></svg>
                  {{ t('pages.detail.edit') }}
                </button>
              </template>
            </CPopover>
          </div>
          <p class="pm-sheet-text">{{ sheetItem.text }}</p>
        </div>
      </CSheet>

      <!-- 手动添加设备：与桌面共用弹窗组件（输入/连接演示），成功回写本页设备清单 -->
      <AddDeviceDialog
        :open="addOpen"
        :paired-keys="paired.map((device) => device.key)"
        toast-host="mobile-shell"
        @update:open="addOpen = false"
        @added="onManualAdded"
      />
    </template>
  </MobileShell>
</template>

<style scoped>
/* chip 行：CChipRow 自带水平内边距，负外边距抵消 .mb-main 的行内边距做成通栏 */
.pm-chips {
  margin-inline: calc(var(--sp-4) * -1);
}

/* 节切换不做 out-in 过渡：编辑态分支与快速切节叠加时 Transition 会卡住 DOM（实测 strand），
   动效由导航滑块 + 顶栏淡入出承担 */

/* 历史搜索页：顶栏搜索钮进入；关键词/导出在上，五维筛选在下（与桌面筛选弹窗同源） */
.pm-search-btn {
  position: relative;
}
/* 有生效关键词或筛选时挂在搜索钮右上角 */
.pm-search-dot {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 6px;
  height: 6px;
  border-radius: var(--r-full);
  background: var(--brand-fill);
}
/* 搜索页接管节栏：与 CMobileBar 同高同留白，内容 = 返回 + 搜索框 + 搜索 */
.pm-searchbar {
  flex: none;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: 44px;
  padding: var(--sp-1) var(--sp-4);
}
.pm-search-back {
  flex: none;
}
.pm-search-field {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: 36px;
  padding: 0 var(--sp-3);
  border-radius: var(--r);
  background: color-mix(in srgb, var(--ink) 5%, transparent);
  transition: box-shadow var(--dur-trans) var(--ease);
}
/* 聚焦描边从中心长出（与 .input:focus 同款），去掉输入框默认 outline */
.pm-search-field:focus-within {
  box-shadow: inset 0 0 0 1.5px var(--brand);
}
.pm-search-field input:focus {
  outline: none;
}
.pm-search-field > .icon {
  color: var(--muted);
}
.pm-search-field input {
  flex: 1;
  min-width: 0;
  border: none;
  background: none;
  color: var(--ink);
  font-size: var(--fs-200);
}
.pm-search-clear {
  display: inline-flex;
  border: none;
  background: none;
  color: var(--muted);
  cursor: pointer;
  padding: 2px;
}
.pm-search-clear:hover {
  color: var(--ink);
}
.pm-search-go {
  flex: none;
}
.pm-search-acts {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--sp-4);
}

.pm-list {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

/* 空态：图标 + 文案居中 */
.pm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  margin: 0;
  padding: var(--sp-6) 0;
  color: var(--faint);
  font-size: var(--fs-200);
  text-align: center;
}

/* 节标题 */
.pm-sec-title {
  display: flex;
  align-items: baseline;
  gap: var(--sp-2);
  margin: 0 0 var(--sp-2);
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}
.pm-sec-title--gap {
  margin-top: var(--sp-5);
}
.pm-count {
  font-size: var(--fs-100);
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

/* 设备卡：图标 + 名称/平台 + 协议列；离线整卡降透明 */
.pm-dev-list {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.pm-dev-card {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.pm-dev-card.is-off {
  opacity: 0.55;
}
.pm-dev-card.is-pairing {
  opacity: 0.6;
  pointer-events: none;
}
.pm-dev-card--found {
  cursor: pointer;
}
.pm-dev-ico {
  flex: none;
}
.pm-dev-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: var(--lh-snug);
}
.pm-dev-main b {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
}
.pm-dev-os {
  font-size: var(--fs-100);
  color: var(--muted);
}
.pm-dev-proto {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  color: var(--ink-2);
  font-size: var(--fs-100);
  line-height: var(--lh-snug);
}

/* 发现块：中转状态 + 阶段文本 + 发现/停止钮 */
.pm-found-head {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  margin-bottom: var(--sp-2);
}
/* 中转状态：只留 14px hub 图标（不套色底），28px 槽位与右侧图标钮对齐 */
.pm-relay {
  display: inline-flex;
  width: 28px;
  height: 28px;
  flex: none;
  align-items: center;
  justify-content: center;
}
.pm-relay .icon {
  width: 14px;
  height: 14px;
}
.pm-relay.is-ok {
  color: var(--online);
}
.pm-relay.is-fail {
  color: var(--danger);
}
.pm-phase {
  flex: 1;
  min-width: 0;
  font-size: var(--fs-100);
  color: var(--muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: right;
}
/* 发现中 sync 自转；每次重开方向取反（再次点击 = 逆向旋转） */
.pm-discover.is-running .icon {
  animation: pm-disc-spin 3s linear infinite;
}
.pm-discover.is-running.is-rev .icon {
  animation: pm-disc-spin-rev 3s linear infinite;
}
@keyframes pm-disc-spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes pm-disc-spin-rev {
  to {
    transform: rotate(-360deg);
  }
}
.pm-scan-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

/* 传输：分段 + 队列行 */
.pm-xfer-seg {
  margin-bottom: var(--sp-3);
}
.pm-xfer-list {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.pm-xfer-row {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r);
  background: color-mix(in srgb, var(--ink) 5%, transparent);
}
.pm-xfer-head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
}
.pm-xfer-head b {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
}
.pm-xfer-peer {
  flex: none;
  font-size: var(--fs-100);
  color: var(--muted);
}

/* 设置行：图标 + 标题/描述 + 行内动作 */
/* 分组单页：组间留白与设备页节间距一致（pm-sec-title 自带下边距） */
.pm-set-group + .pm-set-group {
  margin-top: var(--sp-5);
}
/* 常驻搜索框（页首）：复用历史搜索行字段样式，只补下间距 */
.pm-set-search {
  margin-bottom: var(--sp-4);
}
.pm-set-list {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}
/* 行本体复用 CListRow（components.css）；这里只留图标 tile */
.pm-set-ico {
  flex: none;
  display: inline-flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  border-radius: var(--r-sm);
  background: var(--surface-3);
  color: var(--ink-2);
}
.pm-set-ico .icon {
  width: var(--icon-sm);
  height: var(--icon-sm);
}
.pm-set-seg,
.pm-set-select {
  max-width: 132px;
}
.pm-set-static {
  font-size: var(--fs-100);
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.pm-set-more {
  display: inline-flex;
  border: none;
  background: none;
  color: var(--muted);
  cursor: pointer;
  padding: 2px;
}
.pm-set-more:hover {
  color: var(--ink);
}
.pm-set-cat {
  flex: none;
  font-size: var(--fs-100);
  color: var(--muted);
}
/* 搜索跳转定位：底色脉冲两次（对齐桌面 pg-set-flash） */
@keyframes pm-set-flash {
  0%,
  100% {
    background-color: transparent;
  }
  25%,
  75% {
    background-color: color-mix(in srgb, var(--brand-soft) 55%, transparent);
  }
  50% {
    background-color: transparent;
  }
}
.c-list-row.is-flash {
  animation: pm-set-flash 600ms var(--ease) 2;
}

/* 编辑态：整面 textarea + 底部动作行 */
.pm-edit {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.pm-edit-area {
  flex: 1;
  min-height: 0;
  resize: none;
  border: none;
  border-radius: var(--r);
  background: color-mix(in srgb, var(--ink) 5%, transparent);
  color: var(--ink);
  padding: var(--sp-3);
  font: inherit;
  line-height: var(--lh-relaxed, 1.6);
}
.pm-edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
}

/* 历史 bottom sheet */
.pm-sheet {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-4) var(--sp-5);
}
.pm-sheet-text {
  margin: 0;
  font-size: var(--fs-200);
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
/* 首行：来源+标签自由换行，「更多」钮固定行末不被挤压（动作收进菜单） */
.pm-sheet-head {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
}
.pm-sheet-tags {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-2);
}
.pm-sheet-more {
  flex: none;
}
/* 来源只留图标，名称走 CTooltip；无来源用通用剪贴板图标压灰（与卡片一致） */
.pm-sheet-src {
  display: inline-flex;
  align-items: center;
}
.pm-sheet-src .icon {
  width: 16px;
  height: 16px;
}
.pm-sheet-src.is-none {
  color: var(--faint);
}
</style>
