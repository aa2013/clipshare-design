<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<template>
  <main class="sv">
    <h1>{{ t('nav.shellVariants') }}</h1>
    <p class="wip">{{ t('placeholder.wip') }}</p>
  </main>
</template>

<style scoped>
.sv {
  max-width: 1100px;
  margin: 0 auto;
  padding: var(--sp-8) var(--sp-6);
}
.sv h1 {
  font-size: var(--fs-500);
  font-weight: var(--fw-semibold);
}
.wip {
  margin-top: var(--sp-3);
  color: var(--warning);
  font-size: var(--fs-200);
}
</style>
