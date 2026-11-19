<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CCard from '../../components/cs/CCard.vue';
import DemoSection from '../../components/cs/DemoSection.vue';
import { useToast } from '../../composables/useToast';

/* Card 演示：两种材质并排；毛玻璃放在 mesh 底上才看得出透光。
   交互卡单独一张，验证 click / long-press / contextmenu 三个事件与水波纹开关。 */
const { t } = useI18n();
const { toast } = useToast();

function onClick(): void {
  toast(t('component.card.clicked'), 'ok');
}

function onLongPress(): void {
  toast(t('component.card.longPressed'), 'warn');
}

function onContext(event: MouseEvent): void {
  event.preventDefault();
  toast(t('component.card.rightClicked'), 'err');
}
</script>

<template>
  <DemoSection :title="t('component.card.title')" :desc="t('component.card.desc')">
    <div class="card-stage">
      <CCard class="card-sample">
        <h4>{{ t('component.card.plain') }}</h4>
        <p class="muted">{{ t('component.card.sampleDesc') }}</p>
      </CCard>
      <CCard class="card-sample" tone="glass">
        <h4>{{ t('component.card.glass') }}</h4>
        <p class="muted">{{ t('component.card.sampleDesc') }}</p>
      </CCard>
      <CCard
        class="card-sample card-sample--full"
        ripple
        role="button"
        tabindex="0"
        @click="onClick"
        @long-press="onLongPress"
        @contextmenu="onContext"
        @keydown.enter.prevent="onClick"
        @keydown.space.prevent="onClick"
      >
        <h4>{{ t('component.card.interactive') }}</h4>
        <p class="muted">{{ t('component.card.interactiveHint') }}</p>
      </CCard>
    </div>
    <div class="card-spec">
      <code>{{ t('component.card.specRadius') }}</code>
      <code>{{ t('component.card.specPad') }}</code>
      <code>{{ t('component.card.specCompact') }}</code>
      <code>{{ t('component.card.specFlush') }}</code>
      <code>{{ t('component.card.specGap') }}</code>
    </div>
  </DemoSection>
</template>

<style scoped>
.card-stage {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-3);
  padding: var(--sp-6);
  overflow: hidden;
  border-radius: var(--r);
  /* 展示毛玻璃需要彩色底：与设计系统 06 节同一套 stage 光晕 */
  background:
    radial-gradient(300px 160px at 15% 20%, var(--stage-cyan), transparent 70%),
    radial-gradient(280px 180px at 70% 80%, var(--stage-violet), transparent 70%),
    var(--surface-2);
}
.card-sample {
  flex: 1;
  min-width: 220px;
}
.card-sample--full {
  flex-basis: 100%;
}
.card-sample h4 {
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}
.card-sample p {
  margin-top: var(--sp-1);
  font-size: var(--fs-200);
}
.card-spec {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
}
.card-spec code {
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--r-sm);
  background: var(--surface-2);
  font-family: var(--font-mono);
  font-size: var(--fs-100);
  color: var(--ink-2);
}
</style>
