import { ref } from 'vue';

/* 传输演示状态（模块单例）：底栏 popover、传输队列弹窗共用同一份清单。
   统一规则：任何传输完成 ✓ 后停留 1s 即从清单移除（队列与 popover 同步消失）。
   循环演示项（发送 3 + 接收 2，同速推进保证同刻完成）清空后空闲数秒再整体
   重新播种，底栏节奏 = 传输中 → ✓ 完成 → 版本号空闲 → 新一轮。
   拖拽提交为一次性项，完成后同样 1s 消失。
   定时器随模块常驻：各消费方的挂载/卸载不必同步。 */

export interface XferItem {
  id: number;
  name: string;
  /** 总字节数：进度条里换算「已传输 / 总大小」 */
  bytes: number;
  /** 演示尺寸文案（由 bytes 派生） */
  size: string;
  /** 对端设备键（sidebar.device.<key>） */
  peerKey: string;
  /** 方向：send = 发给对端，receive = 从对端接收 */
  direction: 'send' | 'receive';
  status: 'running' | 'done' | 'stopped';
  /** 0–100 */
  progress: number;
  /** 演示速率（MB/s），围绕基准值浮动 */
  mbps: number;
  /** 引擎内部：推进速率（%/ms）与循环演示标记 */
  rate: number;
  loop: boolean;
}

export type XferPhase = 'running' | 'done' | 'idle';

const TICK_MS = 80;
/** 完成项 ✓ 的展示窗口：1s 后从清单移除 */
const DONE_REMOVE_MS = 1000;
/** 循环组：同速推进、同刻完成；清空后空闲片刻再重新播种 */
const LOOP_FILL_MS = 7000;
const LOOP_IDLE_MS = 3000;

let uid = 0;

/** 字节 → 演示尺寸文案（B/KB/MB/GB，一位小数足够判读） */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes;
  let unit = -1;
  do {
    value /= 1024;
    unit += 1;
  } while (value >= 1024 && unit < units.length - 1);
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

/** 循环演示种子：发送 3 + 接收 2，同一速率推进（同刻完成、同刻清空） */
function loopSeeds(): XferItem[] {
  const rate = 100 / LOOP_FILL_MS;
  const seed = (name: string, bytes: number, peerKey: string, direction: 'send' | 'receive'): XferItem => ({
    id: ++uid,
    name,
    bytes,
    size: formatSize(bytes),
    peerKey,
    direction,
    status: 'running',
    progress: 0,
    mbps: 2.4,
    rate,
    loop: true,
  });
  return [
    seed('季度汇报.pptx', 25800000, 'd2', 'send'),
    seed('产品手册.pdf', 8600000, 'd1', 'send'),
    seed('会议纪要_v3.txt', 12400, 'd2', 'send'),
    seed('拍摄脚本.docx', 37000, 'd2', 'receive'),
    seed('设计素材包.zip', 134217728, 'd1', 'receive'),
  ];
}

export const xferItems = ref<XferItem[]>(loopSeeds());

/** 停稳项的计时（id → 已停留 ms）：走满 DONE_REMOVE_MS 即移除 */
const settledElapsed = new Map<number, number>();
/** 循环组清空后的空闲计时 */
let loopIdleMs = 0;

/** 底栏触发器相位：在跑 → running；有 ✓ → done；全空 → idle（版本号） */
export const xferPhase = ref<XferPhase>('running');

/** 加入发送队列：拖拽提交的一次性传输（完成后 ✓ 停留 1s 即移出清单） */
export function addSend(files: ReadonlyArray<{ name: string; bytes: number }>, peerKey: string): void {
  for (const file of files) {
    xferItems.value.push({
      id: ++uid,
      name: file.name,
      bytes: file.bytes,
      size: formatSize(file.bytes),
      peerKey,
      direction: 'send',
      status: 'running',
      progress: 0,
      mbps: 2.4,
      rate: 100 / (6000 + (uid % 4) * 1200),
      loop: false,
    });
  }
}

/** 停止单个传输：进度冻结在当前值 */
export function stopXfer(id: number): void {
  const item = xferItems.value.find((entry) => entry.id === id);
  if (item && item.status === 'running') item.status = 'stopped';
}

function tick(): void {
  for (const item of xferItems.value) {
    if (item.status !== 'running') continue;
    item.progress = Math.min(100, item.progress + item.rate * TICK_MS);
    item.mbps = Math.max(0.4, 2.4 + Math.sin(item.progress / 5 + item.id * 2.1) * 0.4);
    if (item.progress >= 100) item.status = 'done';
  }
  /* 停稳项停留 1s 即移除：完成项（一次性与循环项同规则）、被停止的循环项；
     一次性项的「已停止」保留展示（用户主动终止的状态，不自动消失） */
  const expired: number[] = [];
  for (const item of xferItems.value) {
    const settled = item.status === 'done' || (item.status === 'stopped' && item.loop);
    if (!settled) continue;
    const elapsed = (settledElapsed.get(item.id) ?? 0) + TICK_MS;
    if (elapsed >= DONE_REMOVE_MS) expired.push(item.id);
    else settledElapsed.set(item.id, elapsed);
  }
  if (expired.length) {
    const drop = new Set(expired);
    xferItems.value = xferItems.value.filter((item) => !drop.has(item.id));
    for (const id of expired) settledElapsed.delete(id);
  }
  /* 相位：在跑 → running；有 ✓ → done；全空 → idle */
  if (xferItems.value.some((item) => item.status === 'running')) {
    xferPhase.value = 'running';
  } else if (xferItems.value.some((item) => item.status === 'done')) {
    xferPhase.value = 'done';
  } else {
    xferPhase.value = 'idle';
  }
  /* 循环组清空后空闲数秒再整体重新播种 */
  if (!xferItems.value.some((item) => item.loop)) {
    loopIdleMs += TICK_MS;
    if (loopIdleMs >= LOOP_IDLE_MS) {
      loopIdleMs = 0;
      xferItems.value = [...xferItems.value, ...loopSeeds()];
    }
  } else {
    loopIdleMs = 0;
  }
}

setInterval(tick, TICK_MS);
