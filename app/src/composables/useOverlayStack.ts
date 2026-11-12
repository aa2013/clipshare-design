import { onBeforeUnmount } from 'vue';

/* 浮层栈：Esc 关最上层（右键菜单也入栈，保证「先关菜单再关浮层」次序）。
   栈本身是模块级纯函数 API（菜单等非组件场景也要用）；组件层再包 useOverlayStack。 */
export type OverlayClose = () => void;

const FOCUS_DELAY = 80;

const stack: OverlayClose[] = [];
let escBound = false;

function ensureEscListener(): void {
  if (escBound) return;
  escBound = true;
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (stack.length) stack[stack.length - 1]();
  });
}

export function pushOverlayClose(close: OverlayClose): void {
  stack.push(close);
}

export function removeOverlayClose(close: OverlayClose): void {
  const idx = stack.indexOf(close);
  if (idx >= 0) stack.splice(idx, 1);
}

/** 聚焦面板内第一个可聚焦元素（对齐静态版 open 后 80ms 聚焦） */
export function focusFirstPanelElement(panel: ParentNode): void {
  window.setTimeout(() => {
    panel
      .querySelector<HTMLElement>('button, [href], input, select, textarea')
      ?.focus({ preventScroll: true });
  }, FOCUS_DELAY);
}

/** 组件用：注册浮层 closer，卸载时兜底出栈 */
export function useOverlayStack() {
  ensureEscListener();
  const closers: OverlayClose[] = [];
  function push(close: OverlayClose): void {
    pushOverlayClose(close);
    closers.push(close);
  }
  function remove(close: OverlayClose): void {
    removeOverlayClose(close);
    const own = closers.indexOf(close);
    if (own >= 0) closers.splice(own, 1);
  }
  onBeforeUnmount(() => {
    closers.splice(0).forEach((close) => removeOverlayClose(close));
  });
  return { push, remove };
}
