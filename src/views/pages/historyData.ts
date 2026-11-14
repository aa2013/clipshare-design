/* 历史页演示数据：只描述形状，文案走 pages.* / sidebar.* 键。
   内容文本为演示素材，中英各一份（pages.item.*）。 */

export type HistoryKind = 'text' | 'image' | 'file' | 'sms';

export interface HistoryItem {
  id: number;
  kind: HistoryKind;
  /** 来源 app：simple-icons 品牌名（#b-<source>）；空串 = 来源未知/已清除 */
  source: string;
  /** 设备名 i18n 键（sidebar.device.*） */
  deviceKey: string;
  /** 时间 i18n 键（pages.time.*） */
  timeKey: string;
  /** 实际日期（yyyy-MM-dd）：日期范围过滤用 */
  date: string;
  /** 大小 i18n 键（pages.size.*） */
  sizeKey: string;
  /** 标签键（sidebar.tags.*），渲染时本地化 */
  tags: ReadonlyArray<string>;
  pinned?: boolean;
  unsynced?: boolean;
  /** 提取后内容 i18n 键（pages.item.*） */
  textKey: string;
  /** 原始内容 i18n 键（pages.item.*） */
  rawKey: string;
}

/** 标签字典：筛选可选的全集（历史条目只用到其中一部分，其余经选择器使用） */
export const TAG_OPTIONS: ReadonlyArray<string> = ['work', 'link', 'fav', 'important', 'urgent', 'temp', 'account', 'doc', 'design', 'meet', 'travel', 'read'];

export const HISTORY_ITEMS: ReadonlyArray<HistoryItem> = [
  {
    id: 1,
    kind: 'text',
    source: 'wechat',
    deviceKey: 'd1',
    timeKey: 'min3',
    date: '2026-11-12',
    sizeKey: 'chars42',
    tags: ['work', 'link'],
    pinned: true,
    unsynced: false,
    textKey: 't1',
    rawKey: 'r1',
  },
  {
    id: 2,
    kind: 'text',
    source: 'chrome',
    deviceKey: 'd2',
    timeKey: 'min12',
    date: '2026-11-12',
    sizeKey: 'chars128',
    tags: ['link'],
    unsynced: true,
    textKey: 't2',
    rawKey: 'r2',
  },
  {
    id: 3,
    kind: 'image',
    source: 'figma',
    deviceKey: 'd3',
    timeKey: 'hour1',
    date: '2026-11-12',
    sizeKey: 'mb184',
    tags: ['work'],
    unsynced: true,
    textKey: 't3',
    rawKey: 'r3',
  },
  {
    id: 4,
    kind: 'file',
    source: 'visualstudiocode',
    deviceKey: 'd3',
    timeKey: 'hour3',
    date: '2026-11-12',
    sizeKey: 'kb520',
    tags: [],
    unsynced: false,
    textKey: 't4',
    rawKey: 'r4',
  },
  {
    id: 5,
    kind: 'sms',
    source: 'apple',
    deviceKey: 'd4',
    timeKey: 'abs',
    date: '2026-11-10',
    sizeKey: 'chars42',
    tags: [],
    unsynced: false,
    textKey: 't5',
    rawKey: 'r5',
  },
  {
    id: 6,
    kind: 'text',
    source: 'telegram',
    deviceKey: 'd2',
    timeKey: 'min3',
    date: '2026-11-12',
    sizeKey: 'chars42',
    tags: ['fav'],
    unsynced: false,
    textKey: 't6',
    rawKey: 'r6',
  },
  {
    id: 7,
    kind: 'text',
    source: '',
    deviceKey: 'd4',
    timeKey: 'hour1',
    date: '2026-11-12',
    sizeKey: 'chars42',
    tags: [],
    unsynced: false,
    textKey: 't7',
    rawKey: 'r7',
  },
];
