<script setup lang="ts">
import CCard from './CCard.vue';

/* 组件库平铺分节：一张内容卡 + 小标题/描述 */
defineProps<{ title?: string; desc?: string }>();
</script>

<template>
  <CCard as="section" class="d-sec">
    <header v-if="title" class="d-sec-head">
      <h3>{{ title }}</h3>
      <p v-if="desc">{{ desc }}</p>
    </header>
    <slot />
  </CCard>
</template>

<style scoped>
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
