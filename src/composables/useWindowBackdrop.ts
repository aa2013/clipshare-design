import { ref } from 'vue';

/** 模拟客户端窗口的背景模式：mesh = 渐变光晕，plain = 纯色底。
    只作用于窗口自身，不影响网页的舞台背景。 */
export type WindowBackdrop = 'mesh' | 'plain';

const STORAGE_KEY = 'cs-win-backdrop';
const PLAIN_CLASS = 'win-bg-plain';

/** 框架（顶栏 / 侧栏 / 底栏）底色是否清空：清空后三处只剩渐变，用于对比层次 */
const CHROME_STORAGE_KEY = 'cs-win-chrome-clear';
const CHROME_CLEAR_CLASS = 'win-chrome-clear';

const backdrop = ref<WindowBackdrop>('mesh');
const chromeClear = ref(false);
let initialized = false;

function apply(value: WindowBackdrop): void {
  backdrop.value = value;
  document.documentElement.classList.toggle(PLAIN_CLASS, value === 'plain');
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* 隐私模式下写入失败可忽略 */
  }
}

function applyChrome(clear: boolean): void {
  chromeClear.value = clear;
  document.documentElement.classList.toggle(CHROME_CLEAR_CLASS, clear);
  try {
    localStorage.setItem(CHROME_STORAGE_KEY, clear ? '1' : '0');
  } catch {
    /* 隐私模式下写入失败可忽略 */
  }
}

function initial(): WindowBackdrop {
  /* URL 参数 bg=plain|mesh 优先于 localStorage，便于评审时固定观感 */
  const query = /bg=(plain|mesh)/.exec(window.location.search);
  if (query) return query[1] as WindowBackdrop;
  try {
    return localStorage.getItem(STORAGE_KEY) === 'plain' ? 'plain' : 'mesh';
  } catch {
    return 'mesh';
  }
}

function initialChrome(): boolean {
  /* URL 参数 chrome=0|1 同样优先 */
  const query = /chrome=(0|1)/.exec(window.location.search);
  if (query) return query[1] === '1';
  try {
    const stored = localStorage.getItem(CHROME_STORAGE_KEY);
    /* 默认清空框架底色：窗口默认呈现纯玻璃观感，需要实色框架时才关掉 */
    return stored === null ? true : stored === '1';
  } catch {
    return true;
  }
}

export function useWindowBackdrop() {
  if (!initialized) {
    initialized = true;
    apply(initial());
    applyChrome(initialChrome());
  }
  function toggle(): void {
    apply(backdrop.value === 'mesh' ? 'plain' : 'mesh');
  }
  function toggleChrome(): void {
    applyChrome(!chromeClear.value);
  }
  return { backdrop, chromeClear, toggle, toggleChrome };
}
