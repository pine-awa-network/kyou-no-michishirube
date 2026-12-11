import type { Person, Quote } from '../../types';
import { CATEGORY_FILTERS, filterByCategory, searchDeliveredQuotes } from '../archive';
import { getDeliveryHistory } from '../delivery';

/** テスト用の人物と言葉（カテゴリ違いを含める） */
const persons: Person[] = [
  { id: 1, name: '孔子', years: '', title: '思想家', profile: '', category: '偉人・思想家', wiki_title: null },
  { id: 2, name: '松下幸之助', years: '', title: '経営者', profile: '', category: '経営者', wiki_title: null },
  { id: 3, name: 'イチロー', years: '', title: '野球選手', profile: '', category: 'スポーツ選手', wiki_title: null },
];
const findPerson = (id: number) => persons.find((p) => p.id === id);

const quote = (id: number, person_id: number, text: string, extra: Partial<Quote> = {}): Quote => ({
  id,
  person_id,
  text,
  meaning: '',
  background: '',
  example: '',
  trivia: '',
  proverb: '',
  proverb_reading: '',
  proverb_meaning: '',
  mood_tags: [],
  source: '',
  verification: '確認済み',
  status: '公開',
  video_query: '',
  ...extra,
});

const quotes: Quote[] = [
  quote(1, 1, '過ちて改めざる、是を過ちと謂う', { background: '『論語』衛霊公篇の一節' }),
  quote(2, 2, '素直な心で', { trivia: 'Panasonic の創業者' }),
  quote(3, 3, '小さなことを積み重ねる', {
    background: '努力の大切さ',
    meaning: '一歩ずつ進めばよい',
    example: '毎日10分の英語の勉強',
  }),
];

// 2027/1/1 開始・2028/1/2 時点 → 2027年は 1,2,3 のあと年末まで 3、2028年は 1,2
const history = getDeliveryHistory(quotes, new Date('2028-01-02T03:00:00Z'), '2027-01-01');
const search = (q: string, days = history) =>
  searchDeliveredQuotes(days, q, findPerson).map((d) => d.item.id);

describe('searchDeliveredQuotes', () => {
  it('人物名で探せる', () => {
    expect(search('孔子')).toEqual([1]);
  });

  it('言葉本文・背景・うんちくで探せる', () => {
    expect(search('素直')).toEqual([2]);
    expect(search('論語')).toEqual([1]);
    expect(search('創業者')).toEqual([2]);
  });

  it('意味・たとえばでも探せる', () => {
    expect(search('一歩ずつ')).toEqual([3]);
    expect(search('英語')).toEqual([3]);
  });

  it('年をまたいで何度も配信された言葉も1回だけ、いちばん新しい配信日で出す', () => {
    const results = searchDeliveredQuotes(history, '孔子', findPerson);
    expect(results).toHaveLength(1);
    expect(results[0]?.date).toBe('2028-01-01');
  });

  it('全角・半角や大文字・小文字を区別しない', () => {
    expect(search('ｐａｎａｓｏｎｉｃ')).toEqual([2]);
    expect(search('PANASONIC')).toEqual([2]);
  });

  it('空白区切りはすべてを含むものだけ（AND）', () => {
    expect(search('積み重ね 努力')).toEqual([3]);
    expect(search('積み重ね 論語')).toEqual([]);
  });

  it('空の検索語・見つからない語は空', () => {
    expect(search('')).toEqual([]);
    expect(search('   ')).toEqual([]);
    expect(search('存在しない言葉')).toEqual([]);
  });

  it('未配信の言葉は出ない（配信記録の中だけを探す）', () => {
    // 12/1 時点では id:1 だけが配信済み
    const early = getDeliveryHistory(quotes, new Date('2026-12-01T03:00:00Z'), '2026-12-01');
    expect(search('素直', early)).toEqual([]);
    expect(search('孔子', early)).toEqual([1]);
  });
});

describe('filterByCategory', () => {
  const ids = (category: Parameters<typeof filterByCategory>[1]) =>
    filterByCategory(history, category, findPerson).map((d) => d.item.id);

  it('すべて（null）は絞り込まない', () => {
    expect(ids(null)).toHaveLength(history.length);
  });

  it('カテゴリで絞り込む', () => {
    expect(new Set(ids('経営者'))).toEqual(new Set([2]));
    expect(new Set(ids('偉人・思想家'))).toEqual(new Set([1]));
    expect(ids('科学者')).toEqual([]);
  });

  it('チップの「スポーツ」は「スポーツ選手」に対応する', () => {
    const sports = CATEGORY_FILTERS.find((f) => f.label === 'スポーツ');
    expect(sports?.category).toBe('スポーツ選手');
    expect(new Set(ids(sports!.category))).toEqual(new Set([3]));
  });

  it('絞り込みのあとに検索できる', () => {
    const business = filterByCategory(history, '経営者', findPerson);
    expect(search('孔子', business)).toEqual([]);
    expect(search('素直', business)).toEqual([2]);
  });

  it('チップは指定の7つ（順番どおり）', () => {
    expect(CATEGORY_FILTERS.map((f) => f.label)).toEqual([
      'すべて',
      '経営者',
      '偉人・思想家',
      '科学者',
      '政治家',
      'スポーツ',
      '芸術家・著名人',
    ]);
  });
});
