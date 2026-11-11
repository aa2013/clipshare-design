/* 桌面端侧栏原型的静态演示数据：只描述形状，不承载文案。
   文案一律走 sidebar.* 键，语言切换即时生效。
   内容区已整体移除，数据只剩侧栏与底栏需要的计数与设备清单。 */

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

/** 在线设备：品牌图标走 simple-icons 雪碧图（#b-<platform>），名称走 sidebar.device.* */
export interface OnlineDevice {
  /** 稳定标识，与 sidebar.device.* 的枚举后缀、品牌图标名一一对应 */
  key: 'd1' | 'd2' | 'd3' | 'd4';
  /** simple-icons 品牌名 */
  platform: string;
  /** 协议：中转 / WebDAV / S3（决定右下角徽标） */
  protocol: 'relay' | 'webdav' | 's3';
  /** 是否为当前所在设备（列表里给「本机」标签） */
  current?: boolean;
}

/** 在线设备清单：底栏 Popover 的数据源；数量与 SIDEBAR_COUNTS.devices 对齐 */
export const ONLINE_DEVICES: ReadonlyArray<OnlineDevice> = [
  { key: 'd3', platform: 'windows', protocol: 'relay', current: true },
  { key: 'd2', platform: 'apple', protocol: 'relay' },
  { key: 'd1', platform: 'android', protocol: 'webdav' },
];
