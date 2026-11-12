<script setup lang="ts">
import { computed, inject } from 'vue';
import { RADIO_GROUP_KEY } from './CRadioGroup.vue';
import type { SelectValue } from './CSelect.vue';

/* 单选选项：必须位于 CRadioGroup 内（互斥约束在组层面），选中值由组下发。
   input 是真正的交互载体，视觉画在相邻 .mark 上（components.css .choice 系）。 */
const props = withDefaults(
  defineProps<{
    /** 本选项取值（提交给组模型） */
    value: SelectValue;
    disabled?: boolean;
  }>(),
  { disabled: false },
);

const group = inject(RADIO_GROUP_KEY, null);
const checked = computed(() => group != null && group.value.value === props.value);
const isDisabled = computed(() => (group?.disabled.value ?? false) || props.disabled);

function onChange(event: Event): void {
  const input = event.target as HTMLInputElement;
  if (input.checked) group?.select(props.value);
}
</script>

<template>
  <label class="choice choice--radio" :class="{ 'is-disabled': isDisabled }">
    <input
      type="radio"
      :name="group?.name"
      :value="value"
      :checked="checked"
      :disabled="isDisabled"
      @change="onChange"
    />
    <i class="mark" aria-hidden="true"></i>
    <slot />
  </label>
</template>
