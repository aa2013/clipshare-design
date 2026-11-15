<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import COverlay from '../../components/cs/COverlay.vue';
import CPickerDialog, { type PickerGroup } from '../../components/cs/CPickerDialog.vue';
import CSeg from '../../components/cs/CSeg.vue';
import CSwitch from '../../components/cs/CSwitch.vue';
import CDateRangePicker from '../../components/cs/CDateRangePicker.vue';
import { emptyRange, type DateRangeValue } from '../../composables/dateRange';
import { useConfirmDialog } from '../../composables/useConfirmDialog';
import { useToast } from '../../composables/useToast';
import { PAIRED_DEVICES, osIcon } from './devicesData';
import { HISTORY_ITEMS, TAG_OPTIONS, type HistoryKind } from './historyData';
import { SOURCE_GROUPS } from './sourceData';

/* 数据清理弹窗（design.md §5 定案）：设置 → 隐私与安全 → 数据清理，独立弹窗叠在设置之上。
   布局对齐设置弹窗：左侧分类导航（手动清理 / 设备记录清理 / 自动清理）+ 右侧内容区。
   手动清理过滤器任一维度不选 = 不限，计数真实对 HISTORY_ITEMS，确认后 emit clean 由父级移除历史卡片。
   日期双模式互斥：范围（Web 契约两端齐全才生效）/ 保留最近 N 天（清理 N 天前）。 */

const props = withDefaults(defineProps<{ open: boolean; removedIds?: ReadonlyArray<number> }>(), {
  removedIds: () => [],
});
const emit = defineEmits<{ clean: [ids: number[]]; 'update:open': [value: boolean] }>();

const { t } = useI18n();
const { ask } = useConfirmDialog();
const { toast } = useToast();

/* 分类导航（设置弹窗同构）：三块内容独立成页；切分类复位内容区滚动 */
type CleanCat = 'manual' | 'records' | 'auto';
const CLEAN_CATS: ReadonlyArray<{ key: CleanCat; icon: string; labelKey: string }> = [
  { key: 'manual', icon: 'i-filter_alt', labelKey: 'pages.clean.manual' },
  { key: 'records', icon: 'i-devices', labelKey: 'pages.clean.records' },
  { key: 'auto', icon: 'i-timer', labelKey: 'pages.clean.auto' },
];
const activeCat = ref<CleanCat>('manual');
const contentEl = ref<HTMLElement | null>(null);
watch(activeCat, () => {
  if (contentEl.value) contentEl.value.scrollTop = 0;
});

/* ---------- 过滤器草稿：打开保留上次状态（对应真实端「保存过滤器配置可复用」） ---------- */

const draftTags = ref<string[]>([]);
const draftDevices = ref<string[]>([]);
const draftSources = ref<string[]>([]);
const draftKinds = ref<HistoryKind[]>([]);
const dateMode = ref(0);
const dateRange = ref<DateRangeValue>(emptyRange());
const saveDays = ref('7');
const saveTop = ref(true);
const removeFiles = ref(false);

/** 通用多选 toggle；ref 数组传 .value 进来直接变异 */
function toggle<T>(list: T[], key: T): void {
  const idx = list.indexOf(key);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(key);
}
function toggleKind(kind: HistoryKind): void {
  toggle(draftKinds.value, kind);
}

/** 行内标签 chips：已选的置前，最多 6 个，其余经「更多」选择器 */
const tagHead = computed<string[]>(() => {
  const picked = draftTags.value.filter((key) => TAG_OPTIONS.includes(key));
  const rest = TAG_OPTIONS.filter((key) => !picked.includes(key));
  return [...picked, ...rest].slice(0, 6);
});
/** 远端设备全集（本机不在清理设备之列） */
const DEVICE_DEFS = PAIRED_DEVICES.filter((device) => !device.current);
const KINDS: ReadonlyArray<HistoryKind> = ['text', 'image', 'file', 'sms'];
const WEEKDAYS: ReadonlyArray<number> = [1, 2, 3, 4, 5, 6, 7];

const dateModeOpts = computed(() => [t('pages.f.date'), t('pages.clean.dateDays')]);
const freqOpts = computed(() => [t('pages.clean.freqDay'), t('pages.clean.freqWeek'), t('pages.clean.freqCron')]);

/* ---------- 来源：复合键 deviceKey:source，已选 chip 展示（同源多设备追加设备名） ---------- */

