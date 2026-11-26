<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CardSection from './components/CardSection.vue';
import ButtonsSection from './components/ButtonsSection.vue';
import ChipsSection from './components/ChipsSection.vue';
import InputsSection from './components/InputsSection.vue';
import ChoiceSection from './components/ChoiceSection.vue';
import SliderSection from './components/SliderSection.vue';
import SelectSection from './components/SelectSection.vue';
import DateRangeSection from './components/DateRangeSection.vue';
import MonthRangeSection from './components/MonthRangeSection.vue';
import PopoverSection from './components/PopoverSection.vue';
import ColorPickerSection from './components/ColorPickerSection.vue';
import ToastSection from './components/ToastSection.vue';
import ContextMenuSection from './components/ContextMenuSection.vue';
import SelectionMenuSection from './components/SelectionMenuSection.vue';
import FoldSection from './components/FoldSection.vue';
import SidebarSection from './components/SidebarSection.vue';
import MobileNavSection from './components/MobileNavSection.vue';
import ProgressStatusSection from './components/ProgressStatusSection.vue';
import TooltipSection from './components/TooltipSection.vue';
import DeviceSection from './components/DeviceSection.vue';
import XferSection from './components/XferSection.vue';
import SkeletonSection from './components/SkeletonSection.vue';
import RowsSection from './components/RowsSection.vue';
import CContextMenu from '../components/cs/CContextMenu.vue';
import CToc from '../components/cs/CToc.vue';
import CToastHost from '../components/cs/CToastHost.vue';
import { useContextMenu, type MenuContext, type MenuEntry } from '../composables/useContextMenu';
import { PAGE_TOAST_HOST, toastHostOf, useToast, type ToastType } from '../composables/useToast';

/* 组件库平铺页：全组件一页呈现（对齐旧 08 节），浮层/Toast/右键挂在页级宿主 */
const { t } = useI18n();
const { toast } = useToast();

/** 菜单复用文案和动作，但反馈归属原触发行，而非页级菜单 DOM。 */
function menuToast(key: string, type: ToastType, context?: MenuContext): void {
  toast(t(key), type, toastHostOf(context?.target ?? null) ?? PAGE_TOAST_HOST);
}

/* 右键菜单只注册 labelKey，渲染时翻译——语言切换即时生效，无需重建注册表 */
const CARD_MENU: MenuEntry[] = [
  { icon: 'open_in_new', labelKey: 'common.open', onClick: (context) => menuToast('component.menu.opened', 'ok', context) },
  { icon: 'content_copy', labelKey: 'common.copy', onClick: (context) => menuToast('common.copied', 'ok', context) },
  { icon: 'keep', labelKey: 'component.menu.pin', onClick: (context) => menuToast('component.menu.pinned', 'ok', context) },
  { sep: true },
  { icon: 'delete', labelKey: 'common.delete', danger: true, onClick: (context) => menuToast('component.menu.deleted', 'err', context) },
];

useContextMenu({
  card: CARD_MENU,
  'context-demo': CARD_MENU,
});
</script>

<template>
  <main class="cp">
    <CToc />
    <header class="cp-head">
      <h2><span class="no">08</span>{{ t('nav.components') }}</h2>
      <p class="cp-note">{{ t('componentsPage.note') }}</p>
    </header>
    <div class="cp-stack">
      <CardSection />
      <ButtonsSection />
      <ChipsSection />
      <InputsSection />
      <ChoiceSection />
      <SliderSection />
      <SelectSection />
      <DateRangeSection />
      <MonthRangeSection />
      <PopoverSection />
      <ColorPickerSection />
      <ToastSection />
      <ContextMenuSection />
      <SelectionMenuSection />
      <FoldSection />
      <SidebarSection />
      <MobileNavSection />
      <ProgressStatusSection />
      <TooltipSection />
      <DeviceSection />
      <XferSection />
      <SkeletonSection />
      <RowsSection />
    </div>
    <CContextMenu />
    <CToastHost host-id="page" />
  </main>
</template>

<style scoped>
.cp {
  position: relative; /* 页级右键菜单/toast 的定位容器 */
  max-width: 1100px;
  margin: 0 auto;
  padding: var(--sp-8) var(--sp-6);
}
.cp-head h2 {
  font-size: var(--fs-500);
  font-weight: var(--fw-semibold);
}
.cp-head .no {
  color: var(--brand);
  margin-right: var(--sp-2);
  font-variant-numeric: tabular-nums;
}
.cp-note {
  margin-top: var(--sp-2);
  color: var(--muted);
  font-size: var(--fs-200);
  max-width: 72ch;
}
.cp-stack {
  margin-top: var(--sp-6);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
</style>
