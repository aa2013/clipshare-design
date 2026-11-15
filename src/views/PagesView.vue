<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch, watchEffect } from 'vue';
import { useI18n } from 'vue-i18n';
import { LOCALES, setLocale } from '../i18n';
import CHistoryCard, { type HistoryCardItem } from '../components/cs/CHistoryCard.vue';
import CConfirmDialog from '../components/cs/CConfirmDialog.vue';
import CContextMenu from '../components/cs/CContextMenu.vue';
import CDateRangePicker from '../components/cs/CDateRangePicker.vue';
import CDrawer from '../components/cs/CDrawer.vue';
import COverlay from '../components/cs/COverlay.vue';
import CDialog from '../components/cs/CDialog.vue';
import CSkeleton from '../components/cs/CSkeleton.vue';
import CCheckbox from '../components/cs/CCheckbox.vue';
import CSeg from '../components/cs/CSeg.vue';
import CSwitch from '../components/cs/CSwitch.vue';
import CToastHost from '../components/cs/CToastHost.vue';
import CTooltip from '../components/cs/CTooltip.vue';
import CRingProgress from '../components/cs/CRingProgress.vue';
import CPickerDialog, { type PickerGroup, type PickerOption } from '../components/cs/CPickerDialog.vue';
import { emptyRange, type DateRangeValue } from '../composables/dateRange';
import DesktopSidebar, { type SidebarPage } from './layout/DesktopSidebar.vue';
import { HISTORY_ITEMS, TAG_OPTIONS } from './pages/historyData';
import { SOURCE_GROUPS } from './pages/sourceData';
import { FOUND_DEVICES, MANUAL_DEVICES, OS_CYCLE, PAIRED_DEVICES, osIcon, protoIcon, PROTO_OFFLINE_ICON, type FoundDevice, type PairedDevice, type PlatformOs } from './pages/devicesData';
import SendPendingDialog from './pages/SendPendingDialog.vue';
import XferQueueDialog from './pages/XferQueueDialog.vue';
import DataCleanDialog from './pages/DataCleanDialog.vue';
import { addSend } from './pages/xferStore';
import { useClipboard } from '../composables/useClipboard';
import { useConfirmDialog } from '../composables/useConfirmDialog';
import { useToast } from '../composables/useToast';
import { useTheme } from '../composables/useTheme';
import { useContextMenu, type MenuEntry, type MenuContext } from '../composables/useContextMenu';

/* 页面原型入口：以真实 1000×600 客户端窗口承载各业务页面。
   侧栏底部三个入口与快捷栏都能切页，主区按 page 换内容——
   历史 / 设备 / 规则 / 设置 均为真实交互原型。 */
const { t, locale } = useI18n();
const { toast } = useToast();
const { ask } = useConfirmDialog();
const { copy } = useClipboard();

const page = ref<SidebarPage>('history');

/** 快捷栏选中的标签：作为主过滤器（全部 = 不过滤），由侧栏 filter 事件抛出 */
const quickFilter = ref<'all' | 'work' | 'link' | 'fav'>('all');

/** 页面标题与说明：占位页共用同一套版式 */
const PAGE_META: Record<SidebarPage, { titleKey: string; descKey: string }> = {
  history: { titleKey: 'pages.history.title', descKey: 'pages.history.desc' },
  rules: { titleKey: 'pages.rules.title', descKey: 'pages.rules.desc' },
  devices: { titleKey: 'pages.devices.title', descKey: 'pages.devices.desc' },
  settings: { titleKey: 'pages.settings.title', descKey: 'pages.settings.desc' },
};

/* ---------- 历史：数据与筛选 ---------- */

/** 卡片的可变状态：置顶 / 未同步 / 已删除。
    文案键由历史数据模块给出，这里只存「会变的状态」，本地化在 computed 里做。 */
interface HistoryState {
  id: number;
  pinned: boolean;
  unsynced: boolean;
  removed?: boolean;
}

const states = ref<HistoryState[]>(HISTORY_ITEMS.map((item) => ({
  id: item.id,
  pinned: item.pinned ?? false,
  unsynced: item.unsynced ?? false,
})));
/** 详情演示态覆盖层：编辑内容 / 来源（空串 = 已清除）/ 标签；列表卡片与详情同源刷新 */
const contentOverrides = ref<Record<number, string>>({});
const sourceOverrides = ref<Record<number, string>>({});
const tagOverrides = ref<Record<number, string[]>>({});
/** 弹窗内创建的自定义标签（原文为键，无 i18n；演示态，刷新还原） */
const customTags = ref<string[]>([]);

/** 本地化后的卡片清单：置顶排最前，已删除的不渲染 */
const items = computed<HistoryCardItem[]>(() =>
  states.value
    .filter((st) => !st.removed)
    .map((st) => {
      const def = HISTORY_ITEMS.find((item) => item.id === st.id)!;
      const tags = tagOverrides.value[st.id] ?? [...def.tags];
      return {
        ...def,
        pinned: st.pinned,
        unsynced: st.unsynced,
        source: sourceOverrides.value[st.id] ?? def.source,
        device: t(`sidebar.device.${def.deviceKey}`),
        time: t(`pages.time.${def.timeKey}`),
        size: t(`pages.size.${def.sizeKey}`),
        text: contentOverrides.value[st.id] ?? t(`pages.item.${def.textKey}`),
        raw: t(`pages.item.${def.rawKey}`),
        /** 渲染用本地化标签；过滤用 tagKeys 与快捷栏对齐 */
        tagKeys: tags,
        tags: tags.map(tagLabel),
      };
    })
    .sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false)),
);

const keyword = ref('');
const searchInput = ref<HTMLInputElement | null>(null);

/** 清空搜索词并把焦点留在输入框，避免鼠标用户还要再点一次 */
function clearKeyword(): void {
  keyword.value = '';
  searchInput.value?.focus();
}

/** 高级筛选（design.md 1.8）：applied 生效中，draft 是弹窗里的草稿 */
interface HistoryFilters {
  dateRange: DateRangeValue;
  sync: 'all' | 'synced' | 'unsynced';
  devices: string[];
  tags: string[];
  /** 来源复合键 deviceKey:source：同应用装多台设备时按实例区分 */
  sources: string[];
}

/** 空筛选：每次返回新对象，避免日期对象与数组被多份草稿共享 */
function emptyFilters(): HistoryFilters {
  return { dateRange: emptyRange(), sync: 'all', devices: [], tags: [], sources: [] };
}

const filterOpen = ref(false);
const applied = ref<HistoryFilters>(emptyFilters());
const draft = ref<HistoryFilters>(emptyFilters());

/** 是否有生效中的筛选：给筛选钮挂提示点 */
const filterActive = computed(() => {
  const f = applied.value;
  return !!(f.dateRange.start || f.dateRange.end || f.sync !== 'all' ||
    f.devices.length || f.tags.length || f.sources.length);
});

function openFilters(): void {
  draft.value = {
    ...applied.value,
    dateRange: { ...applied.value.dateRange },
    devices: [...applied.value.devices],
    tags: [...applied.value.tags],
    sources: [...applied.value.sources],
  };
  filterOpen.value = true;
}

function applyFilters(): void {
  applied.value = {
    ...draft.value,
    dateRange: { ...draft.value.dateRange },
    devices: [...draft.value.devices],
    tags: [...draft.value.tags],
    sources: [...draft.value.sources],
  };
  filterOpen.value = false;
}

function resetDraft(): void {
  draft.value = emptyFilters();
  promotedTags.value = new Set();
  promotedDevices.value = new Set();
}

/** 多选 chip：点选切换；控件绑定 draft，确定时才生效 */
function toggleDraft(list: 'devices' | 'tags' | 'sources', key: string): void {
  const cur = draft.value[list];
  draft.value = {
    ...draft.value,
    [list]: cur.includes(key) ? cur.filter((v) => v !== key) : [...cur, key],
  };
}

/* 来源选择器（通用 CPickerDialog，按设备分组折叠面板）：筛选=多选写 draft，详情=单选写该条来源 */
const srcPickerMode = ref<'filter' | 'detail'>('filter');
const srcPickerOpen = ref(false);
const sourcePickerGroups = computed<PickerGroup[]>(() =>
  SOURCE_GROUPS
    .filter((group) => srcPickerMode.value === 'filter' || group.deviceKey === detailItem.value?.deviceKey)
    .map((group) => ({
      key: group.deviceKey,
      title: t(`sidebar.device.${group.deviceKey}`),
      iconHref: osIcon(group.os),
      ...(group.current ? { suffix: t('pages.f.thisDevice') } : {}),
      options: group.apps.map((app) => ({
        key: `${group.deviceKey}:${app.source}`,
        label: app.name,
        sub: app.sub,
        iconHref: `#b-${app.source}`,
      })),
    })),
);
const sourcePickerSelected = computed<string[]>(() => {
  if (srcPickerMode.value === 'detail') {
    const item = detailItem.value;
    return item?.source ? [`${item.deviceKey}:${item.source}`] : [];
  }
  return [...draft.value.sources];
});
function openSourcePicker(): void {
  srcPickerMode.value = 'filter';
  srcPickerOpen.value = true;
}
function commitSources(keys: string[]): void {
  if (srcPickerMode.value === 'detail') {
    /* 详情单选：复合键取 source 段写回该条 */
    const item = detailItem.value;
    const key = keys[0];
    if (item) {
      const source = key ? key.slice(key.indexOf(':') + 1) : '';
      sourceOverrides.value = { ...sourceOverrides.value, [item.id]: source };
    }
    return;
  }
  draft.value = { ...draft.value, sources: [...keys] };
}
function removeDraftSource(key: string): void {
  draft.value = { ...draft.value, sources: draft.value.sources.filter((v) => v !== key) };
}

/* 标签/设备选择器（通用 CPickerDialog 平铺多选）：确定时把弹窗新选中的键置前（直接点选不动位置） */
const tagPickerOpen = ref(false);
const devPickerOpen = ref(false);
/** 标签键→文案：自定义标签无 i18n，返回原名 */
function tagLabel(key: string): string {
  return customTags.value.includes(key) ? key : t(`sidebar.tags.${key}`);
}
/** 弹窗新建的标签键（不在字典里）注册为自定义标签（新键置前），筛选/详情两个入口共用一份 */
function registerCustomTags(keys: string[]): void {
  const unknown = keys.filter((key) => !tagOptions.includes(key) && !customTags.value.includes(key));
  if (unknown.length) customTags.value = [...unknown, ...customTags.value];
}
/* 自定义标签置前，数据多时创建的标签也能直接看到 */
const tagPickerOptions = computed<PickerOption[]>(() =>
  [...customTags.value, ...tagOptions].map((key) => ({ key, label: `#${tagLabel(key)}` })),
);
const devPickerOptions = computed<PickerOption[]>(() =>
  deviceOptions.map((key) => ({ key, label: t(`sidebar.device.${key}`), iconHref: osIcon(deviceOs(key)) })),
);
function openTagPicker(): void {
  tagPickerOpen.value = true;
}
function openDevPicker(): void {
  devPickerOpen.value = true;
}
function commitTagPicker(keys: string[]): void {
  registerCustomTags(keys);
  commitPromoted('tags', keys);
}
function commitDevPicker(keys: string[]): void {
  commitPromoted('devices', keys);
}
function commitPromoted(list: 'tags' | 'devices', keys: string[]): void {
  const base = draft.value[list];
  const promoted = list === 'tags' ? promotedTags.value : promotedDevices.value;
  const next = new Set(promoted);
  for (const key of keys) {
    if (!base.includes(key)) next.add(key);
  }
  for (const key of promoted) {
    if (!keys.includes(key)) next.delete(key);
  }
  (list === 'tags' ? promotedTags : promotedDevices).value = next;
  draft.value = { ...draft.value, [list]: [...keys] };
}

/** 候选项：设备（历史 + 已配对全集，含本机）/ 标签（字典，历史只用到一部分）/ 来源（历史里出现过的） */
const deviceOptions = [
  ...new Set([
    ...HISTORY_ITEMS.map((item) => item.deviceKey),
    ...PAIRED_DEVICES.filter((device) => !device.current).map((device) => device.key),
    ...FOUND_DEVICES.map((device) => device.key),
    'd3',
  ]),
];
const tagOptions = TAG_OPTIONS;
const deviceOsMap = new Map(PAIRED_DEVICES.map((device) => [device.key, device.os]));
function deviceOs(key: string): PlatformOs {
  return deviceOsMap.get(key) ?? 'windows';
}

/* 来源名：选择器数据反查（已选 chip 展示用） */
const sourceNameMap = new Map<string, string>();
for (const group of SOURCE_GROUPS) {
  for (const app of group.apps) {
    if (!sourceNameMap.has(app.source)) sourceNameMap.set(app.source, app.name);
  }
}
function sourceName(key: string): string {
  return sourceNameMap.get(key) ?? key;
}

/* 已选来源条目：复合键解析回设备与来源；同来源被多台设备选中时 chip 追加设备名区分 */
const selectedSourceEntries = computed(() => draft.value.sources.map((id) => {
  const sep = id.indexOf(':');
  return { id, deviceKey: id.slice(0, sep), source: id.slice(sep + 1) };
}));
const duplicatedSources = computed(() => {
  const count = new Map<string, number>();
  for (const entry of selectedSourceEntries.value) count.set(entry.source, (count.get(entry.source) ?? 0) + 1);
  return new Set([...count.entries()].filter(([, n]) => n > 1).map(([source]) => source));
});

/* 内联展示顺序：弹窗新选中的键置前；在筛选弹窗里直接点选的不动位置 */
const promotedTags = ref(new Set<string>());
const promotedDevices = ref(new Set<string>());
function orderedHead(all: readonly string[], promoted: Set<string>): string[] {
  return [...all.filter((key) => promoted.has(key)), ...all.filter((key) => !promoted.has(key))];
}
const deviceDisplay = computed(() => orderedHead(deviceOptions, promotedDevices.value).slice(0, 5));
/* chips 候选全集与选择器一致（自定义标签置前），否则创建的标签在内联行里不可见 */
const tagDisplay = computed(() => orderedHead([...customTags.value, ...tagOptions], promotedTags.value).slice(0, 10));

const visibleItems = computed(() =>
  items.value.filter((item) => {
    /* 快捷栏：类别即标签（全部 = 不过滤） */
    if (quickFilter.value !== 'all' && !item.tagKeys.includes(quickFilter.value)) return false;
    const kw = keyword.value.trim().toLowerCase();
    if (kw && !(item.text + ' ' + item.raw).toLowerCase().includes(kw)) return false;
    const f = applied.value;
    if (f.sync === 'synced' && item.unsynced) return false;
    if (f.sync === 'unsynced' && !item.unsynced) return false;
    if (f.devices.length && !f.devices.includes(item.deviceKey)) return false;
    if (f.tags.length && !item.tagKeys.some((key) => f.tags.includes(key))) return false;
    if (f.sources.length && !f.sources.includes(`${item.deviceKey}:${item.source}`)) return false;
    if (f.dateRange.start && item.date < f.dateRange.start) return false;
    if (f.dateRange.end && item.date > f.dateRange.end) return false;
    return true;
  }),
);

const activeId = ref<number | null>(null);
/** 每张卡片各自的原始/提取视图开关 */
const rawMap = ref<Record<number, boolean>>({});
function rawOf(id: number): boolean {
  return rawMap.value[id] ?? false;
}
function toggleRaw(id: number): void {
  rawMap.value = { ...rawMap.value, [id]: !rawOf(id) };
}

/* ---------- 详情抽屉（design.md 1.3.3-1.3.5）---------- */
const detailId = ref<number | null>(null);
const detailWide = ref(false);
const detailItem = computed(() => items.value.find((item) => item.id === detailId.value) ?? null);

/** 字数/大小：文本类在编辑保存后动态计字，图片/文件仍用数据键 */
const detailSize = computed(() => {
  const item = detailItem.value;
  if (!item) return '';
  if ((item.kind === 'text' || item.kind === 'sms') && contentOverrides.value[item.id] !== undefined) {
    return t('pages.detail.chars', { n: item.text.length });
  }
  return item.size;
});

/** 打开详情；菜单「修改内容」走这里直接进编辑态（菜单「标签」只弹选择器，不开抽屉） */
function openDetail(id: number, opts?: { edit?: boolean }): void {
  detailId.value = id;
  detailWide.value = false;
  editing.value = false;
  activeId.value = id;
  if (opts?.edit) beginEdit();
}
function closeDetail(): void {
  detailId.value = null;
  editing.value = false;
  detailWide.value = false;
}

/* 编辑流：内容区变编辑框，保存前询问（design.md 1.3.3） */
const editing = ref(false);
const editText = ref('');
function beginEdit(): void {
  editText.value = detailItem.value?.text ?? '';
  editing.value = true;
}
function cancelEdit(): void {
  editing.value = false;
}
async function saveEdit(): Promise<void> {
  const item = detailItem.value;
  if (!item) return;
  const ok = await ask({
    title: t('pages.detail.save'),
    message: t('pages.detail.saveConfirm'),
    confirmText: t('pages.detail.save'),
  });
  if (!ok) return;
  contentOverrides.value = { ...contentOverrides.value, [item.id]: editText.value };
  editing.value = false;
  toast(t('pages.detail.saved'), 'ok');
}

/* 来源：x 清除需确认；清除后「+ 来源」重选（design.md 1.3.5） */
async function clearSourceOf(item: HistoryCardItem): Promise<void> {
  const ok = await ask({
    title: t('pages.detail.clearSource'),
    message: t('pages.detail.clearSourceConfirm'),
    danger: true,
    confirmText: t('pages.detail.clearSource'),
  });
  if (!ok) return;
  sourceOverrides.value = { ...sourceOverrides.value, [item.id]: '' };
  toast(t('pages.detail.sourceCleared'), 'ok');
}

/* 标签选择：抽屉「添加标签」与右键菜单「标签」共用；目标条目独立于抽屉状态，确定写回该条标签覆盖层 */
const itemTagOpen = ref(false);
const itemTagId = ref<number | null>(null);
const itemTagTarget = computed(() => items.value.find((item) => item.id === itemTagId.value) ?? null);
const itemTagSelected = computed(() => (itemTagTarget.value ? [...itemTagTarget.value.tagKeys] : []));
function openItemTagPicker(id: number): void {
  itemTagId.value = id;
  itemTagOpen.value = true;
}
function commitItemTags(keys: string[]): void {
  const item = itemTagTarget.value;
  if (!item) return;
  registerCustomTags(keys);
  tagOverrides.value = { ...tagOverrides.value, [item.id]: [...keys] };
}

