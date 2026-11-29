import type { App } from 'vue';

/* 全站水波纹：document 级委托（与静态版 app.js 同源）。
   宿主清单在此维护——新增可点击组件时补进这里即可。
   下拉选择（CSelect）的触发器用 .btn、选项行用 .menu-item，两者已在本清单内。
   侧栏底部入口、色块选择触发器都是可点击项，一并纳入。
   卡片的水波纹已收进 CCard、列表行收进 CListRow、色块行收进 CSwatchRow，
   均由 ripple prop 控制，不再走这里。 */
const RIPPLE_HOSTS =
  '.btn, .icon-btn, .fab, .switch, .choice, .nav-item, .chip:not(.chip--static), ' +
  '.menu-item, .tab, .seg > button, .bottom-nav button, ' +
  '.c-fold-head, .sb-d-foot-item, .c-color-trigger, .cdate-clip, ' +
  '[data-ripple]';

/** 直径：默认 = 点击点到最远角距离 × 2（铺满元素）；
    center 档 = 短边 × 1.5（日期/月/年格的居中扩散圈，允许溢出格外淡出） */
function spawnRipple(host: Element, x: number, y: number, centered: boolean): void {
  const rect = host.getBoundingClientRect();
  const span = document.createElement('span');
  span.className = 'ripple';
  const d = centered
    ? Math.min(rect.width, rect.height) * 1.5
    : Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y)) * 2;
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
  const centered = host.matches('[data-ripple="center"]');
  const x = centered ? rect.width / 2 : event.clientX - rect.left;
  const y = centered ? rect.height / 2 : event.clientY - rect.top;
  spawnRipple(host, x, y, centered);
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const host = (event.target as Element | null)?.closest?.(RIPPLE_HOSTS);
  if (!host || (host as HTMLButtonElement).disabled) return;
  const rect = host.getBoundingClientRect();
  const centered = host.matches('[data-ripple="center"]');
  spawnRipple(host, rect.width / 2, rect.height / 2, centered);
}

export function ripplePlugin(_app: App): void {
  document.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('keydown', onKeyDown);
}
