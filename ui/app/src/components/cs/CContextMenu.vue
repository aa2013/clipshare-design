<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useContextMenu, type MenuItem } from '../../composables/useContextMenu';

/* 渲染全局右键菜单（菜单定位在所属定位容器内做翻转避让）。
   页面在定位容器内挂一个 <CContextMenu />；item 点击后先关菜单再执行回调。
   文案渲染时经 t() 翻译（labelKey），语言切换即时生效。 */
const EDGE = 4;

const { t } = useI18n();
const { menuState, closeMenu } = useContextMenu();
const menuEl = ref<HTMLElement | null>(null);
const pos = ref({ x: 0, y: 0 });

/* 窗口内翻转避让：先渲染再按容器尺寸夹取（对齐静态版 menu()） */
watch(
  menuState,
  async (state) => {
    if (!state) return;
    pos.value = { x: state.x, y: state.y };
    await nextTick();
    const el = menuEl.value;
    const host = el?.parentElement;
    if (!el || !host) return;
    const rect = host.getBoundingClientRect();
    const px = Math.min(Math.max(state.x - rect.left, EDGE), Math.max(rect.width - el.offsetWidth - EDGE, EDGE));
    const py = Math.min(Math.max(state.y - rect.top, EDGE), Math.max(rect.height - el.offsetHeight - EDGE, EDGE));
    pos.value = { x: px, y: py };
  },
  { deep: true },
);

function isItem(entry: unknown): entry is MenuItem {
  return !(entry as { sep?: boolean }).sep;
}

function labelOf(item: MenuItem): string {
  return item.labelKey ? t(item.labelKey) : (item.label ?? '');
}

/** 关闭菜单前保留原触发来源，鼠标和键盘操作共用同一归属。 */
function onItem(item: MenuItem): void {
  const target = menuState.value?.target;
  closeMenu();
  item.onClick?.(target ? { target } : undefined);
}
</script>

<template>
  <div
    v-if="menuState"
    ref="menuEl"
    class="menu"
    role="menu"
    :style="{ left: pos.x + 'px', top: pos.y + 'px' }"
  >
    <template v-for="(entry, index) in menuState.items" :key="index">
      <div v-if="!isItem(entry)" class="menu-sep" aria-hidden="true"></div>
      <div
        v-else
        class="menu-item"
        :class="{ danger: entry.danger }"
        role="menuitem"
        tabindex="0"
        @click="onItem(entry)"
        @keydown.enter="onItem(entry)"
      >
        <svg v-if="entry.icon" class="icon" aria-hidden="true"><use :href="`#i-${entry.icon}`" /></svg>
        <span>{{ labelOf(entry) }}</span>
      </div>
    </template>
  </div>
</template>
