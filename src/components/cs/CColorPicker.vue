<script setup lang="ts">
import { computed, ref } from 'vue';
import CPopover from './CPopover.vue';

/* 色块选择 Popover：色块触发器 + 预置色 + 自定义取色。
   组件不感知 token：预置色由 options 传入，color 可为任意 CSS 颜色值；
   modelValue 表示预置色，customValue 为自定义 hex，非空时优先并隐藏预置勾选。 */
interface ColorOption {
  /** 预置色标识 */
  value: string;
  /** 实际 CSS 颜色值，如 var(--token) */
  color: string;
  /** 无障碍与悬浮名称 */
  label: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: string;
    options: ReadonlyArray<ColorOption>;
    /** 自定义颜色 hex；非空时优先于预置色 */
    customValue?: string;
    /** 自定义色行的文案 */
    customLabel: string;
    /** input[type=color] 无自定义色时的初值 */
    customFallback: string;
    /** 触发器无障碍标签 */
    triggerLabel: string;
    /** 面板对齐 */
    align?: 'start' | 'end';
  }>(),
  { customValue: '', align: 'start' },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'update:customValue': [value: string];
}>();

const popEl = ref<InstanceType<typeof CPopover> | null>(null);

/** 触发器色片：自定义色优先，否则取当前预置色 */
const currentColor = computed(
  () =>
    props.customValue ||
    props.options.find((option) => option.value === props.modelValue)?.color ||
    props.options[0]?.color ||
    'transparent',
);

function pickPreset(option: ColorOption, close: () => void): void {
  emit('update:modelValue', option.value);
  emit('update:customValue', '');
  close();
}

function onCustomInput(event: Event): void {
  emit('update:customValue', (event.target as HTMLInputElement).value);
}

/* 调用方在打开更高层弹窗前统一收起时用 */
defineExpose({ close: () => popEl.value?.close() });
</script>

<template>
  <CPopover
    ref="popEl"
    trigger-class="c-color-trigger"
    panel-class="c-color-pop"
    :trigger-label="triggerLabel"
    :align="align"
  >
    <template #trigger>
      <i class="c-color-trigger-swatch" :style="{ background: currentColor }" aria-hidden="true"></i>
    </template>

    <template #default="{ close }">
      <div class="c-color-presets">
        <button
          v-for="option in options"
          :key="option.value"
          class="c-color-preset"
          type="button"
          :style="{ background: option.color }"
          :aria-label="option.label"
          :title="option.label"
          @click="pickPreset(option, close)"
        >
          <svg v-if="!customValue && modelValue === option.value" class="icon" aria-hidden="true"><use href="#i-check" /></svg>
        </button>
      </div>

      <label class="c-color-custom">
        <span>{{ customLabel }}</span>
        <input
          type="color"
          :value="customValue || customFallback"
          :aria-label="customLabel"
          @input="onCustomInput"
          @change="close()"
        />
      </label>
    </template>
  </CPopover>
</template>

<style scoped>
.c-color-trigger-swatch {
  width: 12px;
  height: 12px;
  border-radius: 3px;
}
.c-color-presets {
  display: flex;
  align-items: center;
  gap: 6px;
}
.c-color-preset {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 6px;
  color: var(--on-brand);
  cursor: pointer;
}
.c-color-preset .icon {
  width: 14px;
  height: 14px;
}
/* 自定义取色：原生 color input 只留色片，边框与内衬清掉 */
.c-color-custom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  margin-top: calc(var(--sp-2) + 2px);
  font-size: var(--fs-100);
  color: var(--muted);
  cursor: pointer;
}
.c-color-custom input[type='color'] {
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
}
.c-color-custom input[type='color']::-webkit-color-swatch-wrapper {
  padding: 0;
}
.c-color-custom input[type='color']::-webkit-color-swatch {
  border: none;
  border-radius: 6px;
}
</style>
