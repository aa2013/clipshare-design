/* 来源选择器演示数据：按设备分组的已装应用（1.8 条件过滤）。
   name/sub 为品牌名与包名/安装路径，属数据不翻译；图标复用 simple-icons（#b-<source>）。 */

import type { PlatformOs } from './devicesData';

export interface SourceApp {
  /** 来源 id：与历史条目 source 一致（simple-icons 名） */
  source: string;
  name: string;
  /** 手机端 = 包名，桌面端 = 本地安装路径 */
  sub: string;
}

export interface SourceGroup {
  /** 设备名 i18n 键（sidebar.device.*） */
  deviceKey: string;
  os: PlatformOs;
  /** 本机排最前 */
  current?: boolean;
  apps: ReadonlyArray<SourceApp>;
}

export const SOURCE_GROUPS: ReadonlyArray<SourceGroup> = [
  {
    deviceKey: 'd3',
    os: 'windows',
    current: true,
    apps: [
      { source: 'visualstudiocode', name: 'Visual Studio Code', sub: 'C:\\Program Files\\Microsoft VS Code\\Code.exe' },
      { source: 'chrome', name: 'Google Chrome', sub: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' },
      { source: 'wechat', name: 'WeChat', sub: 'C:\\Program Files\\Tencent\\WeChat\\WeChat.exe' },
      { source: 'qq', name: 'QQ', sub: 'C:\\Program Files\\Tencent\\QQNT\\QQ.exe' },
      { source: 'figma', name: 'Figma', sub: 'C:\\Users\\work\\AppData\\Local\\Programs\\Figma\\Figma.exe' },
      { source: 'notion', name: 'Notion', sub: 'C:\\Users\\work\\AppData\\Local\\Programs\\Notion\\Notion.exe' },
      { source: 'github', name: 'GitHub Desktop', sub: 'C:\\Users\\work\\AppData\\Local\\GitHubDesktop\\GitHubDesktop.exe' },
      { source: 'discord', name: 'Discord', sub: 'C:\\Users\\work\\AppData\\Local\\Discord\\Update.exe' },
    ],
  },
  {
    deviceKey: 'd2',
    os: 'macos',
    apps: [
      { source: 'apple', name: 'Safari', sub: '/Applications/Safari.app' },
      { source: 'figma', name: 'Figma', sub: '/Applications/Figma.app' },
      { source: 'telegram', name: 'Telegram', sub: '/Applications/Telegram.app' },
      { source: 'slack', name: 'Slack', sub: '/Applications/Slack.app' },
      { source: 'spotify', name: 'Spotify', sub: '/Applications/Spotify.app' },
      { source: 'notion', name: 'Notion', sub: '/Applications/Notion.app' },
    ],
  },
  {
    deviceKey: 'd1',
    os: 'android',
    apps: [
      { source: 'wechat', name: 'WeChat', sub: 'com.tencent.mm' },
      { source: 'chrome', name: 'Chrome', sub: 'com.android.chrome' },
      { source: 'telegram', name: 'Telegram', sub: 'org.telegram.messenger' },
      { source: 'bilibili', name: 'bilibili', sub: 'tv.danmaku.bili' },
      { source: 'spotify', name: 'Spotify', sub: 'com.spotify.music' },
      { source: 'x', name: 'X', sub: 'com.twitter.android' },
      { source: 'youtube', name: 'YouTube', sub: 'com.google.android.youtube' },
      { source: 'qq', name: 'QQ', sub: 'com.tencent.mobileqq' },
    ],
  },
  {
    deviceKey: 'd4',
    os: 'ios',
    apps: [
      { source: 'wechat', name: 'WeChat', sub: 'com.tencent.xinWeiXin' },
      { source: 'telegram', name: 'Telegram', sub: 'org.telegram.Telegram' },
      { source: 'youtube', name: 'YouTube', sub: 'com.google.ios.youtube' },
      { source: 'spotify', name: 'Spotify', sub: 'com.spotify.ios-app' },
      { source: 'apple', name: 'Music', sub: 'com.apple.Music' },
    ],
  },
];

/** 来源 id → 展示名（详情/抽屉 tooltip 用）；未登记的应用回退 id */
const SOURCE_NAMES = new Map<string, string>();
for (const group of SOURCE_GROUPS) {
  for (const app of group.apps) {
    if (!SOURCE_NAMES.has(app.source)) SOURCE_NAMES.set(app.source, app.name);
  }
}
export function sourceName(key: string): string {
  return SOURCE_NAMES.get(key) ?? key;
}
