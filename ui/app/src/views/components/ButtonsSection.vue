<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';

const { t } = useI18n();
</script>

<template>
  <DemoSection :title="t('component.buttons.title')" :desc="t('component.buttons.desc')">
    <div class="size-label">Large · 36</div>
    <div class="demo-row">
      <button class="btn btn--lg" type="button">{{ t('component.buttons.primary') }}</button>
      <button class="btn btn--lg tone-plain" type="button">{{ t('component.buttons.plain') }}</button>
      <button class="btn btn--lg tone-danger" type="button">{{ t('component.buttons.danger') }}</button>
      <button class="btn btn--lg" type="button" disabled>{{ t('component.buttons.disabled') }}</button>
      <button class="btn btn--lg" type="button"><svg class="icon"><use href="#i-add" /></svg>{{ t('component.buttons.newRule') }}</button>
    </div>
    <div class="size-label">Medium · 32（{{ t('component.buttons.default') }}）</div>
    <div class="demo-row">
      <button class="btn" type="button">{{ t('component.buttons.primary') }}</button>
      <button class="btn tone-plain" type="button">{{ t('component.buttons.plain') }}</button>
      <button class="btn tone-danger" type="button">{{ t('component.buttons.danger') }}</button>
      <button class="btn" type="button" disabled>{{ t('component.buttons.disabled') }}</button>
      <button class="btn" type="button"><svg class="icon"><use href="#i-sync" /></svg>{{ t('component.buttons.resync') }}</button>
    </div>
    <div class="size-label">Small · 28</div>
    <div class="demo-row">
      <button class="btn btn--sm" type="button">{{ t('component.buttons.primary') }}</button>
      <button class="btn btn--sm tone-plain" type="button">{{ t('component.buttons.plain') }}</button>
      <button class="btn btn--sm tone-danger" type="button">{{ t('component.buttons.danger') }}</button>
      <button class="btn btn--sm" type="button" disabled>{{ t('component.buttons.disabled') }}</button>
      <button class="btn btn--sm" type="button"><svg class="icon"><use href="#i-content_copy" /></svg>{{ t('common.copy') }}</button>
    </div>
    <div class="size-label">{{ t('component.buttons.iconBtns') }} · 32 / 28</div>
    <div class="demo-row">
      <button class="icon-btn" type="button" :aria-label="t('component.menu.more')"><svg class="icon"><use href="#i-more_vert" /></svg></button>
      <button class="icon-btn" type="button" :aria-label="t('common.copy')"><svg class="icon"><use href="#i-content_copy" /></svg></button>
      <button class="icon-btn is-on" type="button" :aria-label="t('component.menu.pinned')"><svg class="icon"><use href="#i-keep-fill" /></svg></button>
      <button class="icon-btn icon-btn--sm" type="button" :aria-label="t('component.menu.more')"><svg class="icon"><use href="#i-more_horiz" /></svg></button>
    </div>
  </DemoSection>
</template>
