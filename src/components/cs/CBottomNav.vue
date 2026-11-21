<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

/* 底部导航（小屏）：毛玻璃悬浮条（components.css .bottom-nav），
   absolute 锚定最近的 position:relative 祖先（客户端窗口壳 .window）。
   玻璃视觉（.bn-glass）与滑动选中胶囊（.bn-thumb）是兄弟层——
   backdrop-filter 元素互为 backdrop root，胶囊若嵌在玻璃层内只能采样到
   玻璃层的均匀底色，磨砂出不了效果；拆层后胶囊才能透到页面背景。
   选中指示按选中按钮的 offsetLeft/offsetWidth 定位（offsetParent = nav）；
   首次定位不参与过渡（is-ready 门控），避免挂载时从 0 滑入。
   水波纹由插件宿主清单处理。 */
const props = defineProps<{
  /** 条目：图标完整 href + 文案；下标即 modelValue */
  items: ReadonlyArray<{ icon: string; label: string }>;
  modelValue: number;
}>();

const emit = defineEmits<{ 'update:modelValue': [value: number] }>();

const navEl = ref<HTMLElement | null>(null);
const thumb = ref({ left: 0, width: 0 });
const thumbReady = ref(false);

/** 把滑动胶囊对齐到当前选中条目（nav 是定位祖先，offset 即相对条内坐标） */
function placeThumb(): void {
  const nav = navEl.value;
  if (!nav) return;
  const btn = nav.querySelectorAll('button')[props.modelValue] as HTMLElement | undefined;
  if (!btn) return;
  thumb.value = { left: btn.offsetLeft, width: btn.offsetWidth };
}

watch(
  () => props.modelValue,
  () => void nextTick(placeThumb),
);

let ro: ResizeObserver | null = null;
onMounted(() => {
  placeThumb();
  requestAnimationFrame(() => {
    thumbReady.value = true;
  });
  ro = new ResizeObserver(placeThumb);
  ro.observe(navEl.value!);
});
onBeforeUnmount(() => ro?.disconnect());
</script>

<template>
  <nav ref="navEl" class="bottom-nav" role="tablist">
    <span class="bn-glass" aria-hidden="true"></span>
    <span
      class="bn-thumb"
      :class="{ 'is-ready': thumbReady }"
      :style="{ transform: `translateX(${thumb.left}px)`, width: `${thumb.width}px` }"
      aria-hidden="true"
    ></span>
    <button
      v-for="(item, index) in items"
      :key="item.icon"
      type="button"
      role="tab"
      :class="{ 'is-on': index === modelValue }"
      :aria-selected="index === modelValue"
      @click="emit('update:modelValue', index)"
    >
      <svg class="icon" aria-hidden="true"><use :href="item.icon" /></svg>
      <span>{{ item.label }}</span>
    </button>
  </nav>
</template>
