/* 桌面端侧栏原型的静态演示数据：只描述形状，不承载文案。
   文案一律走 sidebar.* 键，语言切换即时生效。
   内容区已整体移除，数据只剩侧栏与底栏需要的计数。 */

/** 侧栏与状态条的计数（历史条数 / 传输进行中 / 规则启用数 / 在线设备） */
export interface SidebarCounts {
  history: number;
  files: number;
  rules: number;
  devices: number;
}

export const SIDEBAR_COUNTS: SidebarCounts = { history: 12, files: 2, rules: 5, devices: 3 };

/** 同步总览：已同步数 / 待同步数 / 同步进度百分比 */
export interface SidebarSync {
  done: number;
  pending: number;
  percent: number;
}
