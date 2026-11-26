<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CDateRangePicker from '../../components/cs/CDateRangePicker.vue';
import CPickerDialog, { type PickerGroup, type PickerOption } from '../../components/cs/CPickerDialog.vue';
import type { HistoryFilters } from './historyFilters';
import { HISTORY_ITEMS, TAG_OPTIONS } from './historyData';
import { SOURCE_GROUPS } from './sourceData';
import { FOUND_DEVICES, PAIRED_DEVICES, osIcon, type PlatformOs } from './devicesData';

/* 历史高级筛选表单：日期 / 同步状态 / 设备 / 标签 / 来源五维条件。
   桌面筛选弹窗与小屏搜索页共用；选择器 Teleport 到 .window——
   嵌套浮层必须排在宿主弹窗之后，留在表单内部会被宿主面板裁切/压层。 */
const props = defineProps<{
  modelValue: HistoryFilters;
  /** 页面的共享标签字典（表单内新建的标签回传页面登记） */
  customTags: ReadonlyArray<string>;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: HistoryFilters];
  'create-tags': [keys: string[]];
}>();

const { t } = useI18n();

function patch(part: Partial<HistoryFilters>): void {
  emit('update:modelValue', { ...props.modelValue, ...part });
}

function toggle(list: 'devices' | 'tags' | 'sources', key: string): void {
  const cur = props.modelValue[list];
  patch({ [list]: cur.includes(key) ? cur.filter((v) => v !== key) : [...cur, key] });
}

/* ---------- 标签 / 设备候选项 ---------- */

/** 标签键→文案：自定义标签无 i18n，返回原名 */
function tagLabel(key: string): string {
  return props.customTags.includes(key) ? key : t(`sidebar.tags.${key}`);
}

/** 自定义标签置前，数据多时新建的标签也能直接看到 */
const tagOptions = computed<ReadonlyArray<string>>(() => [...props.customTags, ...TAG_OPTIONS]);

/** 设备全集：历史 + 已配对（不含本机）+ 发现中 + 本机 */
const deviceOptions: ReadonlyArray<string> = [
  ...new Set([
    ...HISTORY_ITEMS.map((item) => item.deviceKey),
    ...PAIRED_DEVICES.filter((device) => !device.current).map((device) => device.key),
    ...FOUND_DEVICES.map((device) => device.key),
    'd3',
  ]),
];
const deviceOsMap = new Map(PAIRED_DEVICES.map((device) => [device.key, device.os]));
function deviceOs(key: string): PlatformOs {
  return deviceOsMap.get(key) ?? 'windows';
}

/* 标签/设备选择器：确定时把弹窗新选中的键置前（直接点选不动位置） */
const promotedTags = ref(new Set<string>());
const promotedDevices = ref(new Set<string>());
function orderedHead(all: ReadonlyArray<string>, promoted: Set<string>): string[] {
  return [...all.filter((key) => promoted.has(key)), ...all.filter((key) => !promoted.has(key))];
}
const deviceDisplay = computed(() => orderedHead(deviceOptions, promotedDevices.value).slice(0, 5));
/* chips 候选全集与选择器一致（自定义标签置前），否则创建的标签在内联行里不可见 */
const tagDisplay = computed(() => orderedHead(tagOptions.value, promotedTags.value).slice(0, 10));

const tagPickerOpen = ref(false);
const devPickerOpen = ref(false);
const tagPickerOptions = computed<PickerOption[]>(() =>
  tagOptions.value.map((key) => ({ key, label: `#${tagLabel(key)}` })),
);
const devPickerOptions = computed<PickerOption[]>(() =>
  deviceOptions.map((key) => ({ key, label: t(`sidebar.device.${key}`), iconHref: osIcon(deviceOs(key)) })),
);

function commitPromoted(list: 'devices' | 'tags', keys: string[]): void {
  const base = props.modelValue[list];
  const promoted = list === 'tags' ? promotedTags.value : promotedDevices.value;
  const next = new Set(promoted);
  for (const key of keys) {
    if (!base.includes(key)) next.add(key);
  }
  for (const key of promoted) {
    if (!keys.includes(key)) next.delete(key);
  }
  if (list === 'tags') promotedTags.value = next;
  else promotedDevices.value = next;
  patch({ [list]: [...keys] });
}

function commitTagPicker(keys: string[]): void {
  const unknown = keys.filter((key) => !TAG_OPTIONS.includes(key) && !props.customTags.includes(key));
  if (unknown.length) emit('create-tags', unknown);
  commitPromoted('tags', keys);
}

function commitDevPicker(keys: string[]): void {
  commitPromoted('devices', keys);
}

/* ---------- 来源选择器（按设备分组折叠面板） ---------- */

