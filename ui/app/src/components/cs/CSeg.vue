<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue';

/* 分段控件 / 页签：.cs-thumb 滑动指示器，350ms 从旧激活项滑到新激活项。
   tabs 形态切换容器与条目类名（.tabs > .tab），指示器样式随容器自动切换。
   首次挂载瞬时落位（下一帧才启用 .is-anim 过渡），避免从 0 滑入——与静态版一致。 */
const props = defineProps<{
  modelValue: number;
  options: ReadonlyArray<string>;
  /** 页签形态（.tabs/.tab）而非分段形态（.seg） */
  tabs?: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{ 'update:modelValue': [value: number] }>();

const rootEl = ref<HTMLElement | null>(null);

function placeThumb(instant: boolean): void {
  const root = rootEl.value;
  if (!root) return;
  const thumb = root.querySelector<HTMLElement>('.cs-thumb');
  const buttons = root.querySelectorAll<HTMLButtonElement>(':scope > button');
  const active = buttons[props.modelValue];
  if (!thumb || !active) return;
  if (instant) {
    thumb.classList.remove('is-anim');
    requestAnimationFrame(() => thumb.classList.add('is-anim'));
  }
  thumb.style.opacity = '1';
  thumb.style.width = `${active.offsetWidth}px`;
  thumb.style.transform = `translateX(${active.offsetLeft}px)`;
}

watch(
  () => props.modelValue,
  () => {
    void nextTick(() => placeThumb(false));
  },
);

onMounted(() => {
  void nextTick(() => placeThumb(true));
});
</script>

<template>
  <div ref="rootEl" class="seg" :class="{ tabs }">
    <i class="cs-thumb" aria-hidden="true"></i>
    <button
      v-for="(option, index) in options"
      :key="option"
      type="button"
      :class="[tabs ? 'tab' : '', { 'is-on': index === modelValue }]"
      :disabled="disabled"
      @click="emit('update:modelValue', index)"
    >
      {{ option }}
    </button>
  </div>
</template>
