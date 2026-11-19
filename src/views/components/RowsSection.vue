<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CListRow from '../../components/cs/CListRow.vue';
import CSkeleton from '../../components/cs/CSkeleton.vue';
import DemoSection from '../../components/cs/DemoSection.vue';

/* 列表行与状态：三槽列表行（图标/主内容/动作）、复制钮、骨架行、品牌图标/头像、空态 */
const { t } = useI18n();
</script>

<template>
  <DemoSection :title="t('component.rows.title')" :desc="t('component.rows.desc')">
    <div class="cols">
      <div class="panel">
        <CListRow ripple clickable data-context="card">
          <template #icon>
            <svg class="icon bc-wechat" aria-hidden="true"><use href="#b-wechat" /></svg>
          </template>
          <span class="c-list-row-title ellipsis">{{ t('component.rows.row1Title') }}</span>
          <span class="c-list-row-desc">{{ t('component.rows.row1Meta') }}</span>
          <template #action>
            <button class="icon-btn icon-btn--sm" type="button" data-copy="验证码 482913" :aria-label="t('common.copy')">
              <svg class="icon icon-sm"><use href="#i-content_copy" /></svg>
            </button>
          </template>
        </CListRow>
        <CListRow ripple clickable data-context="card">
          <template #icon>
            <svg class="icon bc-chrome" aria-hidden="true"><use href="#b-chrome" /></svg>
          </template>
          <span class="c-list-row-title ellipsis">clipshare.coclyun.top/zh-CN…</span>
          <span class="c-list-row-desc">{{ t('component.rows.row2Meta') }}</span>
        </CListRow>
        <CListRow>
          <template #icon><CSkeleton :width="32" :height="32" /></template>
          <CSkeleton width="70%" :height="12" />
          <CSkeleton width="45%" :height="10" />
        </CListRow>
      </div>
      <div class="col">
        <div class="demo-row">
          <span class="app-ico"><svg class="icon bc-telegram"><use href="#b-telegram" /></svg></span>
          <span class="app-ico"><svg class="icon bc-visualstudiocode"><use href="#b-visualstudiocode" /></svg></span>
          <span class="app-ico"><svg class="icon bc-bilibili"><use href="#b-bilibili" /></svg></span>
          <span class="app-ico"><svg class="icon bc-github"><use href="#b-github" /></svg></span>
          <span class="app-ico" style="color: var(--ink-2)">{{ t('component.rows.spareTile') }}</span>
          <span class="avatar">K</span>
        </div>
        <div class="empty">
          <svg class="icon"><use href="#i-search_off" /></svg>
          <h4>{{ t('component.rows.emptyTitle') }}</h4>
          <p>{{ t('component.rows.emptyDesc') }}</p>
        </div>
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.cols {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-6);
  align-items: flex-start;
}
.panel {
  flex: 1;
  max-width: 300px;
  min-width: 260px;
  padding: var(--sp-2);
  background: var(--surface-2);
  border-radius: var(--r);
  overflow: hidden;
}
.col {
  flex: 1;
  max-width: 300px;
  min-width: 240px;
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
</style>
