<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CDialog from './CDialog.vue';
import CFold from './CFold.vue';

/* 通用选择器弹窗：搜索 + 选项列表（平铺或按组折叠），多选/单选。
   本地副本语义——打开时以 selected 播种，确定才 commit，取消/Esc/遮罩一律丢弃；
   搜索按 label（含 sub）过滤，分组模式下空组隐藏、组头粘性置顶。 */
export interface PickerOption {
  key: string;
  label: string;
  /** 次行：包名/安装路径等 */
  sub?: string;
  /** 行首图标完整 href（品牌标/系统图标），缺省不渲染 */
  iconHref?: string;
}
export interface PickerGroup {
  key: string;
  title: string;
  iconHref?: string;
  /** 标题后缀（如 · 本机） */
  suffix?: string;
  options: PickerOption[];
}

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    /** 平铺选项；groups 非空时忽略 */
    options?: ReadonlyArray<PickerOption>;
    /** 分组选项（CFold 折叠面板） */
    groups?: ReadonlyArray<PickerGroup>;
    /** 打开时播种的已选键 */
    selected?: ReadonlyArray<string>;
    /** false = 单选（点行即替换） */
    multiple?: boolean;
    searchable?: boolean;
    /** true = 搜索无精确匹配时出现「创建」行，键随 commit 回传（仅平铺列表） */
    creatable?: boolean;
    /** 确定按钮文案，缺省 common.confirm */
    confirmText?: string;
  }>(),
  { options: () => [], groups: () => [], selected: () => [], multiple: true, searchable: true },
);

const emit = defineEmits<{ commit: [keys: string[]]; 'update:open': [value: boolean] }>();

const { t } = useI18n();

const local = ref<string[]>([]);
const search = ref('');
const foldOpen = ref<Record<string, boolean>>({});
/** 本次会话新建的选项：确定才随 commit 落地，取消/Esc 一律丢弃 */
const created = ref<PickerOption[]>([]);

watch(
  () => props.open,
  (open) => {
    if (open) {
      local.value = [...props.selected];
      search.value = '';
      foldOpen.value = {};
      created.value = [];
    }
  },
);

const kw = computed(() => search.value.trim().toLowerCase());
function match(option: PickerOption): boolean {
  return !kw.value || (option.label + ' ' + (option.sub ?? '')).toLowerCase().includes(kw.value);
}
const filteredGroups = computed(() =>
  props.groups
    .map((group) => ({ ...group, options: group.options.filter(match) }))
    .filter((group) => group.options.length),
);
const allOptions = computed(() => [...created.value, ...props.options]);
const filteredOptions = computed(() => allOptions.value.filter(match));

/* 创建行：搜索非空、去掉前导 # 后与现有选项无精确匹配时出现；
   点击即新建并选入，新选项置顶呈现（创建行随之消失，数据多也立刻可见） */
