import { inject, provide, reactive, onMounted, onUnmounted, type InjectionKey } from 'vue';

/* toast 队列：按宿主（hostId）分槽，每个 CToastHost 只渲染自己那一槽。
   同一个页面里可以有多个宿主（例如组件库页的页级宿主 + 迷你演示窗内的宿主），
   一次 toast() 只进一个槽，因此只会被渲染一次。
   时序与静态版一致：停留 2600ms → .is-out 播 220ms 退场 → 移除。 */
export type ToastType = 'ok' | 'err' | 'warn';

export interface ToastItem {
  id: number;
  message: string;
  type?: ToastType;
  leaving: boolean;
}

/** 页级宿主（不在任何 .window 容器内的页面）使用的固定槽位 */
export const PAGE_TOAST_HOST = 'page';

const TOAST_LIFETIME = 2600;
const TOAST_EXIT = 220;

const queues = new Map<string, ToastItem[]>();
let seq = 0;

/** 取（必要时创建）指定宿主的消息队列；宿主重复挂载不会清空已入队的消息 */
export function getToastQueue(hostId: string): ToastItem[] {
  let queue = queues.get(hostId);
  if (!queue) {
    queue = reactive<ToastItem[]>([]);
    queues.set(hostId, queue);
  }
  return queue;
}

/**
 * 向指定宿主投递一条 toast。
 * @param hostId 目标宿主；缺省为页级槽
 */
export function pushToast(message: string, type: ToastType | undefined, hostId: string = PAGE_TOAST_HOST): void {
  const queue = getToastQueue(hostId);
  const id = ++seq;
  queue.push({ id, message, type, leaving: false });
  window.setTimeout(() => {
    const item = queue.find((t) => t.id === id);
    if (!item) return;
    item.leaving = true;
    window.setTimeout(() => {
      const idx = queue.findIndex((t) => t.id === id);
      if (idx >= 0) queue.splice(idx, 1);
    }, TOAST_EXIT);
  }, TOAST_LIFETIME);
}

/* 组件注入仅向提供者的后代生效，不覆盖兄弟组件。
   CToastHost 是叶子渲染器时，兄弟触发点须显式指定槽位或按 DOM 承载容器解析。 */

/** 某个宿主对外暴露的投递句柄：宿主自己知道 hostId，调用方不必再传 */
export interface ToastHostHandle {
  hostId: string;
  /** 宿主根节点，用于按 DOM 就近比选 */
  el: () => HTMLElement | null;
  show: (message: string, type?: ToastType) => void;
}

/** 同一容器树内已挂载的宿主集合 */
export interface ToastHostGroup {
  handles: Map<string, ToastHostHandle>;
}

export const TOAST_HOST_KEY: InjectionKey<ToastHostGroup> = Symbol('cs-toast-host');

/**
 * 从元素向上找最近的、登记过的 toast 宿主。
 * 嵌套宿主时取更深的一个（两个宿主根都在目标祖先链上，contains 都会为真）。
 *
 * @param group 由 useToastGroup 在 setup 中取得的分组，可为 null
 * @param target 触发点元素（通常是点击目标）
 */
export function nearestToastHost(group: ToastHostGroup | null, target: Element | null): ToastHostHandle | null {
  return nearestIn(getHandles(group), target);
}

/**
 * 全局登记表：按 hostId 汇总所有已挂载宿主的根节点。
 * 供没有组件上下文的地方（如 plugins/clipboard 的 document 委托）按 DOM 就近定位宿主。
 */
const globalHosts = new Map<string, ToastHostHandle>();

/**
 * 按 DOM 就近找某个元素所在的 toast 宿主槽。
 * 没有组件上下文可用（插件、原生事件委托）时用它；组件内优先用 useToast()。
 *
 * @param target 触发点元素
 * @returns 宿主 hostId；找不到返回 null，由调用方退回页级槽
 */
export function toastHostOf(target: Element | null): string | null {
  return nearestIn([...globalHosts.values()], target)?.hostId ?? null;
}

/** 沿目标祖先链逐层匹配承载容器，嵌套时始终优先最近一层。 */
function nearestIn(handles: ToastHostHandle[], target: Element | null): ToastHostHandle | null {
  for (let node = target; node; node = node.parentElement) {
    const handle = handles.find((candidate) => candidate.el() === node);
    if (handle) return handle;
  }
  return null;
}

function getHandles(group: ToastHostGroup | null): ToastHostHandle[] {
  return group ? [...group.handles.values()] : [];
}

/**
 * CToastHost 专用：把本宿主登记并下发到自身组件树。
 * 必须在 setup 中调用，子组件的 inject 才拿得到。
 *
 * @param handle 宿主句柄；`el` 延迟取根节点（挂载后才有值）
 */
export function provideToastHost(handle: ToastHostHandle): void {
  const group: ToastHostGroup = { handles: new Map([[handle.hostId, handle]]) };
  provide(TOAST_HOST_KEY, group);
  onMounted(() => globalHosts.set(handle.hostId, handle));
  onUnmounted(() => {
    group.handles.delete(handle.hostId);
    if (globalHosts.get(handle.hostId) === handle) globalHosts.delete(handle.hostId);
  });
}

/**
 * 取当前组件所在容器树里的 toast 宿主分组。
 * 必须在 setup 中调用：inject 依赖组件上下文的 provides 链，异步回调里再调用拿不到。
 */
export function useToastGroup(): ToastHostGroup | null {
  return inject(TOAST_HOST_KEY, null);
}

/** 本容器树内最近宿主的 hostId；不在任何宿主树内则视为页级 */
export function useToastHostId(): string {
  return useToastGroup()?.handles.values().next().value?.hostId ?? PAGE_TOAST_HOST;
}

/**
 * 业务侧投递入口。
 * @param hostId 显式指定宿主；省略时用所在容器树里的宿主，再不行退回页级槽
 */
export function useToast(hostId?: string) {
  const resolved = hostId ?? useToastHostId();

  /** 投递一条 toast；overrideHostId 仅在必要时指定别的槽 */
  function toast(message: string, type?: ToastType, overrideHostId?: string): void {
    pushToast(message, type, overrideHostId ?? resolved);
  }

  return { items: getToastQueue(resolved), toast };
}
