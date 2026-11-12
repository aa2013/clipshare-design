<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { focusFirstPanelElement, useOverlayStack } from '../../composables/useOverlayStack';

/* 浮层基座：.overlay 容器（visibility 切换让 300ms 进出场动画完整播放）+ scrim。
   variant 决定 scrim 模糊档（drawer/sheet σ10，dialog σ5）与 z-index；面板由插槽给。
   必须放在定位容器内（真实页面 = .window，演示页 = relative 舞台盒）。 */
const props = withDefaults(
  defineProps<{
    open: boolean;
    variant?: 'dialog' | 'drawer' | 'sheet';
  }>(),
  { variant: 'dialog' },
);

const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const rootEl = ref<HTMLElement | null>(null);
const { push, remove } = useOverlayStack();

const variantClass = computed(() => (props.variant === 'dialog' ? '' : `overlay--${props.variant}`));

function close(): void {
  emit('update:open', false);
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      push(close);
      void nextTick(() => {
        if (rootEl.value) focusFirstPanelElement(rootEl.value);
      });
    } else {
      remove(close);
    }
  },
);
</script>

<template>
  <div ref="rootEl" class="overlay" :class="[variantClass, { 'is-open': open }]">
    <div class="scrim" @click="close"></div>
    <slot />
  </div>
</template>