/* 详情来源选择：复用来源选择器（单选模式，groups/selected 由 sourcePicker* 给出） */
function openSrcPick(): void {
  const item = detailItem.value;
  if (!item) return;
  srcPickerMode.value = 'detail';
  srcPickerOpen.value = true;
}

/* ---------- 大爆炸分词（design.md 1.6）：全窗毛玻璃层，原型用固定演示词块 ---------- */
const BB_WORDS: ReadonlyArray<string> = [
  '明早', '十点', '项目', '评审会', '，', '讨论', '新版', '设计稿', '与', '同步', '规则', '，',
  '请', '提前', '把', '问题', '清单', '发', '到', '群里', '。', '新版', '规则', '引擎', '支持',
  '正则', '与', '脚本', '，', '参数', '可', '实时', '预览', '运行', '结果', '。',
];
const isBbPunct = (word: string): boolean => /^[，。！？、；：,.!?;:]$/.test(word);
const bbOpen = ref(false);
const bbSelected = ref<Set<number>>(new Set());
function openBigBang(): void {
  bbSelected.value = new Set();
  bbOpen.value = true;
}
function toggleBb(index: number): void {
  const next = new Set(bbSelected.value);
  if (next.has(index)) next.delete(index);
  else next.add(index);
  bbSelected.value = next;
}
async function copyBb(): Promise<void> {
  const picked = BB_WORDS.filter((_, index) => bbSelected.value.has(index));
  const ok = await copy((picked.length ? picked : [...BB_WORDS]).join(''));
  toast(t('common.copied'), ok ? 'ok' : 'warn');
}

/* ---------- 历史多选 + 扇形操作 + 列表回顶（design.md 1.3.6） ---------- */
const selecting = ref(false);
const selectedIds = ref<Set<number>>(new Set());
function toggleSelectMode(): void {
  selecting.value = !selecting.value;
  selectedIds.value = new Set();
  fanOpen.value = false;
}
function exitSelect(): void {
  selecting.value = false;
  selectedIds.value = new Set();
  fanOpen.value = false;
}
function toggleSelected(id: number): void {
  const next = new Set(selectedIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selectedIds.value = next;
}
/** 卡片 select 分流：普通态开详情；多选态 toggle（拖选落点的 click 由 suppress 吞掉） */
function onCardSelect(id: number): void {
  if (!selecting.value) {
    openDetail(id);
    return;
  }
  if (suppressClick.value) {
    suppressClick.value = false;
    return;
  }
  toggleSelected(id);
}
/* 多选横滑手势（对齐客户端）：按住卡片水平拖动，卡片随手势平移；
   释放触发选择——未选卡片并入已选并连片（已选第 2 条再横滑第 5 条即得 2~5），
   已选卡片则移除；原地点击仍走 click toggle 单条。
   按下只记锚点不入选——否则 click 的 toggle 会把按下瞬间勾上的卡再抹掉 */
const swipeAnchor = ref<number | null>(null);
const swipeEl = ref<HTMLElement | null>(null);
const swipeStartX = ref(0);
const swipeStartY = ref(0);
const swipeEngaged = ref(false);
const suppressClick = ref(false);
/* 进入横滑的位移阈值 / 卡片平移上限 */
const SWIPE_ENGAGE = 10;
const SWIPE_MAX = 72;
function cardIdOf(event: PointerEvent): number {
  return Number((event.target as Element).closest?.('[data-id]')?.getAttribute('data-id') ?? NaN);
}
/* 连片并入：对「已选 ∪ 该卡」按当前列表顺序取凸包 */
function fillRangeTo(id: number): void {
  const ids = visibleItems.value.map((it) => it.id);
  const idxs = [...selectedIds.value].map((sid) => ids.indexOf(sid)).filter((i) => i >= 0);
  idxs.push(ids.indexOf(id));
  const valid = idxs.filter((i) => i >= 0);
  if (!valid.length) return;
  selectedIds.value = new Set(ids.slice(Math.min(...valid), Math.max(...valid) + 1));
}
function onListPointerDown(event: PointerEvent): void {
  if (!selecting.value) return;
  if (swipeAnchor.value !== null) cancelSwipe(); /* 上次手势未收到抬起：先回弹再起新手势 */
  suppressClick.value = false; /* 清掉上个手势遗留的吞 click 标记（其落点 click 可能没发生） */
  const id = cardIdOf(event);
  if (!Number.isFinite(id)) return;
  swipeAnchor.value = id;
  swipeEl.value = (event.target as Element).closest?.('.history-card') ?? null;
  swipeStartX.value = event.clientX;
  swipeStartY.value = event.clientY;
}
function onListPointerMove(event: PointerEvent): void {
  if (swipeAnchor.value === null || !swipeEl.value) return;
  const dx = event.clientX - swipeStartX.value;
  const dy = event.clientY - swipeStartY.value;
  if (!swipeEngaged.value) {
    /* 水平意图才进入横滑（纵向位移留给点击/滚动） */
    if (Math.abs(dx) < SWIPE_ENGAGE || Math.abs(dx) < Math.abs(dy)) return;
    swipeEngaged.value = true;
    swipeEl.value.classList.add('is-swiping');
  }
  const clamped = Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, dx));
  swipeEl.value.style.transform = `translateX(${clamped}px)`;
}
/* 抬起结算：横滑吞掉落点 click 并触发选择；原地/纵向轻动放行给 click toggle。
   列表内抬起由列表监听走这里，列表外释放由 window 兜底走同一条 */
function settleSwipe(): void {
  if (swipeAnchor.value === null) return;
  const id = swipeAnchor.value;
  const el = swipeEl.value;
  const engaged = swipeEngaged.value;
  if (engaged) {
    suppressClick.value = true;
    if (selectedIds.value.has(id)) {
      const next = new Set(selectedIds.value);
      next.delete(id); /* 已选：横滑移除 */
      selectedIds.value = next;
    } else {
      fillRangeTo(id);
    }
  }
  snapBack(el);
  swipeAnchor.value = null;
  swipeEl.value = null;
  swipeEngaged.value = false;
}
function onListPointerUp(): void {
  settleSwipe();
}
function onWindowPointerUp(): void {
  settleSwipe();
}
/* 回弹：摘掉随手势位移，挂过渡类让卡片滑回原位 */
function snapBack(el: HTMLElement | null): void {
  if (!el) return;
  el.classList.remove('is-swiping');
  el.classList.add('is-snapping');
  el.style.transform = '';
  window.setTimeout(() => el.classList.remove('is-snapping'), 240);
}
/* pointercancel：回弹并放弃本手势（不触发选择） */
function cancelSwipe(): void {
  snapBack(swipeEl.value);
  swipeAnchor.value = null;
  swipeEl.value = null;
  swipeEngaged.value = false;
  suppressClick.value = false;
}

/* 扇形操作（多选下）：全屏毛玻璃遮罩 + 沿弧散开的动作钮，原位关闭钮；遮罩点击仅收起扇形 */
const fanOpen = ref(false);
async function fanDelete(): Promise<void> {
  fanOpen.value = false;
  const ids = [...selectedIds.value];
  if (!ids.length) return;
  const ok = await ask({
    title: t('common.delete'),
    message: t('pages.multi.deleteConfirm', { n: ids.length }),
    danger: true,
    confirmText: t('common.delete'),
  });
  if (!ok) return;
  for (const st of states.value) {
    if (ids.includes(st.id)) st.removed = true;
  }
  toast(t('pages.multi.deleted', { n: ids.length }), 'ok');
  exitSelect();
}
async function fanMergeCopy(): Promise<void> {
  fanOpen.value = false;
  const picked = visibleItems.value.filter((it) => selectedIds.value.has(it.id));
  if (!picked.length) return;
  const ok = await copy(picked.map((it) => it.text).join('\n'));
  toast(t('common.copied'), ok ? 'ok' : 'warn');
}
function fanExport(): void {
  fanOpen.value = false;
  exportHistory(visibleItems.value.filter((it) => selectedIds.value.has(it.id)));
}
/* 扇形钮：与触发 fab 同款 .fab；需选中集的动作未选中时禁用（取消选择除外）。
   弧位以触发 fab 圆心为原点（窗体坐标 right 64 / bottom 92：遮罩按 .window 定位，
   触发 fab 在 .pg-history 内，补偿内容区内缩 sp-5/sp-4 + 状态条 32px），
   180°→90° 均布、半径 144（px，相对层右下） */
const FAN_ACTIONS: ReadonlyArray<{
  icon: string;
  labelKey: string;
  needsSelection?: boolean;
  x: number;
  y: number;
  onClick: () => void;
}> = [
  { icon: 'block', labelKey: 'pages.multi.cancelSelect', x: 184, y: 68, onClick: () => exitSelect() },
  { icon: 'delete', labelKey: 'common.delete', needsSelection: true, x: 165, y: 140, onClick: () => void fanDelete() },
  { icon: 'copy_all', labelKey: 'pages.multi.mergeCopy', needsSelection: true, x: 112, y: 193, onClick: () => void fanMergeCopy() },
  { icon: 'download', labelKey: 'pages.history.export', needsSelection: true, x: 40, y: 212, onClick: () => fanExport() },
];

/* 列表内回到顶部：滚过约一屏出现（右下角让位给多选 fab，多选时隐藏） */
const listEl = ref<HTMLElement | null>(null);
const listScrolled = ref(false);
function onListScroll(): void {
  listScrolled.value = (listEl.value?.scrollTop ?? 0) > 180;
}
function backToListTop(): void {
  listEl.value?.scrollTo({ top: 0, behavior: 'smooth' });
}
onMounted(() => {
  window.addEventListener('pointerup', onWindowPointerUp, { passive: true });
  window.addEventListener('pointercancel', cancelSwipe, { passive: true });
});
/* 多选期间整页禁原生文本选择：拖拽起落点在禁选区不会清旧选区，
   仍可选的侧栏等文字会被原生选择连进来，因此提到 body 级 */
watchEffect(() => {
  document.body.classList.toggle('cs-multi-selecting', selecting.value);
});
onBeforeUnmount(() => {
  window.removeEventListener('pointerup', onWindowPointerUp);
  window.removeEventListener('pointercancel', cancelSwipe);
  document.body.classList.remove('cs-multi-selecting');
});

/** 导出：把条目列表落成 txt 下载（缺省 = 当前筛选结果；多选扇形传选中集） */
function exportHistory(list?: ReadonlyArray<HistoryCardItem>): void {
  const lines = (list ?? visibleItems.value).map((item) => `[${item.time}] ${item.text}`).join('\n');
  const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'clipshare-history.txt';
  a.click();
  URL.revokeObjectURL(a.href);
  toast(t('pages.exported'), 'ok');
}

async function copyItem(item: HistoryCardItem): Promise<void> {
  const ok = await copy(item.text);
  toast(t('common.copied'), ok ? 'ok' : 'warn');
}

/* ---------- 右键菜单（design.md 1.3.1） ----------
   置顶与取消置顶分别注册两张菜单：卡片按自身 pinned 态切换 data-context，
   菜单文案即可用 labelKey 随语言即时翻译，无需重建注册表。 */

function currentItem(ctxTarget: Element): HistoryCardItem | null {
  const id = Number(ctxTarget.closest('.history-card')?.getAttribute('data-id'));
  return items.value.find((item) => item.id === id) ?? null;
}

/** 置顶 / 取消置顶：真实改状态；置顶项在 computed 里排到最前 */
function togglePinOf(action: 'pin' | 'unpin'): void {
  const st = states.value.find((s) => s.id === activeCard.value?.id);
  if (!st) return;
  st.pinned = action === 'pin';
}

/** 最近一次右键的卡片：菜单动作都作用在它身上 */
const activeCard = ref<HistoryCardItem | null>(null);

/** 删除：破坏性操作二次确认（design.md 全局约束 6） */
async function removeItem(ctxTarget: Element): Promise<void> {
  const item = currentItem(ctxTarget);
  if (!item) return;
  const ok = await ask({
    title: t('pages.menu.delete'),
    message: t('pages.confirmDelete'),
    danger: true,
    confirmText: t('common.delete'),
  });
  if (!ok) return;
  const st = states.value.find((s) => s.id === item.id);
  if (st) st.removed = true;
  if (activeId.value === item.id) activeId.value = null;
  toast(t('pages.deleted'), 'ok');
}

/** 共享菜单体：两张菜单只差第一项（置顶 ↔ 取消置顶）。
    标签只弹标签选择弹窗；修改内容打开详情抽屉进入编辑态；分词打开大爆炸毛玻璃层（固定演示词块）。 */
function menuBody(pinEntry: { icon: string; labelKey: string; onClick: () => void }): MenuEntry[] {
  const run = (fn: (ctx: MenuContext) => void) => (ctx?: MenuContext) => { if (ctx) fn(ctx); };
  return [
    { icon: pinEntry.icon, labelKey: pinEntry.labelKey, onClick: () => pinEntry.onClick() },
    { icon: 'content_cut', labelKey: 'pages.menu.segment', onClick: run((ctx) => { const it = currentItem(ctx.target); if (!it) return; if (it.kind === 'text' || it.kind === 'sms') openBigBang(); else toast(t('pages.bb.unsupported'), 'warn'); }) },
    { icon: 'content_copy', labelKey: 'pages.menu.copy', onClick: run((ctx) => { const it = currentItem(ctx.target); if (it) void copyItem(it); }) },
    { icon: 'sync', labelKey: 'pages.menu.resync', onClick: run((ctx) => { const st = states.value.find((s) => s.id === currentItem(ctx.target)?.id); if (st) { st.unsynced = false; toast(t('pages.resynced'), 'ok'); } }) },
    { icon: 'label', labelKey: 'pages.menu.tag', onClick: run((ctx) => { const it = currentItem(ctx.target); if (it) openItemTagPicker(it.id); }) },
    { icon: 'edit', labelKey: 'pages.menu.edit', onClick: run((ctx) => { const it = currentItem(ctx.target); if (it) openDetail(it.id, { edit: true }); }) },
    { sep: true },
    { icon: 'delete', labelKey: 'common.delete', danger: true, onClick: run((ctx) => void removeItem(ctx.target)) },
  ];
}

useContextMenu({
  card: menuBody({ icon: 'keep', labelKey: 'pages.menu.pin', onClick: () => togglePinOf('pin') }),
  'card-pinned': menuBody({ icon: 'keep', labelKey: 'pages.menu.unpin', onClick: () => togglePinOf('unpin') }),
  /* 设备卡菜单：在线 / 意外离线（重新连接）/ 手动断开（连接）三种；动作在下方设备区定义 */
  'dev-card': [
    { icon: 'edit', labelKey: 'pages.devices.rename', onClick: () => renameDevice() },
    { icon: 'link_off', labelKey: 'pages.devices.disconnect', onClick: (ctx) => { if (ctx) disconnectDevice(deviceOf(ctx.target)); } },
    { icon: 'block', labelKey: 'pages.devices.unpair', danger: true, onClick: (ctx) => { if (ctx) void unpairDevice(deviceOf(ctx.target)); } },
    { sep: true },
    { icon: 'sync', labelKey: 'pages.devices.syncNow', onClick: (ctx) => { if (ctx) syncDevice(deviceOf(ctx.target)); } },
  ],
  'dev-card-off': offlineMenu('pages.devices.reconnect', 'reconnect'),
  'dev-card-off-manual': offlineMenu('pages.devices.connect', 'connect'),
});

/** 卡片排布：list 单列 ｜ grid 多列（自适应换列），随窗口宽度伸缩 */
type CardLayout = 'list' | 'grid';
const cardLayout = ref<CardLayout>('list');
const layoutIcon = computed(() => (cardLayout.value === 'list' ? '#i-grid_view' : '#i-filter_list'));
const layoutTitle = computed(() =>
  cardLayout.value === 'list' ? t('pages.history.toGrid') : t('pages.history.toList'),
);

/* ---------- 设备管理（design.md §三.2） ---------- */

/** 已配对设备：解除配对、配对发现设备都直接改这份清单；本机（current）不在此页展示 */
const paired = ref<PairedDevice[]>(PAIRED_DEVICES.filter((device) => !device.current).map((device) => ({ ...device })));

/** 我的设备筛选：全部 / 在线 / 离线（design.md 2.1） */
type DeviceFilter = 'all' | 'online' | 'offline';
const DEVICE_FILTERS: ReadonlyArray<{ key: DeviceFilter; labelKey: string }> = [
  { key: 'all', labelKey: 'pages.devices.filter.all' },
  { key: 'online', labelKey: 'pages.devices.filter.online' },
  { key: 'offline', labelKey: 'pages.devices.filter.offline' },
];
const devFilter = ref<DeviceFilter>('all');
const visibleDevices = computed(() =>
  paired.value.filter((device) => devFilter.value === 'all' || (devFilter.value === 'online') === device.online),
);

/** 卡片副行：平台名 · 协议 */
function deviceMeta(device: PairedDevice): string {
  return `${t(`pages.devices.os.${device.os}`)} · ${t(`sidebar.devices.proto.${device.protocol}`)}`;
}

/* 卡片右侧竖排：在线 = 协议图标 + 协议名；离线 = 离线图标 + 离线文案（协议详情在抽屉） */
function protoMeta(device: PairedDevice): { icon: string; label: string } {
  if (device.online) return { icon: protoIcon(device.protocol), label: t(`sidebar.devices.proto.${device.protocol}`) };
  return { icon: PROTO_OFFLINE_ICON, label: t('pages.devices.offline') };
}

/** 菜单与动作的目标设备：右键落点向上找卡片的 data-key */
function deviceOf(ctxTarget: Element): PairedDevice | null {
  const key = ctxTarget.closest('.pg-dev-card')?.getAttribute('data-key') ?? null;
  return paired.value.find((device) => device.key === key) ?? null;
}

/* 离线卡菜单：手动断开的设备显示「连接」，意外离线/失败重试显示「重新连接」 */
function offlineMenu(labelKey: string, mode: 'connect' | 'reconnect'): MenuEntry[] {
  return [
    { icon: 'edit', labelKey: 'pages.devices.rename', onClick: () => renameDevice() },
    { icon: 'link', labelKey, onClick: (ctx) => { if (ctx) connectDevice(deviceOf(ctx.target), mode); } },
    { icon: 'block', labelKey: 'pages.devices.unpair', danger: true, onClick: (ctx) => { if (ctx) void unpairDevice(deviceOf(ctx.target)); } },
  ];
}

