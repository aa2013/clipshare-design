<script setup lang="ts">
import { reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import CSidebar from '../../components/cs/CSidebar.vue';
import CSidebarItem from '../../components/cs/CSidebarItem.vue';
import DemoSection from '../../components/cs/DemoSection.vue';

/* 侧栏演示：同一套数据渲染两实例，左边默认展开、右边默认折叠。
   每个 demo 自带 collapsed / active 状态，可独立切换、对比两套 UI。 */
const { t } = useI18n();

interface DemoState {
  key: 'expanded' | 'collapsed';
  collapsed: boolean;
  active: string;
}

const demos = reactive<DemoState[]>([
  { key: 'expanded', collapsed: false, active: 'history' },
  { key: 'collapsed', collapsed: true, active: 'devices' },
]);

const NAV_ITEMS = [
  { key: 'history', icon: 'history' },
  { key: 'devices', icon: 'devices' },
  { key: 'rules', icon: 'rule' },
] as const;

const FOOT_ITEMS = [{ key: 'settings', icon: 'settings' }] as const;
</script>

<template>
  <DemoSection :title="t('component.sidebar.title')" :desc="t('component.sidebar.desc')">
    <div class="sidebar-demos">
      <div v-for="demo in demos" :key="demo.key" class="sidebar-demo">
        <span class="sidebar-demo-label">{{ t(`component.sidebar.${demo.key}`) }}</span>

        <CSidebar v-model:collapsed="demo.collapsed" class="demo-sidebar">
          <template #brand="{ collapsed: folded, toggle }">
            <header class="demo-brand" :class="{ 'is-rail': folded }">
              <template v-if="!folded">
                <span class="demo-logo" aria-hidden="true"></span>
                <b>ClipShare</b>
                <span class="spacer"></span>
                <button
                  class="icon-btn icon-btn--sm"
                  type="button"
                  :aria-label="t('component.sidebar.collapse')"
                  @click="toggle"
                >
                  <svg class="icon icon-sm"><use href="#i-chevron_left" /></svg>
                </button>
              </template>

              <CSidebarItem v-else :collapsed="folded" :label="t('component.sidebar.expand')">
                <template #collapsed>
                  <button
                    class="demo-rail-btn"
                    type="button"
                    :aria-label="t('component.sidebar.expand')"
                    @click="toggle"
                  >
                    <svg class="icon"><use href="#i-menu" /></svg>
                  </button>
                </template>
              </CSidebarItem>
            </header>
          </template>

          <template #default="{ collapsed: folded }">
            <nav class="demo-nav">
              <CSidebarItem
                v-for="item in NAV_ITEMS"
                :key="item.key"
                :collapsed="folded"
                :label="t(`component.sidebar.${item.key}`)"
              >
                <template #expanded>
                  <button
                    class="demo-nav-item"
                    :class="{ 'is-on': demo.active === item.key }"
                    type="button"
                    @click="demo.active = item.key"
                  >
                    <svg class="icon" aria-hidden="true"><use :href="`#i-${item.icon}`" /></svg>
                    <span>{{ t(`component.sidebar.${item.key}`) }}</span>
                  </button>
                </template>

                <template #collapsed>
                  <button
                    class="demo-rail-btn"
                    :class="{ 'is-on': demo.active === item.key }"
                    type="button"
                    :aria-label="t(`component.sidebar.${item.key}`)"
                    @click="demo.active = item.key"
                  >
                    <svg class="icon" aria-hidden="true"><use :href="`#i-${item.icon}`" /></svg>
                  </button>
                </template>
              </CSidebarItem>
            </nav>

            <div class="demo-blank" aria-hidden="true"></div>
          </template>

          <template #footer="{ collapsed: folded }">
            <CSidebarItem
              v-for="item in FOOT_ITEMS"
              :key="item.key"
              :collapsed="folded"
              :label="t(`component.sidebar.${item.key}`)"
            >
              <template #expanded>
                <button
                  class="demo-nav-item demo-nav-item--foot"
                  :class="{ 'is-on': demo.active === item.key }"
                  type="button"
                  @click="demo.active = item.key"
                >
                  <svg class="icon" aria-hidden="true"><use :href="`#i-${item.icon}`" /></svg>
                  <span>{{ t(`component.sidebar.${item.key}`) }}</span>
                </button>
              </template>

              <template #collapsed>
                <button
                  class="demo-rail-btn"
                  :class="{ 'is-on': demo.active === item.key }"
                  type="button"
                  :aria-label="t(`component.sidebar.${item.key}`)"
                  @click="demo.active = item.key"
                >
                  <svg class="icon" aria-hidden="true"><use :href="`#i-${item.icon}`" /></svg>
                </button>
              </template>
            </CSidebarItem>
          </template>
        </CSidebar>
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.sidebar-demos {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--sp-8);
}
.sidebar-demo {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.sidebar-demo-label {
  font-size: var(--fs-100);
  color: var(--muted);
}
/* 演示壳：给侧栏一块底色和固定高度，折叠前后都能看出面板宽度 */
.demo-sidebar {
  height: 340px;
  padding: var(--sp-3) var(--sp-2) var(--sp-2);
  gap: var(--sp-3);
  border-radius: var(--r);
  background: var(--surface-2);
}
.demo-brand {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: 0 var(--sp-1) 0 var(--sp-2);
}
.demo-brand.is-rail {
  padding: 0;
  justify-content: center;
}
.demo-logo {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: var(--r-sm);
  background: linear-gradient(135deg, var(--grad-a), var(--grad-b));
}
.demo-brand b {
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}
.demo-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
/* 展开态条目：36 高、图标 + 文字，选中态品牌淡底 */
.demo-nav-item {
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
  transition: background-color var(--dur-micro) var(--ease), color var(--dur-micro) var(--ease);
}
.demo-nav-item:hover {
  background: var(--state-hover);
}
.demo-nav-item.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
.demo-nav-item--foot {
  min-height: 40px;
}
/* 折叠态图标钮：40 居中，和真实侧栏同一套状态语言 */
.demo-rail-btn {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  margin: 0 auto;
  border: none;
  border-radius: var(--r);
  background: transparent;
  color: var(--ink-2);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease), color var(--dur-micro) var(--ease);
}
.demo-rail-btn:hover {
  background: var(--state-hover);
}
.demo-rail-btn.is-on {
  background: var(--brand-soft);
  color: var(--brand-soft-ink);
}
.demo-blank {
  flex: 1;
  min-height: var(--sp-6);
}
</style>
