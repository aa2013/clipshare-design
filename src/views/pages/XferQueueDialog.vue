<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import COverlay from '../../components/cs/COverlay.vue';
import CSeg from '../../components/cs/CSeg.vue';
import CXferBar from '../../components/cs/CXferBar.vue';
import { formatSize, stopXfer, xferItems, type XferItem } from './xferStore';
import { useToast } from '../../composables/useToast';

/* 传输队列弹窗（design.md §3 定案，形态对齐设置弹窗）：大尺寸居中弹窗承载传输进度，
   发送 / 接收两向用分段控件切换。不设侧栏入口（低频查看面）——入口 = 底栏传输
   popover 入口行、拖拽弹窗提交后自动弹出。清单纯来自 pages/xferStore。 */

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const { t } = useI18n();
const { toast } = useToast();

/** 0 = 发送、1 = 接收；每次打开回到发送向 */
const tab = ref(0);
watch(
  () => props.open,
  (open) => {
    if (open) tab.value = 0;
  },
);

const sends = computed(() => xferItems.value.filter((item) => item.direction === 'send'));
const receives = computed(() => xferItems.value.filter((item) => item.direction === 'receive'));
const segOpts = computed(() => [
  t('pages.files.queue.tabSend', { n: sends.value.length }),
  t('pages.files.queue.tabRecv', { n: receives.value.length }),
]);
const list = computed(() => (tab.value === 0 ? sends.value : receives.value));

function stopItem(item: XferItem): void {
  stopXfer(item.id);
  toast(t('sidebar.side.status.stopped'), 'warn');
}

/** 进度条左值：已传输 / 总大小（按进度换算已传字节） */
function barLeft(item: XferItem): string {
  return `${formatSize((item.bytes * item.progress) / 100)} / ${item.size}`;
}
/** 进度条右值：速度 · 剩余时间（停止/完成行尾状态自明，留空） */
function barRight(item: XferItem): string {
  if (item.status !== 'running') return '';
  const remain = t('pages.files.queue.remaining', { n: Math.max(1, Math.ceil((100 - item.progress) * 0.12)) });
  return `${item.mbps.toFixed(1)} MB/s · ${remain}`;
}
</script>

<template>
  <COverlay :open="open" variant="dialog" @update:open="emit('update:open', false)">
    <div class="dialog dialog--xq" role="dialog" aria-modal="true" :aria-label="t('pages.files.queue.title')">
      <div class="pg-xq-head">
        <h3>{{ t('pages.files.queue.title') }}</h3>
        <button
          class="pg-xq-close"
          type="button"
          :title="t('common.close')"
          :aria-label="t('common.close')"
          @click="emit('update:open', false)"
        >
          <svg class="icon" aria-hidden="true"><use href="#i-close" /></svg>
        </button>
      </div>

      <CSeg v-model="tab" class="pg-xq-seg" :options="segOpts" />

      <div class="pg-xq-body">
        <p v-if="!list.length" class="pg-xq-empty">
          <svg class="icon" aria-hidden="true"><use href="#i-send" /></svg>
          <span>{{ t(tab === 0 ? 'pages.files.queue.empty' : 'pages.files.queue.emptyRcv') }}</span>
        </p>
        <div v-else class="pg-xq-list">
          <div v-for="item in list" :key="item.id" class="pg-xq-item">
            <div class="pg-xq-row">
              <span class="app-ico pg-xq-ico" aria-hidden="true">
                <svg class="icon"><use href="#i-description" /></svg>
              </span>
              <span class="pg-xq-main">
                <b>{{ item.name }}</b>
                <span class="muted">
                  {{
                    item.direction === 'send'
                      ? t('pages.files.queue.to', { name: t(`sidebar.device.${item.peerKey}`) })
                      : t('pages.files.queue.from', { name: t(`sidebar.device.${item.peerKey}`) })
                  }}
                </span>
              </span>
              <span v-if="item.status === 'stopped'" class="pg-xq-stopped muted">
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
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-stop" /></svg>
              </button>
              <svg v-else class="icon icon-sm pg-xq-done" aria-hidden="true">
                <use href="#i-check_circle" />
              </svg>
            </div>
            <CXferBar class="pg-xq-bar" :value="Math.round(item.progress)" :left="barLeft(item)" :right="barRight(item)" />
          </div>
        </div>
      </div>
    </div>
  </COverlay>
</template>

<style scoped>
/* 面板尺寸对齐设置弹窗（880×520），不出窗体 */
.dialog--xq {
  width: min(880px, calc(100% - var(--sp-10)));
  height: 520px;
  display: flex;
  flex-direction: column;
}

/* 头部：标题 + 右上角关闭（设置弹窗同构） */
.pg-xq-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
}
.pg-xq-head h3 {
  margin-bottom: 0;
}
.pg-xq-close {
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
.pg-xq-close:hover {
  background: var(--state-hover);
}

/* 方向切换 + 列表区 */
.pg-xq-seg {
  flex: none;
  align-self: flex-start;
  margin-top: var(--sp-3);
}
.pg-xq-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  margin-top: var(--sp-3);
}
.pg-xq-list {
  display: flex;
  flex-direction: column;
}
.pg-xq-item {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  padding: var(--sp-2) var(--sp-1);
  border-radius: var(--r);
  transition: background-color var(--dur-micro) var(--ease);
}
.pg-xq-item:hover {
  background: var(--surface-2);
}
.pg-xq-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-height: 36px;
}
.pg-xq-ico {
  width: 32px;
  height: 32px;
  flex: none;
}
.pg-xq-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: var(--lh-snug);
}
.pg-xq-main b {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pg-xq-main .muted {
  font-size: var(--fs-100);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pg-xq-stopped {
  font-size: var(--fs-100);
  flex: none;
}
.pg-xq-done {
  color: var(--success);
  flex: none;
}
.pg-xq-bar {
  flex: none;
}

/* 空态 */
.pg-xq-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  height: 100%;
  color: var(--faint);
  font-size: var(--fs-200);
  text-align: center;
}
.pg-xq-empty .icon {
  width: 24px;
  height: 24px;
}
</style>
