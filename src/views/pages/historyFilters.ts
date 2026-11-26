import { emptyRange, type DateRangeValue } from '../../composables/dateRange';

/* 历史高级筛选的新版契约（design.md 1.8）：桌面筛选弹窗与小屏搜索页共用同一份模型与判定。
   空筛选每次返回新对象，避免日期对象与数组被多份草稿共享。 */
export interface HistoryFilters {
  dateRange: DateRangeValue;
  sync: 'all' | 'synced' | 'unsynced';
  devices: string[];
  tags: string[];
  /** 来源复合键 deviceKey:source：同应用装多台设备时按实例区分 */
  sources: string[];
}

export function emptyFilters(): HistoryFilters {
  return { dateRange: emptyRange(), sync: 'all', devices: [], tags: [], sources: [] };
}

/** 深拷贝草稿：草稿编辑不得改到已生效的筛选 */
export function cloneFilters(f: HistoryFilters): HistoryFilters {
  return { ...f, dateRange: { ...f.dateRange }, devices: [...f.devices], tags: [...f.tags], sources: [...f.sources] };
}

/** 是否有生效中的高级筛选：筛选钮提示点与小屏搜索入口共用 */
export function hasActiveFilters(f: HistoryFilters): boolean {
  return !!(
    f.dateRange.start ||
    f.dateRange.end ||
    f.sync !== 'all' ||
    f.devices.length ||
    f.tags.length ||
    f.sources.length
  );
}

/** 单条历史是否命中高级筛选；快捷类别与关键词由调用方另行判断 */
export function matchesHistoryFilters(
  item: { date: string; unsynced?: boolean; deviceKey: string; source: string; tagKeys: readonly string[] },
  f: HistoryFilters,
): boolean {
  if (f.sync === 'synced' && item.unsynced) return false;
  if (f.sync === 'unsynced' && !item.unsynced) return false;
  if (f.devices.length && !f.devices.includes(item.deviceKey)) return false;
  if (f.tags.length && !item.tagKeys.some((key) => f.tags.includes(key))) return false;
  if (f.sources.length && !f.sources.includes(`${item.deviceKey}:${item.source}`)) return false;
  if (f.dateRange.start && item.date < f.dateRange.start) return false;
  if (f.dateRange.end && item.date > f.dateRange.end) return false;
  return true;
}
