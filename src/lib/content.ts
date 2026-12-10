import personsJson from '../../assets/data/persons.json';
import quotesJson from '../../assets/data/quotes.json';
import {
  PERSON_CATEGORIES,
  QUOTE_STATUSES,
  VERIFICATIONS,
  type Person,
  type Quote,
  type QuoteStatus,
} from '../types';

/**
 * 同梱 JSON を型付きで読み込む。
 * JSON の import は文字列リテラルの型が string に広がるため、列挙値・必須項目を実行時に確かめてから Quote / Person として扱う。
 * データの誤りは起動直後に分かるよう例外にする（同梱データなのでユーザー環境で起きるのは開発者の入力ミスのみ）。
 */

function fail(message: string): never {
  throw new Error(`[content] ${message}`);
}

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

export function parseQuotes(raw: unknown): Quote[] {
  if (!Array.isArray(raw)) fail('quotes.json は配列である必要があります');
  const quotes = raw.map((q: Record<string, unknown>, i): Quote => {
    const where = `quotes[${i}]`;
    for (const key of [
      'text',
      'meaning',
      'background',
      'example',
      'trivia',
      'proverb',
      'proverb_reading',
      'proverb_meaning',
      'source',
      'video_query',
    ]) {
      if (typeof q[key] !== 'string' || q[key] === '') fail(`${where}.${key} が空です`);
    }
    // text の改行（\n）は言葉カード・画像カードの改行位置。
    // 改行の直前の全角スペース（1行にまとめた時のつなぎ）は許可する。
    // 先頭・末尾の改行、空行（全角スペースだけの行を含む）、改行の前後の半角スペース・タブ、\r は入力ミスとして扱う
    if (/^\n|\n$|\n　*\n|^　*\n|[ \t]\n|\n[ \t]|\r/.test(q.text as string)) {
      fail(
        `${where}.text の改行は行の間に1つずつ（直前の全角スペースは可。先頭・末尾・空行・半角スペース・\\r は不可）`,
      );
    }
    if (!Number.isInteger(q.id)) fail(`${where}.id は整数にしてください`);
    if (!Number.isInteger(q.person_id)) fail(`${where}.person_id は整数にしてください`);
    if (!Array.isArray(q.mood_tags) || !q.mood_tags.every((t) => typeof t === 'string')) {
      fail(`${where}.mood_tags は文字列の配列にしてください`);
    }
    for (const key of ['original_text', 'video_url', 'video_title', 'video_channel', 'review_note']) {
      if (q[key] !== undefined && typeof q[key] !== 'string') fail(`${where}.${key} は文字列にしてください`);
    }
    if (!isOneOf(VERIFICATIONS, q.verification)) fail(`${where}.verification が不正です`);
    if (!isOneOf(QUOTE_STATUSES, q.status)) fail(`${where}.status が不正です`);
    return q as unknown as Quote;
  });
  const sorted = [...quotes].sort((a, b) => a.id - b.id);
  sorted.forEach((q, i) => {
    if (q.id !== i + 1) fail(`quotes の id は 1 からの連番にしてください（${i + 1} がありません）`);
  });
  return sorted;
}

export function parsePersons(raw: unknown): Person[] {
  if (!Array.isArray(raw)) fail('persons.json は配列である必要があります');
  return raw.map((p: Record<string, unknown>, i): Person => {
    const where = `persons[${i}]`;
    if (!Number.isInteger(p.id)) fail(`${where}.id は整数にしてください`);
    for (const key of ['name', 'years', 'title', 'profile']) {
      if (typeof p[key] !== 'string' || p[key] === '') fail(`${where}.${key} が空です`);
    }
    if (!isOneOf(PERSON_CATEGORIES, p.category)) fail(`${where}.category が不正です`);
    if (!(p.wiki_title === null || (typeof p.wiki_title === 'string' && p.wiki_title !== ''))) {
      fail(`${where}.wiki_title は文字列か null にしてください`);
    }
    return p as unknown as Person;
  });
}

export const allQuotes: Quote[] = parseQuotes(quotesJson);
export const allPersons: Person[] = parsePersons(personsJson);

/**
 * 配信対象にする status。
 * 本番は「公開」のみ。開発中は確認用に「下書き」「確認済み」も含める（すべて表示）。
 */
export function deliverableStatuses(isDev: boolean): readonly QuoteStatus[] {
  return isDev ? QUOTE_STATUSES : ['公開'];
}

/**
 * 配信対象の言葉（id 順）。配信の回はこの並びの位置で決まる。
 */
export function getDeliverableQuotes(isDev: boolean = __DEV__): Quote[] {
  const statuses = deliverableStatuses(isDev);
  return allQuotes.filter((q) => statuses.includes(q.status));
}

export function findPerson(personId: number): Person | undefined {
  return allPersons.find((p) => p.id === personId);
}
