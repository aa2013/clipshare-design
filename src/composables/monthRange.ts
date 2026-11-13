/* 月份范围：值格式与区间选择语义，与 dateRange.ts 的日期契约逐条镜像。
   本模块不依赖 Vue / DOM；yyyy-MM 补零后可直接按字符串比较大小。
   年月游标、边界与比较函数复用 dateRange.ts，不重复实现。 */

import type { MonthRef } from './dateRange';

/** 区间值：两端都用 yyyy-MM；空串表示该端未设 */
export interface MonthRangeValue {
  start: string;
  end: string;
}

const MONTH_PATTERN = /^(\d{4})-(\d{2})$/;
const SHORT_MONTH_FORMATTERS = new Map<string, Intl.DateTimeFormat>();

/** 空区间；每次返回新对象，避免调用方共享同一份可变状态 */
export function emptyMonthRange(): MonthRangeValue {
  return { start: '', end: '' };
}

/** 严格解析 yyyy-MM：格式与月份范围都要对，非法返回 null */
export function parseMonth(value: string): MonthRef | null {
  const matched = MONTH_PATTERN.exec(value);
  if (!matched) return null;
  const y = Number(matched[1]);
  const m = Number(matched[2]);
  if (m < 1 || m > 12) return null;
  return { y, m };
}

/** 组成年月的文本；补零后可直接按字符串比较大小 */
export function formatMonth(y: number, m: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;
}

/** 纠正非法值：非法端置空；两端齐全且起点晚于终点时交换 */
export function normalizeMonthRange(value: MonthRangeValue): MonthRangeValue {
  const start = parseMonth(value.start) ? value.start : '';
  const end = parseMonth(value.end) ? value.end : '';
  if (start && end && start > end) return { start: end, end: start };
  return { start, end };
}

/** 两端是否都已选：与日期区间是同一判定，转发方便调用方只看一个模块 */
export { isComplete } from './dateRange';

/**
 * 点选一个月后的新区间。语义与 pickRange 逐条一致：
 * 空 → 起点；只有起点 → 同月成单月区间 / 早于起点则交换 / 晚于则成终点；
 * 两端齐全 → 以该月为起点重开。
 */
export function pickMonthRange(current: MonthRangeValue, month: string): MonthRangeValue {
  const range = normalizeMonthRange(current);
  if (!range.start && !range.end) return { start: month, end: '' };
  if (!range.start && range.end) {
    return month <= range.end ? { start: month, end: range.end } : { start: range.end, end: month };
  }
  if (range.start && !range.end) {
    if (month === range.start) return { start: month, end: month };
    if (month < range.start) return { start: month, end: range.start };
    return { start: range.start, end: month };
  }
  return { start: month, end: '' };
}

/** 该月是否在区间内部（不含两端） */
export function isMonthInRange(value: MonthRangeValue, month: string): boolean {
  const range = normalizeMonthRange(value);
  return !!range.start && !!range.end && month > range.start && month < range.end;
}

/** 月格标签：zh-CN → 1月…12月，en-US → Jan…Dec */
export function formatMonthShort(locale: string, month: number): string {
  let formatter = SHORT_MONTH_FORMATTERS.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { month: 'short' });
    SHORT_MONTH_FORMATTERS.set(locale, formatter);
  }
  return formatter.format(new Date(2000, month - 1, 1));
}
