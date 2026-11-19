<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToast } from '../../composables/useToast';

/* M3 开关：44×24 轨道 + 20px 圆钮；asyncMs>0 时圆钮内播不确定 chase 进度弧，
   完成后才提交目标态；失败轨道闪红并还原——语义与静态版/Flutter 版一致。 */
const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    /** 异步耗时 ms；0 表示立即切换 */
    asyncMs?: number;
    /** 演示失败：轨道闪红、状态还原 */
    fail?: boolean;
    disabled?: boolean;
  }>(),
  { asyncMs: 0, fail: false, disabled: false },
);

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const SWITCH_ERROR_RESET = 600;

const { t } = useI18n();
/* toast 在 setTimeout 回调里触发，那时已无组件上下文，
   所以 setup 阶段就把所在容器树的宿主槽解析并固定下来 */
const { toast } = useToast();
const loading = ref(false);
const error = ref(false);

function onClick(event: MouseEvent): void {
  if (props.disabled) return;
  /* 异步进行中锁住点击，也拦住原生勾选 */
  if (loading.value) {
    event.preventDefault();
    return;
  }
  const target = !props.modelValue;
  /* 立即档不拦原生勾选：label 激活会在 Vue patch 之后把 checked 回退，
     让原生先跟手、再提交同一目标态，视觉与状态保持同拍 */
  if (!props.asyncMs) {
    emit('update:modelValue', target);
    return;
  }
  event.preventDefault(); /* 异步档：等进度完成再提交，期间保持旧态 */
  loading.value = true;
  window.setTimeout(() => {
    loading.value = false;
    if (props.fail) {
      error.value = true;
      window.setTimeout(() => {
        error.value = false;
      }, SWITCH_ERROR_RESET);
      toast(t('component.switch.fail'), 'err');
    } else {
      emit('update:modelValue', target);
      toast(target ? t('component.switch.on') : t('component.switch.off'), 'ok');
    }
  }, props.asyncMs);
}
</script>

<template>
  <label class="switch" :class="{ 'is-loading': loading, 'is-error': error }">
    <input type="checkbox" :checked="modelValue" :disabled="disabled" @click="onClick" />
    <i aria-hidden="true"></i>
    <span class="spinner" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <circle
          cx="12" cy="12" r="9" pathLength="100"
          fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"
        />
      </svg>
    </span>
  </label>
</template>
