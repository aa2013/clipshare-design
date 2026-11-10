<script setup lang="ts">
/* 组件库平铺分节：一张扁平卡 + 小标题/描述（对齐旧 08 节卡片） */
defineProps<{ title?: string; desc?: string }>();
</script>

<template>
  <section class="d-sec">
    <header v-if="title" class="d-sec-head">
      <h3>{{ title }}</h3>
      <p v-if="desc">{{ desc }}</p>
    </header>
    <slot />
  </section>
</template>

<style scoped>
.d-sec {
  background: var(--surface);
  border-radius: var(--r);
  padding: var(--sp-6);
}
.d-sec-head + * {
  margin-top: var(--sp-4);
}
.d-sec-head h3 {
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}
.d-sec-head p {
  margin-top: var(--sp-1);
  font-size: var(--fs-200);
  color: var(--muted);
}
</style>