const srcPickerOpen = ref(false);
const sourceGroups = computed<PickerGroup[]>(() =>
  SOURCE_GROUPS.map((group) => ({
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
const sourceNameMap = new Map<string, string>();
for (const group of SOURCE_GROUPS) {
  for (const app of group.apps) {
    if (!sourceNameMap.has(app.source)) sourceNameMap.set(app.source, app.name);
  }
}
function sourceName(key: string): string {
  return sourceNameMap.get(key) ?? key;
}

/** 已选来源条目：复合键解析回设备与来源；同来源多设备时 chip 追加设备名区分 */
const selectedSourceEntries = computed(() =>
  props.modelValue.sources.map((id) => {
    const sep = id.indexOf(':');
    return { id, deviceKey: id.slice(0, sep), source: id.slice(sep + 1) };
  }),
);
const duplicatedSources = computed(() => {
  const count = new Map<string, number>();
  for (const entry of selectedSourceEntries.value) count.set(entry.source, (count.get(entry.source) ?? 0) + 1);
  return new Set([...count.entries()].filter(([, n]) => n > 1).map(([source]) => source));
});
function commitSources(keys: string[]): void {
  patch({ sources: [...keys] });
}
function removeSource(id: string): void {
  patch({ sources: props.modelValue.sources.filter((value) => value !== id) });
}

/* 选择器挂到所属窗口（单窗原型；多窗场景下需由调用方显式指定） */
const rootEl = ref<HTMLElement | null>(null);
const pickerHost = ref<Element | null>(null);
onMounted(() => {
  pickerHost.value = rootEl.value?.closest('.window') ?? document.body;
});
</script>

<template>
  <div ref="rootEl" class="c-hf">
    <div class="c-hf-row">
      <label>{{ t('pages.f.date') }}</label>
      <CDateRangePicker :model-value="modelValue.dateRange" @update:model-value="patch({ dateRange: $event })" />
    </div>

    <div class="c-hf-row">
      <label>{{ t('pages.f.sync') }}</label>
      <div class="c-hf-chips" role="group">
        <button
          v-for="opt in ['all', 'synced', 'unsynced']"
          :key="opt"
          class="chip"
          :class="{ 'is-on': modelValue.sync === opt }"
          type="button"
          @click="patch({ sync: opt as 'all' | 'synced' | 'unsynced' })"
        >
          {{ t(`pages.f.sync_${opt}`) }}
        </button>
      </div>
    </div>

    <div class="c-hf-row">
      <label>{{ t('pages.f.devices') }}</label>
      <div class="c-hf-chips" role="group">
        <button
          v-for="key in deviceDisplay"
          :key="key"
          class="chip"
          :class="{ 'is-on': modelValue.devices.includes(key) }"
          type="button"
          @click="toggle('devices', key)"
        >
          {{ t(`sidebar.device.${key}`) }}
        </button>
        <button v-if="deviceDisplay.length < deviceOptions.length" class="chip" type="button" @click="devPickerOpen = true">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
          {{ t('pages.f.more') }}
        </button>
      </div>
    </div>

    <div class="c-hf-row">
      <label>{{ t('pages.f.tags') }}</label>
      <div class="c-hf-chips" role="group">
        <button
          v-for="key in tagDisplay"
          :key="key"
          class="chip"
          :class="{ 'is-on': modelValue.tags.includes(key) }"
          type="button"
          @click="toggle('tags', key)"
        >
          #{{ tagLabel(key) }}
        </button>
        <button v-if="tagDisplay.length < tagOptions.length" class="chip" type="button" @click="tagPickerOpen = true">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
          {{ t('pages.f.more') }}
        </button>
      </div>
    </div>

    <div class="c-hf-row">
      <label>{{ t('pages.f.sources') }}</label>
      <div class="c-hf-chips c-hf-sources" role="group">
        <button class="chip" type="button" @click="srcPickerOpen = true">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
          {{ t('pages.f.pick_source') }}
        </button>
        <!-- 已选来源：icon + 名称（同来源多设备时追加设备名），x 移除 -->
        <span
          v-for="entry in selectedSourceEntries"
          :key="entry.id"
          class="c-hf-source-chip"
          :title="`${sourceName(entry.source)} · ${t(`sidebar.device.${entry.deviceKey}`)}`"
        >
          <svg class="icon icon-sm" aria-hidden="true"><use :href="`#b-${entry.source}`" /></svg>
          {{ sourceName(entry.source) }}<template v-if="duplicatedSources.has(entry.source)"> · {{ t(`sidebar.device.${entry.deviceKey}`) }}</template>
          <button class="c-hf-source-x" type="button" :aria-label="t('common.remove')" @click="removeSource(entry.id)">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
          </button>
        </span>
      </div>
    </div>

    <Teleport v-if="pickerHost" :to="pickerHost">
      <!-- 来源选择器：按设备分组折叠面板（本机置首） -->
      <CPickerDialog
        :open="srcPickerOpen"
        :title="t('pages.f.pick_source')"
        :groups="sourceGroups"
        :selected="modelValue.sources"
        :confirm-text="t('pages.f.apply')"
        @commit="commitSources"
        @update:open="srcPickerOpen = false"
      />

      <!-- 标签选择器：平铺多选，支持搜索创建；确定时弹窗新选中的键内联置前 -->
      <CPickerDialog
        :open="tagPickerOpen"
        :title="t('pages.f.pick_tags')"
        :options="tagPickerOptions"
        :selected="modelValue.tags"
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
        :selected="modelValue.devices"
        :confirm-text="t('pages.f.apply')"
        @commit="commitDevPicker"
        @update:open="devPickerOpen = false"
      />
    </Teleport>
  </div>
</template>

<style scoped>
/* 五维条件：一节一项，标签在上、控件在下；宽度由宿主决定（桌面弹窗 380 / 小屏整栏） */
.c-hf {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.c-hf-row {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}
.c-hf-row > label {
  font-size: var(--fs-100);
  font-weight: var(--fw-medium);
  color: var(--muted);
}
/* 多选 chip 组：可换行 */
.c-hf-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1);
}
.c-hf-sources {
  align-items: center;
}
/* 已选来源 chip：品牌淡底 + 尾部 x 移除 */
.c-hf-source-chip {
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
.c-hf-source-x {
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
.c-hf-source-x:hover {
  background: color-mix(in srgb, var(--ink) 14%, transparent);
}
</style>
