<script setup lang="ts">
import { useI18n } from 'vue-i18n';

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
      <RouterLink v-for="c in cards" :key="c.to" class="home-card" :to="c.to">
        <h2>{{ t(c.titleKey) }}</h2>
        <p>{{ t(c.descKey) }}</p>
      </RouterLink>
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
  gap: var(--sp-4);
}
.home-card {
  display: block;
  background: var(--surface);
  border-radius: var(--r);
  padding: var(--sp-6);
  text-decoration: none;
  transition: background-color var(--dur-micro) var(--ease);
}
.home-card:hover {
  background: var(--brand-softer);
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