/** 卡片菜单归属：在线 / 手动断开 / 意外离线三张 */
function deviceMenuKey(device: PairedDevice): string {
  if (device.online) return 'dev-card';
  return device.manualOff ? 'dev-card-off-manual' : 'dev-card-off';
}

async function copyText(text: string): Promise<void> {
  const ok = await copy(text);
  toast(t('common.copied'), ok ? 'ok' : 'warn');
}

/** 抽屉里的复制动作：离线设备没有 IP，只在有值时提示 */
function copyDeviceField(device: PairedDevice, field: 'deviceId' | 'ip'): void {
  const value = device[field];
  if (value) void copyText(value);
}

/** 同步数据：仅在线入口（菜单/抽屉只对在线设备出现）；离线分支防御性兜底 */
function syncDevice(device: PairedDevice | null): void {
  if (!device) return;
  if (!device.online) {
    toast(t('pages.devices.offlineHint'), 'warn');
    return;
  }
  toast(t('pages.devices.syncStarted', { name: t(`sidebar.device.${device.key}`) }), 'ok');
}

/** 重命名：交互未定稿，warn toast 占位 */
function renameDevice(): void {
  toast(t('pages.devices.todo.rename'), 'warn');
}

/** 断开连接：立即离线并标记 manualOff，之后的动作显示为「连接」 */
function disconnectDevice(device: PairedDevice | null): void {
  if (!device) return;
  device.online = false;
  device.manualOff = true;
  toast(t('pages.devices.disconnected', { name: t(`sidebar.device.${device.key}`) }), 'warn');
}

/* 连接/重连进行中：key → 连接还是重连（卡片平台名旁的进行中提示与抽屉按钮共用） */
const linkPending = ref<Record<string, 'connect' | 'reconnect'>>({});
/* 演示成败交替：记录「下次尝试失败」的设备，保证成功/失败两种 toast 都能演示到 */
const failNext = new Set<string>();

/** 连接/重连：进行中约 1.4s，成功上线、失败保持离线且动作转为「重新连接」 */
function connectDevice(device: PairedDevice | null, mode: 'connect' | 'reconnect'): void {
  if (!device || linkPending.value[device.key]) return;
  const fail = failNext.has(device.key);
  linkPending.value = { ...linkPending.value, [device.key]: mode };
  window.setTimeout(() => {
    const next = { ...linkPending.value };
    delete next[device.key];
    linkPending.value = next;
    /* 设备已解除配对时不再产生结果，也不翻转演示标记 */
    if (!paired.value.includes(device)) return;
    if (fail) failNext.delete(device.key);
    else failNext.add(device.key);
    const name = t(`sidebar.device.${device.key}`);
    if (fail) {
      device.manualOff = false;
      toast(t('pages.devices.connectFailed', { name }), 'err');
    } else {
      device.online = true;
      device.manualOff = false;
      toast(t(mode === 'connect' ? 'pages.devices.connected' : 'pages.devices.reconnected', { name }), 'ok');
    }
  }, 1400);
}

/* 详情抽屉：点击卡片打开，展示在线状态 / 协议 / 配对 ID / IP */
const detailKey = ref<string | null>(null);
const detailDevice = computed(() => paired.value.find((device) => device.key === detailKey.value) ?? null);

/* 抽屉连接按钮的 tooltip / aria 文案：随在线态与进行中状态变化 */
const toggleTip = computed(() => {
  const device = detailDevice.value;
  if (!device) return '';
  const pending = linkPending.value[device.key];
  if (pending) return t(pending === 'connect' ? 'pages.devices.connecting' : 'pages.devices.reconnecting');
  return t(device.online ? 'pages.devices.disconnect' : device.manualOff ? 'pages.devices.connect' : 'pages.devices.reconnect');
});

/** 解除配对：破坏性操作二次确认（design.md 全局约束 6），确认后真实移除；done 供抽屉动作后关闭 */
async function unpairDevice(device: PairedDevice | null, done?: () => void): Promise<void> {
  if (!device) return;
  const ok = await ask({
    title: t('pages.devices.unpair'),
    message: t('pages.devices.confirmUnpair', { name: t(`sidebar.device.${device.key}`) }),
    danger: true,
    confirmText: t('pages.devices.unpair'),
  });
  if (!ok) return;
  paired.value = paired.value.filter((item) => item.key !== device.key);
  if (detailKey.value === device.key) detailKey.value = null;
  /* 清掉进行中的连接标记与演示成败记录，定时器回调因设备不在列表而空转 */
  if (linkPending.value[device.key]) {
    const next = { ...linkPending.value };
    delete next[device.key];
    linkPending.value = next;
  }
  failNext.delete(device.key);
  toast(t('pages.devices.unpaired', { name: t(`sidebar.device.${device.key}`) }), 'ok');
  done?.();
}

/* ---------- 发现设备 ---------- */

/** 三态：空态轮换 → 分阶段发现 → 出结果；配完回空态（design.md 2.2 / 2.3.2） */
type DiscoverPhase = 'idle' | 'searching' | 'found';
const discover = ref<DiscoverPhase>('idle');
const found = ref<FoundDevice[]>([]);
/** 配对进行中的设备：按钮禁用并切「配对中」文案 */
const pairingKeys = ref<string[]>([]);

/* 中转连接状态（最近一次握手结果）：走完发现 = 已连接，停止 = 失败（演示） */
const relayStatus = ref<'connected' | 'failed'>('connected');

/* 发现分四阶段顺序展示；进行中阶段的文字后面 1→3 循环跳点 */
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

function startDiscover(): void {
  /* 每次点击都从头重开发现流程（进行中点击 = 重新开始） */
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
    /* 走完全部阶段：出结果并标记中转已连接 */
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

/* 停止发现：回空态；中转握手未完成，演示标记为失败 */
function stopDiscover(): void {
  clearDiscoverTimers();
  phaseIndex.value = -1;
  discover.value = 'idle';
  relayStatus.value = 'failed';
}

/* 进行中的发现阶段（节标题旁的单行进度文本用） */
const currentPhase = computed(() => (phaseIndex.value >= 0 ? DISCOVERY_PHASES[phaseIndex.value] : null));

/* 手动添加弹窗：输入 IP/端口连接（真实场景），演示按尝试交替成败 */
const addOpen = ref(false);
const addIp = ref('192.168.1.33');
const addPort = ref('9370');
const addBusy = ref(false);
const addFailed = ref(false);
const addFailNext = ref(false);
const addValid = computed(() => addIp.value.trim().length > 0 && /^\d{1,5}$/.test(addPort.value.trim()) && Number(addPort.value) >= 1 && Number(addPort.value) <= 65535);

function openAddDialog(): void {
  addFailed.value = false;
  addBusy.value = false;
  addOpen.value = true;
}

function connectManual(): void {
  if (!addValid.value || addBusy.value) return;
  addBusy.value = true;
  addFailed.value = false;
  const fail = addFailNext.value;
  addFailNext.value = !fail;
  window.setTimeout(() => {
    addBusy.value = false;
    /* 弹窗已被取消时不再产生结果 */
    if (!addOpen.value) return;
    if (fail) {
      addFailed.value = true;
      toast(t('pages.devices.disc.failed'), 'err');
      return;
    }
    const device = MANUAL_DEVICES.find((item) => !paired.value.some((p) => p.key === item.key));
    if (!device) {
      toast(t('pages.devices.disc.addEmpty'), 'warn');
      addOpen.value = false;
      return;
    }
    /* 连接成功：并入我的设备，IP 用弹窗里输入的地址 */
    paired.value = [...paired.value, { key: device.key, os: device.os, protocol: device.protocol, online: true, deviceId: device.deviceId, ip: addIp.value.trim() }];
    toast(t('pages.devices.disc.added', { name: t(`sidebar.device.${device.key}`) }), 'ok');
    addOpen.value = false;
  }, 1400);
}

/** 配对：短暂「配对中」后并入我的设备；全部配完回空态轮换 */
function pairDevice(device: FoundDevice): void {
  pairingKeys.value = [...pairingKeys.value, device.key];
  window.setTimeout(() => {
    pairingKeys.value = pairingKeys.value.filter((key) => key !== device.key);
    /* 新设备默认走中转协议，直连地址尚未协商（IP 显示 —） */
    paired.value = [...paired.value, { key: device.key, os: device.os, protocol: 'relay', online: true, deviceId: device.deviceId, ip: null }];
    found.value = found.value.filter((item) => item.key !== device.key);
    if (!found.value.length && discover.value === 'found') discover.value = 'idle';
    toast(t('pages.devices.paired', { name: t(`sidebar.device.${device.key}`) }), 'ok');
  }, 900);
}

/* ---------- 规则管理 ---------- */

/** 脚本规则的预置模板演示内容（数据不翻译） */
const SCRIPT_TEMPLATE = [
  '-- 预置模板：entry 为触发条目',
  'function handle(entry)',
  '  if entry.kind == "text" then',
  '    return { tags = { "工作" } }',
  '  end',
  '  return nil',
  'end',
].join('\n');

/** 规则条目：可变演示态直接存页面 ref（编辑即时生效，design.md 4 未规定保存流） */
interface RuleItem {
  id: number;
  name: string;
  enabled: boolean;
  /** 触发来源 app（simple-icons 名），空数组 = 全部来源 */
  sources: string[];
  platforms: PlatformOs[];
  /** 触发时机分段索引：复制后 / 新通知 / 新短信 */
  timing: number;
  /** 规则内容分段索引：正则 / 脚本 */
  kind: number;
  matchRule: string;
  extractRule: string;
  /** 提取规则需明确启用才可编辑（design.md 4） */
  extractOn: boolean;
  script: string;
  /** 规则模式分段索引：默认 / 黑名单 / 白名单 */
  mode: number;
  actTags: string[];
  blockSync: boolean;
  stopNext: boolean;
}

const RULES_INIT: ReadonlyArray<RuleItem> = [
  { id: 1, name: '提取链接并打标签', enabled: true, sources: ['chrome'], platforms: ['windows', 'macos', 'linux'], timing: 0, kind: 0, matchRule: String.raw`https?://\S+`, extractRule: String.raw`https?://[^\s"<>]+`, extractOn: true, script: '', mode: 0, actTags: ['link'], blockSync: false, stopNext: false },
  { id: 2, name: '验证码自动打标', enabled: true, sources: [], platforms: ['android', 'ios'], timing: 2, kind: 0, matchRule: String.raw`\b\d{6}\b`, extractRule: String.raw`\b\d{6}\b`, extractOn: true, script: '', mode: 0, actTags: ['important'], blockSync: false, stopNext: false },
  { id: 3, name: '密码内容阻止同步', enabled: true, sources: ['wechat', 'qq'], platforms: ['windows', 'macos', 'linux', 'android', 'ios'], timing: 0, kind: 0, matchRule: 'password|passwd|密码', extractRule: '', extractOn: false, script: '', mode: 1, actTags: [], blockSync: true, stopNext: false },
  { id: 4, name: '微信通知转发过滤', enabled: false, sources: ['wechat'], platforms: ['android'], timing: 1, kind: 1, matchRule: '', extractRule: '', extractOn: false, script: SCRIPT_TEMPLATE, mode: 0, actTags: [], blockSync: false, stopNext: true },
  { id: 5, name: '工作文档自动归档', enabled: true, sources: ['visualstudiocode', 'notion'], platforms: ['windows', 'macos'], timing: 0, kind: 1, matchRule: '', extractRule: '', extractOn: false, script: SCRIPT_TEMPLATE, mode: 2, actTags: ['work', 'doc'], blockSync: false, stopNext: true },
];

const rules = ref<RuleItem[]>(RULES_INIT.map((rule) => ({ ...rule, sources: [...rule.sources], platforms: [...rule.platforms], actTags: [...rule.actTags] })));
const ruleSearch = ref('');
const visibleRules = computed(() => rules.value.filter((rule) => rule.name.toLowerCase().includes(ruleSearch.value.trim().toLowerCase())));
const detailRuleId = ref(RULES_INIT[0].id);
const detailRule = computed(() => rules.value.find((rule) => rule.id === detailRuleId.value) ?? null);

/** 平台多选 chip 的固定顺序（2.3.1 同一套五系图标） */
const RULE_PLATFORMS: ReadonlyArray<PlatformOs> = ['windows', 'macos', 'linux', 'ios', 'android'];
function toggleRulePlatform(os: PlatformOs): void {
  if (!detailRule.value) return;
  const has = detailRule.value.platforms.includes(os);
  detailRule.value.platforms = has
    ? detailRule.value.platforms.filter((p) => p !== os)
    : [...detailRule.value.platforms, os];
}

/* 触发来源选择：SOURCE_GROUPS 按 app 去重成平铺选项（规则面向 app，不区分设备实例） */
const ruleSourceOpen = ref(false);
const ruleSourceOptions = computed<PickerOption[]>(() => {
  const seen = new Map<string, PickerOption>();
  for (const group of SOURCE_GROUPS) {
    for (const app of group.apps) {
      if (!seen.has(app.source)) seen.set(app.source, { key: app.source, label: app.name, sub: app.sub, iconHref: `#b-${app.source}` });
    }
  }
  return [...seen.values()];
});
function ruleSourceLabel(source: string): string {
  return ruleSourceOptions.value.find((option) => option.key === source)?.label ?? source;
}
function removeRuleSource(source: string): void {
  if (!detailRule.value) return;
  detailRule.value.sources = detailRule.value.sources.filter((s) => s !== source);
}
function commitRuleSources(keys: string[]): void {
  if (detailRule.value) detailRule.value.sources = [...keys];
}

/* 动作标签选择：复用历史详情的标签字典与自定义标签注册 */
const ruleTagOpen = ref(false);
function commitRuleTags(keys: string[]): void {
  registerCustomTags(keys);
  if (detailRule.value) detailRule.value.actTags = [...keys];
}

/* 列表拖拽换位：按住把手，指针掠过相邻卡即整卡换位（数组重排）；
   结算挂 window——手势可能掠过详情区或离开窗口 */
const dragId = ref<number | null>(null);
function onRuleDragStart(event: PointerEvent, id: number): void {
  if (event.button !== 0) return;
  event.stopPropagation(); /* 把手按下不冒泡成卡片选中 */
  dragId.value = id;
}
function onRuleDragMove(event: PointerEvent): void {
  if (dragId.value === null) return;
  const targetId = Number(document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-rule]')?.getAttribute('data-rule') ?? NaN);
  if (!Number.isFinite(targetId) || targetId === dragId.value) return;
  const from = rules.value.findIndex((rule) => rule.id === dragId.value);
  const to = rules.value.findIndex((rule) => rule.id === targetId);
  if (from < 0 || to < 0) return;
  const next = [...rules.value];
  next.splice(to, 0, next.splice(from, 1)[0]);
  rules.value = next;
}
function onRuleDragEnd(): void {
  dragId.value = null;
}

/* 运行面板：正则规则对参数真实求值（design.md 4 样例字段）；
   脚本规则无解释器，结果写死；换规则清空上次结果（旧结果残留会误导） */
const runParams = ref('http://f.c.c');
interface RunResult {
  status: 'ok' | 'nomatch' | 'error';
  content: string;
  extract: string;
  tags: string[];
  marks: string[];
}
const runResult = ref<RunResult | null>(null);
watch(detailRuleId, () => {
  runResult.value = null;
});
function ruleMarks(rule: RuleItem, hit: boolean): string[] {
  const marks: string[] = [];
  if (rule.blockSync) marks.push('blockSync');
  if (rule.stopNext) marks.push('final');
  if (hit && rule.mode === 1) marks.push('blacklist');
  if (hit && rule.mode === 2) marks.push('whitelist');
  return marks;
}
function runRule(): void {
  const rule = detailRule.value;
  if (!rule) return;
  if (rule.kind === 1) {
    runResult.value = { status: 'ok', content: runParams.value, extract: '', tags: rule.actTags, marks: ruleMarks(rule, true) };
    return;
  }
  let re: RegExp | null = null;
  if (rule.matchRule.trim()) {
    try {
      re = new RegExp(rule.matchRule.trim()); /* textarea 尾部换行不进 pattern */
    } catch {
      re = null;
    }
  }
  if (!re) {
    runResult.value = { status: 'error', content: runParams.value, extract: '', tags: [], marks: [] };
    return;
  }
  const hit = re.test(runParams.value);
  let extract = '';
  if (hit && rule.extractOn && rule.extractRule.trim()) {
    try {
      extract = runParams.value.match(new RegExp(rule.extractRule.trim()))?.[0] ?? '';
    } catch {
      extract = ''; /* 提取正则非法：留空展示 */
    }
  }
  runResult.value = { status: hit ? 'ok' : 'nomatch', content: runParams.value, extract, tags: rule.actTags, marks: ruleMarks(rule, hit) };
}

const TIMING_OPTS = computed(() => [t('pages.rules.timing.copy'), t('pages.rules.timing.notification'), t('pages.rules.timing.sms')]);
const KIND_OPTS = computed(() => [t('pages.rules.content.regex'), t('pages.rules.content.script')]);
const MODE_OPTS = computed(() => [t('pages.rules.mode.default'), t('pages.rules.mode.blacklist'), t('pages.rules.mode.whitelist')]);

onMounted(() => {
  window.addEventListener('pointermove', onRuleDragMove, { passive: true });
  window.addEventListener('pointerup', onRuleDragEnd, { passive: true });
  window.addEventListener('pointercancel', onRuleDragEnd, { passive: true });
});
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onRuleDragMove);
  window.removeEventListener('pointerup', onRuleDragEnd);
  window.removeEventListener('pointercancel', onRuleDragEnd);
});

/** 空态卡的平台图标轮换：五个系统依次展示，固定节奏（design.md 2.3.2） */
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

/* ---------- 设置（design.md §五）：左分类栏 + 右内容；搜索跳转闪烁，二级折叠/钻入 ---------- */

/** 设置分类：导航顺序即展示顺序 */
type SetCat = 'general' | 'sync' | 'privacy' | 'hotkey' | 'appearance' | 'about';

interface SetRow {
  id: string;
  icon: string;
  cat: SetCat;
  /** 折叠区内的行：随「高级选项」开合显隐 */
  fold?: boolean;
  /** 折叠头本身：非真实设置项，不进搜索结果 */
  adv?: boolean;
}

