<script lang="ts">
import type { ComputedRef, InjectionKey } from 'vue';
import type { SelectValue } from './CSelect.vue';

/* 复选组上下文：CCheckbox 通过 inject 取得，选中集合由组持有 */
export interface CheckboxGroupContext {
  disabled: ComputedRef<boolean>;
  has: (value: SelectValue) => boolean;
  toggle: (value: SelectValue, on: boolean) => void;
}

export const CHECKBOX_GROUP_KEY: InjectionKey<CheckboxGroupContext> = Symbol('cs-checkbox-group');
</script>

<script setup lang="ts">
import { computed, provide } from 'vue';

/* 轻量复选组：只持有选中值集合与组级禁用，视觉直接落在子项的 .choice 行上。
   全选/半选联动不进组 API——外部用独立 CCheckbox 按 indeterminate 计算即可。 */
const props = withDefaults(
  defineProps<{
    modelValue: SelectValue[];
    disabled?: boolean;
    /** 排布方向；row 用于横向一组 */
    direction?: 'column' | 'row';
  }>(),
  { disabled: false, direction: 'column' },
);

const emit = defineEmits<{ 'update:modelValue': [value: SelectValue[]] }>();

provide(CHECKBOX_GROUP_KEY, {
  disabled: computed(() => props.disabled),
  has: (value) => props.modelValue.includes(value),
  toggle: (value, on) => {
    const next = on ? [...props.modelValue, value] : props.modelValue.filter((v) => v !== value);
    emit('update:modelValue', next);
  },
});
</script>

<template>
  <div class="choice-group" :class="{ 'choice-group--row': direction === 'row' }">
    <slot />
  </div>
</template>
