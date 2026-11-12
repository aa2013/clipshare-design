<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useContextMenu, type MenuItem } from '../../composables/useContextMenu';

/* 渲染全局右键菜单。页面在定位容器内挂一个 <CContextMenu />；
   item 点击后先关菜单再执行回调。文案渲染时经 t() 翻译（labelKey），语言切换即时生效。
   菜单用 fixed 定位直接吃鼠标的视口坐标：宿主页面结构各异（有的定位容器在 .window，
   有的根本没有），按容器换算坐标系必然错位，fixed 是唯一对所有页面都稳的方案；
   夹取边界按触发行就近取 .window 矩形——模拟的是 OS 客户端窗口，弹层不能越出窗体。 */
const EDGE = 4;

const { t } = useI18n();
const { menuState, closeMenu } = useContextMenu();
const menuEl = ref<HTMLElement | null>(null);
const pos = ref({ x: 0, y: 0 });

/* 避让夹取：先渲染再量高度。边界优先取触发行所在 .window 的可视矩形，
   窗体被舞台滚动裁掉的部分不可交互，夹到可见部分；无窗体时退回视口 */
watch(
  menuState,
  async (state) => {
    if (!state) return;
    pos.value = { x: state.x, y: state.y };
    await nextTick();
    const el = menuEl.value;
    if (!el) return;
    const win = state.target.closest<HTMLElement>('.window');
    const b = win?.getBoundingClientRect();
    const left = b?.left ?? 0;
    const top = b?.top ?? 0;
    const right = Math.min(b?.right ?? window.innerWidth, window.innerWidth);
    const bottom = Math.min(b?.bottom ?? window.innerHeight, window.innerHeight);
    const px = Math.min(Math.max(state.x, left + EDGE), Math.max(right - el.offsetWidth - EDGE, left + EDGE));
    const py = Math.min(Math.max(state.y, top + EDGE), Math.max(bottom - el.offsetHeight - EDGE, top + EDGE));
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

<style scoped>
/* fixed 定位直接吃鼠标视口坐标：不再依赖页面的定位容器结构。
   z-index 抬到内容之上（与 .menu 的 --z-dropdown 一致或略高） */
.menu {
  position: fixed;
  z-index: calc(var(--z-dropdown) + 5);
}
</style>
