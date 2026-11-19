<script setup lang="ts">
/* 横向滚动的色点标签行（小屏快捷栏形态）：色点 + 文案，单选；
   选中沿用 .chip.is-on 的 brand-soft 形态，水波纹走插件宿主清单。
   色值由调用方传入（token 引用），组件本身不写死色值。 */
defineProps<{
  /** 条目：key 即选中值；color 缺省时不渲染色点 */
  items: ReadonlyArray<{ key: string; label: string; color?: string }>;
  modelValue: string;
}>();

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
</script>

<template>
  <div class="chip-row" role="group">
    <button
      v-for="item in items"
      :key="item.key"
      class="chip"
      :class="{ 'is-on': item.key === modelValue }"
      type="button"
      @click="emit('update:modelValue', item.key)"
    >
      <span v-if="item.color" class="chip-row-dot" :style="{ background: item.color }" aria-hidden="true"></span>
      {{ item.label }}
    </button>
  </div>
</template>

<style scoped>
.chip-row {
  flex: none;
  display: flex;
  gap: var(--sp-2);
  padding: var(--sp-1) var(--sp-4);
  overflow-x: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}
.chip-row::-webkit-scrollbar {
  display: none;
}
.chip-row .chip {
  flex: none;
}
.chip-row-dot {
  width: 10px;
  height: 10px;
  flex: none;
  border-radius: var(--r-sm);
}
</style>
