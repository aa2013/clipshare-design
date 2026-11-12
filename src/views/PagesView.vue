<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CHistoryCard, { type HistoryCardItem } from '../components/cs/CHistoryCard.vue';
import CConfirmDialog from '../components/cs/CConfirmDialog.vue';
import CContextMenu from '../components/cs/CContextMenu.vue';
import CDialog from '../components/cs/CDialog.vue';
import CToastHost from '../components/cs/CToastHost.vue';
import DesktopSidebar, { type SidebarPage } from './layout/DesktopSidebar.vue';
import { HISTORY_ITEMS } from './pages/historyData';
import { useClipboard } from '../composables/useClipboard';
import { useConfirmDialog } from '../composables/useConfirmDialog';
import { useToast } from '../composables/useToast';
import { useContextMenu, type MenuEntry, type MenuContext } from '../composables/useContextMenu';

/* 页面原型入口：以真实 1000×600 客户端窗口承载各业务页面。
   侧栏底部三个入口与快捷栏都能切页，主区按 page 换内容——
   「历史」先做了一版真实交互（搜索/筛选/卡片/右键菜单），其余页面留占位待填。 */
const { t } = useI18n();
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

/** 本地化后的卡片清单：置顶排最前，已删除的不渲染 */
const items = computed<HistoryCardItem[]>(() =>
  states.value
    .filter((st) => !st.removed)
    .map((st) => {
      const def = HISTORY_ITEMS.find((item) => item.id === st.id)!;
      return {
        ...def,
        pinned: st.pinned,
        unsynced: st.unsynced,
        device: t(`sidebar.device.${def.deviceKey}`),
        time: t(`pages.time.${def.timeKey}`),
        size: t(`pages.size.${def.sizeKey}`),
        text: t(`pages.item.${def.textKey}`),
        raw: t(`pages.item.${def.rawKey}`),
        /** 渲染用本地化标签；过滤用 tagKeys 与快捷栏对齐 */
        tagKeys: def.tags,
        tags: def.tags.map((key) => t(`sidebar.tags.${key}`)),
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
  dateFrom: string;
  dateTo: string;
  sync: 'all' | 'synced' | 'unsynced';
  devices: string[];
  tags: string[];
  sources: string[];
}

const EMPTY_FILTERS: HistoryFilters = { dateFrom: '', dateTo: '', sync: 'all', devices: [], tags: [], sources: [] };

const filterOpen = ref(false);
const applied = ref<HistoryFilters>({ ...EMPTY_FILTERS });
const draft = ref<HistoryFilters>({ ...EMPTY_FILTERS });

/** 是否有生效中的筛选：给筛选钮挂提示点 */
const filterActive = computed(() =>
  !!(applied.value.dateFrom || applied.value.dateTo || applied.value.sync !== 'all' ||
    applied.value.devices.length || applied.value.tags.length || applied.value.sources.length),
);

function openFilters(): void {
  draft.value = {
    ...applied.value,
    devices: [...applied.value.devices],
    tags: [...applied.value.tags],
    sources: [...applied.value.sources],
  };
  filterOpen.value = true;
}

function applyFilters(): void {
  applied.value = {
    ...draft.value,
    devices: [...draft.value.devices],
    tags: [...draft.value.tags],
    sources: [...draft.value.sources],
  };
  filterOpen.value = false;
}

function resetDraft(): void {
  draft.value = { ...EMPTY_FILTERS, devices: [], tags: [], sources: [] };
}

/** 多选 chip：点选切换；控件绑定 draft，确定时才生效 */
function toggleDraft(list: 'devices' | 'tags' | 'sources', key: string): void {
  const cur = draft.value[list];
  draft.value = {
    ...draft.value,
    [list]: cur.includes(key) ? cur.filter((v) => v !== key) : [...cur, key],
  };
}

/** 候选项：设备 / 标签 / 来源各一组，来自数据本身 */
const deviceOptions = computed(() => [...new Set(HISTORY_ITEMS.map((item) => item.deviceKey))]);
const tagOptions = computed(() => [...new Set(HISTORY_ITEMS.flatMap((item) => item.tags))]);
const sourceOptions = computed(() => [...new Set(HISTORY_ITEMS.map((item) => item.source))].filter(Boolean));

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
    if (f.sources.length && !f.sources.includes(item.source)) return false;
    if (f.dateFrom && item.date < f.dateFrom) return false;
    if (f.dateTo && item.date > f.dateTo) return false;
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

/** 导出：把当前筛选出的条目落成 txt 下载 */
function exportHistory(): void {
  const lines = visibleItems.value.map((item) => `[${item.time}] ${item.text}`).join('\n');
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
    分词 / 标签 / 编辑的页面尚未设计，先以 warn toast 兜底占位。 */
function menuBody(pinEntry: { icon: string; labelKey: string; onClick: () => void }): MenuEntry[] {
  const run = (fn: (ctx: MenuContext) => void) => (ctx?: MenuContext) => { if (ctx) fn(ctx); };
  return [
    { icon: pinEntry.icon, labelKey: pinEntry.labelKey, onClick: () => pinEntry.onClick() },
    { icon: 'content_cut', labelKey: 'pages.menu.segment', onClick: () => toast(t('pages.todo.segment'), 'warn') },
    { icon: 'content_copy', labelKey: 'pages.menu.copy', onClick: run((ctx) => { const it = currentItem(ctx.target); if (it) void copyItem(it); }) },
    { icon: 'sync', labelKey: 'pages.menu.resync', onClick: run((ctx) => { const st = states.value.find((s) => s.id === currentItem(ctx.target)?.id); if (st) { st.unsynced = false; toast(t('pages.resynced'), 'ok'); } }) },
    { icon: 'label', labelKey: 'pages.menu.tag', onClick: () => toast(t('pages.todo.tag'), 'warn') },
    { icon: 'edit', labelKey: 'pages.menu.edit', onClick: () => toast(t('pages.todo.edit'), 'warn') },
    { sep: true },
    { icon: 'delete', labelKey: 'common.delete', danger: true, onClick: run((ctx) => void removeItem(ctx.target)) },
  ];
}

useContextMenu({
  card: menuBody({ icon: 'keep', labelKey: 'pages.menu.pin', onClick: () => togglePinOf('pin') }),
  'card-pinned': menuBody({ icon: 'keep', labelKey: 'pages.menu.unpin', onClick: () => togglePinOf('unpin') }),
});

/** 卡片排布：list 单列 ｜ grid 多列（自适应换列），随窗口宽度伸缩 */
type CardLayout = 'list' | 'grid';
const cardLayout = ref<CardLayout>('list');
const layoutIcon = computed(() => (cardLayout.value === 'list' ? '#i-grid_view' : '#i-filter_list'));
const layoutTitle = computed(() =>
  cardLayout.value === 'list' ? t('pages.history.toGrid') : t('pages.history.toList'),
);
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
        <DesktopSidebar v-model:page="page" @filter="quickFilter = $event as 'all' | 'work' | 'link' | 'fav'">
          <template #page="{ page: current }">
            <!-- 历史：第一张真实页面（搜索 + 类别筛选 + 数据卡片 + 右键菜单） -->
            <template v-if="current === 'history'">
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
                    class="icon-btn icon-btn--sm"
                    type="button"
                    :title="t('pages.history.export')"
                    :aria-label="t('pages.history.export')"
                    @click="exportHistory"
                  >
                    <svg class="icon" aria-hidden="true"><use href="#i-download" /></svg>
                  </button>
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
                    :title="layoutTitle"
                    :aria-label="layoutTitle"
                    @click="cardLayout = cardLayout === 'list' ? 'grid' : 'list'"
                  >
                    <svg class="icon" aria-hidden="true"><use :href="layoutIcon" /></svg>
                  </button>
                </div>
              </div>

              <!-- 数据卡片列表：design.md 1.2 十要素 + 1.3.1 右键菜单；可单列 / 多列 -->
              <div class="pg-list" :class="{ 'is-grid': cardLayout === 'grid' }" role="list">
                <CHistoryCard
                  v-for="item in visibleItems"
                  :key="item.id"
                  :item="item"
                  :raw="rawOf(item.id)"
                  :active="item.id === activeId"
                  :data-context="item.pinned ? 'card-pinned' : 'card'"
                  :data-id="item.id"
                  role="listitem"
                  @select="activeId = item.id"
                  @copy="copyItem(item)"
                  @toggle-raw="toggleRaw(item.id)"
                />
                <!-- 空态：搜索无结果 -->
                <div v-if="!visibleItems.length" class="pg-empty">
                  <svg class="icon" aria-hidden="true"><use href="#i-search_off" /></svg>
                  <span>{{ t('pages.history.empty') }}</span>
                </div>
              </div>
            </template>

            <!-- 其余页面：占位，后续逐个填充 -->
            <template v-else>
              <div class="pg-head">
                <h4>{{ t(PAGE_META[current].titleKey) }}</h4>
                <p class="muted">{{ t(PAGE_META[current].descKey) }}</p>
              </div>
              <div class="pg-placeholder">
                <svg class="icon" aria-hidden="true"><use href="#i-description" /></svg>
                <span>{{ t('pages.placeholder') }}</span>
              </div>
            </template>
          </template>

          <!-- 确认弹窗与高级筛选：经 #overlays 转发进窗体，.overlay 以 .window 为定位容器，遮罩只罩住客户端窗口 -->
          <template #overlays>
            <CConfirmDialog />
            <!-- 高级筛选（design.md 1.8）：日期范围 / 同步状态 / 设备 / 标签 / 来源 -->
            <CDialog :open="filterOpen" :title="t('pages.history.moreFilters')" @update:open="filterOpen = false">
        <template #body>
          <div class="pg-filters">
            <div class="pg-f-row">
              <label>{{ t('pages.f.date') }}</label>
              <div class="pg-f-dates">
                <input v-model="draft.dateFrom" type="date" />
                <span class="muted">–</span>
                <input v-model="draft.dateTo" type="date" />
              </div>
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
                  v-for="key in deviceOptions"
                  :key="key"
                  class="chip"
                  :class="{ 'is-on': draft.devices.includes(key) }"
                  type="button"
                  @click="toggleDraft('devices', key)"
                >
                  {{ t(`sidebar.device.${key}`) }}
                </button>
              </div>
            </div>
            <div class="pg-f-row">
              <label>{{ t('pages.f.tags') }}</label>
              <div class="pg-f-chips" role="group">
                <button
                  v-for="key in tagOptions"
                  :key="key"
                  class="chip"
                  :class="{ 'is-on': draft.tags.includes(key) }"
                  type="button"
                  @click="toggleDraft('tags', key)"
                >
                  #{{ t(`sidebar.tags.${key}`) }}
                </button>
              </div>
            </div>
            <div class="pg-f-row">
              <label>{{ t('pages.f.sources') }}</label>
              <div class="pg-f-chips" role="group">
                <button
                  v-for="key in sourceOptions"
                  :key="key"
                  class="chip"
                  :class="{ 'is-on': draft.sources.includes(key) }"
                  type="button"
                  @click="toggleDraft('sources', key)"
                >
                  {{ key }}
                </button>
              </div>
            </div>
          </div>
        </template>
        <button class="btn tone-plain" type="button" @click="resetDraft">{{ t('pages.f.reset') }}</button>
        <button class="btn" type="button" @click="applyFilters">{{ t('pages.f.apply') }}</button>
          </CDialog>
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
/* 日期：surface-2 灰底原生控件，双框并排 */
.pg-f-dates {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}
.pg-f-dates input {
  flex: 1;
  min-width: 0;
  height: 30px;
  padding: 0 var(--sp-2);
  border: none;
  border-radius: var(--r);
  background: var(--surface-2);
  color: var(--ink);
  font: inherit;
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
</style>
