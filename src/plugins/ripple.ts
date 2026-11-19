import type { App } from 'vue';

/* 全站水波纹：document 级委托（与静态版 app.js 同源）。
   宿主清单在此维护——新增可点击组件时补进这里即可。
   下拉选择（CSelect）的触发器用 .btn、选项行用 .menu-item，两者已在本清单内。
   侧栏快捷栏条目、折叠标题（CFold）、管理入口、底部入口、改色按钮都是可点击项，一并纳入。
   卡片的水波纹已收进 CCard、列表行收进 CListRow，均由 ripple prop 控制，不再走这里。 */
const RIPPLE_HOSTS =
  '.btn, .icon-btn, .fab, .switch, .choice, .nav-item, .chip:not(.chip--static), ' +
  '.menu-item, .tab, .seg > button, .bottom-nav a, ' +
  '.c-fold-head, .sb-d-item, .sb-d-manage, .sb-d-foot-item, .sb-d-swatch-btn, ' +
  '[data-ripple]';

/** 直径 = 点击点到最远角距离 × 2，保证覆盖整个元素 */
function spawnRipple(host: Element, x: number, y: number): void {
  const rect = host.getBoundingClientRect();
  const span = document.createElement('span');
  span.className = 'ripple';
  const far = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
  const d = far * 2;
  span.style.width = span.style.height = `${d}px`;
  span.style.left = `${x - d / 2}px`;
  span.style.top = `${y - d / 2}px`;
  host.appendChild(span);
  span.addEventListener('animationend', () => span.remove());
}

function onPointerDown(event: PointerEvent): void {
  const host = (event.target as Element | null)?.closest?.(RIPPLE_HOSTS);
  if (!host || (host as HTMLButtonElement).disabled) return;
  const rect = host.getBoundingClientRect();
  spawnRipple(host, event.clientX - rect.left, event.clientY - rect.top);
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const host = (event.target as Element | null)?.closest?.(RIPPLE_HOSTS);
  if (!host || (host as HTMLButtonElement).disabled) return;
  const rect = host.getBoundingClientRect();
  spawnRipple(host, rect.width / 2, rect.height / 2);
}

export function ripplePlugin(_app: App): void {
  document.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('keydown', onKeyDown);
}
