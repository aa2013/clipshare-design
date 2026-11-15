<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CCheckbox from '../../components/cs/CCheckbox.vue';
import COverlay from '../../components/cs/COverlay.vue';
import { PAIRED_DEVICES, osIcon } from './devicesData';

/* 待发送弹窗（design.md §3 定案）：拖拽进窗 / 队列页「新建发送」统一入口。
   大屏左右分栏——左：拖入的文件清单（可逐个移除）；右：设备多选（checkbox 行，
   默认全选在线设备，离线行禁用）。提交按「文件 × 已选设备」各生成一条队列项。
   待发文件由父级持有：取消/遮罩关闭一律清空，避免下次打开带着旧清单。 */

const props = defineProps<{
  open: boolean;
  files: ReadonlyArray<{ name: string; size: string }>;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  remove: [index: number];
  /** 本地选择的文件（FileList 原样上抛，由父级格式化入列） */
  pick: [files: File[]];
  submit: [deviceKeys: string[]];
}>();

const { t } = useI18n();

/** 可作为接收方的已配对设备（本机不出现，与设备页/底栏口径一致） */
const targets = PAIRED_DEVICES.filter((device) => !device.current);

/** 多选副本：打开时以「全部在线设备」播种，确定才随 submit 交给父级 */
const selected = ref<string[]>([]);
/** 隐藏的本地文件选择入口（真文件选择器，不走演示数据） */
const pickEl = ref<HTMLInputElement | null>(null);
watch(
  () => props.open,
  (open) => {
    if (open) selected.value = targets.filter((device) => device.online).map((device) => device.key);
  },
);

function toggle(key: string, online: boolean): void {
  if (!online) return;
  selected.value = selected.value.includes(key) ? selected.value.filter((k) => k !== key) : [...selected.value, key];
}

/** 本地选择：取 FileList 原样上抛并清空 input，同一批文件可再次选择 */
function onPick(event: Event): void {
  const input = event.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []);
  if (picked.length) emit('pick', picked);
  input.value = '';
}
</script>

<template>
  <COverlay :open="open" variant="dialog" @update:open="emit('update:open', false)">
    <div class="dialog dialog--send" role="dialog" aria-modal="true" :aria-label="t('pages.files.compose.title')">
      <h3>{{ t('pages.files.compose.title') }}</h3>
      <div class="pg-send">
        <section class="pg-send-col">
          <h5>{{ t('pages.files.compose.device') }}</h5>
          <div class="pg-send-devs">
            <div
              v-for="device in targets"
              :key="device.key"
              class="pg-send-dev"
              :class="{ 'is-on': selected.includes(device.key), 'is-off': !device.online }"
              :aria-checked="selected.includes(device.key)"
              data-ripple
              role="checkbox"
              :aria-disabled="!device.online"
              tabindex="0"
              @click="toggle(device.key, device.online)"
              @keydown.enter.prevent="toggle(device.key, device.online)"
              @keydown.space.prevent="toggle(device.key, device.online)"
            >
              <span class="pg-send-mark" aria-hidden="true">
                <CCheckbox :model-value="selected.includes(device.key)" :disabled="!device.online" />
              </span>
              <span class="app-ico pg-send-ico" aria-hidden="true">
                <svg class="icon"><use :href="osIcon(device.os)" /></svg>
              </span>
              <span class="pg-send-main">
                <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                <span class="muted">{{ t(`sidebar.devices.proto.${device.protocol}`) }}</span>
              </span>
              <span v-if="!device.online" class="chip chip--static">{{ t('pages.devices.offline') }}</span>
            </div>
          </div>
        </section>

        <section class="pg-send-col">
          <h5>{{ t('pages.files.compose.pending', { n: files.length }) }}</h5>
          <p v-if="!files.length" class="pg-send-empty">
            <svg class="icon" aria-hidden="true"><use href="#i-upload" /></svg>
            <span>{{ t('pages.files.compose.empty') }}</span>
          </p>
          <div v-else class="pg-send-list">
            <div v-for="(file, index) in files" :key="`${file.name}-${index}`" class="pg-send-file">
              <span class="app-ico pg-send-ico" aria-hidden="true">
                <svg class="icon"><use href="#i-description" /></svg>
              </span>
              <span class="pg-send-main">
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
      </div>
      <div class="dialog-actions">
        <!-- 从本地选择：辅助动作放动作行中性位（左端），主操作仍在右侧 -->
        <button class="btn tone-plain pg-send-choose" type="button" @click="pickEl?.click()">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-folder_open" /></svg>
          {{ t('pages.files.compose.choose') }}
        </button>
        <input
          ref="pickEl"
          class="pg-send-input"
          type="file"
          multiple
          :aria-label="t('pages.files.compose.choose')"
          @change="onPick"
        />
        <button class="btn tone-plain" type="button" @click="emit('update:open', false)">{{ t('common.cancel') }}</button>
        <button
          class="btn"
          type="button"
          :disabled="!files.length || !selected.length"
          @click="emit('submit', [...selected])"
        >
          {{ t('pages.files.compose.submit') }}
        </button>
      </div>
    </div>
  </COverlay>
</template>

<style scoped>
/* 面板宽度：左右分栏需要比默认 480 更宽，仍不出窗体 */
.dialog--send {
  width: min(680px, calc(100% - var(--sp-10)));
}

.pg-send {
  display: flex;
  gap: var(--sp-3);
  margin-top: var(--sp-3);
  /* 弹窗加高：设备与文件两列都有余量，不因内容少而显矮 */
  min-height: 340px;
}
.pg-send-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  padding: var(--sp-2);
  border-radius: var(--r-lg);
  background: var(--surface);
}
.pg-send-col h5 {
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
  min-height: 24px;
}

/* 文件行 */
.pg-send-list {
  display: flex;
  flex-direction: column;
}
.pg-send-file {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-height: 36px;
}
.pg-send-ico {
  width: 28px;
  height: 28px;
  flex: none;
}
.pg-send-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: var(--lh-snug);
}
.pg-send-main b {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pg-send-main .muted {
  font-size: var(--fs-100);
}

/* 设备多选行：checkbox 纯展示（行自己是交互载体），选中 brand-soft */
.pg-send-devs {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}
.pg-send-dev {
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
.pg-send-dev:hover {
  background: var(--state-hover);
}
.pg-send-dev.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
.pg-send-dev.is-on .pg-send-main b,
.pg-send-dev.is-on .pg-send-main .muted {
  color: var(--brand-soft-ink);
}
.pg-send-dev.is-off {
  color: var(--faint);
  cursor: default;
  background: transparent;
}
.pg-send-dev.is-off .pg-send-main b,
.pg-send-dev.is-off .pg-send-main .muted {
  color: var(--faint);
}
/* checkbox 只作视觉：指针事件让给行，避免 input 与行双触发 */
.pg-send-mark {
  display: inline-flex;
  flex: none;
  pointer-events: none;
}
.pg-send-dev:focus-visible {
  outline: 1px solid var(--brand);
  outline-offset: -1px;
}

/* 动作行：从本地选择顶到左端（中性位），取消/提交仍在右 */
.pg-send-choose {
  margin-right: auto;
}
.pg-send-input {
  display: none;
}

/* 空文件态 */
.pg-send-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  padding: var(--sp-6) var(--sp-3);
  color: var(--faint);
  font-size: var(--fs-200);
  text-align: center;
}
.pg-send-empty .icon {
  width: 24px;
  height: 24px;
}
</style>
