/**
 * 配信ロジック（全ユーザー共通）。
 *
 * - 内部の番号（episode）は通し番号。配信開始日（日本時間）を 1 とし、開始日からの経過日数がそのまま位置になる
 * - 画面に出す番号は暦の年ごと（「2027年 第45回」＝その年の45日目）。内部の番号とは別に日付から求める
 * - 日付の切り替えは日本時間 0:00。端末のタイムゾーンに関係なく UTC+9 で計算する
 *   （日本は夏時間がないため固定オフセットで正確）
 * - 開始日より前は第1回を表示する
 * - その日のデータがまだない場合は、データがある最後の年の「同じ年内の回」の言葉を表示する（indexForDay を参照）
 *
 * 未来の回を取り出せないよう、「回の番号を指定して取得する」関数は公開しない。
 * 外から取れるのは「今日の回」と「今日までに配信済みの回」だけ。
 */

/** 配信開始日（日本時間、YYYY-MM-DD） */
export const DELIVERY_START_DATE = '2027-01-01';

const DAY_MS = 24 * 60 * 60 * 1000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 画面に出す「◯年 第◯回」 */
export type YearEpisode = {
  year: number;
  /** 年内の回（その年の何日目か。1始まり） */
  yearEpisode: number;
};

/** 配信される1回分 */
export type DeliveryEntry<T> = YearEpisode & {
  /** 言葉の通し番号（位置+1）。ルートなど内部で使う番号で、画面には出さない */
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

/** 日の通し番号 → 年 */
function yearOfDay(day: number): number {
  return new Date(day * DAY_MS).getUTCFullYear();
}

/** その年の1月1日の、日の通し番号 */
function firstDayOfYear(year: number): number {
  return Date.UTC(year, 0, 1) / DAY_MS;
}

/** 日の通し番号 → 年と年内の回（開始日前は開始日の回） */
function yearEpisodeForDay(day: number, start: number): YearEpisode {
  const d = Math.max(day, start);
  const year = yearOfDay(d);
  return { year, yearEpisode: d - firstDayOfYear(year) + 1 };
}

/** 日付（"YYYY-MM-DD"）→ 年と年内の回。例: 2027-02-14 → 2027年の45回目。開始日前は開始日の回 */
export function getYearEpisode(ymd: string, startDate: string = DELIVERY_START_DATE): YearEpisode {
  return yearEpisodeForDay(parseDateToDayNumber(ymd), parseDateToDayNumber(startDate));
}

/** 例: 2027年 第45回 */
export function formatYearEpisode({ year, yearEpisode }: YearEpisode): string {
  return `${year}年 第${yearEpisode}回`;
}

/**
 * 日 → 表示する言葉の位置（0始まり）。count は言葉の数（1以上）。
 * - 開始日前は 0
 * - その日のデータがあれば、開始日からの経過日数
 * - なければ、データがある最後の年の「同じ年内の回」。その年にその回がなければ（うるう年の第366回など）その年の最後の言葉
 *   - 最後の年のデータが途中までの場合、まだ入っていない回は1つ前の年から探す（同じ言葉が何日も続かないように）
 */
function indexForDay(day: number, start: number, count: number): number {
  const elapsed = day - start;
  if (elapsed <= 0) return 0;
  if (elapsed < count) return elapsed;

  const { yearEpisode } = yearEpisodeForDay(day, start);
  const lastDay = start + count - 1;
  const endOfYear = (year: number) => firstDayOfYear(year + 1) - 1;
  const find = (year: number): number | null => {
    const d = firstDayOfYear(year) + yearEpisode - 1;
    return d >= start && d <= Math.min(lastDay, endOfYear(year)) ? d - start : null;
  };

  let year = yearOfDay(lastDay);
  const found = find(year);
  if (found !== null) return found;
  const isPartial = lastDay < endOfYear(year);
  if (isPartial && year > yearOfDay(start)) year -= 1;
  return find(year) ?? Math.min(lastDay, endOfYear(year)) - start;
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
  const today = jstDayNumber(now);
  const start = parseDateToDayNumber(startDate);
  const index = indexForDay(today, start, items.length);
  const item = items[index];
  if (item === undefined) return null;
  return { episode: index + 1, item, ...yearEpisodeForDay(today, start) };
}

/**
 * 今日までに配信済みの言葉を、通し番号順に1件ずつ返す（お気に入り・詳細画面用）。今日の回を含み、未来の回は含まない。
 * 年と年内の回は、その言葉の最初の配信日のもの。
 * - 開始日前: 第1回のみ（今日の画面に表示されているため）
 */
export function getDeliveredEntries<T>(
  items: readonly T[],
  now: Date,
  startDate: string = DELIVERY_START_DATE,
): DeliveryEntry<T>[] {
  if (items.length === 0) return [];
  const elapsed = elapsedDays(now, startDate);
  const count = elapsed >= items.length - 1 ? items.length : Math.max(elapsed, 0) + 1;
  const start = parseDateToDayNumber(startDate);
  return items
    .slice(0, count)
    .map((item, i) => ({ episode: i + 1, item, ...yearEpisodeForDay(start + i, start) }));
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
 * 年をまたいで再び配信された言葉は日付ごとに何度も現れる。未来の日は含まない。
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
    const index = indexForDay(d, start, items.length);
    const item = items[index];
    if (item !== undefined) {
      days.push({
        episode: index + 1,
        item,
        date: dayNumberToDate(d),
        ...yearEpisodeForDay(d, start),
      });
    }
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

export type YearGroup<T> = {
  year: number;
  months: MonthGroup<T>[];
};

/** 月ごとのまとめを、さらに年ごとにまとめる。入力の並び（新しい順）をそのまま保つ */
export function groupMonthsByYear<T>(months: readonly MonthGroup<T>[]): YearGroup<T>[] {
  const groups: YearGroup<T>[] = [];
  for (const month of months) {
    const year = Number(month.key.slice(0, 4));
    const last = groups[groups.length - 1];
    if (last && last.year === year) last.months.push(month);
    else groups.push({ year, months: [month] });
  }
  return groups;
}

/** 次の日本時間 0:00 までのミリ秒（日付の切り替え検知用） */
export function msUntilNextJstMidnight(now: Date): number {
  const next = (jstDayNumber(now) + 1) * DAY_MS - JST_OFFSET_MS;
  return next - now.getTime();
}
