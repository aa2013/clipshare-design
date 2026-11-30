<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DesktopWindow from '../layout/DesktopWindow.vue';
import CCheckbox from '../../components/cs/CCheckbox.vue';
import CDialog from '../../components/cs/CDialog.vue';
import { PAIRED_DEVICES, osIcon } from './devicesData';
import { addSend, formatSize } from './xferStore';
import { useSyncDemo } from '../../composables/useSyncDemo';
import { useTheme } from '../../composables/useTheme';
import { useToast } from '../../composables/useToast';

/* 发送文件独立窗口：384×679 小屏形态，与历史窗口并排常驻在页面原型页大屏窗口下方。
   窗口壳复用 DesktopWindow（mobile 档），内容三段式：设备多选（已配对且在线）→
   待发文件清单 → 本地选择 + 提交动作条。
   设备 chip 默认只亮前几个名字（历史窗口快捷筛选同语言），其余收进「更多」选择弹窗
   （CDialog 面板随 384 窗口收窄，仿历史高级筛选口径）；提交按「文件 × 已选设备」
   addSend 入队，进度展示归底栏传输队列（xferStore 模块单例）。 */

const HOST_ID = 'send-window';

const { t } = useI18n();
const { sync } = useSyncDemo();
const { dark, toggle: toggleTheme } = useTheme();
const { toast } = useToast(HOST_ID);

/* ---------- 设备：只列「已配对且在线」的接收方（本机不出现，离线收不到直接不列） ---------- */

const targets = PAIRED_DEVICES.filter((device) => !device.current && device.online);

/** 多选集合：默认全选（与 SendPendingDialog 打开时播种一致） */
const selected = ref<string[]>(targets.map((device) => device.key));

function toggle(key: string): void {
  selected.value = selected.value.includes(key) ? selected.value.filter((k) => k !== key) : [...selected.value, key];
}

/** 平铺 chip 上限：放得下不惹眼，超出部分走「更多」弹窗（384 宽下 3 个一行） */
const CHIP_LIMIT = 3;

/** 已选设备是否含「更多」里的（弹窗钮上亮点提示） */
const hasPickedOverflow = computed(() =>
  targets.slice(CHIP_LIMIT).some((device) => selected.value.includes(device.key)),
);

/* 更多设备选择弹窗（CDialog 面板，仿历史高级筛选：全量清单 + 全选/重置快捷） */
const pickerOpen = ref(false);
function selectAll(): void {
  selected.value = targets.map((device) => device.key);
}
function clearAll(): void {
  selected.value = [];
}

/* ---------- 待发文件：本地选择 / 拖拽入列，逐个可移除 ---------- */

interface PendingFile {
  name: string;
  bytes: number;
}

const files = ref<PendingFile[]>([]);

/** 隐藏的本地文件选择入口（真文件选择器，不走演示数据） */
const pickEl = ref<HTMLInputElement | null>(null);
function onPick(event: Event): void {
  const input = event.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []).map((file) => ({ name: file.name, bytes: file.size }));
  if (picked.length) files.value = [...files.value, ...picked];
  input.value = '';
}

/* 拖拽入列：窗口 body 整体作为 dropzone；深度计数过滤 enter/leave 抖动 */
const dropActive = ref(false);
let dropDepth = 0;
function isFileDrag(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}
function onDragEnter(event: DragEvent): void {
  if (!isFileDrag(event)) return;
  dropDepth += 1;
  dropActive.value = true;
}
function onDragLeave(): void {
  dropDepth = Math.max(0, dropDepth - 1);
  if (dropDepth === 0) dropActive.value = false;
}
function onDragOver(event: DragEvent): void {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
}
function onDrop(event: DragEvent): void {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  dropDepth = 0;
  dropActive.value = false;
  const dropped = Array.from(event.dataTransfer?.files ?? []).map((file) => ({ name: file.name, bytes: file.size }));
  if (dropped.length) files.value = [...files.value, ...dropped];
}

function removeFile(index: number): void {
  files.value.splice(index, 1);
}

/* ---------- 提交：按「文件 × 已选设备」入队，toast 后只清文件（设备勾选保留） ---------- */

