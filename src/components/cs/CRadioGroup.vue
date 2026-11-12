<script lang="ts">
import type { ComputedRef, InjectionKey } from 'vue';
import type { SelectValue } from './CSelect.vue';

/* 单选组上下文：CRadio 通过 inject 取得，唯一选中值由组持有 */
export interface RadioGroupContext {
  /** 原生同名 radio：方向键切换由浏览器按 name 实现，无需手写键盘逻辑 */
  name: string;
  value: ComputedRef<SelectValue | null>;
  disabled: ComputedRef<boolean>;
  select: (value: SelectValue) => void;
}

export const RADIO_GROUP_KEY: InjectionKey<RadioGroupContext> = Symbol('cs-radio-group');

let radioSeq = 0; /* 模块级计数：同页多组不重名，保住原生方向键导航 */
</script>

<script setup lang="ts">
import { computed, provide } from 'vue';

/* 单选组：持有唯一选中值并下发给 CRadio；视觉与排布复用 .choice-group */
const props = withDefaults(
  defineProps<{
    modelValue: SelectValue | null;
    disabled?: boolean;
    /** 排布方向；row 用于横向一组 */
    direction?: 'column' | 'row';
  }>(),
  { modelValue: null, disabled: false, direction: 'column' },
);

const emit = defineEmits<{ 'update:modelValue': [value: SelectValue] }>();

provide(RADIO_GROUP_KEY, {
  name: `cs-radio-${radioSeq++}`,
  value: computed(() => props.modelValue),
  disabled: computed(() => props.disabled),
  select: (value) => emit('update:modelValue', value),
});
</script>

<template>
  <div class="choice-group" :class="{ 'choice-group--row': direction === 'row' }">
    <slot />
  </div>
</template>
