<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CXferBar from '../../components/cs/CXferBar.vue';
import { PAIRED_DEVICES, osIcon } from './devicesData';
import { stopXfer, xferItems, type XferItem } from './xferStore';
import { useToast } from '../../composables/useToast';

/* 文件发送页（design.md §3 两视图定案）：待发送（拖入文件 + 设备单选同页）与发送队列（仅列表与进度）。
   入口：拖拽文件进窗、底栏传输 popover 入口行、队列头「新建发送」；侧栏与底栏不设入口。
   待发文件与视图态由父级持有（切页不丢），本组件只承接展示与提交。 */

const props = defineProps<{
  mode: 'compose' | 'queue';
  files: ReadonlyArray<{ name: string; size: string }>;
}>();

const emit = defineEmits<{
  'update:mode': [mode: 'compose' | 'queue'];
  remove: [index: number];
  clear: [];
  submit: [deviceKey: string];
}>();

const { t } = useI18n();
const { toast } = useToast();

/** 可作为接收方的已配对设备（本机不出现，与设备页/底栏口径一致） */
const targets = PAIRED_DEVICES.filter((device) => !device.current);
/* 默认选中第一台在线设备，少一次点击 */
const peer = ref(targets.find((device) => device.online)?.key ?? '');

const canSubmit = computed(() => props.files.length > 0 && peer.value !== '');

function cancel(): void {
  emit('clear');
  emit('update:mode', 'queue');
}

function stopItem(item: XferItem): void {
  stopXfer(item.id);
  toast(t('sidebar.side.status.stopped'), 'warn');
}

/** 剩余时间演示值：按剩余进度粗算秒数，只求节奏可信 */
function remaining(item: XferItem): string {
  if (item.status !== 'running') return '';
  return t('pages.files.queue.remaining', { n: Math.max(1, Math.ceil((100 - item.progress) * 0.12)) });
}
</script>

<template>
  <div class="pg-file">
    <div class="pg-file-head">
      <h4>{{ t('pages.files.title') }}</h4>
      <p class="muted">{{ t('pages.files.desc') }}</p>
    </div>

    <!-- 待发送：拖入文件清单 + 设备单选同页，一次提交 -->
    <div v-if="mode === 'compose'" class="pg-file-body">
      <section class="pg-file-card">
        <div class="pg-file-sec-head">
          <h5>{{ t('pages.files.compose.pending', { n: files.length }) }}</h5>
        </div>
        <p v-if="!files.length" class="pg-file-empty">
          <svg class="icon" aria-hidden="true"><use href="#i-upload" /></svg>
          <span>{{ t('pages.files.compose.empty') }}</span>
        </p>
        <div v-else class="pg-file-list">
          <div v-for="(file, index) in files" :key="`${file.name}-${index}`" class="pg-file-row">
            <span class="app-ico pg-file-ico" aria-hidden="true">
              <svg class="icon"><use href="#i-description" /></svg>
            </span>
            <span class="pg-file-main">
              <b>{{ file.name }}</b>
              <span class="muted">{{ file.size }}</span>
            </span>
            <button
              class="icon-btn icon-btn--sm"
              type="button"
              :title="t('common.remove')"
              :aria-label="t('common.remove')"
              @click="emit('remove', index)"
            >
              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
            </button>
          </div>
        </div>
      </section>

      <section class="pg-file-card">
        <div class="pg-file-sec-head">
          <h5>{{ t('pages.files.compose.device') }}</h5>
        </div>
        <div class="pg-file-devs">
          <button
            v-for="device in targets"
            :key="device.key"
            class="pg-file-dev"
            :class="{ 'is-on': peer === device.key, 'is-off': !device.online }"
            type="button"
            :disabled="!device.online"
            @click="peer = device.key"
          >
            <span class="app-ico pg-file-dev-ico" aria-hidden="true">
              <svg class="icon"><use :href="osIcon(device.os)" /></svg>
            </span>
            <span class="pg-file-main">
              <b>{{ t(`sidebar.device.${device.key}`) }}</b>
              <span class="muted">{{ t(`sidebar.devices.proto.${device.protocol}`) }}</span>
            </span>
            <span v-if="!device.online" class="chip chip--static">{{ t('pages.devices.offline') }}</span>
            <svg v-else-if="peer === device.key" class="icon icon-sm pg-file-check" aria-hidden="true">
              <use href="#i-check" />
            </svg>
          </button>
        </div>
      </section>

      <div class="pg-file-actions">
        <button class="btn tone-plain" type="button" @click="cancel">{{ t('common.cancel') }}</button>
        <button class="btn" type="button" :disabled="!canSubmit" @click="emit('submit', peer)">
          {{ t('pages.files.compose.submit') }}
        </button>
      </div>
    </div>

    <!-- 发送队列：只有列表与进度 -->
    <div v-else class="pg-file-body">
      <div class="pg-file-qhead">
        <h5>{{ t('pages.files.queue.head', { n: xferItems.length }) }}</h5>
        <button class="btn btn--sm tone-plain" type="button" @click="emit('update:mode', 'compose')">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-add" /></svg>
          {{ t('pages.files.queue.new') }}
        </button>
      </div>
      <p v-if="!xferItems.length" class="pg-file-empty">
        <svg class="icon" aria-hidden="true"><use href="#i-send" /></svg>
        <span>{{ t('pages.files.queue.empty') }}</span>
      </p>
      <div v-else class="pg-file-list">
        <div v-for="item in xferItems" :key="item.id" class="pg-file-item">
          <div class="pg-file-row">
            <span class="app-ico pg-file-ico" aria-hidden="true">
              <svg class="icon"><use href="#i-description" /></svg>
            </span>
            <span class="pg-file-main">
              <b>{{ item.name }}</b>
              <span class="muted">{{ t('pages.files.queue.to', { name: t(`sidebar.device.${item.peerKey}`) }) }}</span>
            </span>
            <span v-if="item.status === 'stopped'" class="pg-file-stopped muted">
              {{ t('sidebar.side.status.stopped') }}
            </span>
            <button
              v-else-if="item.status === 'running'"
              class="icon-btn icon-btn--sm"
              type="button"
              :title="t('common.stop')"
              :aria-label="t('common.stop')"
              @click="stopItem(item)"
            >
              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-close" /></svg>
            </button>
            <svg v-else class="icon icon-sm pg-file-done" aria-hidden="true">
              <use href="#i-check_circle" />
            </svg>
          </div>
          <CXferBar class="pg-file-bar" :value="Math.round(item.progress)" :left="item.size" :right="remaining(item)" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 页面骨架与 .pg-head/.pg-history 同款（scoped 进不了跨文件，这里本地自持） */
