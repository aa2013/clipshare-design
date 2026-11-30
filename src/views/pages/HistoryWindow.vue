<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DesktopWindow from '../layout/DesktopWindow.vue';
import CChipRow from '../../components/cs/CChipRow.vue';
import CDialog from '../../components/cs/CDialog.vue';
import CSheet from '../../components/cs/CSheet.vue';
import CTooltip from '../../components/cs/CTooltip.vue';
import CHistoryCard, { type HistoryCardItem } from '../../components/cs/CHistoryCard.vue';
import HistoryFilterForm from './HistoryFilterForm.vue';
import { HISTORY_ITEMS } from './historyData';
import { cloneFilters, emptyFilters, hasActiveFilters, matchesHistoryFilters, type HistoryFilters } from './historyFilters';
import { downloadHistory } from './historyExport';
import { sourceName } from './sourceData';
import { useClipboard } from '../../composables/useClipboard';
import { useSyncDemo } from '../../composables/useSyncDemo';
import { useTheme } from '../../composables/useTheme';
import { useToast } from '../../composables/useToast';

/* 历史记录独立窗口：384×679 小屏形态，常驻展示在页面原型页（/pages）大屏窗口下方。
   不是弹窗（无遮罩与关闭流），是一个独立窗口预览——窗口壳复用 DesktopWindow（mobile 档），
   内容为精简历史布局：标题行 + 搜索/筛选/导出工具行 + 类别快捷 chip + 卡片列表；
   点卡片开底部 sheet 看全内容，高级筛选走 CDialog（面板宽度随窗口自动收窄）。
   数据与交互全部与桌面/小屏历史页同源（HISTORY_ITEMS + historyFilters）。 */

const HOST_ID = 'history-window';

const { t } = useI18n();
const { sync } = useSyncDemo();
const { dark, toggle } = useTheme();
const { toast } = useToast(HOST_ID);
const { copy } = useClipboard();

/* ---------- 数据：HISTORY_ITEMS 本地化映射，置顶排最前（与桌面/小屏同构） ---------- */

const items = computed<HistoryCardItem[]>(() =>
  HISTORY_ITEMS.map((def) => ({
    ...def,
    device: t(`sidebar.device.${def.deviceKey}`),
    time: t(`pages.time.${def.timeKey}`),
    size: t(`pages.size.${def.sizeKey}`),
    text: t(`pages.item.${def.textKey}`),
    raw: t(`pages.item.${def.rawKey}`),
    tagKeys: def.tags,
    tags: def.tags.map((key) => t(`sidebar.tags.${key}`)),
  })).sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false)),
);

/* ---------- 筛选：快捷类别 + 关键词 + 高级筛选（applied 生效中，draft 是弹窗草稿） ---------- */

const quick = ref('all');
const quickItems = computed(() => [
  { key: 'all', label: t('sidebar.side.quick.all'), color: 'var(--brand-fill)' },
  { key: 'work', label: t('sidebar.tags.work'), color: 'var(--sb-d-info)' },
  { key: 'link', label: t('sidebar.tags.link'), color: 'var(--sb-d-success)' },
  { key: 'fav', label: t('sidebar.tags.fav'), color: 'var(--sb-d-warning)' },
]);

const keyword = ref('');
const applied = ref<HistoryFilters>(emptyFilters());
const draft = ref<HistoryFilters>(emptyFilters());
const filterOpen = ref(false);
const customTags = ref<string[]>([]);

const filterActive = computed(() => hasActiveFilters(applied.value));

const visibleItems = computed(() =>
  items.value.filter((item) => {
    if (quick.value !== 'all' && !item.tagKeys.includes(quick.value)) return false;
    const kw = keyword.value.trim().toLowerCase();
    if (kw && !(item.text + ' ' + item.raw).toLowerCase().includes(kw)) return false;
    return matchesHistoryFilters(item, applied.value);
  }),
);

function openFilters(): void {
  draft.value = cloneFilters(applied.value);
  filterOpen.value = true;
}
function applyFilters(): void {
  applied.value = cloneFilters(draft.value);
  filterOpen.value = false;
}
function resetDraft(): void {
  draft.value = emptyFilters();
}

