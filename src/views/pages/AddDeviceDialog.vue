<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CDialog from '../../components/cs/CDialog.vue';
import CRingProgress from '../../components/cs/CRingProgress.vue';
import { useToast } from '../../composables/useToast';
import { MANUAL_DEVICES, type PairedDevice } from './devicesData';

/* 手动添加设备弹窗（大屏/小屏共用）：IP/端口输入，连接演示按尝试交替成败。
   设备池取完给 warn；成功只回传 @added 由页面并入清单，本组件不碰页面状态。
   toast 宿主可由调用方指定（小屏在窗口内、大屏走所在容器树的宿主）。 */
const props = defineProps<{
  open: boolean;
  /** 已配对设备键：跳过已配对的演示设备 */
  pairedKeys: ReadonlyArray<string>;
  /** toast 宿主 id；缺省用组件所在容器树的宿主 */
  toastHost?: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  added: [device: PairedDevice];
}>();

const { t } = useI18n();
const { toast } = useToast(props.toastHost);

const ip = ref('192.168.1.33');
const port = ref('9370');
const busy = ref(false);
const failed = ref(false);
/** 下一次尝试是否失败：交替成败 */
let failNext = false;
let timer: number | null = null;

const valid = computed(
  () => ip.value.trim().length > 0 && /^\d{1,5}$/.test(port.value.trim()) && Number(port.value) >= 1 && Number(port.value) <= 65535,
);

function close(): void {
  emit('update:open', false);
}

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    failed.value = false;
    busy.value = false;
  },
);

function connect(): void {
  if (!valid.value || busy.value) return;
  busy.value = true;
  failed.value = false;
  const fail = failNext;
  failNext = !fail;
  timer = window.setTimeout(() => {
    timer = null;
    busy.value = false;
    /* 弹窗已被取消时不再产生结果 */
    if (!props.open) return;
    if (fail) {
      failed.value = true;
      toast(t('pages.devices.disc.failed'), 'err');
      return;
    }
    const device = MANUAL_DEVICES.find((item) => !props.pairedKeys.includes(item.key));
    if (!device) {
      toast(t('pages.devices.disc.addEmpty'), 'warn');
      close();
      return;
    }
    emit('added', {
      key: device.key,
      os: device.os,
      protocol: device.protocol,
      online: true,
      deviceId: device.deviceId,
      ip: ip.value.trim(),
    });
    toast(t('pages.devices.disc.added', { name: t(`sidebar.device.${device.key}`) }), 'ok');
    close();
  }, 1400);
}

onBeforeUnmount(() => {
  if (timer !== null) clearTimeout(timer);
});
</script>

<template>
  <CDialog :open="open" :title="t('pages.devices.disc.add')" @update:open="close">
    <template #body>
      <div class="pg-dev-add">
        <div class="pg-dev-add-fields">
          <label class="pg-dev-add-field">
            <span>{{ t('pages.devices.ip') }}</span>
            <input v-model="ip" class="input input--mono" type="text" :disabled="busy" />
          </label>
          <label class="pg-dev-add-field pg-dev-add-field--port">
            <span>{{ t('pages.devices.disc.port') }}</span>
            <input v-model="port" class="input input--mono" type="text" inputmode="numeric" :disabled="busy" />
          </label>
        </div>
        <p v-if="failed" class="pg-dev-add-error" role="alert">{{ t('pages.devices.disc.failed') }}</p>
      </div>
    </template>
    <button class="btn tone-plain" type="button" :disabled="busy" @click="close">
      {{ t('common.cancel') }}
    </button>
    <button
      class="btn pg-dev-add-connect"
      type="button"
      :disabled="!valid || busy"
      :aria-label="busy ? t('pages.devices.connecting') : undefined"
      @click="connect"
    >
      <span v-if="busy" class="pg-dev-add-spin" aria-hidden="true">
        <CRingProgress :value="25" :size="14" :stroke="2" :label="t('pages.devices.connecting')" />
      </span>
      <template v-else>{{ t('pages.devices.disc.connect') }}</template>
    </button>
  </CDialog>
</template>

<style scoped>
.pg-dev-add {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.pg-dev-add-fields {
  display: flex;
  gap: var(--sp-3);
}
.pg-dev-add-field {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  font-size: var(--fs-200);
  color: var(--ink-2);
}
.pg-dev-add-field--port {
  flex: none;
  width: 110px;
}
.pg-dev-add-error {
  margin: 0;
  font-size: var(--fs-200);
  color: var(--danger);
}
/* 连接按钮的无界进度：小环自转 */
.pg-dev-add-spin {
  display: inline-flex;
  margin-right: var(--sp-1);
  animation: pg-dev-add-rotate 0.9s linear infinite;
}
@keyframes pg-dev-add-rotate {
  to {
    transform: rotate(360deg);
  }
}
/* 只有环形进度时保持按钮宽度不跳 */
.pg-dev-add-connect {
  min-width: 52px;
}
</style>