.pg-file {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.pg-file-head {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding-bottom: var(--sp-3);
}
.pg-file-head h4 {
  font-size: var(--fs-400);
  font-weight: var(--fw-semibold);
}
.pg-file-head p {
  font-size: var(--fs-200);
}
.pg-file-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

/* 分组卡片：与设置页 .pg-set-card 同款 */
.pg-file-card {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  border-radius: var(--r-lg);
  background: var(--surface);
  padding: var(--sp-2);
}
.pg-file-sec-head {
  min-height: 28px;
  display: flex;
  align-items: center;
}
.pg-file-sec-head h5,
.pg-file-qhead h5 {
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}

/* 文件行：图标 + 名称/副行 + 行尾动作 */
.pg-file-list {
  display: flex;
  flex-direction: column;
}
.pg-file-item {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding: var(--sp-2);
  border-radius: var(--r);
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-file-item:hover {
  background: var(--surface-2);
}
.pg-file-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-height: 36px;
}
.pg-file-ico {
  width: 32px;
  height: 32px;
  flex: none;
}
.pg-file-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: var(--lh-snug);
}
.pg-file-main b {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pg-file-main .muted {
  font-size: var(--fs-100);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pg-file-stopped {
  font-size: var(--fs-100);
  flex: none;
}
.pg-file-done {
  color: var(--success);
  flex: none;
}
.pg-file-bar {
  flex: none;
}

/* 设备单选行：选中 brand-soft + brand-soft-ink；离线行禁用置灰 */
.pg-file-devs {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding: 0 var(--sp-1) var(--sp-1);
}
.pg-file-dev {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  min-height: 44px;
  padding: var(--sp-1) var(--sp-2);
  border: none;
  border-radius: var(--r);
  background: transparent;
  text-align: left;
  font: inherit;
  color: var(--ink);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-file-dev:hover {
  background: var(--state-hover);
}
.pg-file-dev.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
.pg-file-dev.is-on .pg-file-main b,
.pg-file-dev.is-on .pg-file-main .muted {
  color: var(--brand-soft-ink);
}
.pg-file-dev:disabled {
  color: var(--faint);
  cursor: default;
  background: transparent;
}
.pg-file-dev:disabled .pg-file-main b,
.pg-file-dev:disabled .pg-file-main .muted {
  color: var(--faint);
}
.pg-file-dev-ico {
  width: 32px;
  height: 32px;
  flex: none;
}
.pg-file-check {
  color: var(--brand-soft-ink);
  flex: none;
}

/* 动作行与队列头 */
.pg-file-actions {
  flex: none;
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
}
.pg-file-qhead {
  min-height: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
}

/* 空态：图标 + 提示，同占位语言 */
.pg-file-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  padding: var(--sp-8) var(--sp-4);
  color: var(--faint);
  font-size: var(--fs-200);
  text-align: center;
}
.pg-file-empty .icon {
  width: 24px;
  height: 24px;
}
</style>