/** 行清单（顺序即展示顺序）；标题/描述/动作文案走 i18n，动作形态在模板按 id 分派 */
const SET_ROWS: ReadonlyArray<SetRow> = [
  { id: 'autostart', icon: 'i-bolt', cat: 'general' },
  { id: 'minimize', icon: 'i-desktop_windows', cat: 'general' },
  { id: 'lang', icon: 'i-public', cat: 'general' },
  { id: 'notify', icon: 'i-notifications', cat: 'general' },
  { id: 'syncClip', icon: 'i-cloud_sync', cat: 'sync' },
  { id: 'syncRate', icon: 'i-schedule', cat: 'sync' },
  { id: 'syncMetered', icon: 'i-wifi', cat: 'sync' },
  { id: 'adv', icon: 'i-tune', cat: 'sync', adv: true },
  { id: 'conflict', icon: 'i-swap_vert', cat: 'sync', fold: true },
  { id: 'skipEmpty', icon: 'i-block', cat: 'sync', fold: true },
  { id: 'retention', icon: 'i-history', cat: 'privacy' },
  { id: 'sensitive', icon: 'i-lock', cat: 'privacy' },
  { id: 'clean', icon: 'i-delete', cat: 'privacy' },
  { id: 'hkPanel', icon: 'i-open_in_new', cat: 'hotkey' },
  { id: 'hkPlain', icon: 'i-content_paste', cat: 'hotkey' },
  { id: 'theme', icon: 'i-dark_mode', cat: 'appearance' },
  { id: 'winFace', icon: 'i-blur_on', cat: 'appearance' },
  { id: 'version', icon: 'i-info', cat: 'about' },
  { id: 'update', icon: 'i-download', cat: 'about' },
  { id: 'license', icon: 'i-code', cat: 'about' },
];

const SET_CATS: ReadonlyArray<{ key: SetCat; icon: string }> = [
  { key: 'general', icon: 'i-tune' },
  { key: 'sync', icon: 'i-sync' },
  { key: 'privacy', icon: 'i-shield' },
  { key: 'hotkey', icon: 'i-key' },
  { key: 'appearance', icon: 'i-palette' },
  { key: 'about', icon: 'i-info' },
];

const rowTitle = (id: string): string => t(`pages.settings.item.${id}.title`);
const rowDesc = (id: string): string => t(`pages.settings.item.${id}.desc`);
const catLabel = (cat: SetCat): string => t(`pages.settings.nav.${cat}`);

/** 分类下全部行（折叠行也在列，靠 v-show 显隐，保证同一套行模板复用） */
function rowsOfCat(cat: SetCat): ReadonlyArray<SetRow> {
  return SET_ROWS.filter((row) => row.cat === cat);
}

/** 演示开关：视觉真实、状态不接后端（原型固定演示数据） */
const setFlags = reactive<Record<string, boolean>>({
  autostart: true,
  minimize: false,
  notify: true,
  syncClip: true,
  syncMetered: false,
  skipEmpty: false,
  sensitive: true,
});
const SWITCH_IDS: ReadonlyArray<string> = ['autostart', 'minimize', 'notify', 'syncClip', 'syncMetered', 'skipEmpty', 'sensitive'];
/** 值 + chevron 行：点击弹单选选择器 */
const VALUE_IDS: ReadonlyArray<string> = ['lang', 'syncRate', 'conflict', 'winFace'];

const setRate = ref('realtime');
const setConflict = ref('latest');
const setWinFace = ref('glass');
const setRetention = ref('d30');

/** 主题：分段控件直接接全局主题单例（真实可用） */
const { dark, toggle: toggleTheme } = useTheme();
const themeOpts = computed(() => [t('pages.settings.opt.theme.light'), t('pages.settings.opt.theme.dark')]);
const themeSeg = computed(() => (dark.value ? 1 : 0));
function setThemeSeg(idx: number): void {
  if ((idx === 1) !== dark.value) toggleTheme();
}

/** 二级面板：历史保留（单选列表）/ 开源许可（静态列表） */
type SetSubPage = 'retention' | 'licenses' | null;
const subPage = ref<SetSubPage>(null);
const RETENTION_KEYS: ReadonlyArray<string> = ['d7', 'd30', 'd90', 'forever'];
const LICENSES: ReadonlyArray<{ name: string; lic: string }> = [
  { name: 'Inter', lic: 'OFL' },
  { name: 'Material Symbols', lic: 'Apache-2.0' },
  { name: 'simple-icons', lic: 'CC0-1.0' },
  { name: 'Vue.js', lic: 'MIT' },
];

/** 切分类 / 进二级：清搜索保证三态互斥 */
const activeCat = ref<SetCat>('general');
function pickCat(cat: SetCat): void {
  activeCat.value = cat;
  subPage.value = null;
  setKeyword.value = '';
}

/** 搜索：匹配标题+描述；右内容切换为结果列表 */
const setKeyword = ref('');
const setResults = computed(() => {
  const kw = setKeyword.value.trim().toLowerCase();
  if (!kw) return [];
  return SET_ROWS.filter((row) => !row.adv && `${rowTitle(row.id)} ${rowDesc(row.id)}`.toLowerCase().includes(kw));
});

