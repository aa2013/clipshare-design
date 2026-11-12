import { reactive } from 'vue';

/* 确认弹窗：Promise<boolean> 语义与静态版 CS.confirm 一致；
   CConfirmDialog 绑定本状态渲染，破坏性操作 danger 红色确认钮。 */
export interface ConfirmOptions {
  title?: string;
  message?: string;
  danger?: boolean;
  confirmText?: string;
}

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  danger: boolean;
  confirmText: string;
}

const state = reactive<ConfirmState>({
  open: false,
  title: '',
  message: '',
  danger: false,
  confirmText: '',
});

let resolver: ((value: boolean) => void) | null = null;

export function useConfirmDialog() {
  function ask(options: ConfirmOptions = {}): Promise<boolean> {
    state.title = options.title ?? '';
    state.message = options.message ?? '';
    state.danger = options.danger ?? false;
    state.confirmText = options.confirmText ?? '';
    state.open = true;
    return new Promise((resolve) => {
      resolver = resolve;
    });
  }
  function settle(value: boolean): void {
    state.open = false;
    resolver?.(value);
    resolver = null;
  }
  return { state, ask, settle };
}
