<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

/* 品牌调色盘（评审工具，浮在右上角）：五个关键色实时改写 tokens 变量 +
   AA 对比度读数 + 预设四档；持久化 localStorage，样式与操作逻辑对齐旧评审页。 */
const { t } = useI18n();

const STORAGE_KEY = 'cs-brand-tune';
const AA_TEXT = 4.5;
const AA_KNOB = 3;

type TunerKey = 'brand' | 'fill' | 'strong' | 'soft' | 'track';

const DEFAULTS: Record<TunerKey, string> = {
  brand: '#4262B8', fill: '#4E71C6', strong: '#3D549E', soft: '#CFDAF6', track: '#4E71C6',
};
/* 旧默认软色/轨道偏灰或偏青，已改为更实的同相淡蓝：仅迁移仍是旧默认的项，用户自定义值不动 */
const LEGACY_DEFAULTS: Partial<Record<TunerKey, string[]>> = {
  soft: ['#DCEAF5', '#E5E9F5', '#E1E8FB'], track: ['#5D81D0'],
};
const PRESETS: Record<string, Record<TunerKey, string>> = {
  settled: DEFAULTS,
  deep: { brand: '#1E40AF', fill: '#1D4ED8', strong: '#1E3A8A', soft: '#E8EFFE', track: '#1E40AF' },
  navy: { brand: '#1E3A8A', fill: '#2563EB', strong: '#172554', soft: '#E9EFFC', track: '#1E3A8A' },
  official: { brand: '#1D4ED8', fill: '#2563EB', strong: '#1E40AF', soft: '#E9F1FE', track: '#1D4ED8' },
};
const VARS: Record<TunerKey, string> = {
  brand: '--brand', fill: '--brand-fill', strong: '--brand-fill-strong',
  soft: '--brand-soft', track: '--switch-track-on',
};
const ROWS: Array<{ key: TunerKey; label: string; readout?: 'brand' | 'fill' | 'soft' | 'track' }> = [
  { key: 'brand', label: 'l1', readout: 'brand' },
  { key: 'fill', label: 'l2', readout: 'fill' },
  { key: 'strong', label: 'l3' },
  { key: 'soft', label: 'l4', readout: 'soft' },
  { key: 'track', label: 'l5', readout: 'track' },
];

function initialState(): Record<TunerKey, string> {
  const state = { ...DEFAULTS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored = JSON.parse(raw) as Partial<Record<TunerKey, string>>;
      for (const key of Object.keys(LEGACY_DEFAULTS) as TunerKey[]) {
        const value = stored[key];
        if (value && LEGACY_DEFAULTS[key]?.includes(value)) stored[key] = DEFAULTS[key];
      }
      Object.assign(state, stored);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    /* 解析失败按默认色 */
  }
  return state;
}

const state = reactive<Record<TunerKey, string>>(initialState());
/** 默认收起：调色盘是评审工具，不该一进页面就把内容顶出视野 */
const collapsed = ref(true);

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function ratio(a: string, b: string): number {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** 与 tokens 的 --brand-soft-ink 同配方：主色 80% + 深蓝 20%，选中态文字比主色深一档 */
function inkFor(brand: string): string {
  const fg = [1, 3, 5].map((i) => parseInt(brand.slice(i, i + 2), 16));
  const bg = [0x14, 0x20, 0x3f];
  return `#${fg.map((v, i) => Math.round(v * 0.8 + bg[i] * 0.2).toString(16).padStart(2, '0')).join('')}`;
}

const readouts = computed<Record<string, { ratio: number; label: string; min: number }>>(() => ({
  brand: { ratio: ratio(state.brand, '#FFFFFF'), label: t('component.tuner.vsWhite'), min: AA_TEXT },
  fill: { ratio: ratio('#FFFFFF', state.fill), label: t('component.tuner.whiteText'), min: AA_TEXT },
  soft: { ratio: ratio(inkFor(state.brand), state.soft), label: t('component.tuner.textOnSoft'), min: AA_TEXT },
  track: { ratio: ratio('#FFFFFF', state.track), label: t('component.tuner.knobOnTrack'), min: AA_KNOB },
}));

/** 调色变量写入的样式元素 id：用样式表而非内联，才能按明暗分作用域写值 */
const STYLE_ID = 'cs-brand-tune-style';

/* 内联写 <html style> 会盖过 html.theme-dark 里的同名变量，导致暗色下
   brand-soft 仍是亮色值（选中项在暗色里翻白底、文字失去对比）。
   改为写 <style>：亮色直接用调色值；暗色把文字档/淡底按比例混色，
   推导出与 tokens 暗色档同量级的浅品牌色与深淡底，调色盘在暗色下同样有效。 */
function apply(): void {
  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  const light = (Object.keys(VARS) as TunerKey[]).map((key) => `${VARS[key]}: ${state[key]};`).join(' ');  /* 暗色档由同一组输入推导：文字档提亮混白、淡底压深混窗口底，
     填充档与轨道本身是实心色，明暗通用，直接沿用 */
  const dark = [
    `${VARS.brand}: color-mix(in srgb, ${state.brand} 45%, #FFFFFF);`,
    `${VARS.fill}: ${state.fill};`,
    `${VARS.strong}: ${state.strong};`,
    `${VARS.soft}: color-mix(in srgb, ${state.brand} 32%, #0C0E11);`,
    `${VARS.track}: ${state.track};`,
  ].join(' ');
  el.textContent = `:root:not(.theme-dark) { ${light} }\nhtml.theme-dark { ${dark} }`;
}

watch(state, () => {
  apply();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* 隐私模式下忽略 */
  }
});

onMounted(apply);

function usePreset(name: string): void {
  Object.assign(state, PRESETS[name]);
}
</script>

