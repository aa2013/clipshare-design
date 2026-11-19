<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CCard from '../components/cs/CCard.vue';

const { t } = useI18n();

const cards = [
  { to: '/design-system', titleKey: 'home.cards.designSystem.title', descKey: 'home.cards.designSystem.desc' },
  { to: '/components', titleKey: 'home.cards.components.title', descKey: 'home.cards.components.desc' },
  { to: '/layout', titleKey: 'home.cards.layout.title', descKey: 'home.cards.layout.desc' },
  { to: '/pages', titleKey: 'home.cards.pages.title', descKey: 'home.cards.pages.desc' },
] as const;
</script>

<template>
  <main class="home">
    <section class="home-hero">
      <h1>{{ t('app.title') }}</h1>
      <p>{{ t('home.desc') }}</p>
    </section>
    <section class="home-grid">
      <CCard v-for="c in cards" :key="c.to" class="home-card">
        <RouterLink class="home-link" :to="c.to">
          <h2>{{ t(c.titleKey) }}</h2>
          <p>{{ t(c.descKey) }}</p>
        </RouterLink>
      </CCard>
    </section>
  </main>
</template>

<style scoped>
.home {
  max-width: 1100px;
  margin: 0 auto;
  padding: var(--sp-8) var(--sp-6);
}
.home-hero h1 {
  font-size: var(--fs-600);
  font-weight: var(--fw-bold);
  background: linear-gradient(92deg, var(--grad-a), var(--grad-b));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.home-hero p {
  color: var(--ink-2);
  margin-top: var(--sp-2);
}
.home-grid {
  margin-top: var(--sp-8);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--sp-3);
}
.home-card {
  transition: background-color var(--dur-micro) var(--ease);
}
.home-card:hover {
  background: var(--brand-softer);
}
.home-link {
  display: block;
  /* 链接铺满卡片内边距，整卡可点 */
  margin: calc(var(--sp-3) * -1);
  padding: var(--sp-3);
  border-radius: var(--r);
}
.home-card h2 {
  font-size: var(--fs-400);
  font-weight: var(--fw-semibold);
  color: var(--brand);
}
.home-card p {
  margin-top: var(--sp-2);
  color: var(--ink-2);
  font-size: var(--fs-200);
}
</style>