const submitting = ref(false);
function submit(): void {
  if (!files.value.length || !selected.value.length || submitting.value) return;
  submitting.value = true;
  for (const key of selected.value) addSend(files.value, key);
  toast(t('pages.files.toast.queued'), 'ok');
  files.value = [];
  /* 短暂锁定避免连点重复入队；演示原型不接真实发送 */
  window.setTimeout(() => {
    submitting.value = false;
  }, 400);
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
        @click="toggleTheme"
      >
        <svg class="icon icon-sm" aria-hidden="true"><use :href="dark ? '#i-light_mode' : '#i-dark_mode'" /></svg>
      </button>
    </template>

    <div
      class="sndw"
      @dragenter="onDragEnter"
      @dragleave="onDragLeave"
      @dragover="onDragOver"
      @drop="onDrop"
    >
      <!-- 标题行 -->
      <div class="sndw-head">
        <h4>{{ t('pages.files.compose.title') }}</h4>
      </div>

      <!-- 设备区：chip 只放名字，默认平铺前几个，其余收进「更多」选择弹窗（历史快捷筛选同语言） -->
      <div class="sndw-sect-head">
        <span>{{ t('pages.files.compose.device') }}</span>
      </div>
      <div v-if="targets.length" class="sndw-devs" role="group" :aria-label="t('pages.files.compose.device')">
        <button
          v-for="device in targets.slice(0, CHIP_LIMIT)"
          :key="device.key"
          class="chip sndw-chip"
          :class="{ 'is-on': selected.includes(device.key) }"
          :aria-pressed="selected.includes(device.key)"
          type="button"
          data-ripple
          @click="toggle(device.key)"
        >
          <svg class="icon icon-sm" aria-hidden="true"><use :href="osIcon(device.os)" /></svg>
          <span class="sndw-chip-name">{{ t(`sidebar.device.${device.key}`) }}</span>
        </button>
        <button
          v-if="targets.length > CHIP_LIMIT"
          class="chip sndw-more"
          :class="{ 'is-on': hasPickedOverflow }"
          type="button"
          :title="t('pages.files.compose.pickTitle')"
          :aria-label="t('pages.files.compose.pickTitle')"
          data-ripple
          @click="pickerOpen = true"
        >
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
          <span class="sndw-chip-name">{{ t('pages.f.more') }}</span>
          <i v-if="hasPickedOverflow" class="sndw-more-dot" aria-hidden="true"></i>
        </button>
      </div>
      <p v-else class="sndw-devs-empty">{{ t('pages.devices.offlineHint') }}</p>

      <!-- 文件区：flex:1 吃剩余空间，唯一弹性滚动面 -->
      <div class="sndw-sect-head">
        <span>{{ t('pages.files.compose.pending', { n: files.length }) }}</span>
      </div>
      <div v-if="files.length" class="sndw-list" role="list">
        <div v-for="(file, index) in files" :key="`${file.name}-${index}`" class="sndw-file" role="listitem">
          <span class="app-ico sndw-ico" aria-hidden="true">
            <svg class="icon"><use href="#i-description" /></svg>
          </span>
          <span class="sndw-main">
            <b>{{ file.name }}</b>
            <span class="muted">{{ formatSize(file.bytes) }}</span>
          </span>
          <button
            class="icon-btn icon-btn--sm"
            type="button"
            :title="t('common.remove')"
            :aria-label="t('common.remove')"
            @click="removeFile(index)"
          >
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
          </button>
        </div>
      </div>
      <div v-else class="sndw-empty">
        <svg class="icon" aria-hidden="true"><use href="#i-upload" /></svg>
        <span>{{ t('pages.files.compose.empty') }}</span>
      </div>

      <!-- 拖入提示层：dropzone 点亮时覆盖内容区（不动标题栏），松手即入列 -->
      <Transition name="sndw-fade">
        <div v-if="dropActive" class="sndw-veil" aria-hidden="true">
          <div class="sndw-veil-panel">
            <svg class="icon sndw-veil-ico"><use href="#i-upload" /></svg>
            <b>{{ t('pages.files.veil.title') }}</b>
            <span>{{ t('pages.files.veil.hint') }}</span>
          </div>
        </div>
      </Transition>

      <!-- 动作条：透明底融进窗口，从本地选择顶左端（中性位），提交需「有文件且已选设备」 -->
      <div class="sndw-acts">
        <button class="btn btn--sm tone-plain sndw-choose" type="button" @click="pickEl?.click()">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-folder_open" /></svg>
          {{ t('pages.files.compose.choose') }}
        </button>
        <input ref="pickEl" class="sndw-input" type="file" multiple :aria-label="t('pages.files.compose.choose')" @change="onPick" />
        <button class="btn btn--sm" type="button" :disabled="!files.length || !selected.length || submitting" @click="submit">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-send" /></svg>
          {{ t('pages.files.compose.submit') }}
        </button>
      </div>
    </div>

    <template #overlays>
      <!-- 更多设备选择弹窗：CDialog 面板随 384 窗口收窄（仿历史高级筛选口径），
           清单面板内滚动；勾选实时生效，全选/重置一键回默认 -->
      <CDialog :open="pickerOpen" :title="t('pages.files.compose.pickTitle')" @update:open="pickerOpen = false">
        <template #body>
          <div class="sndw-picker">
            <div class="sndw-picker-quick">
              <button class="btn btn--sm tone-plain" type="button" :disabled="selected.length === targets.length" @click="selectAll">
                {{ t('component.choice.selectAll') }}
              </button>
              <button class="btn btn--sm tone-plain" type="button" :disabled="!selected.length" @click="clearAll">
                {{ t('pages.f.reset') }}
              </button>
            </div>
            <div class="sndw-picker-list" role="group" :aria-label="t('pages.files.compose.pickTitle')">
              <div
                v-for="device in targets"
                :key="device.key"
                class="sndw-dev"
                :class="{ 'is-on': selected.includes(device.key) }"
                :aria-checked="selected.includes(device.key)"
                data-ripple
                role="checkbox"
                tabindex="0"
                @click="toggle(device.key)"
                @keydown.enter.prevent="toggle(device.key)"
                @keydown.space.prevent="toggle(device.key)"
              >
                <span class="sndw-mark" aria-hidden="true">
                  <CCheckbox :model-value="selected.includes(device.key)" />
                </span>
                <span class="app-ico sndw-ico" aria-hidden="true">
                  <svg class="icon"><use :href="osIcon(device.os)" /></svg>
                </span>
                <span class="sndw-main">
                  <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                  <span class="muted">{{ t(`sidebar.devices.proto.${device.protocol}`) }}</span>
                </span>
              </div>
            </div>
          </div>
        </template>
        <button class="btn" type="button" @click="pickerOpen = false">{{ t('common.confirm') }}</button>
      </CDialog>
    </template>
  </DesktopWindow>
</template>

<style scoped>
/* 内容根：win-body 是横向 flex，这里纵向撑满；整体是 dropzone 定位容器 */
.sndw {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* 标题行 */
.sndw-head {
  flex: none;
  padding: var(--sp-3) var(--sp-4) 0;
}
.sndw-head h4 {
  font-size: var(--fs-400);
  font-weight: var(--fw-semibold);
}

/* 区头 */
.sndw-sect-head {
  flex: none;
  display: flex;
  align-items: baseline;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-4) var(--sp-1);
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}

/* 设备 chip 流式换行：点 chip 即切换，选中 brand-soft（复用 .chip 基座，无边框） */
.sndw-devs {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin: 0 var(--sp-4);
  padding: var(--sp-1) 0 var(--sp-2);
}
.sndw-chip {
  max-width: 100%;
}
.sndw-chip-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 「更多」钮：历史筛选钮同款生效提示点 */
.sndw-more {
  position: relative;
}
.sndw-more-dot {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 6px;
  height: 6px;
  border-radius: var(--r-full);
  background: var(--brand-fill);
}
.sndw-devs-empty {
  margin: 0 var(--sp-4);
  padding: var(--sp-3) var(--sp-2);
  color: var(--faint);
  font-size: var(--fs-200);
}

/* 行通用：图标 + 名称/副文本（弹窗清单用） */
.sndw-ico {
  width: 28px;
  height: 28px;
  flex: none;
}
.sndw-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: var(--lh-snug);
}
.sndw-main b {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sndw-main .muted {
  font-size: var(--fs-100);
}

/* 文件清单：唯一弹性滚动面 */
.sndw-list {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  margin: 0 var(--sp-4);
  padding: var(--sp-1) 0 var(--sp-2);
  overflow-y: auto;
  overscroll-behavior: contain;
}
.sndw-file {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: 36px;
}

/* 空文件态 */
.sndw-empty {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  margin: 0 var(--sp-4);
  padding: var(--sp-6) 0;
  color: var(--faint);
  font-size: var(--fs-200);
  text-align: center;
}
.sndw-empty .icon {
  width: 24px;
  height: 24px;
}

/* 拖入提示层：盖住内容区，玻璃面板与窗口级拖放罩同语言 */
.sndw-veil {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--sp-5);
  background: color-mix(in srgb, var(--scrim) 40%, var(--brand-soft));
  pointer-events: none;
}
.sndw-veil-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-1);
  padding: var(--sp-5) var(--sp-6);
  border-radius: var(--r-lg);
  background: linear-gradient(135deg, var(--dialog-panel-from), var(--dialog-panel-to));
  -webkit-backdrop-filter: blur(var(--dialog-panel-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--dialog-panel-blur)) saturate(var(--glass-saturate));
  text-align: center;
}
.sndw-veil-ico {
  width: 24px;
  height: 24px;
  color: var(--brand);
}
.sndw-veil-panel b {
  font-size: var(--fs-200);
}
.sndw-veil-panel span {
  font-size: var(--fs-100);
  color: var(--muted);
}

