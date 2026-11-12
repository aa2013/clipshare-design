import { createI18n } from 'vue-i18n';
import zhCN from './locales/zh-CN.json';
import enUS from './locales/en-US.json';

export type AppLocale = 'zh-CN' | 'en-US';

export const LOCALES: Array<{ value: AppLocale; label: string }> = [
  { value: 'zh-CN', label: '中文' },
  { value: 'en-US', label: 'English' },
];

function initialLocale(): AppLocale {
  const saved = localStorage.getItem('cs-locale');
  return saved === 'en-US' ? 'en-US' : 'zh-CN';
}

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale(),
  fallbackLocale: 'zh-CN',
  messages: {
    'zh-CN': zhCN,
    'en-US': enUS,
  },
});

export function setLocale(locale: AppLocale): void {
  i18n.global.locale.value = locale;
  localStorage.setItem('cs-locale', locale);
  document.documentElement.setAttribute('lang', locale);
}
