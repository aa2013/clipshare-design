import { reactive } from 'vue';

/* 全局 toast 队列：CToastHost 负责渲染，业务代码 useToast().toast() 触发。
   时序与静态版一致：停留 2600ms → .is-out 播 220ms 退场 → 移除。 */
export type ToastType = 'ok' | 'err' | 'warn';

export interface ToastItem {
  id: number;
  message: string;
  type?: ToastType;
  leaving: boolean;
}

const TOAST_LIFETIME = 2600;
const TOAST_EXIT = 220;

const items = reactive<ToastItem[]>([]);
let seq = 0;

export function useToast() {
  function toast(message: string, type?: ToastType): void {
    const id = ++seq;
    items.push({ id, message, type, leaving: false });
    window.setTimeout(() => {
      const item = items.find((t) => t.id === id);
      if (!item) return;
      item.leaving = true;
      window.setTimeout(() => {
        const idx = items.findIndex((t) => t.id === id);
        if (idx >= 0) items.splice(idx, 1);
      }, TOAST_EXIT);
    }, TOAST_LIFETIME);
  }
  return { items, toast };
}
