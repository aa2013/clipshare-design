import type { App } from 'vue';
import { i18n } from '../i18n';
import { PAGE_TOAST_HOST, pushToast, toastHostOf } from '../composables/useToast';

/* 全局 data-copy 委托：点击携带 data-copy 的元素 → 写剪贴板 + 成功 toast。
   与静态版 app.js 全局点击委托同义（演示标记，真实页面由业务逻辑自行复制）。
   插件层没有组件上下文，无法 inject 宿主，因此按 DOM 就近找该按钮所在容器的宿主：
   同页有多个宿主（页级 + 迷你演示窗）时，复制反馈才会落在用户视线内的那个容器里。 */
export function clipboardPlugin(_app: App): void {
  document.addEventListener('click', (event) => {
    const host = (event.target as Element | null)?.closest?.('[data-copy]');
    if (!host) return;
    const value = host.getAttribute('data-copy');
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    const target = toastHostOf(host);
    pushToast(i18n.global.t('common.copied'), 'ok', target ?? PAGE_TOAST_HOST);
  });
}
