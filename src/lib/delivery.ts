/**
 * 配信ロジック（全ユーザー共通の通し番号方式）。
 *
 * - 配信開始日（日本時間）を第1回とし、開始日からの経過日数で当日の回を決める
 * - 日付の切り替えは日本時間 0:00。端末のタイムゾーンに関係なく UTC+9 で計算する
 *   （日本は夏時間がないため固定オフセットで正確）
 * - 開始日より前は第1回を表示する
 * - ストックを使い切ったら第1回に戻る（ループ）
 *
 * 未来の回を取り出せないよう、「回の番号を指定して取得する」関数は公開しない。
 * 外から取れるのは「今日の回」と「今日までに配信済みの回」だけ。
 */

/** 配信開始日（日本時間、YYYY-MM-DD）。開発中は 2026-12-01 */
export const DELIVERY_START_DATE = '2026-12-01';

const DAY_MS = 24 * 60 * 60 * 1000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 配信される1回分 */
export type DeliveryEntry<T> = {
  /** 第◯回（1始まり。ループ後は再び1から） */
  episode: number;
  item: T;
};

/** 日本時間での日付 */
export type JstDate = {
  year: number;
  /** 1〜12 */
  month: number;
  day: number;
  /** 0=日曜 〜 6=土曜 */
  weekday: number;
};

/** 1970-01-01（日本時間）を 0 とした、日本時間での日の通し番号 */
export function jstDayNumber(now: Date): number {
  return Math.floor((now.getTime() + JST_OFFSET_MS) / DAY_MS);
}

/** "YYYY-MM-DD" を日の通し番号に変換する */
export function parseDateToDayNumber(ymd: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) throw new Error(`日付の形式が違います（YYYY-MM-DD）: ${ymd}`);
  const [, y, mo, d] = m;
  return Math.floor(Date.UTC(Number(y), Number(mo) - 1, Number(d)) / DAY_MS);
}

export function toJstDate(now: Date): JstDate {
  const shifted = new Date(now.getTime() + JST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    weekday: shifted.getUTCDay(),
  };
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'] as const;

/** 例: 12月3日（木） */
export function formatJstDate(now: Date): string {
  const d = toJstDate(now);
  return `${d.month}月${d.day}日（${WEEKDAYS[d.weekday]}）`;
}

/** 開始日からの経過日数（開始日当日 = 0、開始日前は負） */
export function elapsedDays(now: Date, startDate: string = DELIVERY_START_DATE): number {
  return jstDayNumber(now) - parseDateToDayNumber(startDate);
}

/** 経過日数 → 0始まりの位置（開始日前は0、ストック超過はループ） */
function indexForElapsed(elapsed: number, count: number): number {
  if (elapsed <= 0) return 0;
  return elapsed % count;
}

/**
 * 今日の回を返す。items が空なら null。
 * items は配信順（id 順）に並んでいること。
 */
export function getTodayEntry<T>(
  items: readonly T[],
  now: Date,
  startDate: string = DELIVERY_START_DATE,
): DeliveryEntry<T> | null {
  if (items.length === 0) return null;
  const index = indexForElapsed(elapsedDays(now, startDate), items.length);
  const item = items[index];
  if (item === undefined) return null;
  return { episode: index + 1, item };
}

/**
 * 今日までに配信済みの回を、第1回から順に返す（一覧画面用）。今日の回を含み、未来の回は含まない。
 * - 開始日前: 第1回のみ（今日の画面に表示されているため）
 * - 一巡した後: すべての回
 */
export function getDeliveredEntries<T>(
  items: readonly T[],
  now: Date,
  startDate: string = DELIVERY_START_DATE,
): DeliveryEntry<T>[] {
  if (items.length === 0) return [];
  const elapsed = elapsedDays(now, startDate);
  const count = elapsed >= items.length - 1 ? items.length : Math.max(elapsed, 0) + 1;
  return items.slice(0, count).map((item, i) => ({ episode: i + 1, item }));
}

/** 日の通し番号 → "YYYY-MM-DD"（日本時間の日付） */
export function dayNumberToDate(dayNumber: number): string {
  return new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);
}

/** いまの日本時間の日付 "YYYY-MM-DD" */
export function jstDateString(now: Date): string {
  return dayNumberToDate(jstDayNumber(now));
}

/** "YYYY-MM-DD" → 例: 12月3日（木） */
export function formatDateLabel(ymd: string): string {
  const day = parseDateToDayNumber(ymd);
  return formatJstDate(new Date(day * DAY_MS - JST_OFFSET_MS));
}

/** 1日分の配信記録 */
export type DeliveredDay<T> = DeliveryEntry<T> & {
  /** 配信日（日本時間 "YYYY-MM-DD"） */
  date: string;
};

/**
 * 開始日から今日までの、1日ごとの配信記録を新しい順に返す（一覧画面の月別表示・検索用）。
 * ループした回は日付ごとに何度も現れる。未来の日は含まない。
 * 開始日前は、今日の画面に第1回が出ているため「今日・第1回」の1件だけを返す。
 */
export function getDeliveryHistory<T>(
  items: readonly T[],
  now: Date,
  startDate: string = DELIVERY_START_DATE,
): DeliveredDay<T>[] {
  if (items.length === 0) return [];
  const today = jstDayNumber(now);
  const start = parseDateToDayNumber(startDate);
  const first = Math.min(start, today);
  const days: DeliveredDay<T>[] = [];
  for (let d = today; d >= first; d--) {
    const index = indexForElapsed(d - start, items.length);
    const item = items[index];
    if (item !== undefined) days.push({ episode: index + 1, item, date: dayNumberToDate(d) });
  }
  return days;
}

/** "YYYY-MM-DD" → "YYYY-MM" */
export function monthKeyOf(ymd: string): string {
  return ymd.slice(0, 7);
}

/** "YYYY-MM" → 例: 2026年11月 */
export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  return `${Number(y)}年${Number(m)}月`;
}

export type MonthGroup<T> = {
  /** "YYYY-MM" */
  key: string;
  entries: DeliveredDay<T>[];
};

/**
 * 配信記録を月（日本時間）ごとにまとめる。入力の並び（新しい順）をそのまま保つ。
 */
export function groupByMonth<T>(days: readonly DeliveredDay<T>[]): MonthGroup<T>[] {
  const groups: MonthGroup<T>[] = [];
  for (const day of days) {
    const key = monthKeyOf(day.date);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.entries.push(day);
    else groups.push({ key, entries: [day] });
  }
  return groups;
}

/** 次の日本時間 0:00 までのミリ秒（日付の切り替え検知用） */
export function msUntilNextJstMidnight(now: Date): number {
  const next = (jstDayNumber(now) + 1) * DAY_MS - JST_OFFSET_MS;
  return next - now.getTime();
}
