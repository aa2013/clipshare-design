<script setup lang="ts">
/* 设计系统页分节头：编号 + 标题 + 说明（对齐旧评审页 .pv-sec） */
defineProps<{ no: string; id: string; title: string; note?: string }>();
</script>

<template>
  <section :id="id" class="pv-sec">
    <h3><span class="no">{{ no }}</span>{{ title }}</h3>
    <p v-if="note" class="pv-note">{{ note }}</p>
    <slot />
  </section>
</template>
