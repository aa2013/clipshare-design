<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CFold from '../../components/cs/CFold.vue';
import DemoSection from '../../components/cs/DemoSection.vue';

/* 折叠面板演示：左侧展开态（快捷栏同构）、右侧折叠态（筛选摘要）。
   两组默认一开一合，方便同时对比箭头方向与内容区的收起形态。 */
const { t } = useI18n();

const quickOpen = ref(true);
const filterOpen = ref(false);

const QUICK_ITEMS = ['all', 'work', 'link'] as const;
const FILTER_ITEMS = ['date', 'device', 'tag'] as const;
</script>

<template>
  <DemoSection :title="t('component.fold.title')" :desc="t('component.fold.desc')">
    <div class="fold-demos">
      <!-- 展开态：标题 + 可点条目 + 管理入口，与侧栏快捷栏同构 -->
      <div class="fold-demo">
        <CFold v-model:open="quickOpen" :title="t('component.fold.quick')" icon="bolt">
          <div class="fold-list">
            <button v-for="item in QUICK_ITEMS" :key="item" class="fold-item" type="button">
              <i class="fold-swatch" :class="`is-${item}`" aria-hidden="true"></i>
              <span>{{ t(`component.fold.${item}`) }}</span>
            </button>
          </div>
          <button class="fold-manage" type="button">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-tune" /></svg>
            {{ t('component.fold.manage') }}
          </button>
        </CFold>
      </div>

      <!-- 折叠态：内容整体收起到 0fr，标题行保留 -->
      <div class="fold-demo">
        <CFold v-model:open="filterOpen" :title="t('component.fold.filter')" icon="filter_alt">
          <div class="fold-list">
            <div v-for="item in FILTER_ITEMS" :key="item" class="fold-row">
              <span class="fold-row-label">{{ t(`component.fold.${item}`) }}</span>
              <span class="fold-row-value">{{ t(`component.fold.${item}Value`) }}</span>
            </div>
          </div>
        </CFold>
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.fold-demos {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  align-items: start;
  gap: var(--sp-6);
}
/* 演示容器给一点底色，折叠收起后仍能看出面板的宽度 */
.fold-demo {
  padding: var(--sp-2);
  border-radius: var(--r);
  background: var(--surface-2);
}
.fold-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 0 var(--sp-1);
}
.fold-item {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  min-height: 36px;
  padding: 0 var(--sp-2);
  border: none;
  border-radius: var(--r);
  background: transparent;
  color: var(--ink-2);
  font-size: var(--fs-200);
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.fold-item:hover {
  background: var(--state-hover);
}
.fold-swatch {
  width: 8px;
  height: 8px;
  border-radius: 2px;
}
.fold-swatch.is-all {
  background: var(--brand-fill);
}
.fold-swatch.is-work {
  background: var(--info);
}
.fold-swatch.is-link {
  background: var(--success);
}
.fold-manage {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  min-height: 32px;
  padding: 0 var(--sp-2);
  border: none;
  border-radius: var(--r);
  background: transparent;
  color: var(--muted);
  font-size: var(--fs-100);
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease), color var(--dur-micro) var(--ease);
}
.fold-manage:hover {
  background: var(--state-hover);
  color: var(--ink-2);
}
/* 筛选摘要行：标签在左、值在右，值用辅助色 */
.fold-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  min-height: 32px;
  padding: 0 var(--sp-2);
  font-size: var(--fs-100);
}
.fold-row-label {
  color: var(--muted);
}
.fold-row-value {
  color: var(--ink-2);
  text-align: right;
}
</style>