function norm(text: string): string {
  return text.trim().replace(/^#/, '').toLowerCase();
}
const createText = computed(() => search.value.trim().replace(/^#/, ''));
const canCreate = computed(
  () => props.creatable && !props.groups.length && !!createText.value && !allOptions.value.some((o) => norm(o.label) === createText.value),
);
function createOption(): void {
  const option: PickerOption = { key: createText.value, label: createText.value };
  created.value = [...created.value, option];
  if (props.multiple) local.value = [...local.value, option.key];
  else local.value = [option.key];
  search.value = '';
}

/** 点行：单选替换 / 多选切换 */
function toggle(key: string): void {
  if (!props.multiple) {
    local.value = [key];
    return;
  }
  local.value = local.value.includes(key) ? local.value.filter((v) => v !== key) : [...local.value, key];
}
function confirm(): void {
  emit('commit', [...local.value]);
  close();
}
function close(): void {
  emit('update:open', false);
}
</script>

<template>
  <CDialog :open="open" :title="title" panel-class="picker-dialog" @update:open="close">
    <template #body>
      <div class="picker-sheet">
        <input v-if="searchable" v-model="search" class="input picker-search" type="text" :placeholder="t('common.search')" />
        <div v-if="groups.length" class="picker-scroll">
          <CFold
            v-for="group in filteredGroups"
            :key="group.key"
            :open="foldOpen[group.key] ?? true"
            :title="group.suffix ? `${group.title} · ${group.suffix}` : group.title"
            :icon-href="group.iconHref"
            @update:open="foldOpen[group.key] = $event"
          >
            <button
              v-for="option in group.options"
              :key="option.key"
              class="picker-row picker-row--sub"
              :class="{ 'is-on': local.includes(option.key) }"
              type="button"
              data-ripple
              @click="toggle(option.key)"
            >
              <span v-if="option.iconHref" class="app-ico picker-ico" aria-hidden="true">
                <svg class="icon"><use :href="option.iconHref" /></svg>
              </span>
              <span class="picker-main">
                <b>{{ option.label }}</b>
                <span v-if="option.sub" class="picker-sub">{{ option.sub }}</span>
              </span>
              <svg v-if="local.includes(option.key)" class="icon icon-sm picker-check" aria-hidden="true"><use href="#i-check" /></svg>
            </button>
          </CFold>
        </div>
        <div v-else class="picker-list">
          <button
            v-for="option in filteredOptions"
            :key="option.key"
            class="picker-row"
            :class="{ 'is-on': local.includes(option.key) }"
            type="button"
            data-ripple
            @click="toggle(option.key)"
          >
            <span v-if="option.iconHref" class="app-ico picker-ico picker-ico--sm" aria-hidden="true">
              <svg class="icon"><use :href="option.iconHref" /></svg>
            </span>
            <span class="picker-name">{{ option.label }}</span>
            <svg v-if="local.includes(option.key)" class="icon icon-sm picker-check" aria-hidden="true"><use href="#i-check" /></svg>
          </button>
          <button v-if="canCreate" class="picker-row picker-create" type="button" data-ripple @click="createOption">
            <svg class="icon icon-sm picker-create-ico" aria-hidden="true"><use href="#i-add" /></svg>
            <span class="picker-name">{{ t('common.create', { name: createText }) }}</span>
          </button>
        </div>
        <p v-if="(groups.length ? filteredGroups.length : filteredOptions.length) === 0 && !canCreate" class="picker-empty">{{ t('common.noMatch') }}</p>
      </div>
    </template>
    <button class="btn tone-plain" type="button" @click="close">{{ t('common.cancel') }}</button>
    <button class="btn" type="button" @click="confirm">{{ confirmText ?? t('common.confirm') }}</button>
  </CDialog>
</template>

<style scoped>
/* 内容区占满标题与按钮之间的剩余高度，只有选项列表内部滚动 */
.picker-sheet {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  margin-top: var(--sp-2);
}
.picker-scroll {
  flex: 1;
  min-height: 0;
  padding-right: 2px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
/* 分组头沿用弹窗内行的形态：浅墨底 + 圆角；不做吸顶，避免实色条压住面板 */
.picker-scroll :deep(.c-fold-head) {
  border-radius: var(--r);
  background: color-mix(in srgb, var(--ink) 5%, transparent);
}
.picker-scroll :deep(.c-fold-head:hover) {
  background: color-mix(in srgb, var(--ink) 8%, transparent);
}
/* 折叠组之间留 2px，圆角行不会糊成一条 */
.picker-scroll :deep(.c-fold + .c-fold) {
  margin-top: 2px;
}
.picker-scroll :deep(.c-fold-inner) {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding: var(--sp-1) 0 2px;
}
.picker-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
  padding-right: 2px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
/* 选项行：图标 + 名称(/次行)，选中 brand-soft，hover 反馈，水波纹由插件处理 */
.picker-row {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  min-height: 32px;
  padding: 0 var(--sp-2);
  border: none;
  border-radius: var(--r);
  background: transparent;
  text-align: left;
  font-size: var(--fs-200);
  color: var(--ink);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.picker-row:hover {
  background: var(--state-hover);
}
.picker-row.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
.picker-row--sub {
  padding: var(--sp-2);
}
.picker-ico {
  width: 32px;
  height: 32px;
  flex: none;
}
.picker-ico--sm {
  width: 24px;
  height: 24px;
}
.picker-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: var(--lh-snug);
}
.picker-main b {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.picker-sub {
  font-family: var(--font-mono);
  font-size: var(--fs-100);
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.picker-row.is-on .picker-main b,
.picker-row.is-on .picker-sub {
  color: var(--brand-soft-ink);
}
.picker-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.picker-check {
  color: var(--brand-soft-ink);
  flex: none;
}
.picker-search {
  margin-bottom: var(--sp-2);
}
.picker-empty {
  margin: 0;
  padding: var(--sp-3);
  text-align: center;
  font-size: var(--fs-200);
  color: var(--faint);
}
/* 创建行：文字档品牌色提示可执行动作 */
.picker-create {
  color: var(--brand);
}
.picker-create-ico {
  flex: none;
}
</style>