<template>
  <!-- 外层只负责定位；收起/展开两种形态各自带自己的材质与阴影，
       用 Transition 在两者之间过渡（缩放 + 淡入淡出），不会出现半截面板 -->
  <aside class="tuner" :aria-label="t('component.tuner.title')">
    <Transition name="tuner" mode="out-in">
      <!-- 收起态：整块是一个只有调色盘图标的圆角按钮，点击即整体展开。
           不用内层按钮承接事件——整块都是命中区，避免「点了但没点到图标」 -->
      <button
        v-if="collapsed"
        key="fab"
        class="tuner-fab"
        type="button"
        :aria-label="t('component.tuner.expand')"
        :title="t('component.tuner.title')"
        @click="collapsed = false"
      >
        <svg class="icon" aria-hidden="true"><use href="#i-palette" /></svg>
      </button>

      <!-- 展开态：完整面板 -->
      <div v-else key="panel" class="tuner-panel">
        <div class="tuner-head">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-palette" /></svg>
          <span>{{ t('component.tuner.title') }}</span>
          <button class="icon-btn icon-btn--sm" type="button" :aria-label="t('component.tuner.collapse')" @click="collapsed = true">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
          </button>
        </div>
        <div class="tuner-body">
      <div v-for="row in ROWS" :key="row.key" class="tuner-row">
        <label :for="`cc-${row.key}`">{{ t(`component.tuner.${row.label}`) }}</label>
        <span
          v-if="row.readout"
          class="cr"
          :class="{ low: readouts[row.readout].ratio < readouts[row.readout].min }"
        >{{ readouts[row.readout].label }} {{ readouts[row.readout].ratio.toFixed(2) }}</span>
        <span v-else class="cr"></span>
        <div class="ctl">
          <input :id="`cc-${row.key}`" v-model="state[row.key]" type="color" />
          <code>{{ state[row.key].toUpperCase() }}</code>
        </div>
      </div>
      <div class="tuner-presets">
        <button
          v-for="name in Object.keys(PRESETS)"
          :key="name"
          class="chip"
          type="button"
          @click="usePreset(name)"
        >{{ t(`component.tuner.p_${name}`) }}</button>
      </div>
      <p class="tuner-hint">{{ t('component.tuner.hint') }}</p>
      <div class="tuner-actions">
        <button class="btn btn--sm tone-plain" type="button" @click="usePreset('settled')">{{ t('component.tuner.reset') }}</button>
      </div>
      </div>
      </div>
    </Transition>
  </aside>
</template>

<style scoped>
.tuner {
  /* 评审工具浮于普通内容之上，但让位于顶栏（z-nav=20）及其内部的语言下拉浮层；
     CSelect 面板渲染在顶栏层叠上下文内，调色盘必须低于顶栏整体才能被下拉盖住。
     外层只管定位与宽度，材质放在两种形态各自的根节点上——
     收起态是 40×40 按钮，展开态是 252 宽面板，共用材质会互相拖累 */
  position: fixed; right: 20px; top: 76px; z-index: calc(var(--z-nav) - 1);
  font-size: var(--fs-100);
}
/* 展开态面板：毛玻璃 + 阴影 + 内边距 */
.tuner-panel {
  width: 252px;
  padding: var(--sp-3);
  border: none;
  border-radius: var(--r);
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--shadow-pop);
}
/* 展开/收起过渡：缩放锚在右上角，视觉上像从调色盘按钮里长出来 */
.tuner-enter-active,
.tuner-leave-active {
  transition: opacity 180ms var(--ease), transform 180ms var(--ease);
  transform-origin: 100% 0;
}
.tuner-enter-from,
.tuner-leave-to {
  opacity: 0;
  transform: scale(0.86);
}
.tuner-head { display: flex; align-items: center; gap: var(--sp-2); font-size: var(--fs-200); font-weight: var(--fw-semibold); }
.tuner-head .icon { color: var(--brand); }
.tuner-head .icon-btn { margin-left: auto; }
/* 收起态：整块是一个 40×40 的圆角图标按钮，尺寸与主 FAB 同档 */
.tuner-fab {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  margin-left: auto;
  padding: 0;
  border: none;
  border-radius: var(--r-lg);
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--shadow-pop);
  color: var(--brand);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease), transform var(--dur-micro) var(--ease);
}
.tuner-fab:hover {
  background: var(--brand-softer);
  transform: translateY(-1px);
}
.tuner-fab .icon {
  width: 20px;
  height: 20px;
}
.tuner-body { margin-top: var(--sp-2); display: flex; flex-direction: column; gap: var(--sp-2); }
.tuner-row { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: var(--sp-1) var(--sp-2); }
.tuner-row label { color: var(--ink-2); }
.tuner-row .ctl { grid-column: 1 / -1; display: flex; align-items: center; gap: var(--sp-2); }
.tuner input[type="color"] {
  width: 40px; height: 28px; padding: 0;
  border: none; border-radius: var(--r-sm); background: none; cursor: pointer;
}
.tuner code { color: var(--muted); font-family: var(--font-mono); font-size: var(--fs-100); }
.tuner .cr { color: var(--success); font-family: var(--font-mono); font-size: var(--fs-100); }
.tuner .cr.low { color: var(--danger); }
.tuner-presets { display: flex; flex-wrap: wrap; gap: var(--sp-1); margin-top: var(--sp-1); }
.tuner-presets .chip { font-size: var(--fs-100); padding: 2px var(--sp-2); }
.tuner-hint { color: var(--muted); line-height: var(--lh-snug); }
.tuner-actions { display: flex; gap: var(--sp-1); margin-top: var(--sp-1); }
</style>