/** 跳转定位：切分类 → 滚动居中 → 底色脉冲闪烁两次 */
const flashId = ref<string | null>(null);
let flashTimer: number | null = null;
/** 折叠头开合；跳转到折叠行先展开再闪烁 */
const advOpen = ref(false);
function jumpTo(row: SetRow): void {
  setKeyword.value = '';
  subPage.value = null;
  if (row.fold) advOpen.value = true;
  activeCat.value = row.cat;
  void nextTick(() => {
    document.querySelector(`[data-set-row="${row.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flashId.value = row.id;
    if (flashTimer !== null) clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => {
      flashId.value = null;
    }, 1300);
  });
}
onBeforeUnmount(() => {
  if (flashTimer !== null) clearTimeout(flashTimer);
});

/** 行值文案：语言用真实 locale，其余为演示值 */
const langLabel = computed(() => LOCALES.find((l) => l.value === locale.value)?.label ?? '');
function rowValue(id: string): string {
  if (id === 'lang') return langLabel.value;
  if (id === 'syncRate') return t(`pages.settings.opt.rate.${setRate.value}`);
  if (id === 'conflict') return t(`pages.settings.opt.conflict.${setConflict.value}`);
  if (id === 'winFace') return t(`pages.settings.opt.winface.${setWinFace.value}`);
  return '';
}

/** 值行弹单选选择器：本地副本语义，确定才提交 */
const langOpen = ref(false);
const rateOpen = ref(false);
const conflictOpen = ref(false);
const faceOpen = ref(false);
function openPicker(id: string): void {
  if (id === 'lang') langOpen.value = true;
  else if (id === 'syncRate') rateOpen.value = true;
  else if (id === 'conflict') conflictOpen.value = true;
  else if (id === 'winFace') faceOpen.value = true;
}
const langOptions: ReadonlyArray<PickerOption> = LOCALES.map((l) => ({ key: l.value, label: l.label }));
const rateOptions = computed<PickerOption[]>(() => ['realtime', 'r10', 'r30', 'manual'].map((key) => ({ key, label: t(`pages.settings.opt.rate.${key}`) })));
const conflictOptions = computed<PickerOption[]>(() => ['latest', 'merge'].map((key) => ({ key, label: t(`pages.settings.opt.conflict.${key}`) })));
const winFaceOptions = computed<PickerOption[]>(() => ['glass', 'clear', 'solid'].map((key) => ({ key, label: t(`pages.settings.opt.winface.${key}`) })));
function commitLang(keys: string[]): void {
  const key = keys[0];
  if (key === 'zh-CN' || key === 'en-US') setLocale(key);
}
function commitRate(keys: string[]): void {
  if (keys[0]) setRate.value = keys[0];
}
function commitConflict(keys: string[]): void {
  if (keys[0]) setConflict.value = keys[0];
}
function commitFace(keys: string[]): void {
  if (keys[0]) setWinFace.value = keys[0];
}

/** 演示动作反馈：toast 即真实交互终点 */
function checkUpdate(): void {
  toast(t('pages.settings.toast.upToDate'), 'ok');
}
/** 设置入口：侧栏「设置」不切页、不驻留高亮（动作而非目的地），浮出整体弹窗 */
const settingsOpen = ref(false);

/* 数据清理：隐私行打开独立弹窗（叠在设置之上），清理结果真实回写历史列表 */
const cleanOpen = ref(false);
const removedIds = computed(() => states.value.filter((st) => st.removed).map((st) => st.id));
function onCleanData(ids: ReadonlyArray<number>): void {
  for (const st of states.value) {
    if (ids.includes(st.id)) st.removed = true;
  }
}

/* ---------- 文件传输：拖拽进窗 → 待发送弹窗（设备多选 + 文件清单）→ 加入发送队列 ---------- */

/** 拖入的待发送文件（父级持有：弹窗取消/关闭即清空；尺寸存字节，展示层自行格式化） */
interface PendingFile {
  name: string;
  bytes: number;
}

const pendingFiles = ref<PendingFile[]>([]);
/** 待发送弹窗开关：拖拽落盘与传输队列弹窗「发送文件」都会打开 */
const sendOpen = ref(false);
/** 传输队列弹窗开关：popover 入口行 / 提交发送后自动弹出 */
const queueOpen = ref(false);

/* 窗口级拖放：拖入文件点亮罩层，松手进待发送视图。
   深度计数过滤 dragenter/leave 在子元素间的抖动；只认携带文件的拖拽，页内元素拖拽不受影响 */
const dragActive = ref(false);
let dragDepth = 0;

function isFileDrag(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}
function onDragEnter(event: DragEvent): void {
  if (!isFileDrag(event)) return;
  dragDepth += 1;
  dragActive.value = true;
}
function onDragLeave(): void {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) dragActive.value = false;
}
function onDragOver(event: DragEvent): void {
  if (!isFileDrag(event)) return;
  /* 允许 drop：必须拦下 dragover 的默认行为 */
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
}
function onDrop(event: DragEvent): void {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  dragDepth = 0;
  dragActive.value = false;
  const dropped = Array.from(event.dataTransfer?.files ?? []).map((file) => ({
    name: file.name,
    bytes: file.size,
  }));
  if (!dropped.length) return;
  pendingFiles.value = [...pendingFiles.value, ...dropped];
  sendOpen.value = true;
}

onMounted(() => {
  document.addEventListener('dragenter', onDragEnter);
  document.addEventListener('dragleave', onDragLeave);
  document.addEventListener('dragover', onDragOver);
  document.addEventListener('drop', onDrop);
});
onBeforeUnmount(() => {
  document.removeEventListener('dragenter', onDragEnter);
  document.removeEventListener('dragleave', onDragLeave);
  document.removeEventListener('dragover', onDragOver);
  document.removeEventListener('drop', onDrop);
});

function removeFile(index: number): void {
  pendingFiles.value.splice(index, 1);
}
/** 弹窗取消/遮罩关闭：清空待发清单，避免下次打开带着旧文件 */
function closeSend(): void {
  sendOpen.value = false;
  pendingFiles.value = [];
}
/** 从本地选择（弹窗 file input）：并入待发清单（尺寸存字节） */
function appendPick(files: ReadonlyArray<File>): void {
  pendingFiles.value = [...pendingFiles.value, ...files.map((file) => ({ name: file.name, bytes: file.size }))];
}
/** 提交发送：按「文件 × 已选设备」入队（底栏 popover 与队列弹窗同源出现）→ 自动弹传输队列 */
function submitFiles(deviceKeys: string[]): void {
  for (const key of deviceKeys) addSend(pendingFiles.value, key);
  toast(t('pages.files.toast.queued'), 'ok');
  pendingFiles.value = [];
  sendOpen.value = false;
  queueOpen.value = true;
}

function onPage(key: SidebarPage): void {
  if (key === 'settings') {
    settingsOpen.value = true;
    return;
  }
  page.value = key;
}
</script>

<template>
  <main class="sb-page">
    <header class="sb-head">
      <h2><span class="no">10</span>{{ t('nav.pages') }}</h2>
      <p>{{ t('pagesPage.desc') }}</p>
      <p class="sb-note">{{ t('pagesPage.note') }}</p>
    </header>

      <!-- 窗口按原生 1000×600 呈现，不缩放，文字与间距可直接判读 -->
      <section class="sb-stage">
        <DesktopSidebar
          :page="page"
          @update:page="onPage"
          @filter="quickFilter = $event as 'all' | 'work' | 'link' | 'fav'"
          @queue="queueOpen = true"
        >
          <template #page="{ page: current }">
            <!-- 历史：第一张真实页面（搜索 + 类别筛选 + 数据卡片 + 右键菜单） -->
            <template v-if="current === 'history'">
              <div class="pg-history">
              <!-- 标题行与工具行合并：搜索/筛选/视图都是列表级操作，与标题同行省一行高度 -->
              <div class="pg-head pg-head--row">
                <div class="pg-title">
                  <h4>{{ t(PAGE_META.history.titleKey) }}</h4>
                  <p class="muted">{{ t(PAGE_META.history.descKey) }}</p>
                </div>

                <div class="pg-toolbar">
                  <label class="pg-search">
                    <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
                    <input
                      ref="searchInput"
                      v-model="keyword"
                      type="text"
                      :placeholder="t('pages.history.search')"
                      autocomplete="off"
                    />
                    <button
                      v-if="keyword"
                      class="pg-search-clear"
                      type="button"
                      :title="t('pages.history.clearSearch')"
                      :aria-label="t('pages.history.clearSearch')"
                      @click.prevent.stop="clearKeyword"
                    >
                      <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
                    </button>
                  </label>
                  <button
                    class="icon-btn icon-btn--sm pg-filter-btn"
                    :class="{ 'has-filter': filterActive }"
                    type="button"
                    :title="t('pages.history.moreFilters')"
                    :aria-label="t('pages.history.moreFilters')"
                    @click="openFilters"
                  >
                    <svg class="icon" aria-hidden="true"><use href="#i-filter_alt" /></svg>
                    <i v-if="filterActive" class="pg-filter-dot" aria-hidden="true"></i>
                  </button>
                  <button
                    class="icon-btn icon-btn--sm"
                    type="button"
                    :title="t('pages.history.export')"
                    :aria-label="t('pages.history.export')"
                    @click="exportHistory()"
                  >
                    <svg class="icon" aria-hidden="true"><use href="#i-download" /></svg>
                  </button>
                  <button
                    class="icon-btn icon-btn--sm"
                    type="button"
                    :title="layoutTitle"
                    :aria-label="layoutTitle"
                    @click="cardLayout = cardLayout === 'list' ? 'grid' : 'list'"
                  >
                    <svg class="icon" aria-hidden="true"><use :href="layoutIcon" /></svg>
                  </button>
                  <button
                    class="icon-btn icon-btn--sm pg-multi-btn"
                    :class="{ 'is-active': selecting }"
                    type="button"
                    :title="t('pages.multi.title')"
                    :aria-label="t('pages.multi.title')"
                    @click="toggleSelectMode"
                  >
                    <svg class="icon" aria-hidden="true"><use href="#i-checklist" /></svg>
                  </button>
                </div>
              </div>

              <!-- 多选数量条（design.md 1.3.6） -->
              <div v-if="selecting" class="pg-multi-bar">{{ t('pages.multi.selectedOf', { n: selectedIds.size, m: visibleItems.length }) }}</div>

              <!-- 数据卡片列表：design.md 1.2 十要素 + 1.3.1 右键菜单；可单列 / 多列 -->
              <div
                ref="listEl"
                class="pg-list"
                :class="{ 'is-grid': cardLayout === 'grid' }"
                role="list"
                @scroll.passive="onListScroll"
                @pointerdown="onListPointerDown"
                @pointermove="onListPointerMove"
                @pointerup="onListPointerUp"
              >
                <CHistoryCard
                  v-for="item in visibleItems"
                  :key="item.id"
                  :item="item"
                  :raw="rawOf(item.id)"
                  :active="item.id === activeId"
                  :selectable="selecting"
                  :selected="selectedIds.has(item.id)"
                  :data-context="selecting ? 'card-selecting' : (item.pinned ? 'card-pinned' : 'card')"
                  :data-id="item.id"
                  role="listitem"
                  @select="onCardSelect(item.id)"
                  @copy="copyItem(item)"
                  @toggle-raw="toggleRaw(item.id)"
                />
                <!-- 空态：搜索无结果 -->
                <div v-if="!visibleItems.length" class="pg-empty">
                  <svg class="icon" aria-hidden="true"><use href="#i-search_off" /></svg>
                  <span>{{ t('pages.history.empty') }}</span>
                </div>
              </div>

              <!-- 列表内回到顶部（滚过约一屏出现，多选时让位 fab；与 fab 同款） -->
              <button v-if="listScrolled && !selecting" class="fab pg-backtop" type="button" :title="t('common.backTop')" :aria-label="t('common.backTop')" @click="backToListTop">
                <svg class="icon" aria-hidden="true"><use href="#i-keyboard_arrow_up" /></svg>
              </button>

              <!-- 扇形操作触发钮（多选模式） -->
              <button v-if="selecting && !fanOpen" class="fab" type="button" :title="t('pages.multi.title')" :aria-label="t('pages.multi.title')" @click="fanOpen = true">
                <svg class="icon" aria-hidden="true"><use href="#i-checklist" /></svg>
              </button>
              </div>
            </template>

            <!-- 设备管理：我的设备（筛选/卡片/菜单/抽屉）+ 发现设备（design.md §三.2） -->
            <template v-else-if="current === 'devices'">
              <div class="pg-head">
                <h4>{{ t(PAGE_META.devices.titleKey) }}</h4>
                <p class="muted">{{ t(PAGE_META.devices.descKey) }}</p>
              </div>

              <div class="pg-dev-scroll">
                <!-- 我的设备：筛选 chips + 设备卡片网格（2.1 / 2.3.1） -->
                <section class="pg-dev-sec">
                  <div class="pg-dev-sec-head">
                    <h5>{{ t('pages.devices.myDevices') }}<span class="pg-dev-count">{{ paired.length }}</span></h5>
                    <div class="pg-dev-filters" role="group" :aria-label="t('pages.devices.filterLabel')">
                      <button
                        v-for="opt in DEVICE_FILTERS"
                        :key="opt.key"
                        class="chip"
                        :class="{ 'is-on': devFilter === opt.key }"
                        type="button"
                        @click="devFilter = opt.key"
                      >
                        {{ t(opt.labelKey) }}
                      </button>
                    </div>
                  </div>
                  <div class="pg-dev-grid" role="list">
                    <article
                      v-for="device in visibleDevices"
                      :key="device.key"
                      class="pg-dev-card"
                      :class="{ 'is-off': !device.online }"
                      role="listitem"
                      tabindex="0"
                      data-ripple
                      :data-context="deviceMenuKey(device)"
                      :data-key="device.key"
                      @click="detailKey = device.key"
                      @keydown.enter.prevent="detailKey = device.key"
                    >
                      <span class="app-ico pg-dev-ico" aria-hidden="true">
                        <svg class="icon"><use :href="osIcon(device.os)" /></svg>
                      </span>
                      <span class="pg-dev-main">
                        <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                        <span class="muted">
                          {{ t(`pages.devices.os.${device.os}`) }}
                          <!-- 连接/重连进行中：平台名旁的品牌色活动提示 -->
                          <span v-if="linkPending[device.key]" class="pg-dev-link">
                            <svg class="icon" aria-hidden="true"><use href="#i-sync" /></svg>
                            {{ t(linkPending[device.key] === 'connect' ? 'pages.devices.connecting' : 'pages.devices.reconnecting') }}
                          </span>
                        </span>
                      </span>
                      <span class="pg-dev-proto">
                        <svg class="icon" aria-hidden="true"><use :href="protoMeta(device).icon" /></svg>
                        <span class="pg-dev-proto-txt">{{ protoMeta(device).label }}</span>
                      </span>
                    </article>
                    <p v-if="!visibleDevices.length" class="pg-dev-none">{{ t('pages.devices.filterEmpty') }}</p>
                  </div>
                </section>

                <!-- 发现设备：空态轮换 → 搜索 → 配对（2.2 / 2.3.2） -->
                <section class="pg-dev-sec">
                  <div class="pg-dev-sec-head">
                    <!-- 左簇：标题 + 中转状态 + 发现（点击重开流程，进行中反向旋转）/ 添加 / 停止，均带 Tooltip -->
                    <div class="pg-dev-head-left">
                      <h5>{{ t('pages.devices.foundTitle') }}</h5>
                      <CTooltip :content="t(relayStatus === 'failed' ? 'pages.devices.disc.relayFail' : 'pages.devices.disc.relayOk')">
                        <span class="pg-dev-relay" :class="relayStatus === 'failed' ? 'is-fail' : 'is-ok'">
                          <svg class="icon" aria-hidden="true"><use href="#i-hub" /></svg>
                        </span>
                      </CTooltip>
                      <CTooltip :content="t('pages.devices.discover')">
                        <button
                          class="icon-btn pg-dev-iconbtn pg-dev-discover"
                          :class="{ 'is-running': discover === 'searching' }"
                          type="button"
                          :aria-label="t('pages.devices.discover')"
                          @click="startDiscover"
                        >
                          <svg class="icon" aria-hidden="true"><use href="#i-sync" /></svg>
                        </button>
                      </CTooltip>
                      <CTooltip :content="t('pages.devices.disc.add')">
                        <button class="icon-btn pg-dev-iconbtn" type="button" :aria-label="t('pages.devices.disc.add')" @click="openAddDialog">
                          <svg class="icon" aria-hidden="true"><use href="#i-add" /></svg>
                        </button>
                      </CTooltip>
                      <CTooltip v-if="discover === 'searching'" :content="t('pages.devices.disc.stop')">
                        <button class="icon-btn pg-dev-iconbtn" type="button" :aria-label="t('pages.devices.disc.stop')" @click="stopDiscover">
                          <svg class="icon" aria-hidden="true"><use href="#i-stop" /></svg>
                        </button>
                      </CTooltip>
                    </div>
                    <!-- 发现进度保持在最右侧 -->
                    <span v-if="discover === 'searching' && currentPhase" class="pg-dev-phase-run" role="status">
                      {{ t(currentPhase.labelKey) }}<span class="pg-dev-dots">{{ '.'.repeat(dotsCount) }}</span>
                    </span>
                  </div>
                  <!-- 空态：平台图标五系统轮换 + 名称/平台骨架占位；与卡片同网格，列宽对齐 -->
                  <div v-if="discover !== 'found'" class="pg-dev-grid">
                    <div class="pg-dev-scan" aria-hidden="true">
                      <span class="app-ico pg-dev-ico pg-dev-cycle">
                        <svg :key="cycleIndex" class="icon"><use :href="osIcon(OS_CYCLE[cycleIndex])" /></svg>
                      </span>
                      <span class="pg-dev-scan-lines">
                        <CSkeleton width="128px" height="14px" />
                        <CSkeleton width="72px" height="12px" />
                      </span>
                    </div>
                  </div>
                  <div v-else class="pg-dev-grid" role="list">
                    <!-- 发现卡整体点击即配对，无独立按钮；配对中置灰并切副行文案 -->
                    <article
                      v-for="device in found"
                      :key="device.key"
                      class="pg-dev-card pg-dev-card--found"
                      :class="{ 'is-pairing': pairingKeys.includes(device.key) }"
                      role="listitem"
                      tabindex="0"
                      data-ripple
                      @click="pairDevice(device)"
                      @keydown.enter.prevent="pairDevice(device)"
                    >
                      <span class="app-ico pg-dev-ico" aria-hidden="true">
                        <svg class="icon"><use :href="osIcon(device.os)" /></svg>
                      </span>
                      <span class="pg-dev-main">
                        <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                        <span class="muted">{{ pairingKeys.includes(device.key) ? t('pages.devices.pairing') : t(`pages.devices.os.${device.os}`) }}</span>
                      </span>
                    </article>
                  </div>
                </section>
              </div>
            </template>

            <!-- 规则管理（design.md 4）：列表与详情桌面同页分栏；卡片把手拖拽换位，详情底部参数+运行面板 -->
            <template v-else-if="current === 'rules'">
              <div class="pg-rules">
                <div class="pg-head">
                  <h4>{{ t(PAGE_META.rules.titleKey) }}</h4>
                  <p class="muted">{{ t(PAGE_META.rules.descKey) }}</p>
                </div>
                <div class="pg-rules-body">
                  <!-- 列表：搜索 + 规则卡片（拖拽换位） -->
                  <div class="pg-rules-list">
                    <label class="pg-search">
                      <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
                      <input v-model="ruleSearch" type="text" :placeholder="t('pages.rules.search')" autocomplete="off" />
                      <button
                        v-if="ruleSearch"
                        class="pg-search-clear"
                        type="button"
                        :title="t('pages.history.clearSearch')"
                        :aria-label="t('pages.history.clearSearch')"
                        @click.prevent.stop="ruleSearch = ''"
                      >
                        <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
                      </button>
                    </label>
                    <div class="pg-rules-cards">
                      <article
                        v-for="rule in visibleRules"
                        :key="rule.id"
                        class="pg-rule-card"
                        :class="{ 'is-on': rule.id === detailRuleId, 'is-dragging': rule.id === dragId }"
                        :data-rule="rule.id"
                        tabindex="0"
                        role="button"
                        @click="detailRuleId = rule.id"
                        @keydown.enter.prevent="detailRuleId = rule.id"
                      >
                        <div class="pg-rule-main">
                          <b class="pg-rule-name">{{ rule.name }}</b>
                          <span class="pg-rule-src">
                            <template v-if="rule.sources.length">
                              <svg class="icon" aria-hidden="true"><use :href="`#b-${rule.sources[0]}`" /></svg>
                              <span>{{ ruleSourceLabel(rule.sources[0]) }}</span>
                              <i v-if="rule.sources.length > 1" class="pg-rule-src-more">+{{ rule.sources.length - 1 }}</i>
                            </template>
                            <template v-else>{{ t('pages.rules.allSources') }}</template>
                          </span>
                        </div>
                        <CSwitch v-model="rule.enabled" @click.stop />
                        <span class="pg-rule-grip" :title="t('pages.rules.dragSort')" @pointerdown="onRuleDragStart($event, rule.id)">
                          <svg class="icon" aria-hidden="true"><use href="#i-drag_indicator" /></svg>
                        </span>
                      </article>
                      <div v-if="!visibleRules.length" class="pg-rules-empty">
                        <svg class="icon" aria-hidden="true"><use href="#i-search_off" /></svg>
                        <span>{{ t('pages.rules.empty') }}</span>
                      </div>
                    </div>
                  </div>
                  <!-- 详情：表单分区纵向滚动；运行 fab 锚定 pane 右下（全局 .fab 位置即此容器） -->
                  <div v-if="detailRule" class="pg-rules-detail">
                    <div class="pg-rules-scroll">
                      <div class="pg-r-field">
                        <label>{{ t('pages.rules.fName') }}</label>
                        <input v-model="detailRule.name" class="input" type="text" autocomplete="off" />
                      </div>
                      <div class="pg-r-field">
                        <label>{{ t('pages.rules.fPlatforms') }}</label>
                        <div class="pg-r-chips" role="group">
                          <button
                            v-for="os in RULE_PLATFORMS"
                            :key="os"
                            class="chip"
                            :class="{ 'is-on': detailRule.platforms.includes(os) }"
                            type="button"
                            @click="toggleRulePlatform(os)"
                          >
                            <svg class="icon icon-sm" aria-hidden="true"><use :href="osIcon(os)" /></svg>
                            {{ t(`pages.devices.os.${os}`) }}
                          </button>
                        </div>
                      </div>
                      <div class="pg-r-field">
                        <label>{{ t('pages.rules.fSources') }}</label>
                        <div class="pg-r-chips">
                          <span v-if="!detailRule.sources.length" class="pg-r-none">{{ t('pages.rules.allSources') }}</span>
                          <span v-for="s in detailRule.sources" :key="s" class="chip chip--static pg-h-chip">
                            <svg class="icon icon-sm" aria-hidden="true"><use :href="`#b-${s}`" /></svg>
                            {{ ruleSourceLabel(s) }}
                            <button class="pg-r-chip-x" type="button" :aria-label="t('common.close')" @click="removeRuleSource(s)">
                              <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
                            </button>
                          </span>
                          <button class="chip" type="button" @click="ruleSourceOpen = true">
                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
                            {{ t('pages.rules.pickSources') }}
                          </button>
                        </div>
                      </div>
                      <div class="pg-r-field">
                        <label>{{ t('pages.rules.fTiming') }}</label>
                        <CSeg v-model="detailRule.timing" :options="TIMING_OPTS" />
                      </div>
                      <div class="pg-r-field">
                        <label>{{ t('pages.rules.fContent') }}</label>
                        <CSeg v-model="detailRule.kind" :options="KIND_OPTS" />
                        <template v-if="detailRule.kind === 0">
                          <textarea v-model="detailRule.matchRule" class="input input--mono pg-r-regex" rows="2" :placeholder="t('pages.rules.matchPh')"></textarea>
                          <CCheckbox v-model="detailRule.extractOn" :title="t('pages.rules.extractHint')">{{ t('pages.rules.extractRule') }}</CCheckbox>
                          <textarea
                            v-model="detailRule.extractRule"
                            class="input input--mono pg-r-regex"
                            rows="2"
                            :disabled="!detailRule.extractOn"
                            :placeholder="t('pages.rules.matchPh')"
                          ></textarea>
                        </template>
                        <textarea v-else v-model="detailRule.script" class="input input--mono pg-r-script" rows="7"></textarea>
                      </div>
                      <div class="pg-r-field">
                        <label>{{ t('pages.rules.fMode') }}</label>
                        <CSeg v-model="detailRule.mode" :options="MODE_OPTS" />
                      </div>
                      <div class="pg-r-field">
                        <label>{{ t('pages.rules.fActions') }}</label>
                        <div class="pg-r-chips">
                          <span v-for="k in detailRule.actTags" :key="k" class="chip chip--static pg-h-chip">#{{ tagLabel(k) }}</span>
                          <button class="chip" type="button" @click="ruleTagOpen = true">
                            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
                            {{ t('pages.rules.addTag') }}
                          </button>
                        </div>
                        <CCheckbox v-model="detailRule.blockSync">{{ t('pages.rules.actBlockSync') }}</CCheckbox>
                        <CCheckbox v-model="detailRule.stopNext">{{ t('pages.rules.actStopNext') }}</CCheckbox>
                      </div>
                      <div class="pg-r-field">
                        <label>{{ t('pages.rules.runParams') }}</label>
                        <input v-model="runParams" class="input input--mono" type="text" :placeholder="t('pages.rules.runParamsPh')" autocomplete="off" />
                        <div class="pg-r-result">
                          <template v-if="runResult">
                            <div class="pg-r-line">
                              <span class="pg-r-line-label">{{ t('pages.rules.resStatus') }}:</span>
                              <span class="pg-r-line-status" :class="runResult.status">{{ t(`pages.rules.status.${runResult.status}`) }}</span>
                            </div>
                            <div class="pg-r-line">
                              <span class="pg-r-line-label">{{ t('pages.rules.resContent') }}:</span>
                              <span class="pg-r-line-value">{{ runResult.content }}</span>
                            </div>
                            <div class="pg-r-line">
                              <span class="pg-r-line-label">{{ t('pages.rules.resExtract') }}:</span>
                              <span class="pg-r-line-value">{{ runResult.extract }}</span>
                            </div>
                            <div class="pg-r-line">
                              <span class="pg-r-line-label">{{ t('pages.rules.resTags') }}:</span>
                              <span class="pg-r-line-value">{{ runResult.tags.length ? `[${runResult.tags.map((k) => tagLabel(k)).join(' / ')}]` : '' }}</span>
                            </div>
                            <div class="pg-r-line">
                              <span class="pg-r-line-label">{{ t('pages.rules.resMarks') }}:</span>
                              <span class="pg-r-line-value">{{ runResult.marks.length ? `[${runResult.marks.map((m) => t(`pages.rules.mark.${m}`)).join(' / ')}]` : '' }}</span>
                            </div>
                          </template>
                          <p v-else class="pg-r-result-empty muted">{{ t('pages.rules.runEmpty') }}</p>
                        </div>
                      </div>
                    </div>
                    <button class="fab" type="button" :title="t('pages.rules.run')" :aria-label="t('pages.rules.run')" @click="runRule">
                      <svg class="icon" aria-hidden="true"><use href="#i-play_arrow" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            </template>

            <!-- 传输队列已改为弹窗（design.md §3 定案，形态对齐设置弹窗）：
                 页面分支四页全覆盖，不再有独立传输页 -->

          </template>

          <!-- 确认弹窗与高级筛选：经 #overlays 转发进窗体，.overlay 以 .window 为定位容器，遮罩只罩住客户端窗口 -->
          <template #overlays>
            <!-- 拖放罩层：窗口级拖入文件时点亮；pointer-events 放行让 drop 落在窗口上，置于各浮层之下 -->
            <Transition name="sb-xfer">
              <div v-if="dragActive" class="pg-drop-veil" aria-hidden="true">
                <div class="pg-drop-panel">
                  <svg class="icon pg-drop-ico"><use href="#i-upload" /></svg>
                  <b>{{ t('pages.files.veil.title') }}</b>
                  <span>{{ t('pages.files.veil.hint') }}</span>
                </div>
              </div>
            </Transition>
            <!-- 待发送弹窗：拖拽落盘 / 传输队列弹窗「发送文件」打开；取消即清空，提交按「文件 × 已选设备」入队 -->
            <SendPendingDialog
              :open="sendOpen"
              :files="pendingFiles"
              @update:open="closeSend"
              @remove="removeFile"
              @pick="appendPick"
              @submit="submitFiles"
            />
            <!-- 传输队列弹窗：popover 入口行 / 提交发送后自动弹出；发送/接收分段切换 -->
            <XferQueueDialog :open="queueOpen" @update:open="queueOpen = false" />
            <!-- 高级筛选（design.md 1.8）：日期范围 / 同步状态 / 设备 / 标签 / 来源 -->
            <CDialog :open="filterOpen" :title="t('pages.history.moreFilters')" @update:open="filterOpen = false">
        <template #body>
          <div class="pg-filters">
            <div class="pg-f-row">
              <label>{{ t('pages.f.date') }}</label>
              <CDateRangePicker v-model="draft.dateRange" />
            </div>
            <div class="pg-f-row">
              <label>{{ t('pages.f.sync') }}</label>
              <div class="pg-f-chips" role="group">
                <button
                  v-for="opt in ['all', 'synced', 'unsynced']"
                  :key="opt"
                  class="chip"
                  :class="{ 'is-on': draft.sync === opt }"
                  type="button"
                  @click="draft.sync = opt as 'all' | 'synced' | 'unsynced'"
                >
                  {{ t(`pages.f.sync_${opt}`) }}
                </button>
              </div>
            </div>
            <div class="pg-f-row">
              <label>{{ t('pages.f.devices') }}</label>
              <div class="pg-f-chips" role="group">
                <button
                  v-for="key in deviceDisplay"
                  :key="key"
                  class="chip"
                  :class="{ 'is-on': draft.devices.includes(key) }"
                  type="button"
                  @click="toggleDraft('devices', key)"
                >
                  {{ t(`sidebar.device.${key}`) }}
                </button>
                <button v-if="deviceDisplay.length < deviceOptions.length" class="chip" type="button" @click="openDevPicker">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
                  {{ t('pages.f.more') }}
                </button>
              </div>
            </div>
            <div class="pg-f-row">
              <label>{{ t('pages.f.tags') }}</label>
              <div class="pg-f-chips" role="group">
                <button
                  v-for="key in tagDisplay"
                  :key="key"
                  class="chip"
                  :class="{ 'is-on': draft.tags.includes(key) }"
                  type="button"
                  @click="toggleDraft('tags', key)"
                >
                  #{{ tagLabel(key) }}
                </button>
                <button v-if="tagDisplay.length < customTags.length + tagOptions.length" class="chip" type="button" @click="openTagPicker">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
                  {{ t('pages.f.more') }}
                </button>
              </div>
            </div>
            <div class="pg-f-row">
              <label>{{ t('pages.f.sources') }}</label>
              <div class="pg-f-chips pg-f-sources" role="group">
                <button class="chip" type="button" @click="openSourcePicker">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
                  {{ t('pages.f.pick_source') }}
                </button>
                <!-- 已选来源：icon + 名称（同来源多设备时追加设备名），x 移除 -->
                <span
                  v-for="entry in selectedSourceEntries"
                  :key="entry.id"
                  class="pg-f-source-chip"
                  :title="`${sourceName(entry.source)} · ${t(`sidebar.device.${entry.deviceKey}`)}`"
                >
                  <svg class="icon icon-sm" aria-hidden="true"><use :href="`#b-${entry.source}`" /></svg>
                  {{ sourceName(entry.source) }}<template v-if="duplicatedSources.has(entry.source)"> · {{ t(`sidebar.device.${entry.deviceKey}`) }}</template>
                  <button class="pg-f-source-x" type="button" :aria-label="t('common.remove')" @click="removeDraftSource(entry.id)">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
                  </button>
                </span>
              </div>
            </div>
          </div>
        </template>
        <button class="btn tone-plain" type="button" @click="resetDraft">{{ t('pages.f.reset') }}</button>
        <button class="btn" type="button" @click="applyFilters">{{ t('pages.f.apply') }}</button>
          </CDialog>

          <!-- 来源选择器：按设备分组折叠面板（本机置首）；筛选多选写 draft，详情单选写该条 -->
          <CPickerDialog
            :open="srcPickerOpen"
            :title="t('pages.f.pick_source')"
            :groups="sourcePickerGroups"
            :selected="sourcePickerSelected"
            :multiple="srcPickerMode === 'filter'"
            :confirm-text="t('pages.f.apply')"
            @commit="commitSources"
            @update:open="srcPickerOpen = false"
          />

          <!-- 标签选择器：平铺多选，支持搜索创建；确定时弹窗新选中的键内联置前 -->
          <CPickerDialog
            :open="tagPickerOpen"
            :title="t('pages.f.pick_tags')"
            :options="tagPickerOptions"
            :selected="draft.tags"
            creatable
            :confirm-text="t('pages.f.apply')"
            @commit="commitTagPicker"
            @update:open="tagPickerOpen = false"
          />

          <!-- 设备选择器：平铺多选 -->
          <CPickerDialog
            :open="devPickerOpen"
            :title="t('pages.f.pick_devices')"
            :options="devPickerOptions"
            :selected="draft.devices"
            :confirm-text="t('pages.f.apply')"
            @commit="commitDevPicker"
            @update:open="devPickerOpen = false"
          />

          <!-- 手动添加设备弹窗：IP/端口输入；连接演示交替成败，失败留在弹窗并显示错误行 -->
          <CDialog :open="addOpen" :title="t('pages.devices.disc.add')" @update:open="addOpen = false">
            <template #body>
              <div class="pg-dev-add">
                <div class="pg-dev-add-fields">
                  <label class="pg-dev-add-field">
                    <span>{{ t('pages.devices.ip') }}</span>
                    <input v-model="addIp" class="input input--mono" type="text" :disabled="addBusy" />
                  </label>
                  <label class="pg-dev-add-field pg-dev-add-field--port">
                    <span>{{ t('pages.devices.disc.port') }}</span>
                    <input v-model="addPort" class="input input--mono" type="text" inputmode="numeric" :disabled="addBusy" />
                  </label>
                </div>
                <p v-if="addFailed" class="pg-dev-add-error" role="alert">{{ t('pages.devices.disc.failed') }}</p>
              </div>
            </template>
            <button class="btn tone-plain" type="button" :disabled="addBusy" @click="addOpen = false">
              {{ t('common.cancel') }}
            </button>
            <button
              class="btn pg-dev-add-connect"
              type="button"
              :disabled="!addValid || addBusy"
              :aria-label="addBusy ? t('pages.devices.connecting') : undefined"
              @click="connectManual"
            >
              <span v-if="addBusy" class="pg-dev-add-spin" aria-hidden="true">
                <CRingProgress :value="25" :size="14" :stroke="2" :label="t('pages.devices.connecting')" />
              </span>
              <template v-else>{{ t('pages.devices.disc.connect') }}</template>
            </button>
          </CDialog>

          <!-- 历史详情抽屉：来源清除/重选、标签增删、全内容编辑；底栏编辑 + 展开/收起（design.md 1.3.3-1.3.5） -->
          <CDrawer :open="!!detailItem" :title="t('pages.detail.title')" :wide="detailWide" @update:open="closeDetail">
            <div v-if="detailItem" class="pg-dev-detail">
              <!-- 来源行：图标 + 名称 + x 清除（确认）；无来源时「+ 来源」选择 app 信息 -->
              <div v-if="detailItem.source" class="pg-dev-detail-head">
                <span class="app-ico pg-dev-detail-ico" aria-hidden="true">
                  <svg class="icon"><use :href="`#b-${detailItem.source}`" /></svg>
                </span>
                <span class="pg-dev-detail-name">
                  <b>{{ sourceName(detailItem.source) }}</b>
                  <span class="muted">{{ t('pages.detail.source') }}</span>
                </span>
                <button
                  class="icon-btn icon-btn--sm pg-h-src-x"
                  type="button"
                  :title="t('pages.detail.clearSource')"
                  :aria-label="t('pages.detail.clearSource')"
                  @click="clearSourceOf(detailItem)"
                >
                  <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
                </button>
              </div>
              <div v-else class="pg-dev-detail-head">
                <button class="chip" type="button" @click="openSrcPick">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
                  {{ t('pages.f.pick_source') }}
                </button>
              </div>

              <!-- 信息行：设备 / 时间 / 字数·大小 -->
              <div class="pg-dev-rows">
                <div class="pg-dev-row">
                  <span class="pg-dev-row-label">{{ t('pages.detail.device') }}</span>
                  <span class="pg-dev-row-value">{{ detailItem.device }}</span>
                </div>
                <div class="pg-dev-row">
                  <span class="pg-dev-row-label">{{ t('pages.detail.time') }}</span>
                  <span class="pg-dev-row-value">{{ detailItem.time }}</span>
                </div>
                <div class="pg-dev-row">
                  <span class="pg-dev-row-label">{{ t('pages.detail.size') }}</span>
                  <span class="pg-dev-row-value">{{ detailSize }}</span>
                </div>
              </div>

              <!-- 标签：chips + 末尾「添加标签」 -->
              <div class="pg-h-tags">
                <span v-for="tag in detailItem.tagKeys" :key="tag" class="chip chip--static pg-h-chip">#{{ tagLabel(tag) }}</span>
                <button class="chip pg-h-addtag" type="button" @click="openItemTagPicker(detailItem.id)">{{ t('pages.detail.addTag') }}</button>
              </div>

              <!-- 全内容：文本全文 / 图片大占位 + 说明 / 文件图标 + 路径；编辑态换 textarea -->
              <div v-if="!editing" class="pg-h-content-wrap">
                <p v-if="detailItem.kind === 'text' || detailItem.kind === 'sms'" class="pg-h-content">{{ detailItem.text }}</p>
                <template v-else-if="detailItem.kind === 'image'">
                  <span class="pg-h-thumb" aria-hidden="true"></span>
                  <p class="pg-h-caption">{{ detailItem.text }}</p>
                </template>
                <div v-else class="pg-h-file">
                  <svg class="icon pg-h-file-ico" aria-hidden="true"><use href="#i-folder" /></svg>
                  <span class="pg-h-file-main">
                    <b>{{ detailItem.text }}</b>
                    <span class="pg-h-file-path">{{ detailItem.raw }}</span>
                  </span>
                </div>
              </div>
              <textarea v-else v-model="editText" class="input pg-h-editarea" :aria-label="t('pages.detail.edit')"></textarea>
            </div>
            <template #footer>
              <template v-if="editing">
                <button class="btn tone-plain" type="button" @click="cancelEdit">{{ t('common.cancel') }}</button>
                <button class="btn" type="button" @click="saveEdit">{{ t('pages.detail.save') }}</button>
              </template>
              <template v-else>
                <!-- 展开/收起居左下，修改内容居右下 -->
                <CTooltip class="pg-h-foot-expand" :content="detailWide ? t('pages.detail.collapse') : t('pages.detail.expand')">
                  <button
                    class="icon-btn pg-dev-iconbtn"
                    type="button"
                    :aria-label="detailWide ? t('pages.detail.collapse') : t('pages.detail.expand')"
                    @click="detailWide = !detailWide"
                  >
                    <svg class="icon" aria-hidden="true"><use :href="detailWide ? '#i-keyboard_double_arrow_right' : '#i-keyboard_double_arrow_left'" /></svg>
                  </button>
                </CTooltip>
                <CTooltip :content="t('pages.detail.edit')">
                  <button class="icon-btn pg-dev-iconbtn" type="button" :aria-label="t('pages.detail.edit')" @click="beginEdit">
                    <svg class="icon" aria-hidden="true"><use href="#i-edit" /></svg>
                  </button>
                </CTooltip>
              </template>
            </template>
          </CDrawer>

          <!-- 详情标签选择：复用通用选择器，支持搜索创建，确定写回该条 -->
          <CPickerDialog
            :open="itemTagOpen"
            :title="t('pages.detail.addTag')"
            :options="tagPickerOptions"
            :selected="itemTagSelected"
            creatable
            @commit="commitItemTags"
            @update:open="itemTagOpen = false"
          />

          <!-- 大爆炸分词：全窗毛玻璃层（复用 COverlay σ10 档，无实色面板），原型展示固定演示词块 -->
          <COverlay :open="bbOpen" variant="sheet" @update:open="bbOpen = false">
            <div class="pg-bb" role="dialog" aria-modal="true" :aria-label="t('pages.bb.title')">
              <div class="pg-bb-flow">
                <button
                  v-for="(word, i) in BB_WORDS"
                  :key="i"
                  class="pg-bb-token"
                  :class="{ 'is-on': bbSelected.has(i), 'is-punct': isBbPunct(word) }"
                  type="button"
                  @click="toggleBb(i)"
                >{{ word }}</button>
              </div>
              <div class="pg-bb-bar">
                <span class="pg-bb-count">{{ t('pages.bb.selected', { n: bbSelected.size }) }}</span>
                <button class="btn tone-plain" type="button" @click="bbOpen = false">
                  <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
                  {{ t('common.close') }}
                </button>
                <button class="btn" type="button" @click="copyBb">
                  <svg class="icon" aria-hidden="true"><use href="#i-content_copy" /></svg>
                  {{ t('common.copy') }}
                </button>
              </div>
            </div>
          </COverlay>

          <!-- 多选扇形操作：全屏毛玻璃遮罩，动作钮沿弧散开、原位关闭钮；遮罩点击仅收起扇形 -->
          <COverlay :open="fanOpen" variant="sheet" @update:open="fanOpen = false">
            <div class="pg-fan">
              <button
                v-for="(action, i) in FAN_ACTIONS"
                :key="action.labelKey"
                class="fab pg-fan-btn"
                :style="{ '--i': i, right: action.x + 'px', bottom: action.y + 'px' }"
                type="button"
                :disabled="!!action.needsSelection && !selectedIds.size"
                :title="t(action.labelKey)"
                :aria-label="t(action.labelKey)"
                @click="action.onClick()"
              >
                <svg class="icon" aria-hidden="true"><use :href="`#i-${action.icon}`" /></svg>
              </button>
              <!-- 关闭钮与触发 fab 同款同位（位置补偿见 .pg-fan-close） -->
              <button class="fab pg-fan-btn pg-fan-close" type="button" :title="t('common.close')" :aria-label="t('common.close')" @click="fanOpen = false">
                <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
              </button>
            </div>
          </COverlay>

          <!-- 设备详情抽屉：毛玻璃遮罩 + 实色渐变面板（COverlay variant=drawer） -->
          <CDrawer :open="!!detailDevice" :title="t('pages.devices.detailTitle')" @update:open="detailKey = null">
            <div v-if="detailDevice" class="pg-dev-detail">
              <div class="pg-dev-detail-head">
                <span class="app-ico pg-dev-detail-ico" :class="{ 'is-off': !detailDevice.online }" aria-hidden="true">
                  <svg class="icon"><use :href="osIcon(detailDevice.os)" /></svg>
                </span>
                <span class="pg-dev-detail-name">
                  <b>{{ t(`sidebar.device.${detailDevice.key}`) }}</b>
                  <span class="muted">{{ deviceMeta(detailDevice) }}</span>
                </span>
              </div>

              <div class="pg-dev-rows">
                <div class="pg-dev-row">
                  <span class="pg-dev-row-label">{{ t('pages.devices.status') }}</span>
                  <span class="pg-dev-row-value" :class="{ 'is-off': !detailDevice.online }">
                    {{ t(detailDevice.online ? 'pages.devices.online' : 'pages.devices.offline') }}
                  </span>
                </div>
                <div class="pg-dev-row">
                  <span class="pg-dev-row-label">{{ t('pages.devices.protocol') }}</span>
                  <span class="pg-dev-row-value">{{ t(`sidebar.devices.proto.${detailDevice.protocol}`) }}</span>
                </div>
                <div class="pg-dev-row">
                  <span class="pg-dev-row-label">{{ t('pages.devices.deviceId') }}</span>
                  <span class="pg-dev-row-value">
                    <span class="pg-dev-mono">{{ detailDevice.deviceId }}</span>
                    <button
                      class="icon-btn icon-btn--sm"
                      type="button"
                      :title="t('common.copy')"
                      :aria-label="t('common.copy')"
                      @click="copyDeviceField(detailDevice, 'deviceId')"
                    >
                      <svg class="icon" aria-hidden="true"><use href="#i-content_copy" /></svg>
                    </button>
                  </span>
                </div>
                <div class="pg-dev-row">
                  <span class="pg-dev-row-label">{{ t('pages.devices.ip') }}</span>
                  <span v-if="detailDevice.ip" class="pg-dev-row-value">
                    <span class="pg-dev-mono">{{ detailDevice.ip }}</span>
                    <button
                      class="icon-btn icon-btn--sm"
                      type="button"
                      :title="t('common.copy')"
                      :aria-label="t('common.copy')"
                      @click="copyDeviceField(detailDevice, 'ip')"
                    >
                      <svg class="icon" aria-hidden="true"><use href="#i-content_copy" /></svg>
                    </button>
                  </span>
                  <span v-else class="pg-dev-row-value pg-dev-row-value--none">—</span>
                </div>
              </div>
            </div>
            <template #footer="{ close }">
              <!-- 与右键菜单同一组动作：图标按钮 + Tooltip；同步数据仅在线，解除配对居末位并二次确认 -->
              <CTooltip v-if="detailDevice" :content="t('pages.devices.rename')">
                <button class="icon-btn pg-dev-iconbtn" type="button" :aria-label="t('pages.devices.rename')" @click="renameDevice()">
                  <svg class="icon" aria-hidden="true"><use href="#i-edit" /></svg>
                </button>
              </CTooltip>
              <CTooltip v-if="detailDevice" :content="toggleTip">
                <button
                  class="icon-btn pg-dev-iconbtn"
                  type="button"
                  :disabled="!!linkPending[detailDevice.key]"
                  :aria-label="toggleTip"
                  @click="detailDevice.online ? disconnectDevice(detailDevice) : connectDevice(detailDevice, detailDevice.manualOff ? 'connect' : 'reconnect')"
                >
                  <svg v-if="linkPending[detailDevice.key]" class="icon pg-dev-btn-spin" aria-hidden="true"><use href="#i-sync" /></svg>
                  <svg v-else class="icon" aria-hidden="true"><use :href="detailDevice.online ? '#i-link_off' : '#i-link'" /></svg>
                </button>
              </CTooltip>
              <CTooltip v-if="detailDevice && detailDevice.online" :content="t('pages.devices.syncNow')">
                <button class="icon-btn pg-dev-iconbtn" type="button" :aria-label="t('pages.devices.syncNow')" @click="syncDevice(detailDevice)">
                  <svg class="icon" aria-hidden="true"><use href="#i-sync" /></svg>
                </button>
              </CTooltip>
              <CTooltip v-if="detailDevice" :content="t('pages.devices.unpair')">
                <button class="icon-btn pg-dev-iconbtn is-danger" type="button" :aria-label="t('pages.devices.unpair')" @click="unpairDevice(detailDevice, close)">
                  <svg class="icon" aria-hidden="true"><use href="#i-block" /></svg>
                </button>
              </CTooltip>
            </template>
          </CDrawer>

          <!-- 规则触发来源选择：SOURCE_GROUPS 按 app 去重成平铺多选 -->
          <CPickerDialog
            :open="ruleSourceOpen"
            :title="t('pages.rules.pickSources')"
            :options="ruleSourceOptions"
            :selected="detailRule?.sources ?? []"
            @commit="commitRuleSources"
            @update:open="ruleSourceOpen = false"
          />
          <!-- 规则动作标签选择：复用标签字典与自定义标签注册 -->
          <CPickerDialog
            :open="ruleTagOpen"
            :title="t('pages.rules.addTag')"
            :options="tagPickerOptions"
            :selected="detailRule?.actTags ?? []"
            creatable
            @commit="commitRuleTags"
            @update:open="ruleTagOpen = false"
          />
          <!-- 设置（design.md §五）：整体为大尺寸居中弹窗——侧栏保持软件级导航，避免双导航层割裂 -->
          <COverlay :open="settingsOpen" variant="dialog" @update:open="settingsOpen = false">
            <div class="dialog dialog--set" role="dialog" aria-modal="true" :aria-label="t('pages.settings.title')">
              <div class="pg-set-head">
                <div class="pg-set-headtext">
                  <h3>{{ t('pages.settings.title') }}</h3>
                  <p class="muted">{{ t('pages.settings.desc') }}</p>
                </div>
                <button
                  class="pg-set-close"
                  type="button"
                  :title="t('common.close')"
                  :aria-label="t('common.close')"
                  @click="settingsOpen = false"
                >
                  <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
                </button>
              </div>
              <div class="pg-set-body">
                <div class="pg-set-nav">
                  <label class="pg-search">
                    <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
                    <input v-model="setKeyword" type="text" :placeholder="t('pages.settings.search')" autocomplete="off" />
                    <button
                      v-if="setKeyword"
                      class="pg-search-clear"
                      type="button"
                      :title="t('pages.history.clearSearch')"
                      :aria-label="t('pages.history.clearSearch')"
                      @click.prevent.stop="setKeyword = ''"
                    >
                      <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
                    </button>
                  </label>
                  <button
                    v-for="cat in SET_CATS"
                    :key="cat.key"
                    class="pg-set-navitem"
                    :class="{ 'is-on': activeCat === cat.key && !setKeyword.trim() }"
                    type="button"
                    @click="pickCat(cat.key)"
                  >
                    <svg class="icon" aria-hidden="true"><use :href="`#${cat.icon}`" /></svg>
                    <span>{{ catLabel(cat.key) }}</span>
                  </button>
                  <span class="pg-set-ver muted">v2.4.1</span>
                </div>

                <div class="pg-set-content">
                  <!-- 二级：剪贴板历史保留（单选列表） -->
                  <template v-if="subPage === 'retention'">
                    <div class="pg-set-subhead">
                      <button
                        class="pg-set-back"
                        type="button"
                        :title="t('pages.settings.back')"
                        :aria-label="t('pages.settings.back')"
                        @click="subPage = null"
                      >
                        <svg class="icon" aria-hidden="true"><use href="#i-chevron_left" /></svg>
                      </button>
                      <b>{{ t('pages.settings.retention.title') }}</b>
                    </div>
                    <div class="pg-set-card pg-set-card--opt">
                      <button
                        v-for="key in RETENTION_KEYS"
                        :key="key"
                        class="pg-set-opt"
                        :class="{ 'is-on': setRetention === key }"
                        type="button"
                        @click="setRetention = key"
                      >
                        <span>{{ t(`pages.settings.opt.retention.${key}`) }}</span>
                        <svg v-if="setRetention === key" class="icon" aria-hidden="true"><use href="#i-check" /></svg>
                      </button>
                    </div>
                    <p class="muted pg-set-subdesc">{{ t('pages.settings.retention.desc') }}</p>
                  </template>

                  <!-- 二级：开源许可（静态列表） -->
                  <template v-else-if="subPage === 'licenses'">
                    <div class="pg-set-subhead">
                      <button
                        class="pg-set-back"
                        type="button"
                        :title="t('pages.settings.back')"
                        :aria-label="t('pages.settings.back')"
                        @click="subPage = null"
                      >
                        <svg class="icon" aria-hidden="true"><use href="#i-chevron_left" /></svg>
                      </button>
                      <b>{{ t('pages.settings.licenses.title') }}</b>
                    </div>
                    <div class="pg-set-card pg-set-card--pad">
                      <div v-for="lic in LICENSES" :key="lic.name" class="pg-set-lic">
                        <span>{{ lic.name }}</span>
                        <span class="pg-set-lic-kind muted">{{ lic.lic }}</span>
                      </div>
                    </div>
                  </template>

                  <!-- 搜索结果：点击跳转并闪烁定位 -->
                  <template v-else-if="setKeyword.trim()">
                    <div v-if="setResults.length" class="pg-set-card">
                      <button v-for="row in setResults" :key="row.id" class="pg-set-row pg-set-row--link" type="button" @click="jumpTo(row)">
                        <svg class="pg-set-ico icon" aria-hidden="true"><use :href="`#${row.icon}`" /></svg>
                        <span class="pg-set-main">
                          <span class="pg-set-title">{{ rowTitle(row.id) }}</span>
                          <span class="pg-set-desc muted">{{ rowDesc(row.id) }}</span>
                        </span>
                        <span class="pg-set-cat muted">{{ catLabel(row.cat) }}</span>
                      </button>
                    </div>
                    <div v-else class="pg-set-empty">
                      <svg class="icon" aria-hidden="true"><use href="#i-search_off" /></svg>
                      <span class="muted">{{ t('pages.settings.searchEmpty') }}</span>
                    </div>
                  </template>

                  <!-- 分类内容：组标题 + 行卡片；同步组含「高级选项」折叠 -->
                  <template v-else>
                    <div class="pg-set-group">
                      <span class="pg-set-grouplabel muted">{{ catLabel(activeCat) }}</span>
                      <div class="pg-set-card">
                        <template v-for="row in rowsOfCat(activeCat)" :key="row.id">
                          <button
                            v-if="row.adv"
                            class="pg-set-row pg-set-row--fold"
                            :class="{ 'is-open': advOpen }"
                            type="button"
                            :aria-expanded="advOpen"
                            @click="advOpen = !advOpen"
                          >
                            <svg class="pg-set-ico icon" aria-hidden="true"><use :href="`#${row.icon}`" /></svg>
                            <span class="pg-set-main"><span class="pg-set-title">{{ t('pages.settings.adv') }}</span></span>
                            <svg class="pg-set-caret icon" aria-hidden="true"><use href="#i-keyboard_arrow_down" /></svg>
                          </button>
                          <div
                            v-else
                            v-show="!row.fold || advOpen"
                            class="pg-set-row"
                            :class="{ 'is-flash': flashId === row.id, 'is-fold': row.fold }"
                            :data-set-row="row.id"
                          >
                            <svg class="pg-set-ico icon" aria-hidden="true"><use :href="`#${row.icon}`" /></svg>
                            <span class="pg-set-main">
                              <span class="pg-set-title">{{ rowTitle(row.id) }}</span>
                              <span class="pg-set-desc muted">{{ rowDesc(row.id) }}</span>
                            </span>
                            <CSwitch v-if="SWITCH_IDS.includes(row.id)" v-model="setFlags[row.id]" />
                            <button v-else-if="row.id === 'retention'" class="pg-set-val" type="button" @click="subPage = 'retention'">
                              <span>{{ t(`pages.settings.opt.retention.${setRetention}`) }}</span>
                              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
                            </button>
                            <button v-else-if="row.id === 'license'" class="pg-set-val" type="button" :title="t('pages.settings.view')" @click="subPage = 'licenses'">
                              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
                            </button>
                            <button v-else-if="VALUE_IDS.includes(row.id)" class="pg-set-val" type="button" @click="openPicker(row.id)">
                              <span>{{ rowValue(row.id) }}</span>
                              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
                            </button>
                            <CSeg v-else-if="row.id === 'theme'" :model-value="themeSeg" :options="themeOpts" @update:model-value="setThemeSeg" />
                            <button v-else-if="row.id === 'update'" class="btn btn--sm" type="button" @click="checkUpdate">{{ t('pages.settings.act.check') }}</button>
                            <button v-else-if="row.id === 'clean'" class="pg-set-val" type="button" :title="t('pages.clean.title')" :aria-label="t('pages.clean.title')" @click="cleanOpen = true">
                              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
                            </button>
                            <span v-else-if="row.id === 'version'" class="pg-set-static">v2.4.1</span>
                            <span v-else-if="row.id.startsWith('hk')" class="pg-set-kbd">{{ t(`pages.settings.item.${row.id}.value`) }}</span>
                          </div>
                        </template>
                      </div>
                    </div>
                  </template>
                </div>              </div>
            </div>
          </COverlay>
          <!-- 设置值行选择器：置于设置弹窗之后，靠 DOM 顺序叠在设置面板上层（同 --z-modal） -->
          <CPickerDialog
            :open="langOpen"
            :title="t('pages.settings.item.lang.title')"
            :options="langOptions"
            :selected="[locale]"
            :multiple="false"
            @commit="commitLang"
            @update:open="langOpen = false"
          />
          <CPickerDialog
            :open="rateOpen"
            :title="t('pages.settings.item.syncRate.title')"
            :options="rateOptions"
            :selected="[setRate]"
            :multiple="false"
            @commit="commitRate"
            @update:open="rateOpen = false"
          />
          <CPickerDialog
            :open="conflictOpen"
            :title="t('pages.settings.item.conflict.title')"
            :options="conflictOptions"
            :selected="[setConflict]"
            :multiple="false"
            @commit="commitConflict"
            @update:open="conflictOpen = false"
          />
          <CPickerDialog
            :open="faceOpen"
            :title="t('pages.settings.item.winFace.title')"
            :options="winFaceOptions"
            :selected="[setWinFace]"
            :multiple="false"
            @commit="commitFace"
            @update:open="faceOpen = false"
          />
          <!-- 数据清理弹窗（design.md §5）：设置 → 隐私与安全 → 数据清理，叠在设置之上 -->
          <DataCleanDialog
            :open="cleanOpen"
            :removed-ids="removedIds"
            @update:open="cleanOpen = false"
            @clean="onCleanData"
          />
          <!-- 确认弹窗宿主：置于一切弹窗之后，嵌套弹窗（数据清理等）内的确认永远可见 -->
          <CConfirmDialog />
          </template>
        </DesktopSidebar>
      </section>

      <!-- 右键菜单宿主 + 页级 toast：菜单为 fixed 定位（已按窗体夹取避让），toast 为页级槽 -->
      <CContextMenu />
      <CToastHost host-id="page" />
    </main>
</template>

<style scoped>
.pg-head {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding-bottom: var(--sp-3);
}
/* 历史页标题行：标题块在左，搜索/按钮组在右，同一行省一行高度 */
.pg-head--row {
  flex-direction: row;
  align-items: center;
  gap: var(--sp-6);
}
.pg-title {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}
.pg-head h4 {
  font-size: var(--fs-400);
  font-weight: var(--fw-semibold);
}
.pg-head p {
  font-size: var(--fs-200);
}
.pg-placeholder {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  color: var(--faint);
  font-size: var(--fs-200);
  border-radius: var(--r);
  border: 1px dashed var(--line-2);
}
.pg-placeholder .icon {
  width: 24px;
  height: 24px;
  opacity: 0.5;
}

/* 历史页：工具行（搜索 + 类别筛选）与卡片列表 */
.pg-toolbar {
  /* 行内随标题行走：占满标题块右侧，行高与底距由 .pg-head--row 统一 */
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
/* 搜索框：surface-2 灰底 + 前置放大镜，无边框（design.md 第 8 条） */
.pg-search {
  flex: 1;
  min-width: 0;
  height: 30px;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: 0 var(--sp-2);
  border-radius: var(--r);
  background: var(--surface-2);
  transition: box-shadow var(--dur-micro) var(--ease);
}
.pg-search:focus-within {
  box-shadow: 0 0 0 1.5px var(--brand);
}
.pg-search .icon {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--faint);
}
.pg-search input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font: inherit;
  color: var(--ink);
}
.pg-search input::placeholder {
  color: var(--faint);
}
/* 搜索框内清除：有输入才出现，圆形浅灰底给出明确热区 */
.pg-search-clear {
  flex: none;
  width: 20px;
  height: 20px;
  margin-right: -4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: var(--r-full);
  color: var(--faint);
  background: transparent;
  transition: background-color var(--dur-micro) var(--ease), color var(--dur-micro) var(--ease);
}
.pg-search-clear:hover {
  background: var(--state-hover);
  color: var(--ink-2);
}
.pg-search-clear .icon {
  width: 12px;
  height: 12px;
}
/* 工具行图标：热区提到 32px，hover 的浅灰圆角底更明确（沿用 .icon-btn:hover） */
.pg-toolbar .icon-btn {
  width: 32px;
  height: 32px;
}
/* 类别筛选：chip 单选组，横向可滚（窄窗兜底） */
.pg-kinds {
  flex: none;
  display: flex;
  gap: var(--sp-1);
  overflow-x: auto;
}

/* 卡片列表：单列 / 多列可切换；多列时按剩余宽度自适应换列 */
.pg-list {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  overflow-y: auto;
  overflow-x: hidden; /* 横滑平移的卡片不撑出横向滚动条 */
  overscroll-behavior: contain;
  padding-right: 2px;
}
/* 多列：卡宽 240px 起，随内容区宽度自动增减列数 */
.pg-list.is-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  align-content: start;
  gap: var(--sp-2);
}
/* 排布切换钮：放在筛选 chips 之后、推到行尾 */
.pg-layout-btn {
  margin-left: auto;
  flex: none;
}
/* 空态：搜索无结果 */
.pg-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  color: var(--faint);
  font-size: var(--fs-200);
}
.pg-empty .icon {
  width: 24px;
  height: 24px;
  opacity: 0.5;
}

/* 高级筛选弹窗：一节一项，标签在上、控件在下 */
.pg-filters {
  width: 380px;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.pg-f-row {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}
.pg-f-row > label {
  font-size: var(--fs-100);
  font-weight: var(--fw-medium);
  color: var(--muted);
}
/* 来源字段：选择触发 chip + 已选来源 chip（x 移除） */
.pg-f-sources {
  flex-wrap: wrap;
}
.pg-f-source-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--r-full);
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
  font-size: var(--fs-200);
  white-space: nowrap;
}
.pg-f-source-x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: var(--r-full);
  background: transparent;
  color: var(--brand-soft-ink);
  cursor: pointer;
}
.pg-f-source-x:hover {
  background: color-mix(in srgb, var(--ink) 14%, transparent);
}
/* 多选 chip 组：可换行 */
.pg-f-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1);
}
/* 筛选钮的生效提示点：有筛选时挂在按钮右上角 */
.pg-filter-btn {
  position: relative;
}
.pg-filter-dot {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 6px;
  height: 6px;
  border-radius: var(--r-full);
  background: var(--brand-fill);
}