/* 动作条：透明底融进窗口背景 */
.sndw-acts {
  flex: none;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-4);
}
.sndw-choose {
  margin-right: auto;
}
.sndw-input {
  display: none;
}

/* 更多设备选择弹窗：快捷行 + 清单（面板内滚动） */
.sndw-picker {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  width: 100%;
}
.sndw-picker-quick {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-1);
}
.sndw-picker-list {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  max-height: 280px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.sndw-dev {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: 40px;
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--r);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.sndw-dev:hover {
  background: var(--state-hover);
}
.sndw-dev.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
.sndw-dev.is-on .sndw-main b,
.sndw-dev.is-on .sndw-main .muted {
  color: var(--brand-soft-ink);
}
.sndw-dev:focus-visible {
  outline: 1px solid var(--brand);
  outline-offset: -1px;
}
/* checkbox 只作视觉：指针事件让给行，避免 input 与行双触发 */
.sndw-mark {
  display: inline-flex;
  flex: none;
  pointer-events: none;
}

/* 拖入提示层淡入淡出 */
.sndw-fade-enter-active,
.sndw-fade-leave-active {
  transition: opacity var(--dur-micro) var(--ease);
}
.sndw-fade-enter-from,
.sndw-fade-leave-to {
  opacity: 0;
}
</style>
