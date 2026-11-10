import type { App } from 'vue';
import { i18n } from '../i18n';
import { useToast } from '../composables/useToast';

/* 全局 data-copy 委托：点击携带 data-copy 的元素 → 写剪贴板 + 成功 toast。
   与静态版 app.js 全局点击委托同义（演示标记，真实页面由业务逻辑自行复制）。 */
export function clipboardPlugin(_app: App): void {
  const { toast } = useToast();
  document.addEventListener('click', (event) => {
    const host = (event.target as Element | null)?.closest?.('[data-copy]');
    if (!host) return;
    const value = host.getAttribute('data-copy');
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    toast(i18n.global.t('common.copied'), 'ok');
  });
}
