<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CToastHost from '../../components/cs/CToastHost.vue';
import type { SidebarSync } from './sidebarData';

/* 桌面端窗口壳：标题栏（窗口点 / 应用标识 / 同步状态）+ 主体 + FAB + 浮层槽 + toast 宿主。
   窗口自带 toast 槽位，同页出现多个窗口时不会重复渲染。
   浮层槽用普通 <slot name>，调用方再以 <template #overlays> 传入：模板插槽与 v-slot 不能并存，
   所以调用方的本地化文案由 useSidebarLabels 在 setup 里自行取得，不通过插槽 props 下发。 */
const props = withDefaults(
  defineProps<{
    /** toast 宿主槽位标识，同页唯一 */
    hostId: string;
    /** 标题栏同步状态汇总 */
    sync: SidebarSync;
    /** FAB 的无障碍标签；空串表示不渲染 FAB */
    fabLabel?: string;
    /** FAB 的纵向偏移：底部有状态条时上抬，避免压住状态条 */
    fabOffset?: string;
    /** 窗口根节点附加类：用于调整标题栏或窗口级样式 */
    winClass?: string;
  }>(),
  { fabLabel: '', fabOffset: '', winClass: '' },
);

/** 新建动作交由调用方处理 */
const emit = defineEmits<{ new: [] }>();

const { t } = useI18n();

/* 顶部状态文案：有未同步条目时说「N 条待同步」，全部同步后才说「全部已同步」 */
const syncText = computed(() =>
  props.sync.pending > 0 ? t('sidebar.sync.pending', { n: props.sync.pending }) : t('sidebar.sync.done'),
);

/** FAB 偏移只在传了值时才生效，避免覆盖 .fab 的默认 bottom */
const fabStyle = computed(() => (props.fabOffset ? { bottom: props.fabOffset } : undefined));
</script>

<template>
  <div class="window window--desktop sb-window" :class="winClass">
    <header class="win-bar">
      <div class="win-dots" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="win-brand"><span class="win-logo"></span><b>ClipShare</b></div>
      <div class="win-status">
        <span class="dot" :class="sync.pending > 0 ? '' : 'ok'"></span>{{ syncText }}
      </div>
      <!-- 标题栏尾部动作（可选），如主题切换；不传则只有同步状态 -->
      <slot name="bar-end" />
    </header>
    <div class="win-body">
      <slot />
    </div>
    <button v-if="fabLabel" class="fab is-shown" type="button" :aria-label="fabLabel" :style="fabStyle" @click="emit('new')">
      <svg class="icon"><use href="#i-add" /></svg>
    </button>
    <!-- 浮层宿主（抽屉/弹窗）：绝对定位覆盖整个窗口，与真实页面同构 -->
    <slot name="overlays" />
    <CToastHost :host-id="hostId" />
  </div>
</template>