/* ---------- 设备管理 ---------- */
.pg-dev-scroll {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
}
.pg-dev-sec {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
/* 区头：标题+计数在左，筛选 / 发现按钮在右 */
.pg-dev-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  min-height: 28px;
}
.pg-dev-sec-head h5 {
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}
.pg-dev-count {
  margin-left: var(--sp-2);
  font-size: var(--fs-100);
  font-weight: var(--fw-regular);
  color: var(--muted);
}
.pg-dev-filters {
  display: flex;
  gap: var(--sp-1);
}
/* 卡片网格：220px 起自适应换列 */
.pg-dev-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: var(--sp-2);
}
/* 设备卡片：relative + overflow hidden 是水波纹宿主前提；点击开详情抽屉 */
.pg-dev-card {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-3);
  background: var(--surface);
  border-radius: var(--r);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-dev-card:hover {
  background: var(--surface-2);
}
/* 发现卡整体点击即配对：进行中置灰示意 */
.pg-dev-card--found.is-pairing {
  cursor: default;
  opacity: 0.6;
}
/* 离线卡：图标与名称整体降灰，在线状态交给圆点 */
.pg-dev-card.is-off .pg-dev-ico {
  color: var(--faint);
  background: var(--surface-2);
}
.pg-dev-card.is-off .pg-dev-main b {
  color: var(--muted);
}
/* 在线态 = 绿色图标 + 淡绿底（design.md 2.3.1：状态以图标着色表达，不画状态点）；离线由 .is-off 覆写为 faint + 灰底 */
.pg-dev-ico {
  width: 40px;
  height: 40px;
  color: var(--online);
  background: var(--online-soft);
}
.pg-dev-ico .icon {
  width: 22px;
  height: 22px;
}
.pg-dev-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: var(--lh-snug);
}
.pg-dev-main b {
  font-size: var(--fs-300);
  font-weight: var(--fw-medium);
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pg-dev-main .muted {
  font-size: var(--fs-100);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 卡片右侧连接信息列：上协议图标、下协议文本；离线整列换离线图标+离线文案，颜色不另设状态色（在线态由左侧平台图标承担） */
.pg-dev-proto {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  color: var(--muted);
}
.pg-dev-proto .icon {
  width: 16px;
  height: 16px;
}
.pg-dev-proto-txt {
  font-size: var(--fs-100);
  line-height: var(--lh-snug);
  white-space: nowrap;
}
/* 连接/重连进行中：平台名旁的活动提示——默认色、无底，sync 图标约 3s/圈（2026-11-14 用户参考图定案）。
   不用 inline-flex：svg 无文本基线会整块下沉；纯内联让文字与平台名同基线，图标单独下沉光学对齐 */
.pg-dev-link {
  margin-left: var(--sp-2);
  white-space: nowrap;
}
.pg-dev-link .icon {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 1px;
  vertical-align: -1.5px;
  animation: pg-dev-spin 3s linear infinite;
}
@keyframes pg-dev-spin {
  to {
    transform: rotate(360deg);
  }
}
/* 抽屉连接按钮进行中：图标与卡片进行中提示同节奏旋转 */
.pg-dev-btn-spin {
  animation: pg-dev-spin 3s linear infinite;
}
/* 抽屉 footer 图标按钮：icon-btn 无 tone 变体，danger 与禁用态补齐（hover 惯例对齐 .btn.tone-danger） */
.pg-dev-iconbtn.is-danger {
  color: var(--danger);
}
.pg-dev-iconbtn.is-danger:hover {
  color: var(--danger);
  background: var(--danger-soft);
}
.pg-dev-iconbtn:disabled {
  color: var(--faint);
  cursor: default;
}
.pg-dev-iconbtn:disabled:hover {
  background: transparent;
}
/* 中转状态：仅图标（绿 hub = 已连接 / 红 = 失败），状态描述走 Tooltip */
.pg-dev-relay {
  display: inline-flex;
  cursor: default;
}
.pg-dev-relay .icon {
  width: 14px;
  height: 14px;
}
.pg-dev-relay.is-ok .icon {
  color: var(--online);
}
.pg-dev-relay.is-fail .icon {
  color: var(--danger);
}
/* 标题左簇：中转状态 + 发现 / 添加 / 停止图标按钮（均带 Tooltip） */
.pg-dev-head-left {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  min-width: 0;
}
/* 发现按钮：进行中 sync 图标反向旋转（与连接中/重连中方向相反） */
.pg-dev-discover.is-running .icon {
  animation: pg-dev-spin-rev 3s linear infinite;
}
@keyframes pg-dev-spin-rev {
  to {
    transform: rotate(-360deg);
  }
}
.pg-dev-phase-run {
  font-size: var(--fs-200);
  color: var(--muted);
  white-space: nowrap;
}
/* 跳点：1→3 循环，预留宽度避免文字抖动 */
.pg-dev-dots {
  display: inline-block;
  min-width: 17px;
  letter-spacing: 2px;
  text-align: left;
}
/* 手动添加弹窗：IP/端口两栏一行，失败时错误行 */
.pg-dev-add {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.pg-dev-add-fields {
  display: flex;
  gap: var(--sp-3);
}
.pg-dev-add-field {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  font-size: var(--fs-200);
  color: var(--ink-2);
}
.pg-dev-add-field--port {
  flex: none;
  width: 110px;
}
.pg-dev-add-error {
  margin: 0;
  font-size: var(--fs-200);
  color: var(--danger);
}
/* 连接按钮的无界进度：小环自转 */
.pg-dev-add-spin {
  display: inline-flex;
  margin-right: var(--sp-1);
  animation: pg-dev-add-rotate 0.9s linear infinite;
}
@keyframes pg-dev-add-rotate {
  to {
    transform: rotate(360deg);
  }
}
/* 只有环形进度时保持按钮宽度不跳 */
.pg-dev-add-connect {
  min-width: 52px;
}
/* 筛选无结果的整行提示 */
.pg-dev-none {
  grid-column: 1 / -1;
  margin: 0;
  padding: var(--sp-5);
  text-align: center;
  font-size: var(--fs-200);
  color: var(--faint);
  background: var(--surface);
  border-radius: var(--r);
}
/* 发现空态卡：轮换图标 + 骨架占位（2.3.2） */
.pg-dev-scan {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-3);
  background: var(--surface);
  border-radius: var(--r);
}
/* 发现轮换卡：图标无底色、保持离线灰（2026-11-14 用户定案） */
.pg-dev-cycle {
  background: transparent;
  color: var(--faint);
}
/* 图标切换：key 重挂载重放入场动效 */
.pg-dev-cycle svg {
  animation: pg-dev-cycle-in var(--dur-trans) var(--ease);
}
@keyframes pg-dev-cycle-in {
  from {
    opacity: 0;
    transform: scale(0.72);
  }
}
.pg-dev-scan-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
/* 详情抽屉 */
.pg-dev-detail {
  display: flex;
  flex-direction: column;
  gap: var(--sp-5);
}
.pg-dev-detail-head {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.pg-dev-detail-ico {
  width: 44px;
  height: 44px;
  color: var(--online);
  background: var(--online-soft);
}
.pg-dev-detail-ico .icon {
  width: 24px;
  height: 24px;
}
.pg-dev-detail-ico.is-off {
  color: var(--faint);
  background: var(--surface-2);
}
.pg-dev-detail-name {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: var(--lh-snug);
}
.pg-dev-detail-name b {
  font-size: var(--fs-400);
  font-weight: var(--fw-semibold);
}
.pg-dev-detail-name .muted {
  font-size: var(--fs-200);
}
.pg-dev-rows {
  display: flex;
  flex-direction: column;
}
.pg-dev-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-2) 0;
}
.pg-dev-row-label {
  flex: none;
  font-size: var(--fs-200);
  color: var(--muted);
}
.pg-dev-row-value {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--sp-1);
  font-size: var(--fs-200);
  color: var(--ink);
}
.pg-dev-row-value.is-off {
  color: var(--muted);
}
.pg-dev-row-value--none {
  color: var(--faint);
}
.pg-dev-mono {
  font-family: var(--font-mono);
  font-size: var(--fs-200);
}
/* ---------- 规则管理：列表与详情同页分栏 ---------- */
.pg-rules {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.pg-rules-body {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: var(--sp-4);
}
/* 左列表：搜索 + 卡片纵滚；拖拽换位与文本选择互斥，整列禁选 */
.pg-rules-list {
  flex: none;
  width: 300px;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  user-select: none;
}
/* 搜索框不吃全局 .pg-search 的 flex:1（那会在纵向列表里撑满整列），保持自然高度置顶 */
.pg-rules-list .pg-search {
  flex: none;
}
.pg-rules-cards {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
}
.pg-rule-card {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r);
  background: var(--surface);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-rule-card:hover {
  background: var(--surface-2);
}
.pg-rule-card:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 1px;
}
/* 选中态与历史选中卡同语言：brand-soft 淡底 */
.pg-rule-card.is-on {
  background: color-mix(in srgb, var(--brand-soft) 55%, transparent);
}
/* 拖拽中的卡：抬升示意 */
.pg-rule-card.is-dragging {
  box-shadow: var(--shadow-pop);
  opacity: 0.92;
  z-index: 1;
}
.pg-rule-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: var(--lh-snug);
}
.pg-rule-name {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pg-rule-src {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  min-width: 0;
  font-size: var(--fs-100);
  color: var(--muted);
}
.pg-rule-src .icon {
  flex: none;
  width: 12px;
  height: 12px;
}
.pg-rule-src span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pg-rule-src-more {
  flex: none;
  font-style: normal;
  color: var(--faint);
}
/* 拖拽把手：常驻弱化，按下抓手 */
.pg-rule-grip {
  flex: none;
  display: inline-flex;
  color: var(--faint);
  cursor: grab;
  touch-action: none;
}
.pg-rule-grip:hover {
  color: var(--muted);
}
.pg-rule-grip:active {
  cursor: grabbing;
}
.pg-rules-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  color: var(--faint);
  font-size: var(--fs-200);
}
.pg-rules-detail {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.pg-rules-scroll {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
  /* 右下运行 fab 的落位不压内容 */
  padding-bottom: 72px;
}
.pg-r-field {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.pg-r-field > label {
  font-size: var(--fs-100);
  color: var(--muted);
}
/* .seg 全局是 inline-flex（内容宽），但在纵向表单里被 stretch 拉成整行底——收回到自身内容宽 */
.pg-r-field .seg {
  align-self: flex-start;
}
.pg-r-field .input:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.pg-r-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1);
}
.pg-r-none {
  font-size: var(--fs-200);
  color: var(--faint);
}
/* 来源 chip 内嵌移除钮 */
.pg-r-chip-x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  padding: 0;
  border: none;
  border-radius: var(--r-full);
  color: inherit;
  background: transparent;
}
.pg-r-chip-x:hover {
  background: color-mix(in srgb, var(--ink) 12%, transparent);
}
.pg-r-chip-x .icon {
  width: 10px;
  height: 10px;
}
/* 正则/提取规则多行框：留两行余量，长正则可纵向拉伸 */
.pg-r-regex {
  min-height: 64px;
}
.pg-r-script {
  min-height: 140px;
}
/* 运行结果面板：对齐客户端——左对齐「标签: 值」逐行排布，状态用语义文字色（非徽标），空值留白 */
.pg-r-result {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  border-radius: var(--r);
  background: var(--surface);
  padding: var(--sp-2) var(--sp-3);
}
.pg-r-line {
  display: flex;
  align-items: baseline;
  gap: var(--sp-1);
  font-size: var(--fs-200);
  line-height: var(--lh-snug);
}
.pg-r-line-label {
  flex: none;
  color: var(--muted);
}
.pg-r-line-value {
  min-width: 0;
  font-family: var(--font-mono);
  overflow-wrap: anywhere;
}
.pg-r-line-status.ok { color: var(--success); }
.pg-r-line-status.nomatch { color: var(--warning); }
.pg-r-line-status.error { color: var(--danger); }
.pg-r-result-empty {
  font-size: var(--fs-200);
}
/* 历史详情：来源清除钮 / 标签行 / 全内容 / 编辑框 */
.pg-h-src-x {
  flex: none;
  color: var(--muted);
}
.pg-h-src-x:hover {
  color: var(--danger);
}
/* 展开/收起钮顶到左下（footer 为 flex-end，用 auto 外边距推开） */
.pg-h-foot-expand {
  margin-right: auto;
}
.pg-h-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-2);
}
.pg-h-chip {
  color: var(--brand);
  background: color-mix(in srgb, var(--brand-soft) 70%, transparent);
}
.pg-h-addtag {
  color: var(--ink-2);
  background: transparent;
}
.pg-h-addtag:hover {
  background: var(--state-hover);
}
.pg-h-content-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.pg-h-content {
  margin: 0;
  font-size: var(--fs-200);
  line-height: var(--lh-normal);
  color: var(--ink);
  white-space: pre-wrap;
  word-break: break-word;
}
.pg-h-thumb {
  height: 180px;
  border-radius: var(--r);
  background: linear-gradient(135deg, var(--grad-a), var(--grad-b));
  opacity: 0.85;
}
.pg-h-caption {
  margin: 0;
  font-size: var(--fs-200);
  color: var(--muted);
}
.pg-h-file {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
}
.pg-h-file-ico {
  flex: none;
  margin-top: 2px;
  color: var(--muted);
}
.pg-h-file-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pg-h-file-main b {
  font-size: var(--fs-200);
  font-weight: var(--fw-semibold);
  color: var(--ink);
}
.pg-h-file-path {
  font-family: var(--font-mono);
  font-size: var(--fs-100);
  color: var(--muted);
  word-break: break-all;
}
.pg-h-editarea {
  min-height: 160px;
  font-size: var(--fs-200);
  line-height: var(--lh-normal);
}

