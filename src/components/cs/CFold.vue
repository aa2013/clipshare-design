<script setup lang="ts">
/* 折叠面板：标题行（图标 + 标题 + 箭头）+ 内容区，受控展开。
   高度过渡用 grid 的 0fr ↔ 1fr，不需要 JS 量高度，展开收起都不抖；
   箭头只转 90°，折叠朝右、展开朝下。 */
const props = defineProps<{
  open: boolean;
  title: string;
  /** 标题前图标 id（不含 #i- 前缀） */
  icon?: string;
  /** 图标完整 href：需要非 Material 图标（如品牌标）时直接给 #b-* 等，优先于 icon */
  iconHref?: string;
}>();

const emit = defineEmits<{ 'update:open': [value: boolean] }>();

function toggle(): void {
  emit('update:open', !props.open);
}
</script>

<template>
  <section class="c-fold">
    <button class="c-fold-head" type="button" :aria-expanded="open" @click="toggle">
      <svg v-if="icon || iconHref" class="icon icon-sm c-fold-icon" aria-hidden="true"><use :href="iconHref ?? `#i-${icon}`" /></svg>
      <span class="c-fold-title">{{ title }}</span>
      <span class="spacer"></span>
      <svg class="icon icon-sm c-fold-caret" :class="{ 'is-open': open }" aria-hidden="true">
        <use href="#i-keyboard_arrow_down" />
      </svg>
    </button>

    <div class="c-fold-body" :class="{ 'is-open': open }">
      <div class="c-fold-inner">
        <slot />
      </div>
    </div>
  </section>
</template>

<style scoped>
.c-fold {
  display: block;
}
/* 标题行：整行可点、36 高；与侧栏快捷栏同一形态（水波纹由 ripple 插件加） */
.c-fold-head {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  min-height: 36px;
  padding: 0 var(--sp-2);
  border: none;
  border-radius: var(--r);
  background: transparent;
  color: var(--ink-2);
  font-size: var(--fs-200);
  font-weight: var(--fw-semibold);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.c-fold-head:hover {
  background: var(--state-hover);
}
.c-fold-icon {
  color: var(--brand);
}
.c-fold-caret {
  color: var(--muted);
  transform: rotate(-90deg);
  transition: transform var(--dur-micro-lg) var(--ease);
}
.c-fold-caret.is-open {
  transform: rotate(0deg);
}
/* 折叠区：grid 行 0fr ↔ 1fr 做高度过渡，无需 JS 量高度 */
.c-fold-body {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows var(--dur-trans) var(--ease), opacity var(--dur-micro-lg) var(--ease);
}
.c-fold-body.is-open {
  grid-template-rows: 1fr;
  opacity: 1;
}
.c-fold-inner {
  min-height: 0;
  overflow: hidden;
}
</style>
