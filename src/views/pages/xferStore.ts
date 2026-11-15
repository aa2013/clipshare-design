import { ref } from 'vue';

/* 传输演示状态（模块单例）：底栏 popover、传输队列弹窗共用同一份清单。
   loop 项是常驻的循环演示（全部停稳后先报「完成」再回「空闲」，随后归零重播，
   保持底栏节奏）；拖拽发送产生一次性项，完成即停在 100%，不参与重播。
   定时器随模块常驻：各消费方的挂载/卸载不必同步。 */

export interface XferItem {
  id: number;
  name: string;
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
/** 循环组全部停稳后的两段停留：先「✓ 传输完成」，再回到版本号空闲态 */
const HOLD_DONE_MS = 3000;
const HOLD_IDLE_MS = 5000;

let uid = 0;
/** 演示推进速率：单项约 6–10s 走完，id 参与错峰 */
function demoRate(id: number): number {
  return 100 / (6000 + (id % 4) * 1200);
}

export const xferItems = ref<XferItem[]>([
  { id: ++uid, name: '季度汇报.pptx', size: '24.6 MB', peerKey: 'd2', direction: 'send', status: 'running', progress: 0, mbps: 2.4, rate: demoRate(uid), loop: true },
  { id: ++uid, name: '产品手册.pdf', size: '8.2 MB', peerKey: 'd1', direction: 'send', status: 'running', progress: 0, mbps: 2.4, rate: demoRate(uid), loop: true },
  { id: ++uid, name: '会议纪要_v3.txt', size: '12 KB', peerKey: 'd2', direction: 'send', status: 'running', progress: 0, mbps: 2.4, rate: demoRate(uid), loop: true },
  { id: ++uid, name: '拍摄脚本.docx', size: '36.1 KB', peerKey: 'd2', direction: 'receive', status: 'running', progress: 0, mbps: 2.4, rate: demoRate(uid), loop: true },
  { id: ++uid, name: '设计素材包.zip', size: '128 MB', peerKey: 'd1', direction: 'receive', status: 'running', progress: 0, mbps: 2.4, rate: demoRate(uid), loop: true },
]);

/** 底栏触发器相位：有任务在跑 → running；全部停稳先报完成再回空闲 */
export const xferPhase = ref<XferPhase>('running');

/** 加入发送队列：拖拽提交的一次性传输（完成即停在 100%） */
export function addSend(files: ReadonlyArray<{ name: string; size: string }>, peerKey: string): void {
  for (const file of files) {
    xferItems.value.push({
      id: ++uid,
      name: file.name,
      size: file.size,
      peerKey,
      direction: 'send',
      status: 'running',
      progress: 0,
      mbps: 2.4,
      rate: demoRate(uid),
      loop: false,
    });
  }
}

/** 停止单个传输：进度冻结在当前值（循环项会在本轮重播时复活） */
export function stopXfer(id: number): void {
  const item = xferItems.value.find((entry) => entry.id === id);
  if (item && item.status === 'running') item.status = 'stopped';
}

let holdMs = 0;

function tick(): void {
  for (const item of xferItems.value) {
    if (item.status !== 'running') continue;
    item.progress = Math.min(100, item.progress + item.rate * TICK_MS);
    item.mbps = Math.max(0.4, 2.4 + Math.sin(item.progress / 5 + item.id * 2.1) * 0.4);
    if (item.progress >= 100) item.status = 'done';
  }
  if (xferItems.value.some((item) => item.status === 'running')) {
    holdMs = 0;
    xferPhase.value = 'running';
    return;
  }
  /* 全部停稳：两段停留走完即把循环组归零重播（一次性项保持完成态不动） */
  holdMs += TICK_MS;
  const loops = xferItems.value.filter((item) => item.loop);
  if (loops.length && holdMs >= HOLD_DONE_MS + HOLD_IDLE_MS) {
    holdMs = 0;
    for (const item of loops) {
      item.status = 'running';
      item.progress = 0;
    }
    xferPhase.value = 'running';
  } else {
    xferPhase.value = holdMs < HOLD_DONE_MS ? 'done' : 'idle';
  }
}

setInterval(tick, TICK_MS);
