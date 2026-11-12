<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CTooltip from '../../components/cs/CTooltip.vue';
import DemoSection from '../../components/cs/DemoSection.vue';

/* Tooltip 演示：四个方向 + 一组富内容（插槽）。
   内容只读，点击穿透，复杂可交互内容请用 Popover。 */
const { t } = useI18n();

const DIRECTIONS = ['top', 'right', 'bottom', 'left'] as const;
</script>

<template>
  <DemoSection :title="t('component.tooltip.title')" :desc="t('component.tooltip.desc')">
    <div class="tip-grid">
      <CTooltip
        v-for="direction in DIRECTIONS"
        :key="direction"
        :direction="direction"
        :content="t(`component.tooltip.${direction}`)"
      >
        <button class="btn tone-plain" type="button">{{ t(`component.tooltip.${direction}`) }}</button>
      </CTooltip>
    </div>

    <div class="tip-row">
      <CTooltip direction="top">
        <template #content>
          <span class="tip-rich">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-info" /></svg>
            <span class="tip-rich-main">
              <b>{{ t('component.tooltip.richTitle') }}</b>
              <span class="tip-rich-body">{{ t('component.tooltip.richBody') }}</span>
            </span>
          </span>
        </template>
        <button class="btn tone-plain" type="button">{{ t('component.tooltip.rich') }}</button>
      </CTooltip>
    </div>
  </DemoSection>
</template>

<style scoped>
/* 四方向 2×2：每格居中，左右方向浮层有足够横向空地，不压到相邻按钮 */
.tip-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  justify-items: center;
  gap: var(--sp-8);
  /* 给「上方提示」留出浮层高度，避免盖住描述文案 */
  padding-top: var(--sp-10);
}
.tip-row {
  display: flex;
  justify-content: center;
  padding-top: var(--sp-12);
}
/* 富内容：图标 + 两行文字，验证插槽可以放任意结构 */
.tip-rich {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
}
.tip-rich .icon {
  color: var(--brand);
  margin-top: 1px;
}
.tip-rich-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  white-space: normal;
}
.tip-rich-body {
  color: var(--muted);
}
</style>
