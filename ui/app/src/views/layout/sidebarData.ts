/* 桌面端侧栏原型的静态演示数据：只描述形状，不承载文案。
   文案一律走 sidebar.* / component.* 键，语言切换即时生效；
   本地化展示名与"稳定标识"分开——类别枚举等内部判断只认枚举名。 */

/** 剪贴板类别（文本 / 图片 / 文件 / 短信） */
export type ClipKind = 'text' | 'image' | 'file' | 'sms';

/** 设备标识：与 sidebar.device.* 文案键的枚举后缀一一对应（显示名只走 i18n，枚举名负责逻辑判断） */
export type DeviceKey = 'd1' | 'd2' | 'd3' | 'd4';

/** 同步状态：pending 仅在未同步时展示（design.md 1.2 第 6 条） */
export type ClipSync = 'synced' | 'pending';

export interface ClipItem {
  id: number;
  kind: ClipKind;
  /** simple-icons 品牌名（雪碧图 #b-<source>） */
  source: string;
  device: DeviceKey;
  /** 时间：近期用相对时间，超 24 小时用绝对时间；clock 为日期分组里的精确时刻 */
  time: 'min3' | 'min12' | 'hour1' | 'hour3' | 'abs' | 'clock';
  size: 'chars42' | 'chars128' | 'kb520' | 'mb184';
  sync: ClipSync;
  pinned?: boolean;
  tags: ReadonlyArray<string>;
  /** 原始内容：详情面板与大预览用，列表里仍用截取文案 */
  body: string;
}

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

/** 演示列表：与静态原型同一批虚构数据；body 为详情/预览用的原始内容 */
export const CLIPS: ReadonlyArray<ClipItem> = [
  {
    id: 1,
    kind: 'text',
    source: 'wechat',
    device: 'd1',
    time: 'clock',
    size: 'chars42',
    sync: 'synced',
    tags: ['work', 'link'],
    body: '今天讨论的评审意见已经整理成三条，会后我同步到工作群，大家看下有没有遗漏。',
  },
  {
    id: 2,
    kind: 'text',
    source: 'chrome',
    device: 'd2',
    time: 'clock',
    size: 'chars128',
    sync: 'synced',
    pinned: true,
    tags: ['link'],
    body: 'https://clipshare.coclyun.top/zh-CN/',
  },
  {
    id: 3,
    kind: 'image',
    source: 'figma',
    device: 'd3',
    time: 'clock',
    size: 'mb184',
    sync: 'pending',
    tags: ['work'],
    body: 'screenshot-20261111-1412.png',
  },
  {
    id: 4,
    kind: 'file',
    source: 'visualstudiocode',
    device: 'd3',
    time: 'clock',
    size: 'kb520',
    sync: 'synced',
    tags: [],
    body: 'quarterly-review.pptx',
  },
  {
    id: 5,
    kind: 'sms',
    source: 'apple',
    device: 'd4',
    time: 'clock',
    size: 'chars42',
    sync: 'synced',
    tags: [],
    body: '【支付宝】验证码 482913，5 分钟内有效，请勿泄露给他人。',
  },
];

/** 类别枚举：全部 + 四类，供快捷栏短名与筛选文案使用 */
export const CATEGORY_KEYS = ['all', 'text', 'image', 'file', 'sms'] as const;

export type CategoryKey = (typeof CATEGORY_KEYS)[number];

/**
 * 快捷栏「全部」的短名。
 * 下拉里的「全部内容」强调"所有内容"，而快捷栏一行只有名字，用「全部」更短更清楚。
 * @param t 当前语言的翻译函数
 */
export function quickAllLabel(t: (key: string) => string): string {
  return t('sidebar.side.quick.all');
}
