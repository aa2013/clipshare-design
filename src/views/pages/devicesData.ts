/* 设备页演示数据：只描述形状与图标，文案走 sidebar.device.* / sidebar.devices.proto.* /
   pages.devices.os.* 键，渲染时 t() 本地化。设备名与侧栏底栏 Popover 共用同一套键。 */

/** 五个系统平台；图标映射见 osIcon() */
export type PlatformOs = 'windows' | 'macos' | 'ios' | 'android' | 'linux';

/** 桌面四系走 simple-icons 品牌标，iOS 无品牌标、用 Material 的苹果标 */
const OS_ICON: Record<PlatformOs, string> = {
  windows: '#b-windows',
  macos: '#b-apple',
  android: '#b-android',
  linux: '#b-linux',
  ios: '#i-ios',
};

export function osIcon(os: PlatformOs): string {
  return OS_ICON[os];
}

/** 空态轮换顺序：五个系统轮流展示（design.md 2.3.2） */
export const OS_CYCLE: ReadonlyArray<PlatformOs> = ['windows', 'macos', 'linux', 'android', 'ios'];

/** 同步协议：中转 / WebDAV / S3（文案 sidebar.devices.proto.*） */
export type SyncProtocol = 'relay' | 'webdav' | 's3';

/** 协议图标映射：卡片右侧竖排连接信息列（上图标下文本）；中转=节点、WebDAV=远程目录、S3=存储桶 */
const PROTO_ICON: Record<SyncProtocol, string> = {
  relay: '#i-hub',
  webdav: '#i-folder',
  s3: '#i-database',
};

/** 离线时右侧整列换成离线图标 + 离线文案，协议信息收进详情抽屉 */
export const PROTO_OFFLINE_ICON = '#i-block';

export function protoIcon(protocol: SyncProtocol): string {
  return PROTO_ICON[protocol];
}

/** 已配对设备：本机（current）不在此页展示；d4-d6 在线扩充多设备演示面，
    m1 沿用手动添加弹窗候选池的键（离线，让「全部/在线/离线」三种筛选都有对象） */
export interface PairedDevice {
  /** 稳定标识，对应 sidebar.device.<key> 设备名 */
  key: string;
  os: PlatformOs;
  protocol: SyncProtocol;
  online: boolean;
  /** 离线是否由用户断开：决定动作叫「连接」还是「重新连接」；失败重试后转「重新连接」 */
  manualOff?: boolean;
  /** 本机标记：仅用于过滤，设备页与底栏 Popover 都不展示 */
  current?: boolean;
  /** 演示用配对 ID：详情抽屉里展示/复制 */
  deviceId: string;
  /** 局域网地址；离线设备拿不到，置空显示 — */
  ip: string | null;
}

export const PAIRED_DEVICES: ReadonlyArray<PairedDevice> = [
  { key: 'd3', os: 'windows', protocol: 'relay', online: true, current: true, deviceId: 'CS-3F8A21', ip: '192.168.1.24' },
  { key: 'd2', os: 'macos', protocol: 'relay', online: true, deviceId: 'CS-B54C07', ip: '192.168.1.31' },
  { key: 'd1', os: 'android', protocol: 'webdav', online: true, deviceId: 'CS-9D02E6', ip: '192.168.1.42' },
  { key: 'd4', os: 'ios', protocol: 'relay', online: true, deviceId: 'CS-41AA7B', ip: '192.168.1.57' },
  { key: 'd5', os: 'linux', protocol: 'relay', online: true, deviceId: 'CS-77E410', ip: '192.168.1.63' },
  { key: 'd6', os: 'ios', protocol: 'webdav', online: true, deviceId: 'CS-A0F3C2', ip: '192.168.1.71' },
  { key: 'm1', os: 'windows', protocol: 's3', online: false, deviceId: 'CS-2C91F4', ip: null },
];

/** 发现设备：点「配对」后并入我的设备（默认走中转，直连地址尚未协商）。
    已配对列表默认含 d5/d6（多设备演示面），发现池改用未配对的 m2/m3 */
export interface FoundDevice {
  key: string;
  os: PlatformOs;
  deviceId: string;
}

export const FOUND_DEVICES: ReadonlyArray<FoundDevice> = [
  { key: 'm2', os: 'linux', deviceId: 'CS-77B0A9' },
  { key: 'm3', os: 'macos', deviceId: 'CS-A36E12' },
];

/** 手动添加弹窗的候选设备：连接成功后按顺序取用（演示池，取完为止） */
export const MANUAL_DEVICES: ReadonlyArray<{ key: string; os: PlatformOs; protocol: SyncProtocol; deviceId: string }> = [
  { key: 'm1', os: 'windows', protocol: 'relay', deviceId: 'CS-2C91F4' },
  { key: 'm2', os: 'linux', protocol: 'webdav', deviceId: 'CS-77B0A9' },
  { key: 'm3', os: 'macos', protocol: 's3', deviceId: 'CS-A36E12' },
];
