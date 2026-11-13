<script setup lang="ts">
import { computed, inject } from 'vue';
import { CHECKBOX_GROUP_KEY } from './CCheckboxGroup.vue';
import type { SelectValue } from './CSelect.vue';

/* 复选框：input 是真正的交互载体，视觉画在相邻 .mark 上（components.css .choice 系）。
   独立使用传 modelValue（布尔）；位于 CCheckboxGroup 内时改传 value 由组接管。
   indeterminate 是纯展示态（横条），点击后按「勾选」上报。 */
const props = withDefaults(
  defineProps<{
    /** 独立使用：选中态；组内使用请改传 value */
    modelValue?: boolean;
    /** 组内使用：本选项取值 */
    value?: SelectValue;
    /** 半选展示态 */
    indeterminate?: boolean;
    disabled?: boolean;
  }>(),
  { modelValue: false, indeterminate: false, disabled: false },
);

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const group = inject(CHECKBOX_GROUP_KEY, null);
const inGroup = computed(() => group != null && props.value !== undefined);
const checked = computed(() => (inGroup.value ? group!.has(props.value!) : props.modelValue));
const isDisabled = computed(() => (group?.disabled.value ?? false) || props.disabled);

function onChange(event: Event): void {
  const input = event.target as HTMLInputElement;
  if (inGroup.value) group!.toggle(props.value!, input.checked);
  else emit('update:modelValue', input.checked);
}
</script>

<template>
  <label
    class="choice choice--check"
    :class="{ 'is-disabled': isDisabled, 'is-indeterminate': indeterminate }"
  >
    <input
      type="checkbox"
      :checked="checked"
      :indeterminate="indeterminate"
      :disabled="isDisabled"
      @change="onChange"
    />
    <i class="mark" aria-hidden="true">
      <!-- 勾标与半选横条同在一个 svg 内，按状态切换可见性；横条几何按 mark 18px 折算（12 单位） -->
      <svg viewBox="0 0 12 12">
        <path d="M2.5 6.4 5 9l4.5-6" pathLength="1" />
        <rect class="dash" x="2.667" y="5.333" width="6.666" height="1.334" rx="0.667" />
      </svg>
    </i>
    <slot />
  </label>
</template>
