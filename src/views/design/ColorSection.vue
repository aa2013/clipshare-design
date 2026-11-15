<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTheme } from '../../composables/useTheme';
import DsSection from './DsSection.vue';

/* 01 色彩：语义分组色样 + 实时 WCAG 对比度读数（随主题切换/调色盘刷新） */
const { t } = useI18n();
const { dark } = useTheme();

/* 主题类切换后 getComputedStyle 才反映新值，nextTick 后 bump 触发重算 */
const tick = ref(0);
watch(dark, () => {
  void nextTick(() => {
    tick.value++;
  });
});

function tokenValue(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** 用临时元素 + canvas 把 token（含 color-mix / var 引用）解析成可计算的 rgba */
let colorCanvas: HTMLCanvasElement | null = null;
function resolveColor(name: string): Rgba | null {
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  colorCanvas ??= document.createElement('canvas');
  const ctx = colorCanvas.getContext('2d');
  if (!ctx) return parseColor(computed);
  ctx.fillStyle = computed;
  return parseColor(ctx.fillStyle);
}

function formatColor(name: string): string {
  const c = resolveColor(name);
  if (!c) return tokenValue(name).toUpperCase();
  const hex = `#${[c.r, c.g, c.b]
    .map((v) => Math.round(v).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
  if (c.a < 1) return `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${Number(c.a.toFixed(2))})`;
  return hex;
}

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(str: string): Rgba | null {
  let m = /^#([0-9a-f]{6})$/i.exec(str);
  if (m) {
    return {
      r: parseInt(m[1].slice(0, 2), 16),
      g: parseInt(m[1].slice(2, 4), 16),
      b: parseInt(m[1].slice(4, 6), 16),
      a: 1,
    };
  }
  m = /^#([0-9a-f]{3})$/i.exec(str);
  if (m) {
    return {
      r: parseInt(m[1][0] + m[1][0], 16),
      g: parseInt(m[1][1] + m[1][1], 16),
      b: parseInt(m[1][2] + m[1][2], 16),
      a: 1,
    };
  }
  m = /rgba?\(([^)]+)\)/i.exec(str);
  if (m) {
    const p = m[1].split(',').map((s) => parseFloat(s));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  /* color-mix() 在现代 Chromium 里解析为 color(srgb r g b / a)，分量是 0–1 */
  m = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/i.exec(str);
  if (m) {
    return {
      r: parseFloat(m[1]) * 255,
      g: parseFloat(m[2]) * 255,
      b: parseFloat(m[3]) * 255,
      a: m[4] ? parseFloat(m[4]) : 1,
    };
  }
  return null;
}

function luminance(c: Rgba): number {
  const f = [c.r, c.g, c.b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
}

/* 透明底色先合成到白/黑上再算，保证读数可复现 */
function contrast(fgName: string, bgName: string): number | null {
  const fg = resolveColor(fgName);
  const bg = resolveColor(bgName);
  if (!fg || !bg) return null;
  const comp = (c: Rgba, onto: Rgba): Rgba => ({
    r: c.r * c.a + onto.r * (1 - c.a),
    g: c.g * c.a + onto.g * (1 - c.a),
    b: c.b * c.a + onto.b * (1 - c.a),
    a: 1,
  });
  const f = fg.a < 1 ? comp(fg, { r: 255, g: 255, b: 255, a: 1 }) : fg;
  const b = bg.a < 1 ? comp(bg, { r: 17, g: 20, b: 24, a: 1 }) : bg;
  const l1 = luminance(f);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function cr(fg: string, bg: string): { text: string; ok: boolean } {
  void tick.value; /* 注册依赖：主题/调色后重算 */
  const r = contrast(`--${fg}`, `--${bg}`);
  if (r === null) return { text: '', ok: true };
  const ok = r >= 4.5;
  return { text: `${r.toFixed(2)}${ok ? ' ✓' : ' ✗'}`, ok };
}

function hex(name: string): string {
  void tick.value;
  return formatColor(`--${name}`);
}

const PAIRS: Array<[string, string]> = [
  ['muted', 'bg'],
  ['muted', 'surface-2'],
  ['ink', 'bg'],
  ['ink-2', 'bg'],
  ['brand', 'bg'],
  ['brand-soft-ink', 'brand-soft'],
  ['on-brand', 'brand-fill'],
  ['on-brand', 'brand-fill-strong'],
  ['warning', 'warning-soft'],
  ['danger', 'danger-soft'],
  ['info', 'info-soft'],
];
const pairs = computed(() => {
  void tick.value;
  return PAIRS.map(([fg, bg]) => {
    const r = contrast(`--${fg}`, `--${bg}`) ?? 0;
    return { fg, bg, r: r.toFixed(2), ok: r >= 4.5 };
  });
});
</script>

<template>
  <DsSection id="color" no="01" :title="t('ds.sec.color')" :note="t('ds.note.color')">
    <div class="sw-group">
      <h4>{{ t('ds.color.g1') }} <span>{{ t('ds.color.g1s') }}</span></h4>
      <div class="sw-grid">
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--bg)"></div></div>
          <div class="sw-meta"><span class="sw-name">bg <span class="cr" :class="cr('ink', 'bg').ok ? 'ok' : 'low'">{{ cr('ink', 'bg').text }}</span></span>
            <span class="sw-hex">{{ hex('bg') }}</span><span class="sw-use">{{ t('ds.color.uBg') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--surface)"></div></div>
          <div class="sw-meta"><span class="sw-name">surface</span>
            <span class="sw-hex">{{ hex('surface') }}</span><span class="sw-use">{{ t('ds.color.uSurface') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--surface-2)"></div></div>
          <div class="sw-meta"><span class="sw-name">surface-2</span>
            <span class="sw-hex">{{ hex('surface-2') }}</span><span class="sw-use">{{ t('ds.color.uSurface2') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--surface-3)"></div></div>
          <div class="sw-meta"><span class="sw-name">surface-3</span>
            <span class="sw-hex">{{ hex('surface-3') }}</span><span class="sw-use">{{ t('ds.color.uSurface3') }}</span></div></div>
      </div>
    </div>

    <div class="sw-group">
      <h4>{{ t('ds.color.g2') }} <span>{{ t('ds.color.g2s') }}</span></h4>
      <div class="sw-grid">
        <div class="sw" v-for="row in [
          { tok: 'ink', cls: 'var(--ink)', use: 'uInk' },
          { tok: 'ink-2', cls: 'var(--ink-2)', use: 'uInk2' },
          { tok: 'muted', cls: 'var(--muted)', use: 'uMuted' },
          { tok: 'faint', cls: 'var(--faint)', use: 'uFaint' },
        ]" :key="row.tok">
          <div class="sw-chip"><div class="sw-fill" style="background: var(--surface)"><span class="sample-text" :style="{ color: row.cls }">{{ t('ds.color.sample') }}</span></div></div>
          <div class="sw-meta">
            <span class="sw-name">{{ row.tok }}
              <span v-if="row.tok === 'faint'" class="cr exempt">—</span>
              <span v-else class="cr" :class="cr(row.tok, 'surface').ok ? 'ok' : 'low'">{{ cr(row.tok, 'surface').text }}</span>
            </span>
            <span class="sw-hex">{{ hex(row.tok) }}</span><span class="sw-use">{{ t(`ds.color.${row.use}`) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="sw-group">
      <h4>{{ t('ds.color.g3') }} <span>{{ t('ds.color.g3s') }}</span></h4>
      <div class="sw-grid">
        <div class="sw"><div class="sw-chip"><div class="sw-fill center" style="background: var(--brand-fill)"><span class="fill-label" style="color: var(--on-brand)">{{ t('ds.color.fillLabel') }}</span></div></div>
          <div class="sw-meta"><span class="sw-name">brand-fill / on-brand <span class="cr" :class="cr('on-brand', 'brand-fill').ok ? 'ok' : 'low'">{{ cr('on-brand', 'brand-fill').text }}</span></span>
            <span class="sw-hex">{{ hex('brand-fill') }}</span><span class="sw-use">{{ t('ds.color.uBrandFill') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--surface)"><span class="sample-text" style="color: var(--brand)">{{ t('ds.color.brandSample') }}</span></div></div>
          <div class="sw-meta"><span class="sw-name">brand <span class="cr" :class="cr('brand', 'surface').ok ? 'ok' : 'low'">{{ cr('brand', 'surface').text }}</span></span>
            <span class="sw-hex">{{ hex('brand') }}</span><span class="sw-use">{{ t('ds.color.uBrand') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--brand-soft)"><span class="sample-text" style="color: var(--brand-soft-ink)">{{ t('ds.color.softSample') }}</span></div></div>
          <div class="sw-meta"><span class="sw-name">brand-soft <span class="cr" :class="cr('brand-soft-ink', 'brand-soft').ok ? 'ok' : 'low'">{{ cr('brand-soft-ink', 'brand-soft').text }}</span></span>
            <span class="sw-hex">{{ hex('brand-soft') }}</span><span class="sw-use">{{ t('ds.color.uBrandSoft') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill center" style="background: linear-gradient(92deg, var(--grad-a), var(--grad-b))"><span class="fill-label" style="color: #fff">ClipShare</span></div></div>
          <div class="sw-meta"><span class="sw-name">grad-a → grad-b</span>
            <span class="sw-hex">A {{ hex('grad-a') }} · B {{ hex('grad-b') }}</span><span class="sw-use">{{ t('ds.color.uGrad') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--brand-2)"></div></div>
          <div class="sw-meta"><span class="sw-name">brand-2</span>
            <span class="sw-hex">{{ hex('brand-2') }}</span><span class="sw-use">{{ t('ds.color.uBrand2') }}</span></div></div>
      </div>
    </div>

    <div class="sw-group">
      <h4>{{ t('ds.color.g6') }} <span>{{ t('ds.color.g6s') }}</span></h4>
      <div class="sw-grid">
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--brand-soft)"><span class="sample-text" style="color: var(--brand-soft-ink)">{{ t('ds.color.softInkSample') }}</span></div></div>
          <div class="sw-meta"><span class="sw-name">brand-soft-ink</span>
            <span class="sw-hex">{{ hex('brand-soft-ink') }}</span><span class="sw-use">{{ t('ds.color.uBrandSoftInk') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--brand-softer)"><span class="sample-text" style="color: var(--brand)">{{ t('ds.color.hoverSample') }}</span></div></div>
          <div class="sw-meta"><span class="sw-name">brand-softer</span>
            <span class="sw-hex">{{ hex('brand-softer') }}</span><span class="sw-use">{{ t('ds.color.uBrandSofter') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: linear-gradient(var(--brand-hover-bg), var(--brand-hover-bg)), var(--surface)"><span class="sample-text" style="color: var(--brand-soft-ink)">{{ t('ds.color.hoverSample') }}</span></div></div>
          <div class="sw-meta"><span class="sw-name">brand-hover-bg</span>
            <span class="sw-hex">{{ hex('brand-hover-bg') }}</span><span class="sw-use">{{ t('ds.color.uBrandHover') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--overlay-panel-bg)"></div></div>
          <div class="sw-meta"><span class="sw-name">overlay-panel-bg</span>
            <span class="sw-hex">{{ hex('overlay-panel-tint-from') }} → {{ hex('overlay-panel-tint-to') }}</span><span class="sw-use">{{ t('ds.color.uOverlayPanel') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: linear-gradient(135deg, var(--dialog-panel-from), var(--dialog-panel-to))"></div></div>
          <div class="sw-meta"><span class="sw-name">dialog-panel</span>
            <span class="sw-hex">{{ hex('dialog-panel-from') }} → {{ hex('dialog-panel-to') }} · blur {{ tokenValue('--dialog-panel-blur') }}</span><span class="sw-use">{{ t('ds.color.uDialogPanel') }}</span></div></div>
      </div>
    </div>

    <div class="sw-group">
      <h4>{{ t('ds.color.g7') }} <span>{{ t('ds.color.g7s') }}</span></h4>
      <div class="sw-grid">
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--stage-base)"></div></div>
          <div class="sw-meta"><span class="sw-name">stage-base</span>
            <span class="sw-hex">{{ hex('stage-base') }}</span><span class="sw-use">{{ t('ds.color.uStageBase') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--stage-cyan)"></div></div>
          <div class="sw-meta"><span class="sw-name">stage-cyan</span>
            <span class="sw-hex">grad-a · 34%</span><span class="sw-use">{{ t('ds.color.uStageCyan') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--stage-violet)"></div></div>
          <div class="sw-meta"><span class="sw-name">stage-violet</span>
            <span class="sw-hex">grad-b · 28%</span><span class="sw-use">{{ t('ds.color.uStageViolet') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--stage-blue)"></div></div>
          <div class="sw-meta"><span class="sw-name">stage-blue</span>
            <span class="sw-hex">primary · 20%</span><span class="sw-use">{{ t('ds.color.uStageBlue') }}</span></div></div>
      </div>
      <div class="mesh-preview" :aria-label="t('ds.color.stageSample')"></div>
    </div>

    <div class="sw-group">
      <h4>{{ t('ds.color.g8') }} <span>{{ t('ds.color.g8s') }}</span></h4>
      <div class="sw-grid">
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--switch-track-off)"><span class="sample-text" style="color: var(--switch-knob-off)">Off</span></div></div>
          <div class="sw-meta"><span class="sw-name">switch-track-off</span>
            <span class="sw-hex">{{ hex('switch-track-off') }}</span><span class="sw-use">{{ t('ds.color.uSwitchOff') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--switch-track-off)"><span style="display:block;width:22px;height:22px;border-radius:999px;background:var(--switch-knob-off);margin:auto 4px"></span></div></div>
          <div class="sw-meta"><span class="sw-name">switch-knob-off</span>
            <span class="sw-hex">{{ hex('switch-knob-off') }}</span><span class="sw-use">{{ t('ds.color.uSwitchOff') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--switch-track-on)"><span class="sample-text" style="color: var(--switch-knob-on)">On</span></div></div>
          <div class="sw-meta"><span class="sw-name">switch-track-on</span>
            <span class="sw-hex">{{ hex('switch-track-on') }}</span><span class="sw-use">{{ t('ds.color.uSwitchOn') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--switch-track-on)"><span style="display:block;width:22px;height:22px;border-radius:999px;background:var(--switch-knob-on);margin:auto 4px"></span></div></div>
          <div class="sw-meta"><span class="sw-name">switch-knob-on</span>
            <span class="sw-hex">{{ hex('switch-knob-on') }}</span><span class="sw-use">{{ t('ds.color.uSwitchOn') }}</span></div></div>
      </div>
    </div>

    <div class="sw-group">
      <h4>{{ t('ds.color.g4') }} <span>{{ t('ds.color.g4s') }}</span></h4>
      <div class="sw-grid">
        <div class="sw" v-for="row in [
          { tok: 'warning', soft: 'var(--warning-soft)', cls: 'var(--warning)', sample: 'ds.color.warningSample', use: 'uWarning' },
          { tok: 'danger', soft: 'var(--danger-soft)', cls: 'var(--danger)', sample: 'ds.color.dangerSample', use: 'uDanger' },
          { tok: 'info', soft: 'var(--info-soft)', cls: 'var(--info)', sample: 'ds.color.infoSample', use: 'uInfo' },
          { tok: 'online', soft: 'var(--online-soft)', cls: 'var(--online)', sample: 'ds.color.onlineSample', use: 'uOnline' },
        ]" :key="row.tok">
          <div class="sw-chip"><div class="sw-fill" :style="{ background: row.soft }"><span class="sample-text" :style="{ color: row.cls }">{{ t(row.sample) }}</span></div></div>
          <div class="sw-meta">
            <span class="sw-name">{{ row.tok }} <span class="cr" :class="cr(row.tok, row.tok + '-soft').ok ? 'ok' : 'low'">{{ cr(row.tok, row.tok + '-soft').text }}</span></span>
            <span class="sw-hex">{{ hex(row.tok) }}</span><span class="sw-use">{{ t(`ds.color.${row.use}`) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="sw-group">
      <h4>{{ t('ds.color.g5') }} <span>{{ t('ds.color.g5s') }}</span></h4>
      <div class="sw-grid">
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--ink); box-shadow: inset 0 -8px 0 var(--line)"></div></div>
          <div class="sw-meta"><span class="sw-name">line</span>
            <span class="sw-hex">{{ hex('line') }}</span><span class="sw-use">{{ t('ds.color.uLine') }}</span></div></div>
        <div class="sw"><div class="sw-chip"><div class="sw-fill" style="background: var(--ink); box-shadow: inset 0 -8px 0 var(--line-2)"></div></div>
          <div class="sw-meta"><span class="sw-name">line-2</span>
            <span class="sw-hex">{{ hex('line-2') }}</span><span class="sw-use">{{ t('ds.color.uLine2') }}</span></div></div>
      </div>
      <div class="pair-list">
        <span v-for="p in pairs" :key="p.fg + p.bg" class="pair-item">
          {{ p.fg }}/{{ p.bg }} <b :class="{ low: !p.ok }">{{ p.r }}</b>
        </span>
      </div>
    </div>
  </DsSection>
</template>
