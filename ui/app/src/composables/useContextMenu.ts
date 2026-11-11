import { ref } from 'vue';
import { pushOverlayClose, removeOverlayClose } from './useOverlayStack';

/* 右键菜单：元素标 data-context="key"，页面 setup 里 useContextMenu({ key: items }) 注册。
   全局 contextmenu 委托弹出；点击菜单外/Esc 关闭（菜单入浮层栈，Esc 先关菜单）。
   注册表为模块单例（原型阶段一页一注册，后注册覆盖前者）。
   文案推荐 labelKey（渲染时经 t() 翻译，随语言切换）；label 为现成文本（动态场景）。 */
export interface MenuContext {
  /** 原始触发行；菜单挂载位置不能代表业务操作的所属容器。 */
  target: Element;
}

export interface MenuItem {
  icon?: string;
  label?: string;
  /** i18n key：CContextMenu 渲染时翻译，语言切换即时生效 */
  labelKey?: string;
  danger?: boolean;
  onClick?: (context?: MenuContext) => void;
}

export interface MenuSep {
  sep: true;
}

export type MenuEntry = MenuItem | MenuSep;

export interface MenuState extends MenuContext {
  x: number;
  y: number;
  items: MenuEntry[];
}

const menuState = ref<MenuState | null>(null);
let registry: Record<string, MenuEntry[]> = {};
let bound = false;

function closeMenu(): void {
  menuState.value = null;
  removeOverlayClose(closeMenu);
}

function ensureListeners(): void {
  if (bound) return;
  bound = true;
  document.addEventListener('contextmenu', (event) => {
    const host = (event.target as Element | null)?.closest?.('[data-context]');
    if (!host) return;
    const key = host.getAttribute('data-context');
    const items = (key && registry[key]) || [];
    if (!items.length) return;
    event.preventDefault();
    if (menuState.value) closeMenu();
    menuState.value = {
      target: host,
      x: event.clientX,
      y: event.clientY,
      items: items.map((item) => ({ ...item })),
    };
    pushOverlayClose(closeMenu);
  });
  document.addEventListener('click', (event) => {
    if (menuState.value && !(event.target as Element)?.closest?.('.menu')) closeMenu();
  });
}

export function useContextMenu(menus: Record<string, MenuEntry[]> = {}) {
  ensureListeners();
  /* CContextMenu 组件自身也会无参调用取状态；空注册不覆盖页面已注册的菜单表 */
  if (Object.keys(menus).length) registry = menus;
  return { menuState, closeMenu };
}