/* 大爆炸分词：层自身即毛玻璃（glass σ20 叠加遮罩 σ10，底下内容不可辨）；
   容器拦截点击——空白处点击不关闭（仅按钮 / Esc 退出）；内容随遮罩同步淡入 */
.pg-bb {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-5);
  padding: var(--sp-6);
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  opacity: 0;
  transition: opacity var(--dur-overlay) var(--ease-inout);
}
.overlay.is-open .pg-bb {
  opacity: 1;
}
.pg-bb-flow {
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: var(--sp-2);
  width: min(640px, 100%);
  max-height: 72%;
  padding: var(--sp-2);
  overflow-y: auto;
  pointer-events: auto;
}
.pg-bb-token {
  border: none;
  border-radius: var(--r);
  padding: var(--sp-1) var(--sp-2);
  background: transparent;
  font-size: var(--fs-300);
  line-height: var(--lh-snug);
  color: var(--ink);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-bb-token:hover {
  background: var(--state-hover);
}
.pg-bb-token.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
.pg-bb-token.is-punct {
  color: var(--faint);
}
/* 悬浮操作条：毛玻璃面板（同菜单材质） */
.pg-bb-bar {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r-overlay);
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--shadow-pop);
  pointer-events: auto;
}
.pg-bb-count {
  margin-right: auto;
  font-size: var(--fs-200);
  color: var(--ink-2);
}

