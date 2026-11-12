<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DsSection from './DsSection.vue';

/* 09 明暗对照：用 .theme-light / .theme-dark 两个作用域把同一组 token 固定并排，
   色值从各自作用域实时解析，不写死 */
const { t } = useI18n();

const TOKENS = [
  'bg', 'surface', 'surface-2', 'surface-3',
  'ink', 'ink-2', 'muted', 'line',
  'brand', 'brand-fill', 'brand-soft',
  'success', 'warning', 'danger', 'info',
  'stage-base',
] as const;

interface Row { token: string; light: string; dark: string }

const lightEl = ref<HTMLElement | null>(null);
const darkEl = ref<HTMLElement | null>(null);
const rows = ref<Row[]>([]);

let canvas: HTMLCanvasElement | null = null;

/** 在指定主题作用域里解析 token，包含 var()/color-mix() 的最终 sRGB 值 */
function resolve(el: HTMLElement | null, token: string): string {
  if (!el) return '';
  const probe = document.createElement('span');
  probe.style.color = `var(--${token})`;
  probe.style.display = 'none';
  el.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  canvas ??= document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return computed.toUpperCase();
  ctx.fillStyle = computed;
  return ctx.fillStyle.toUpperCase();
}

function refresh(): void {
  rows.value = TOKENS.map((token) => ({
    token,
    light: resolve(lightEl.value, token),
    dark: resolve(darkEl.value, token),
  }));
}

onMounted(() => {
  void nextTick(refresh);
});
</script>

<template>
  <DsSection id="themes" no="09" :title="t('ds.sec.themes')" :note="t('ds.note.themes')">
    <div class="theme-grid">
      <div ref="lightEl" class="theme-col theme-light">
        <h4>{{ t('ds.themes.light') }}</h4>
        <div v-for="row in rows" :key="row.token" class="theme-row">
          <span class="theme-swatch"><i :style="{ background: `var(--${row.token})` }"></i></span>
          <code>--{{ row.token }}</code>
          <span class="theme-hex">{{ row.light }}</span>
        </div>
      </div>
      <div ref="darkEl" class="theme-col theme-dark">
        <h4>{{ t('ds.themes.dark') }}</h4>
        <div v-for="row in rows" :key="row.token" class="theme-row">
          <span class="theme-swatch"><i :style="{ background: `var(--${row.token})` }"></i></span>
          <code>--{{ row.token }}</code>
          <span class="theme-hex">{{ row.dark }}</span>
        </div>
      </div>
    </div>
  </DsSection>
</template>
