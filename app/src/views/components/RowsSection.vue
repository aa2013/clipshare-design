<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';

/* 列表行与状态：右键行（菜单见页面级）、复制钮、骨架卡、品牌图标/头像、空态 */
const { t } = useI18n();
</script>

<template>
  <DemoSection :title="t('component.rows.title')" :desc="t('component.rows.desc')">
    <div class="cols">
      <div class="panel">
        <div class="row row--click" data-context="card">
          <span class="app-ico"><svg class="icon bc-wechat"><use href="#b-wechat" /></svg></span>
          <div class="grow">
            <div class="ellipsis t">{{ t('component.rows.row1Title') }}</div>
            <div class="muted s">{{ t('component.rows.row1Meta') }}</div>
          </div>
          <button class="icon-btn icon-btn--sm" type="button" data-copy="验证码 482913" :aria-label="t('common.copy')">
            <svg class="icon icon-sm"><use href="#i-content_copy" /></svg>
          </button>
        </div>
        <div class="row row--click" data-context="card">
          <span class="app-ico"><svg class="icon bc-chrome"><use href="#b-chrome" /></svg></span>
          <div class="grow">
            <div class="ellipsis t">clipshare.coclyun.top/zh-CN…</div>
            <div class="muted s">{{ t('component.rows.row2Meta') }}</div>
          </div>
        </div>
        <div class="skel-card">
          <div class="skel" style="width: 32px; height: 32px; border-radius: var(--r-sm)"></div>
          <div class="col"><div class="skel" style="height: 12px; width: 70%"></div><div class="skel" style="height: 10px; width: 45%"></div></div>
        </div>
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
.grow {
  flex: 1;
  min-width: 0;
}
.t {
  font-size: var(--fs-200);
}
.s {
  font-size: var(--fs-100);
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