/* 历史多选：数量条 + 列表内回到顶部 + 扇形操作；.pg-history 是 fab/回顶的定位容器 */
.pg-history {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.pg-multi-bar {
  flex: none;
  font-size: var(--fs-200);
  color: var(--muted);
}
.pg-multi-btn.is-active {
  color: var(--brand);
}
/* 回到顶部与多选 fab 同款（.fab 48px 实心品牌），仅保留淡入入场 */
.pg-backtop {
  animation: pg-fade var(--dur-micro) var(--ease);
}
@keyframes pg-fade {
  from {
    opacity: 0;
  }
}
/* 扇形：层容器不拦截点击（遮罩关闭走 scrim），动作钮沿右下弧位散开、级联入场 */
.pg-fan {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.pg-fan-btn {
  pointer-events: auto;
  opacity: 0;
  transform: scale(0.5);
  transition:
    opacity var(--dur-micro) var(--ease),
    transform var(--dur-micro) var(--ease),
    background-color var(--dur-micro) var(--ease);
}
.overlay.is-open .pg-fan-btn {
  opacity: 1;
  transform: none;
  transition-delay: calc(var(--i, 0) * 30ms);
}
/* 入场终态压过 .fab:active 的按下缩放（特异性更高），补回即时按压反馈 */
.overlay.is-open .pg-fan-btn:active {
  transform: scale(0.95);
  transition-delay: 0ms;
}
/* 未选中时需选中集的动作禁用：整钮降透明，hover 不变色 */
.overlay.is-open .pg-fan-btn:disabled {
  opacity: 0.4;
  cursor: default;
  transition-delay: calc(var(--i, 0) * 30ms);
}
.overlay.is-open .pg-fan-btn:disabled:hover {
  background: var(--brand-fill);
}
/* 关闭钮对位触发 fab：遮罩以 .window 定位，触发 fab 在 .pg-history
   （补偿内容区内缩 sp-5/sp-4 与状态条 32px），与 FAN_ACTIONS 弧位同原点 */
.pg-fan-btn.pg-fan-close {
  right: calc(var(--sp-5) + var(--sp-5));
  bottom: calc(var(--sp-4) + var(--sp-5) + 32px);
}

/* ---------- 设置：大尺寸居中弹窗，内部左分类栏 + 右内容 ---------- */
/* 双类选择器压过全局 .dialog 的 480px 宽；宽高占窗体大部但不出界 */
.dialog.dialog--set {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  width: min(880px, calc(100% - var(--sp-6) * 2));
  height: min(520px, calc(100% - var(--sp-6) * 2));
}
.pg-set-head {
  flex: none;
  display: flex;
  align-items: flex-start;
  gap: var(--sp-3);
}
.pg-set-headtext {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
/* 弹窗基座给 h3/p 的默认间距在此收拢 */
.pg-set-head h3 {
  margin: 0;
}
.pg-set-head p {
  margin: 0;
  font-size: var(--fs-100);
}
.pg-set-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: var(--r);
  color: var(--ink-2);
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-set-close:hover {
  background: var(--state-hover);
}
.pg-set-body {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: var(--sp-4);
}
/* 左分类栏：搜索 + 导航 + 底部版本号；整列禁选（与规则列表同理由） */
.pg-set-nav {
  flex: none;
  width: 200px;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  user-select: none;
}
/* 搜索框不吃全局 .pg-search 的 flex:1（那会在纵向列表里撑满整列），保持自然高度置顶 */
.pg-set-nav .pg-search {
  flex: none;
  margin-bottom: var(--sp-2);
}
.pg-set-navitem {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  flex: none;
  height: 36px;
  padding: 0 var(--sp-3);
  border-radius: var(--r);
  font-size: var(--fs-200);
  color: var(--ink-2);
  text-align: left;
  transition: background-color var(--dur-micro) var(--ease), color var(--dur-micro) var(--ease);
}
.pg-set-navitem:hover {
  background: var(--state-hover);
}
/* 页面底材不透明：分类选中用实色 brand-soft（同规则卡选中，非侧栏玻璃的 70% 混合） */
.pg-set-navitem.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
.pg-set-navitem .icon {
  flex: none;
}
.pg-set-ver {
  margin-top: auto;
  padding: var(--sp-2) var(--sp-3) 0;
  font-size: var(--fs-100);
}
.pg-set-content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
}
.pg-set-group {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.pg-set-grouplabel {
  padding: 0 var(--sp-2);
  font-size: var(--fs-100);
}
.pg-set-card {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  border-radius: var(--r-lg);
  background: var(--surface);
  padding: var(--sp-2);
}
.pg-set-card--opt {
  gap: var(--sp-1);
}
.pg-set-card--pad {
  padding: var(--sp-2) var(--sp-3);
}
/* 设置行：图标 + 标题/描述 + 最右动作；hover 用 state-hover（surface 卡上的行级反馈）；
   text-align:left 压掉 button 行（折叠头/搜索结果）的 UA 居中 */
.pg-set-row {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-height: 52px;
  padding: var(--sp-2);
  border-radius: var(--r);
  text-align: left;
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-set-row:hover {
  background: var(--state-hover);
}
/* 折叠区内的行：整体右缩进表达层级 */
.pg-set-row.is-fold {
  padding-left: calc(var(--sp-2) + var(--sp-5));
}
.pg-set-row--fold:hover,
.pg-set-row--link:hover {
  background: var(--state-hover);
}
.pg-set-row--link {
  width: 100%;
  text-align: left;
}
.pg-set-ico {
  flex: none;
  color: var(--ink-2);
}
.pg-set-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: var(--lh-snug);
}
.pg-set-title {
  font-size: var(--fs-200);
  color: var(--ink);
}
.pg-set-desc {
  font-size: var(--fs-100);
}
.pg-set-cat {
  flex: none;
  font-size: var(--fs-100);
}
/* 折叠头箭头：合拢朝右、展开朝下（同 CFold 语言） */
.pg-set-caret {
  flex: none;
  color: var(--muted);
  transform: rotate(-90deg);
  transition: transform var(--dur-micro-lg) var(--ease);
}
.pg-set-row--fold.is-open .pg-set-caret {
  transform: rotate(0deg);
}
/* 值 + chevron 动作 */
.pg-set-val {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  flex: none;
  min-height: 30px;
  padding: 0 var(--sp-1) 0 var(--sp-2);
  border-radius: var(--r);
  font-size: var(--fs-200);
  color: var(--ink-2);
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-set-val:hover {
  background: var(--state-hover);
}
.pg-set-val .icon {
  color: var(--muted);
}
/* 静态值与快捷键值（mono 小底块） */
.pg-set-static {
  flex: none;
  font-size: var(--fs-200);
  color: var(--ink-2);
}
.pg-set-kbd {
  flex: none;
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--r);
  background: var(--surface-2);
  font-family: var(--font-mono);
  font-size: var(--fs-100);
  color: var(--ink-2);
}
/* 搜索空态 */
.pg-set-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  color: var(--faint);
}
.pg-set-empty .icon {
  width: 28px;
  height: 28px;
}
/* 二级面板：返回行 + 内容 */
.pg-set-subhead {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  padding-bottom: var(--sp-3);
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}
.pg-set-back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: var(--r);
  color: var(--ink-2);
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-set-back:hover {
  background: var(--state-hover);
}
.pg-set-subdesc {
  margin: 0;
  padding: 0 var(--sp-2);
  font-size: var(--fs-100);
}
/* 二级单选行（历史保留） */
.pg-set-opt {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  min-height: 40px;
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--r);
  font-size: var(--fs-200);
  color: var(--ink);
  text-align: left;
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-set-opt:hover {
  background: var(--state-hover);
}
.pg-set-opt.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
/* 静态许可行（开源许可） */
.pg-set-lic {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  min-height: 40px;
  padding: var(--sp-1) var(--sp-2);
  font-size: var(--fs-200);
}
.pg-set-lic-kind {
  font-family: var(--font-mono);
  font-size: var(--fs-100);
}
/* 搜索跳转定位：底色脉冲两次（无边框约束下用背景色强调） */
@keyframes pg-set-flash {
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
.pg-set-row.is-flash {
  animation: pg-set-flash 600ms var(--ease) 2;
}

/* 拖放罩层：窗口级拖入文件时点亮（元素在 #overlays 内，以 .window 为定位容器）。
   pointer-events 放行让 drop 落在窗口上；底色 = scrim 混一点品牌淡色，中央玻璃面板承载提示。
   z-index 与弹窗同档，DOM 里排在浮层之前，弹窗打开时罩层在其下 */
.pg-drop-veil {
  position: absolute;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--brand-soft) 30%, var(--scrim));
  pointer-events: none;
}
.pg-drop-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-6) var(--sp-8);
  border-radius: var(--r-overlay);
  background: linear-gradient(135deg, var(--dialog-panel-from), var(--dialog-panel-to));
  -webkit-backdrop-filter: blur(var(--dialog-panel-blur));
  backdrop-filter: blur(var(--dialog-panel-blur));
  box-shadow: var(--shadow-overlay);
  text-align: center;
}
.pg-drop-panel .pg-drop-ico {
  width: 28px;
  height: 28px;
  color: var(--brand);
}
.pg-drop-panel b {
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}
.pg-drop-panel span {
  font-size: var(--fs-200);
  color: var(--ink-2);
}
</style>

<style>
/* 多选（PagesView）期间整页禁选文本；scoped 选择器够不到 body，放全局块 */
body.cs-multi-selecting,
body.cs-multi-selecting * {
  user-select: none;
}
</style>
