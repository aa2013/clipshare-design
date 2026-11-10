import { ref } from 'vue';

/** 明暗主题单例状态：html.theme-dark 驱动 tokens.css 全套变量切换 */
export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'cs-theme';
const DARK_CLASS = 'theme-dark';

const dark = ref(false);
let initialized = false;

function apply(value: boolean): void {
  dark.value = value;
  document.documentElement.classList.toggle(DARK_CLASS, value);
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'dark' : 'light');
  } catch {
    /* 隐私模式下写入失败可忽略 */
  }
}

function initialDark(): boolean {
  /* URL 参数 theme=(dark|light) 优先于 localStorage，便于评审时固定主题 */
  const queryTheme = /theme=(dark|light)/.exec(window.location.search);
  if (queryTheme) return queryTheme[1] === 'dark';
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

export function useTheme() {
  if (!initialized) {
    initialized = true;
    apply(initialDark());
  }
  function toggle(): void {
    apply(!dark.value);
  }
  return { dark, toggle };
}
