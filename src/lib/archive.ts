import type { Person, PersonCategory, Quote } from '../types';
import type { DeliveredDay } from './delivery';

/**
 * 一覧画面（これまでの言葉）の検索・絞り込み。対象は配信記録（getDeliveryHistory の結果）だけなので、
 * 未来の回は検索にも出てこない。
 */

/** カテゴリ絞り込みのチップ。label は画面表示、category は persons.json の値（null は「すべて」） */
export const CATEGORY_FILTERS: readonly { label: string; category: PersonCategory | null }[] = [
  { label: 'すべて', category: null },
  { label: '経営者', category: '経営者' },
  { label: '偉人・思想家', category: '偉人・思想家' },
  { label: '科学者', category: '科学者' },
  { label: '政治家', category: '政治家' },
  { label: 'スポーツ', category: 'スポーツ選手' },
  { label: '芸術家・著名人', category: '芸術家・著名人' },
];

type FindPerson = (personId: number) => Person | undefined;

export function filterByCategory(
  days: readonly DeliveredDay<Quote>[],
  category: PersonCategory | null,
  findPerson: FindPerson,
): DeliveredDay<Quote>[] {
  if (category === null) return [...days];
  return days.filter((d) => findPerson(d.item.person_id)?.category === category);
}

/**
 * 同じ言葉が年をまたいで何度も配信されていても1件にまとめる（いちばん新しい配信日を残す）。
 * 入力は新しい順であること。
 */
export function uniqueByQuote(days: readonly DeliveredDay<Quote>[]): DeliveredDay<Quote>[] {
  const seen = new Set<number>();
  return days.filter((d) => {
    if (seen.has(d.item.id)) return false;
    seen.add(d.item.id);
    return true;
  });
}

/** 気分のタグを持つ、配信済みの言葉（同じ言葉は1件・新しい順） */
export function quotesForMoodTag(
  days: readonly DeliveredDay<Quote>[],
  tag: string,
): DeliveredDay<Quote>[] {
  return uniqueByQuote(days.filter((d) => d.item.mood_tags.includes(tag)));
}

/** 全角・半角、大文字・小文字の違いを吸収する */
export function normalizeForSearch(s: string): string {
  return s.normalize('NFKC').toLowerCase();
}

/**
 * 人物名・言葉本文・意味・背景・たとえば・うんちくから探す（空白区切りの語はすべて含むものだけ＝AND）。
 * 各項目の中の改行・スペースは取り除いてから探す（「成る為さねば」で「為せば成る　\n為さねば…」も見つかる）。
 * 項目どうしはつなげないので、項目の境目をまたいだ語では見つからない。
 * 同じ言葉が年をまたいで何度も配信されていても、結果には1回だけ（いちばん新しい配信日）出す。
 * 入力の並び（新しい順）を保つ。空の検索語は空の結果。
 */
export function searchDeliveredQuotes(
  days: readonly DeliveredDay<Quote>[],
  query: string,
  findPerson: FindPerson,
): DeliveredDay<Quote>[] {
  const terms = normalizeForSearch(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const seen = new Set<number>();
  const results: DeliveredDay<Quote>[] = [];
  for (const day of days) {
    const q = day.item;
    if (seen.has(q.id)) continue;
    const fields = [
      findPerson(q.person_id)?.name ?? '',
      q.text,
      q.meaning,
      q.background,
      q.example,
      q.trivia,
    ].map((f) => normalizeForSearch(f).replace(/\s+/g, ''));
    if (terms.every((t) => fields.some((f) => f.includes(t)))) {
      seen.add(q.id);
      results.push(day);
    }
  }
  return results;
}
