import { ref } from 'vue';

/** 毛玻璃总开关：关闭后全部 backdrop-filter 面板退化为实色底
    （覆盖块在 tokens.css 末尾，窗口框架的实色退化在 sidebar.css）。
    状态持久化 cs-glass；URL 参数 glass=0|1 优先，便于评审时固定观感。 */
const STORAGE_KEY = 'cs-glass';
const GLASS_CLASS = 'glass-off';

const glass = ref(true);
let initialized = false;

function apply(on: boolean): void {
  glass.value = on;
  document.documentElement.classList.toggle(GLASS_CLASS, !on);
  try {
    localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
  } catch {
    /* 隐私模式下写入失败可忽略 */
  }
}

function initial(): boolean {
  /* URL 参数 glass=0|1 同样优先 */
  const query = /glass=(0|1)/.exec(window.location.search);
  if (query) return query[1] === '1';
  try {
    return localStorage.getItem(STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function useGlass() {
  if (!initialized) {
    initialized = true;
    apply(initial());
  }
  function toggle(): void {
    apply(!glass.value);
  }
  return { glass, toggle };
}
