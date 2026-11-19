<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CColorPicker from '../../components/cs/CColorPicker.vue';
import DemoSection from '../../components/cs/DemoSection.vue';

/* 色块选择：触发器与预置色档、自定义取色、起点/终点两种面板对齐 */
const { t } = useI18n();

const TONES = ['info', 'success', 'warning', 'danger', 'brand'] as const;
type Tone = (typeof TONES)[number];

const TONE_LABEL_KEY: Record<Tone, string> = {
  brand: 'component.colorPicker.toneBrand',
  info: 'component.colorPicker.toneInfo',
  success: 'component.colorPicker.toneSuccess',
  warning: 'component.colorPicker.toneWarning',
  danger: 'component.colorPicker.toneDanger',
};

/** 预置色档：品牌色取填充档，语义色取实色档 */
function toneVar(tone: Tone): string {
  return tone === 'brand' ? 'var(--brand-fill)' : `var(--${tone})`;
}

const colorOptions = computed(() =>
  TONES.map((tone) => ({ value: tone, color: toneVar(tone), label: t(TONE_LABEL_KEY[tone]) })),
);

/* 两个示例共享同一选中值：任一处改色，另一处立即同步 */
const tone = ref<Tone>('success');
const custom = ref('');

/** input[type=color] 需要具体色值，从品牌填充 token 读取，避免写死裸 hex */
const customFallback = getComputedStyle(document.documentElement).getPropertyValue('--brand-fill').trim();

const currentLabel = computed(() => custom.value || t(TONE_LABEL_KEY[tone.value]));

function setTone(value: string): void {
  const next = TONES.find((candidate) => candidate === value);
  if (next) tone.value = next;
}

function setCustom(value: string): void {
  custom.value = value;
}
</script>

<template>
  <DemoSection :title="t('component.colorPicker.title')" :desc="t('component.colorPicker.desc')">
    <div class="color-demos">
      <!-- 行内触发：色块在前、名称居中、当前值贴右 -->
      <div class="color-demo">
        <span class="demo-label">{{ t('component.colorPicker.inline') }}</span>
        <div class="pick-row">
          <CColorPicker
            :model-value="tone"
            :custom-value="custom"
            :options="colorOptions"
            :custom-label="t('component.colorPicker.custom')"
            :custom-fallback="customFallback"
            :trigger-label="t('component.colorPicker.trigger')"
            @update:model-value="setTone"
            @update:custom-value="setCustom"
          />
          <span class="pick-name">{{ t('component.colorPicker.tagName') }}</span>
          <span class="pick-value">{{ t('component.colorPicker.current', { name: currentLabel }) }}</span>
        </div>
      </div>

      <!-- 终点对齐：触发器贴右缘，面板右缘对齐，适合右侧工具栏 -->
      <div class="color-demo">
        <span class="demo-label">{{ t('component.colorPicker.alignEnd') }}</span>
        <div class="pick-row pick-row--end">
          <span class="pick-name">{{ t('component.colorPicker.tagName') }}</span>
          <CColorPicker
            align="end"
            :model-value="tone"
            :custom-value="custom"
            :options="colorOptions"
            :custom-label="t('component.colorPicker.custom')"
            :custom-fallback="customFallback"
            :trigger-label="t('component.colorPicker.trigger')"
            @update:model-value="setTone"
            @update:custom-value="setCustom"
          />
        </div>
      </div>
    </div>
    <p class="note">{{ t('component.colorPicker.note') }}</p>
  </DemoSection>
</template>

<style scoped>
.color-demos {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--sp-6);
}
.color-demo {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.demo-label {
  font-size: var(--fs-100);
  color: var(--muted);
}
.pick-row {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-width: 236px;
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r-sm);
  background: var(--surface-2);
}
.pick-name {
  font-size: var(--fs-200);
}
.pick-value {
  margin-left: auto;
  font-size: var(--fs-100);
  color: var(--muted);
}
.pick-row--end .pick-name {
  flex: 1;
  text-align: right;
}
.note {
  margin-top: var(--sp-3);
  font-size: var(--fs-100);
  color: var(--muted);
}
</style>
