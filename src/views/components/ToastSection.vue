<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CSeg from '../../components/cs/CSeg.vue';
import CToastHost from '../../components/cs/CToastHost.vue';
import DemoSection from '../../components/cs/DemoSection.vue';
import { useToast, type ToastType } from '../../composables/useToast';

/* Toast 演示：四种语义共用一套消息形态；落点由宿主 position 决定。
   演示区自挂两个宿主，按分段选择显式投递到对应槽位（队列按 hostId 分槽）。
   撤销条是带动作的交互 toast：头部倒计时环 + 尾部撤销钮，悬停暂停倒计时；
   连点「撤销条」演示同 key 顶替——旧条立即退场不叠条。 */
const { t } = useI18n();
const { toast } = useToast();

const HOST_BOTTOM = 'toast-demo-bottom';
const HOST_TOP = 'toast-demo-top';

const position = ref(0);
const hostId = computed(() => (position.value === 1 ? HOST_TOP : HOST_BOTTOM));

interface ToastDemo {
  /** info 没有对应 ToastType，走默认中性图标 */
  tone: ToastType | 'info';
  labelKey: string;
  msgKey: string;
}

const ITEMS: ReadonlyArray<ToastDemo> = [
  { tone: 'ok', labelKey: 'component.toast.ok', msgKey: 'component.toast.msgOk' },
  { tone: 'err', labelKey: 'component.toast.err', msgKey: 'component.toast.msgErr' },
  { tone: 'warn', labelKey: 'component.toast.warn', msgKey: 'component.toast.msgWarn' },
  { tone: 'info', labelKey: 'component.toast.info', msgKey: 'component.toast.msgInfo' },
];

function fire(item: ToastDemo): void {
  toast(t(item.msgKey), item.tone === 'info' ? undefined : item.tone, hostId.value);
}

/** 撤销条：15s 倒计时环 + 尾部撤销钮（TG 同款时长）；撤销后 toast 立即关闭 */
function fireUndo(): void {
  toast(t('component.toast.msgUndo'), 'warn', hostId.value, {
    duration: 15000,
    key: 'toast-undo-demo',
    actions: [{ label: t('common.undo'), run: ({ dismiss }) => dismiss() }],
  });
}
</script>

<template>
  <DemoSection :title="t('component.toast.title')" :desc="t('component.toast.desc')">
    <div class="toast-demo">
      <div class="demo-row">
        <span class="toast-demo-label">{{ t('component.toast.position') }}</span>
        <CSeg v-model="position" :options="[t('component.toast.bottom'), t('component.toast.top')]" />
      </div>
      <div class="demo-row">
        <button
          v-for="item in ITEMS"
          :key="item.tone"
          class="btn tone-plain"
          type="button"
          @click="fire(item)"
        >
          {{ t(item.labelKey) }}
        </button>
        <button class="btn tone-plain" type="button" @click="fireUndo">
          {{ t('component.toast.undo') }}
        </button>
      </div>
    </div>

    <!-- 演示宿主：与真实页面一样按 position 定位；消息按 hostId 分槽，互不串台 -->
    <CToastHost :host-id="HOST_BOTTOM" />
    <CToastHost :host-id="HOST_TOP" position="top" />
  </DemoSection>
</template>

<style scoped>
.toast-demo {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.toast-demo-label {
  font-size: var(--fs-100);
  color: var(--muted);
}
</style>