const SOURCE_NAME = new Map<string, string>(
  SOURCE_GROUPS.flatMap((group) => group.apps.map((app) => [app.source, app.name] as const)),
);
function sourceName(key: string): string {
  return SOURCE_NAME.get(key) ?? key;
}
const sourceEntries = computed(() =>
  draftSources.value.map((id) => {
    const sep = id.indexOf(':');
    return { id, deviceKey: id.slice(0, sep), source: id.slice(sep + 1) };
  }),
);
const dupSources = computed(() => {
  const count = new Map<string, number>();
  for (const entry of sourceEntries.value) count.set(entry.source, (count.get(entry.source) ?? 0) + 1);
  return new Set([...count.entries()].filter(([, n]) => n > 1).map(([source]) => source));
});

/* ---------- 计数：按当前条件真实匹配 HISTORY_ITEMS（排除已移除条目） ---------- */

const daysNum = computed(() => Math.max(0, Math.floor(Number(saveDays.value) || 0)));

/** days 模式上界 = 今天 - N 天（清理 N 天前的数据）；范围模式取两端（未设 = 不限） */
const dateLimit = computed<{ start: string; end: string }>(() => {
  if (dateMode.value === 0) return { start: dateRange.value.start, end: dateRange.value.end };
  const d = new Date();
  d.setDate(d.getDate() - daysNum.value);
  const p = (n: number): string => String(n).padStart(2, '0');
  return { start: '', end: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` };
});

const matched = computed<number[]>(() => {
  const removed = new Set(props.removedIds);
  const { start, end } = dateLimit.value;
  const ids: number[] = [];
  for (const item of HISTORY_ITEMS) {
    if (removed.has(item.id)) continue;
    if (saveTop.value && item.pinned) continue;
    if (draftTags.value.length && !item.tags.some((key) => draftTags.value.includes(key))) continue;
    if (draftDevices.value.length && !draftDevices.value.includes(item.deviceKey)) continue;
    if (draftSources.value.length && !draftSources.value.includes(`${item.deviceKey}:${item.source}`)) continue;
    if (draftKinds.value.length && !draftKinds.value.includes(item.kind)) continue;
    if (start && item.date < start) continue;
    if (end && item.date > end) continue;
    ids.push(item.id);
  }
  return ids;
});

/* ---------- 动作：清理走计数 → 确认 → 父级移除；危险动作未选设备先提示 ---------- */

async function runClean(): Promise<void> {
  const ids = matched.value;
  if (!ids.length) {
    toast(t('pages.clean.noData'), 'warn');
    return;
  }
  const ok = await ask({
    title: t('pages.clean.cleanData'),
    message: t('pages.clean.confirm', { n: ids.length }),
    danger: true,
    confirmText: t('pages.clean.cleanData'),
  });
  if (!ok) return;
  emit('clean', ids);
  toast(t('pages.clean.cleaned', { n: ids.length }), 'ok');
}

async function cleanRecords(kind: 'sync' | 'op'): Promise<void> {
  if (!draftDevices.value.length) {
    toast(t('pages.clean.pickDevicesFirst'), 'warn');
    return;
  }
  const ok = await ask({
    title: kind === 'sync' ? t('pages.clean.syncRecords') : t('pages.clean.opRecords'),
    message: kind === 'sync' ? t('pages.clean.syncRecordsDesc') : t('pages.clean.opRecordsDesc'),
    danger: true,
    confirmText: t('pages.clean.cleanBtn'),
  });
  if (!ok) return;
  toast(t('pages.clean.recordsCleaned'), 'ok');
}

function saveFilter(): void {
  toast(t('pages.clean.saved'), 'ok');
}

/* ---------- 自动清理：每天 / 每周 / Cron，下次执行时间实时计算 ---------- */

const autoOn = ref(false);
const freq = ref(0);
const execTime = ref('03:00');
const weekDay = ref(1);
const cronExpr = ref('0 3 * * 1');

const TIME_RE = /^\d{1,2}:\d{2}$/;
function nextFromTime(time: string, from: Date): Date | null {
  if (!TIME_RE.test(time)) return null;
  const [h, m] = time.split(':').map(Number);
  const d = new Date(from);
  d.setHours(h, m, 0, 0);
  if (d <= from) d.setDate(d.getDate() + 1);
  return d;
}
/** 周几（1=周一…7=周日）+ 时刻的下一次触发 */
function nextFromWeek(time: string, weekDay: number, from: Date): Date | null {
  if (!TIME_RE.test(time)) return null;
  const [h, m] = time.split(':').map(Number);
  const d = new Date(from);
  d.setHours(h, m, 0, 0);
  const delta = ((weekDay % 7) - d.getDay() + 7) % 7;
  d.setDate(d.getDate() + (delta === 0 && d <= from ? 7 : delta));
  return d;
}

/** Unix cron 单字段展开（支持 * , - / 与数字）；非法返回 null */
function fieldSet(spec: string, min: number, max: number): number[] | null {
  const out = new Set<number>();
  for (const part of spec.split(',')) {
    let body = part;
    let step = 1;
    const slash = part.indexOf('/');
    if (slash >= 0) {
      body = part.slice(0, slash);
      step = Number(part.slice(slash + 1));
      if (!Number.isInteger(step) || step <= 0) return null;
    }
    let lo: number;
    let hi: number;
    if (body === '*') {
      lo = min;
      hi = max;
    } else if (body.includes('-')) {
      const dash = body.indexOf('-');
      lo = Number(body.slice(0, dash));
      hi = Number(body.slice(dash + 1));
    } else {
      lo = Number(body);
      hi = lo;
    }
    if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) return null;
    for (let v = lo; v <= hi; v += step) out.add(v);
  }
  return [...out].sort((a, b) => a - b);
}

/** Unix 5 段 cron 的下次触发时间（dom/dow 同时受限取 OR）；非法或 4 年内无匹配返回 null */
function nextCron(expr: string, from: Date): Date | null {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return null;
  const minutes = fieldSet(parts[0]!, 0, 59);
  const hours = fieldSet(parts[1]!, 0, 23);
  const doms = fieldSet(parts[2]!, 1, 31);
  const months = fieldSet(parts[3]!, 1, 12);
  const dows = fieldSet(parts[4]!, 0, 7)?.map((v) => v % 7);
  if (!minutes || !hours || !doms || !months || !dows) return null;
  const domAny = parts[2] === '*';
  const dowAny = parts[4] === '*';
  const start = new Date(from);
  start.setSeconds(0, 0);
  for (let off = 0; off < 366 * 4; off++) {
    const day = new Date(start);
    day.setDate(start.getDate() + off);
    if (!months.includes(day.getMonth() + 1)) continue;
    const domOk = doms.includes(day.getDate());
    const dowOk = dows.includes(day.getDay());
    const dayOk = domAny && dowAny ? true : domAny ? dowOk : dowAny ? domOk : domOk || dowOk;
    if (!dayOk) continue;
    for (const h of hours) {
      for (const m of minutes) {
        const time = new Date(day);
        time.setHours(h, m, 0, 0);
        if (time > start) return time;
      }
    }
  }
  return null;
}

const cronNext = computed<Date | null>(() => nextCron(cronExpr.value, new Date()));
const cronError = computed(() => !cronNext.value);

const nextExec = computed<Date | null>(() => {
  const now = new Date();
  if (freq.value === 2) return cronNext.value;
  if (freq.value === 1) return nextFromWeek(execTime.value, weekDay.value, now);
  return nextFromTime(execTime.value, now);
});

function fmtTime(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function saveAuto(): void {
  if (freq.value === 2 && cronError.value) {
    toast(t('pages.clean.cronError'), 'warn');
    return;
  }
  toast(t('pages.clean.autoSaved'), 'ok');
}

/* ---------- 选择器弹窗（与面板平级，DOM 序叠在数据清理弹窗之上） ---------- */

const tagOpen = ref(false);
const devOpen = ref(false);
const srcOpen = ref(false);
const tagOptions = computed(() => TAG_OPTIONS.map((key) => ({ key, label: `#${t(`sidebar.tags.${key}`)}` })));
const deviceOptions = computed(() =>
  DEVICE_DEFS.map((device) => ({ key: device.key, label: t(`sidebar.device.${device.key}`), iconHref: osIcon(device.os) })),
);
const srcGroups = computed<PickerGroup[]>(() =>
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
function commitTags(keys: string[]): void {
  draftTags.value = [...keys];
}
function commitDevs(keys: string[]): void {
  draftDevices.value = [...keys];
}
function commitSrcs(keys: string[]): void {
  draftSources.value = [...keys];
}
</script>

<template>
  <COverlay :open="open" variant="dialog" @update:open="emit('update:open', false)">
    <div class="dialog dialog--clean" role="dialog" aria-modal="true" :aria-label="t('pages.clean.title')">
      <div class="pg-clean-head">
        <div class="pg-clean-headtext">
          <h3>{{ t('pages.clean.title') }}</h3>
          <p class="muted">{{ t('pages.clean.desc') }}</p>
        </div>
        <button
          class="pg-clean-close"
          type="button"
          :title="t('common.close')"
          :aria-label="t('common.close')"
          @click="emit('update:open', false)"
        >
          <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
        </button>
      </div>

      <div class="pg-clean-layout">
        <nav class="pg-clean-nav">
          <button
            v-for="cat in CLEAN_CATS"
            :key="cat.key"
            class="pg-clean-navitem"
            :class="{ 'is-on': activeCat === cat.key }"
            type="button"
            @click="activeCat = cat.key"
          >
            <svg class="icon" aria-hidden="true"><use :href="`#${cat.icon}`" /></svg>
            <span>{{ t(cat.labelKey) }}</span>
          </button>
        </nav>

        <div ref="contentEl" class="pg-clean-content">
          <span class="pg-clean-label muted">{{ t(`pages.clean.${activeCat}`) }}</span>

          <!-- 手动清理：过滤器 -->
          <div v-if="activeCat === 'manual'" class="pg-clean-card">
            <p class="pg-clean-tip muted">{{ t('pages.clean.filterTip') }}</p>
            <div class="pg-clean-row">
              <span class="pg-clean-rowlabel muted">{{ t('pages.f.tags') }}</span>
              <div class="pg-clean-chips" role="group">
                <button
                  v-for="key in tagHead"
                  :key="key"
                  class="chip"
                  :class="{ 'is-on': draftTags.includes(key) }"
                  type="button"
                  @click="toggle(draftTags, key)"
                >
                  #{{ t(`sidebar.tags.${key}`) }}
                </button>
                <button class="chip" type="button" @click="tagOpen = true">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
                  {{ t('pages.f.more') }}
                </button>
              </div>
            </div>
            <div class="pg-clean-row">
              <span class="pg-clean-rowlabel muted">{{ t('pages.f.devices') }}</span>
              <div class="pg-clean-chips" role="group">
                <button
                  v-for="d in DEVICE_DEFS"
                  :key="d.key"
                  class="chip"
                  :class="{ 'is-on': draftDevices.includes(d.key) }"
                  type="button"
                  @click="toggle(draftDevices, d.key)"
                >
                  {{ t(`sidebar.device.${d.key}`) }}
                </button>
              </div>
            </div>
            <div class="pg-clean-row">
              <span class="pg-clean-rowlabel muted">{{ t('pages.f.sources') }}</span>
              <div class="pg-clean-chips" role="group">
                <button class="chip" type="button" @click="srcOpen = true">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
                  {{ t('pages.f.pick_source') }}
                </button>
                <span
                  v-for="entry in sourceEntries"
                  :key="entry.id"
                  class="pg-clean-srcchip"
                  :title="`${sourceName(entry.source)} · ${t(`sidebar.device.${entry.deviceKey}`)}`"
                >
                  <svg class="icon icon-sm" aria-hidden="true"><use :href="`#b-${entry.source}`" /></svg>
                  {{ sourceName(entry.source) }}<template v-if="dupSources.has(entry.source)"> · {{ t(`sidebar.device.${entry.deviceKey}`) }}</template>
                  <button class="pg-clean-srcx" type="button" :aria-label="t('common.remove')" @click="toggle(draftSources, entry.id)">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
                  </button>
                </span>
              </div>
            </div>
            <div class="pg-clean-row">
              <span class="pg-clean-rowlabel muted">{{ t('pages.f.date') }}</span>
              <div class="pg-clean-datecol">
                <CSeg v-model="dateMode" :options="dateModeOpts" />
                <CDateRangePicker v-if="dateMode === 0" v-model="dateRange" />
                <div v-else class="pg-clean-days">
                  <input v-model="saveDays" class="input pg-clean-daysinput" type="number" min="0" :aria-label="t('pages.clean.dateDays')" />
                  <span class="muted">{{ t('pages.clean.day') }}</span>
                  <span class="muted pg-clean-dayshint">{{ t('pages.clean.daysHint', { n: daysNum }) }}</span>
                </div>
              </div>
            </div>
            <div class="pg-clean-row">
              <span class="pg-clean-rowlabel muted">{{ t('pages.clean.kind') }}</span>
              <div class="pg-clean-chips" role="group">
                <button
                  v-for="kind in KINDS"
                  :key="kind"
                  class="chip"
                  :class="{ 'is-on': draftKinds.includes(kind) }"
                  type="button"
                  @click="toggleKind(kind)"
                >
                  {{ t(`pages.clean.kind_${kind}`) }}
                </button>
              </div>
            </div>
            <div class="pg-clean-optrow">
              <span class="pg-clean-main">
                <b>{{ t('pages.clean.saveTop') }}</b>
                <span class="muted">{{ t('pages.clean.saveTopDesc') }}</span>
              </span>
              <CSwitch v-model="saveTop" />
            </div>
            <div class="pg-clean-optrow">
              <span class="pg-clean-main">
                <b>{{ t('pages.clean.removeFiles') }}</b>
                <span class="muted">{{ t('pages.clean.removeFilesDesc') }}</span>
              </span>
              <CSwitch v-model="removeFiles" />
            </div>
            <div class="pg-clean-actions">
              <button class="btn tone-plain" type="button" @click="saveFilter">{{ t('pages.clean.saveFilter') }}</button>
              <button class="btn tone-danger" type="button" @click="runClean">{{ t('pages.clean.cleanData') }}</button>
            </div>
          </div>

          <!-- 设备记录清理：危险动作（针对过滤器选中的设备） -->
          <div v-else-if="activeCat === 'records'" class="pg-clean-card">
            <div class="pg-clean-optrow">
              <span class="pg-clean-main">
                <b>{{ t('pages.clean.syncRecords') }}</b>
                <span class="muted">{{ t('pages.clean.syncRecordsDesc') }}</span>
              </span>
              <button class="btn btn--sm tone-danger" type="button" @click="cleanRecords('sync')">{{ t('pages.clean.cleanBtn') }}</button>
            </div>
            <div class="pg-clean-optrow">
              <span class="pg-clean-main">
                <b>{{ t('pages.clean.opRecords') }}</b>
                <span class="muted">{{ t('pages.clean.opRecordsDesc') }}</span>
              </span>
              <button class="btn btn--sm tone-danger" type="button" @click="cleanRecords('op')">{{ t('pages.clean.cleanBtn') }}</button>
            </div>
            <p class="pg-clean-cascade muted">{{ t('pages.clean.cascade') }}</p>
          </div>

          <!-- 自动清理：定时批量清理 -->
          <div v-else class="pg-clean-card">
            <div class="pg-clean-optrow">
              <span class="pg-clean-main">
                <b>{{ t('pages.clean.autoOn') }}</b>
                <span class="muted">{{ t('pages.clean.autoDesc') }}</span>
              </span>
              <CSwitch v-model="autoOn" />
            </div>
            <template v-if="autoOn">
              <div class="pg-clean-row">
                <span class="pg-clean-rowlabel muted">{{ t('pages.clean.freq') }}</span>
                <CSeg v-model="freq" :options="freqOpts" />
              </div>
              <div v-if="freq === 1" class="pg-clean-row">
                <span class="pg-clean-rowlabel muted">{{ t('pages.clean.weekday') }}</span>
                <div class="pg-clean-chips" role="group">
                  <button
                    v-for="d in WEEKDAYS"
                    :key="d"
                    class="chip"
                    :class="{ 'is-on': weekDay === d }"
                    type="button"
                    @click="weekDay = d"
                  >
                    {{ t(`pages.clean.week.${d}`) }}
                  </button>
                </div>
              </div>
              <div v-if="freq !== 2" class="pg-clean-row">
                <span class="pg-clean-rowlabel muted">{{ t('pages.clean.execTime') }}</span>
                <input v-model="execTime" class="input pg-clean-timeinput" type="time" :aria-label="t('pages.clean.execTime')" />
              </div>
              <div v-else class="pg-clean-row">
                <span class="pg-clean-rowlabel muted">{{ t('pages.clean.cron') }}</span>
                <div class="pg-clean-croncol">
                  <input v-model="cronExpr" class="input input--mono" type="text" :placeholder="t('pages.clean.cronPh')" :aria-label="t('pages.clean.cron')" />
                  <p v-if="cronError" class="pg-clean-cronerr">{{ t('pages.clean.cronError') }}</p>
                </div>
              </div>
              <p v-if="nextExec" class="pg-clean-next muted">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-schedule" /></svg>
                {{ t('pages.clean.nextExec', { time: fmtTime(nextExec) }) }}
              </p>
              <div class="pg-clean-actions pg-clean-actions--end">
                <button class="btn" type="button" @click="saveAuto">{{ t('pages.clean.saveAuto') }}</button>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>
  </COverlay>

  <CPickerDialog
    :open="tagOpen"
    :title="t('pages.f.pick_tags')"
    :options="tagOptions"
    :selected="draftTags"
    @commit="commitTags"
    @update:open="tagOpen = false"
  />
  <CPickerDialog
    :open="devOpen"
    :title="t('pages.f.pick_devices')"
    :options="deviceOptions"
    :selected="draftDevices"
    @commit="commitDevs"
    @update:open="devOpen = false"
  />
  <CPickerDialog
    :open="srcOpen"
    :title="t('pages.f.pick_source')"
    :groups="srcGroups"
    :selected="draftSources"
    @commit="commitSrcs"
    @update:open="srcOpen = false"
  />
</template>

<style scoped>
/* 面板 720×520：导航+内容布局下 880 偏空；高度对齐设置弹窗家族 */
.dialog--clean {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  width: min(720px, calc(100% - var(--sp-6) * 2));
  height: min(520px, calc(100% - var(--sp-6) * 2));
}

/* 头部：标题 + 右上角关闭（设置弹窗同构） */
.pg-clean-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
}
.pg-clean-headtext h3 {
  margin-bottom: 0;
}
.pg-clean-headtext p {
  margin-top: 2px;
  font-size: var(--fs-200);
}
.pg-clean-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: none;
  border: none;
  border-radius: var(--r);
  background: transparent;
  color: var(--ink-2);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-clean-close:hover {
  background: var(--state-hover);
}

/* 左导航 + 右内容（设置弹窗同构）：导航固定，内容区独立滚动 */
.pg-clean-layout {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: var(--sp-4);
}
.pg-clean-nav {
  flex: none;
  width: 200px;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  user-select: none;
}
.pg-clean-navitem {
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
.pg-clean-navitem:hover {
  background: var(--state-hover);
}
/* 弹窗面板非玻璃实底：分类选中用实色 brand-soft（同设置弹窗取值） */
.pg-clean-navitem.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
.pg-clean-navitem .icon {
  flex: none;
}
.pg-clean-content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
}
.pg-clean-label {
  flex: none;
  padding: 0 var(--sp-2);
  font-size: var(--fs-100);
}
.pg-clean-card {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  border-radius: var(--r-lg);
  background: var(--surface);
  padding: var(--sp-3);
}

/* 维度行：左侧定宽标签 + 右侧值；chips 可换行 */
.pg-clean-row {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-3);
}
.pg-clean-rowlabel {
  flex: none;
  width: 80px;
  padding-top: 7px;
  font-size: var(--fs-100);
}
.pg-clean-chips {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1);
}

/* 已选来源 chip：icon + 名称（同源多设备追加设备名）+ x 移除（历史筛选同款） */
.pg-clean-srcchip {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--r-full);
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
  font-size: var(--fs-200);
}
.pg-clean-srcx {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: var(--r-full);
  background: transparent;
  color: inherit;
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-clean-srcx:hover {
  background: color-mix(in srgb, var(--ink) 14%, transparent);
}

/* 日期双模式：分段切换 + 范围选择器 / N 天数字输入 */
.pg-clean-datecol {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-2);
}
.pg-clean-days {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
}
.pg-clean-daysinput {
  width: 72px;
}
.pg-clean-dayshint {
  font-size: var(--fs-100);
}

/* 标题+描述+右侧动作的行（选项开关 / 危险动作）；按钮禁收缩，避免被长描述挤成竖排 */
.pg-clean-optrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: 0 var(--sp-1);
}
.pg-clean-optrow .btn {
  flex: none;
}
.pg-clean-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.pg-clean-main b {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
}
.pg-clean-main .muted {
  font-size: var(--fs-100);
}

/* 卡底动作行：保存居左、数据清理居右 */
.pg-clean-actions {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-2);
  padding: var(--sp-1) var(--sp-1) 0;
}
.pg-clean-actions--end {
  justify-content: flex-end;
}

/* 自动清理附加行 */
.pg-clean-next {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  padding: 0 var(--sp-1);
  font-size: var(--fs-100);
}
.pg-clean-cascade {
  padding: 0 var(--sp-1);
  font-size: var(--fs-100);
}
.pg-clean-timeinput {
  width: 116px;
}
.pg-clean-croncol {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}
.pg-clean-cronerr {
  color: var(--danger);
  font-size: var(--fs-100);
}
</style>
