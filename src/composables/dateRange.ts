/* 日期范围：值格式、月网格与区间选择语义。
   本模块不依赖 Vue / DOM，目的是让“日期怎么算”与“界面怎么画”分开：
   换平台时只需按这里的契约重写实现，不需要搬 Vue 代码。 */

/** 区间值：两端都用 yyyy-MM-dd；空串表示该端未设 */
export interface DateRangeValue {
  start: string;
  end: string;
}

/** 年月游标：m 为 1–12 */
export interface MonthRef {
  y: number;
  m: number;
}

/** 月网格中的一天；越界格为 null */
export interface CalendarCell {
  iso: string;
  day: number;
}

/** 可选年份下界 */
export const YEAR_MIN = 1970;
/** 可选年份上界 */
export const YEAR_MAX = 2100;
/** 一周天数 */
export const DAYS_PER_WEEK = 7;
/** 月视图固定行数：6 行可容纳任意月份的周分布，切换月份不跳高度 */
export const WEEKS_PER_MONTH = 6;
/** 一周起始：1 = 周一（与 Date.getDay 的 0=周日 保持一致） */
export const FIRST_DAY_OF_WEEK = 1;

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_FORMATTERS = new Map<string, Intl.DateTimeFormat>();
const FULL_DATE_FORMATTERS = new Map<string, Intl.DateTimeFormat>();

/** 空区间；每次返回新对象，避免调用方共享同一份可变状态 */
export function emptyRange(): DateRangeValue {
  return { start: '', end: '' };
}

/** 严格解析 yyyy-MM-dd：格式、月日范围和真实日期都要对，非法返回 null */
export function parseIso(value: string): { y: number; m: number; d: number } | null {
  const matched = ISO_PATTERN.exec(value);
  if (!matched) return null;
  const y = Number(matched[1]);
  const m = Number(matched[2]);
  const d = Number(matched[3]);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return { y, m, d };
}

/** 组成本地日期的 ISO 文本；补零后可直接按字符串比较大小 */
export function formatIso(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** 今天（本地时区） */
export function todayIso(): string {
  const now = new Date();
  return formatIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** 当前年月（本地时区） */
export function currentMonth(): MonthRef {
  const now = new Date();
  return { y: now.getFullYear(), m: now.getMonth() + 1 };
}

/** 从 ISO 取年月；非法返回 null */
export function monthOf(iso: string): MonthRef | null {
  const parsed = parseIso(iso);
  return parsed ? { y: parsed.y, m: parsed.m } : null;
}

/** 年月先后比较：负数表示 a 早于 b */
export function compareMonths(a: MonthRef, b: MonthRef): number {
  return a.y === b.y ? a.m - b.m : a.y - b.y;
}

/** 把年月夹到 1970-01 ～ 2100-12 */
export function clampMonth(month: MonthRef): MonthRef {
  if (month.y < YEAR_MIN) return { y: YEAR_MIN, m: 1 };
  if (month.y > YEAR_MAX) return { y: YEAR_MAX, m: 12 };
  return { y: month.y, m: month.m };
}

/** 年月加减；结果不自动夹取，调用方需要时自行 clampMonth */
export function addMonths(month: MonthRef, delta: number): MonthRef {
  const total = month.y * 12 + (month.m - 1) + delta;
  return { y: Math.floor(total / 12), m: (total % 12) + 1 };
}

/** 生成 42 格（6×7）月网格；周一为首列，前后不足的格为 null */
export function monthGrid(month: MonthRef, firstDay: number = FIRST_DAY_OF_WEEK): Array<CalendarCell | null> {
  const firstWeekday = new Date(month.y, month.m - 1, 1).getDay();
  const offset = (firstWeekday - firstDay + 7) % 7;
  const dayCount = new Date(month.y, month.m, 0).getDate();
  const cells: Array<CalendarCell | null> = Array.from(
    { length: DAYS_PER_WEEK * WEEKS_PER_MONTH },
    () => null,
  );
  for (let day = 1; day <= dayCount; day++) {
    cells[offset + day - 1] = { iso: formatIso(month.y, month.m, day), day };
  }
  return cells;
}

/** 周标签的展示顺序（按周日起始的数组索引重排） */
export function weekdayOrder(firstDay: number = FIRST_DAY_OF_WEEK): number[] {
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => (firstDay + index) % DAYS_PER_WEEK);
}

/** 纠正非法值：非法端置空；两端齐全且起点晚于终点时交换 */
export function normalizeRange(value: DateRangeValue): DateRangeValue {
  const start = parseIso(value.start) ? value.start : '';
  const end = parseIso(value.end) ? value.end : '';
  if (start && end && start > end) return { start: end, end: start };
  return { start, end };
}

/** 两端是否都已选 */
export function isComplete(value: DateRangeValue): boolean {
  return !!value.start && !!value.end;
}

/**
 * 点选一天后的新区间。
 * 语义：空 → 起点；只有起点 → 同日成单日区间 / 早于起点则交换 / 晚于则成终点；
 * 两端齐全 → 以该日为起点重开。
 */
export function pickRange(current: DateRangeValue, iso: string): DateRangeValue {
  const range = normalizeRange(current);
  if (!range.start && !range.end) return { start: iso, end: '' };
  if (!range.start && range.end) {
    return iso <= range.end ? { start: iso, end: range.end } : { start: range.end, end: iso };
  }
  if (range.start && !range.end) {
    if (iso === range.start) return { start: iso, end: iso };
    if (iso < range.start) return { start: iso, end: range.start };
    return { start: range.start, end: iso };
  }
  return { start: iso, end: '' };
}

/** 该日是否在区间内部（不含两端） */
export function isInRange(value: DateRangeValue, iso: string): boolean {
  const range = normalizeRange(value);
  return !!range.start && !!range.end && iso > range.start && iso < range.end;
}

/** 月份标题：zh-CN → 2026年11月，en-US → November 2026 */
export function formatMonthTitle(locale: string, month: MonthRef): string {
  let formatter = MONTH_FORMATTERS.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' });
    MONTH_FORMATTERS.set(locale, formatter);
  }
  return formatter.format(new Date(month.y, month.m - 1, 1));
}

/** 日期按钮的完整读法，用于 aria-label */
export function formatFullDate(locale: string, iso: string): string {
  const parsed = parseIso(iso);
  if (!parsed) return iso;
  let formatter = FULL_DATE_FORMATTERS.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
    FULL_DATE_FORMATTERS.set(locale, formatter);
  }
  return formatter.format(new Date(parsed.y, parsed.m - 1, parsed.d));
}

/** 年视图的全部年份 */
export function yearList(): number[] {
  return Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, index) => YEAR_MIN + index);
}
