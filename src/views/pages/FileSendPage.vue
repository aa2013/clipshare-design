<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CXferBar from '../../components/cs/CXferBar.vue';
import { stopXfer, xferItems, type XferItem } from './xferStore';
import { useToast } from '../../composables/useToast';

/* 传输队列页（design.md §3 定案）：只承载发送队列的列表与进度。
   入口 = 底栏传输 popover 入口行、拖拽弹窗提交后自动切入；不设侧栏入口（低频查看面）。
   发起流程（拖拽 / 新建发送）统一走待发送弹窗（SendDialog），页面只做展示。 */

const emit = defineEmits<{ compose: [] }>();

const { t } = useI18n();
const { toast } = useToast();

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

    <div class="pg-file-body">
      <div class="pg-file-qhead">
        <h5>{{ t('pages.files.queue.head', { n: xferItems.length }) }}</h5>
        <button class="btn btn--sm tone-plain" type="button" @click="emit('compose')">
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
              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-stop" /></svg>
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
  gap: var(--sp-2);
}

/* 队列行：图标 + 名称/副行 + 行尾动作，双层进度条在行下 */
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

.pg-file-qhead {
  min-height: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
}
.pg-file-qhead h5 {
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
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
