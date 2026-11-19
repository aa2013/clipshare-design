import { computed, ref } from 'vue';
import { ONLINE_DEVICES, type SidebarSync } from '../views/layout/sidebarData';

/* 同步演示循环（模块单例）：推进 → 充满 → 完成提示 → 淡出 → 停留 → 从头重播。
   大屏侧栏与布局页小屏壳共用同一相位，页签切换时演示不断档；
   定时器随模块常驻（同 pages/xferStore 的模式），消费方挂载/卸载不必同步。 */

/** 动画节拍：80ms 够顺滑，也不至于让主线程过忙 */
const TICK_MS = 80;

/** 同步：充满耗时 / 完成提示停留 / 重播前间隔 */
const SYNC_FILL_MS = 8000;
const SYNC_DONE_MS = 2000;
const SYNC_RESTART_MS = 4000;

/** 同步的常驻总量：充满即「全部已同步」 */
export const SYNC_TOTAL = 140;

/** 一条进度的相位：running 推进中 / done 已完成提示 / idle 已淡出待重播 */
export type CyclePhase = 'running' | 'done' | 'idle';

const syncPhase = ref<CyclePhase>('running');
const syncProgress = ref(0);

/** 已完成 / 总数：随进度实时变化 */
const syncDone = computed(() => Math.round(syncProgress.value * SYNC_TOTAL));
const syncPercent = computed(() => Math.round(syncProgress.value * 100));

/** 各设备同步进度演示：140 条按端分摊，整体进度 × 各自系数，多端有先有后；
   某端到 100% 即切换完成态（对勾 + 同步完成），与状态栏同步行同款 */
const DEVICE_SYNC_SHARE = [1.15, 0.92, 1.28] as const;
const DEVICE_SYNC_TOTAL = [56, 46, 38] as const;
const deviceSync = computed(() =>
  ONLINE_DEVICES.map((device, i) => {
    const p = Math.min(1, syncProgress.value * DEVICE_SYNC_SHARE[i]);
    const total = DEVICE_SYNC_TOTAL[i];
    return {
      ...device,
      total,
      done: Math.round(p * total),
      percent: Math.round(p * 100),
      complete: p >= 1,
    };
  }),
);

/** 同步的计时累加器（填充用时 / 停留计时） */
let syncElapsed = 0;
let syncHold = 0;

/** 推进一条进度：running 累积填充，done 累积停留，idle 累积重播间隔 */
function advance(
  phase: CyclePhase,
  elapsed: number,
  hold: number,
  fillMs: number,
  doneMs: number,
  restartMs: number,
): { phase: CyclePhase; elapsed: number; hold: number; progress: number } {
  if (phase === 'running') {
    const next = elapsed + TICK_MS;
    const progress = Math.min(1, next / fillMs);
    return { phase: progress >= 1 ? 'done' : 'running', elapsed: progress >= 1 ? 0 : next, hold: 0, progress };
  }
  if (phase === 'done') {
    const next = hold + TICK_MS;
    return { phase: next >= doneMs ? 'idle' : 'done', elapsed: 0, hold: next, progress: 1 };
  }
  const next = hold + TICK_MS;
  return { phase: next >= restartMs ? 'running' : 'idle', elapsed: 0, hold: next, progress: next >= restartMs ? 0 : 1 };
}

function tick(): void {
  const next = advance(syncPhase.value, syncElapsed, syncHold, SYNC_FILL_MS, SYNC_DONE_MS, SYNC_RESTART_MS);
  syncPhase.value = next.phase;
  syncElapsed = next.elapsed;
  syncHold = next.hold;
  syncProgress.value = next.progress;
}

setInterval(tick, TICK_MS);

/** 窗口标题栏的同步汇总：用同一份实时进度 */
const sync = computed<SidebarSync>(() => ({
  done: syncDone.value,
  pending: SYNC_TOTAL - syncDone.value,
  percent: syncPercent.value,
}));

export function useSyncDemo() {
  return { syncPhase, syncProgress, syncDone, syncPercent, syncTotal: SYNC_TOTAL, deviceSync, sync };
}