/** 筛选表单内新建的标签登记进共享字典（无 i18n，回传原名） */
function registerCustomTags(keys: string[]): void {
  customTags.value = [...new Set([...customTags.value, ...keys])];
}

/* ---------- 动作：复制 / 提取切换 / 详情 sheet ---------- */

async function copyItem(item: HistoryCardItem): Promise<void> {
  const ok = await copy(item.text);
  toast(t('common.copied'), ok ? 'ok' : 'warn');
}

/** 提取/原始切换演示态：卡片自带切换钮，按 id 记录 */
const rawIds = ref<ReadonlySet<number>>(new Set());
function toggleRaw(id: number): void {
  const next = new Set(rawIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  rawIds.value = next;
}

const detailItem = ref<HistoryCardItem | null>(null);
function openDetail(id: number): void {
  detailItem.value = items.value.find((item) => item.id === id) ?? null;
}
async function copyDetail(): Promise<void> {
  if (!detailItem.value) return;
  await copyItem(detailItem.value);
}

/* ---------- 多选（design.md 1.3.6 小窗对齐）：卡片点击分流，动作条内删除/合并复制/导出 ---------- */

const selecting = ref(false);
const selectedIds = ref<Set<number>>(new Set());
function toggleSelectMode(): void {
  selecting.value = !selecting.value;
  selectedIds.value = new Set();
}
function exitSelect(): void {
  selecting.value = false;
  selectedIds.value = new Set();
}
function toggleSelected(id: number): void {
  const next = new Set(selectedIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selectedIds.value = next;
}
/** 卡片 select 分流：普通态开详情；多选态 toggle */
function onCardSelect(id: number): void {
  if (!selecting.value) {
    openDetail(id);
    return;
  }
  toggleSelected(id);
}

/** 删除确认：useConfirmDialog 是全局单例（宿主在 PagesView 顶层的 .overlay 会定位到 body），
    本窗口用本地 CDialog 承接，面板落在自己的 .window 内 */
const deleteConfirmOpen = ref(false);
async function fanDelete(): Promise<void> {
  const ids = [...selectedIds.value];
  if (!ids.length) return;
  deleteConfirmOpen.value = true;
}
async function fanMergeCopy(): Promise<void> {
  const picked = visibleItems.value.filter((it) => selectedIds.value.has(it.id));
  if (!picked.length) return;
  const ok = await copy(picked.map((it) => it.text).join('\n'));
  toast(t('common.copied'), ok ? 'ok' : 'warn');
}
function fanExport(): void {
  downloadHistory(visibleItems.value.filter((it) => selectedIds.value.has(it.id)));
  toast(t('pages.history.exported'), 'ok');
  exitSelect();
}

/** 确认删除：toast 后退出多选（原型不真实移除数据） */
function confirmDelete(): void {
  deleteConfirmOpen.value = false;
  toast(t('pages.multi.deleted', { n: selectedIds.value.size }), 'ok');
  exitSelect();
}
</script>

<template>
  <DesktopWindow :host-id="HOST_ID" :sync="sync" mobile win-class="sb-d-window">
    <!-- 标题栏尾部：主题切换，方便就地核对亮/暗两套 -->
    <template #bar-end>
      <button
        class="icon-btn icon-btn--sm"
        type="button"
        :aria-label="t('theme.toDark') + ' / ' + t('theme.toLight')"
        @click="toggle"
      >
        <svg class="icon icon-sm" aria-hidden="true"><use :href="dark ? '#i-light_mode' : '#i-dark_mode'" /></svg>
      </button>
    </template>

    <div class="hw">
      <!-- 标题行 -->
      <div class="hw-head">
        <h4>{{ t('pages.history.title') }}</h4>
      </div>

      <!-- 工具行：搜索 + 高级筛选 + 导出（列表级操作收一行） -->
      <div class="hw-tools">
        <label class="hw-search">
          <svg class="icon" aria-hidden="true"><use href="#i-search" /></svg>
          <input v-model="keyword" type="text" :placeholder="t('pages.history.search')" autocomplete="off" />
          <button
            v-if="keyword"
            class="hw-search-clear"
            type="button"
            :title="t('pages.history.clearSearch')"
            :aria-label="t('pages.history.clearSearch')"
            @click="keyword = ''"
          >
            <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
          </button>
        </label>
        <button
          class="icon-btn icon-btn--sm hw-filter-btn"
          :class="{ 'has-filter': filterActive }"
          type="button"
          :title="t('pages.history.moreFilters')"
          :aria-label="t('pages.history.moreFilters')"
          @click="openFilters"
        >
          <svg class="icon" aria-hidden="true"><use href="#i-filter_alt" /></svg>
          <i v-if="filterActive" class="hw-filter-dot" aria-hidden="true"></i>
        </button>
        <button
          class="icon-btn icon-btn--sm hw-multi-btn"
          :class="{ 'is-active': selecting }"
          type="button"
          :title="t('pages.multi.title')"
          :aria-label="t('pages.multi.title')"
          @click="toggleSelectMode"
        >
          <svg class="icon" aria-hidden="true"><use href="#i-checklist" /></svg>
        </button>
      </div>

      <!-- 多选数量条（design.md 1.3.6） -->
      <div v-if="selecting" class="hw-multi-bar">{{ t('pages.multi.selectedOf', { n: selectedIds.size, m: visibleItems.length }) }}</div>

      <!-- 类别快捷 chip：与桌面快捷栏/小屏快捷栏同源 -->
      <CChipRow v-model="quick" :items="quickItems" />

      <!-- 卡片列表：多选态下卡片右上勾标，点击 toggle -->
      <div class="hw-list" role="list">
        <CHistoryCard
          v-for="item in visibleItems"
          :key="item.id"
          :item="item"
          :raw="rawIds.has(item.id)"
          :selectable="selecting"
          :selected="selectedIds.has(item.id)"
          role="listitem"
          @select="onCardSelect(item.id)"
          @copy="copyItem(item)"
          @toggle-raw="toggleRaw(item.id)"
        />
        <p v-if="!visibleItems.length" class="hw-empty">
          <svg class="icon" aria-hidden="true"><use href="#i-search_off" /></svg>
          <span>{{ t('pages.history.empty') }}</span>
        </p>
      </div>

      <!-- 多选操作条：需选中集的动作未选中时禁用（取消选择除外） -->
      <div v-if="selecting" class="hw-multi-acts">
        <button class="btn btn--sm tone-plain" type="button" @click="exitSelect">{{ t('pages.multi.cancelSelect') }}</button>
        <button class="btn btn--sm tone-danger" type="button" :disabled="!selectedIds.size" @click="void fanDelete()">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-delete" /></svg>
          {{ t('common.delete') }}
        </button>
        <button class="btn btn--sm tone-plain" type="button" :disabled="!selectedIds.size" @click="void fanMergeCopy()">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-copy_all" /></svg>
          {{ t('pages.multi.mergeCopy') }}
        </button>
        <button class="btn btn--sm" type="button" :disabled="!selectedIds.size" @click="fanExport">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-download" /></svg>
          {{ t('pages.history.export') }}
        </button>
      </div>
    </div>

    <template #overlays>
      <!-- 高级筛选：五维条件与桌面弹窗/小屏搜索页同一份表单，面板随 384 窗口收窄 -->
      <CDialog :open="filterOpen" :title="t('pages.history.moreFilters')" @update:open="filterOpen = false">
        <template #body>
          <div class="hw-filter-body">
            <HistoryFilterForm v-model="draft" :custom-tags="customTags" @create-tags="registerCustomTags" />
          </div>
        </template>
        <button class="btn tone-plain" type="button" @click="resetDraft">{{ t('pages.f.reset') }}</button>
        <button class="btn" type="button" @click="applyFilters">{{ t('pages.f.apply') }}</button>
      </CDialog>

      <!-- 详情 sheet：来源图标 + 标签 + 全内容 + 复制（小屏形态，不开抽屉） -->
      <CSheet :open="!!detailItem" @update:open="detailItem = null">
        <div v-if="detailItem" class="hw-sheet">
          <div class="hw-sheet-head">
            <CTooltip :content="detailItem.source ? sourceName(detailItem.source) : t('pages.card.noSource')">
              <span
                class="hw-sheet-src"
                :class="{ 'is-none': !detailItem.source }"
                role="img"
                :aria-label="detailItem.source ? sourceName(detailItem.source) : t('pages.card.noSource')"
              >
                <svg v-if="detailItem.source" class="icon" aria-hidden="true"><use :href="`#b-${detailItem.source}`" /></svg>
                <svg v-else class="icon" aria-hidden="true"><use href="#i-content_paste" /></svg>
              </span>
            </CTooltip>
            <span v-for="tag in detailItem.tags" :key="tag" class="chip chip--static">{{ tag }}</span>
          </div>
          <p class="hw-sheet-text">{{ detailItem.text }}</p>
          <div class="hw-sheet-acts">
            <button class="btn btn--sm" type="button" @click="copyDetail">
              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-content_copy" /></svg>
              {{ t('pages.card.copy') }}
            </button>
          </div>
        </div>
      </CSheet>
      <!-- 删除确认：本地 CDialog 承接（全局确认宿主是单例，见上） -->
      <CDialog
        :open="deleteConfirmOpen"
        :title="t('common.delete')"
        :message="t('pages.multi.deleteConfirm', { n: selectedIds.size })"
        @update:open="deleteConfirmOpen = false"
      >
        <button class="btn tone-plain" type="button" @click="deleteConfirmOpen = false">{{ t('common.cancel') }}</button>
        <button class="btn tone-danger" type="button" @click="confirmDelete">{{ t('common.delete') }}</button>
      </CDialog>
    </template>
  </DesktopWindow>
</template>

<style scoped>
/* 内容根：win-body 是横向 flex，这里纵向撑满 */
.hw {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* 标题行 */
.hw-head {
  flex: none;
  padding: var(--sp-3) var(--sp-4) 0;
}
.hw-head h4 {
  font-size: var(--fs-400);
  font-weight: var(--fw-semibold);
}

/* 工具行：搜索占满，筛选/导出图标钮收行尾 */
.hw-tools {
  flex: none;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-4);
}
.hw-search {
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
.hw-search:focus-within {
  box-shadow: 0 0 0 1.5px var(--brand);
}
.hw-search .icon {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--faint);
}
.hw-search input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font: inherit;
  color: var(--ink);
}
.hw-search input::placeholder {
  color: var(--faint);
}
/* 搜索框内清除：有输入才出现，圆形浅灰底给出明确热区 */
.hw-search-clear {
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
.hw-search-clear:hover {
  background: var(--state-hover);
  color: var(--ink-2);
}
.hw-search-clear .icon {
  width: 12px;
  height: 12px;
}
/* 筛选钮的生效提示点 */
.hw-filter-btn {
  position: relative;
}
.hw-filter-dot {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 6px;
  height: 6px;
  border-radius: var(--r-full);
  background: var(--brand-fill);
}
/* 多选钮激活：品牌文字档 */
.hw-multi-btn.is-active {
  color: var(--brand);
}

/* 多选数量条 */
.hw-multi-bar {
  flex: none;
  padding: var(--sp-1) var(--sp-4);
  color: var(--muted);
  font-size: var(--fs-100);
}

/* 多选操作条：固定窗口底部，动作右聚 */
.hw-multi-acts {
  flex: none;
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-4);
  background: var(--surface-2);
}

/* 卡片列表：唯一滚动面 */
.hw-list {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-4) var(--sp-6);
  overflow-y: auto;
  overscroll-behavior: contain;
}
.hw-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  margin: 0;
  padding: var(--sp-6) 0;
  color: var(--faint);
  font-size: var(--fs-200);
}

/* 筛选弹窗正文：面板宽度随窗口收窄，表单通栏自适应 */
.hw-filter-body {
  width: 100%;
}

/* 详情 sheet */
.hw-sheet {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-4) var(--sp-5);
}
.hw-sheet-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-2);
}
/* 来源只留图标，名称走 CTooltip；无来源用通用剪贴板图标压灰（与卡片一致） */
.hw-sheet-src {
  display: inline-flex;
  align-items: center;
}
.hw-sheet-src .icon {
  width: 16px;
  height: 16px;
}
.hw-sheet-src.is-none {
  color: var(--faint);
}
.hw-sheet-text {
  margin: 0;
  font-size: var(--fs-200);
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
.hw-sheet-acts {
  display: flex;
  justify-content: flex-end;
}
</style>
