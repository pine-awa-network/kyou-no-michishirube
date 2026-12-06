import { findUnknownMoodTags } from '../../constants/moodTags';
import {
  allPersons,
  allQuotes,
  deliverableStatuses,
  findPerson,
  getDeliverableQuotes,
  parseQuotes,
} from '../content';

describe('同梱データ', () => {
  it('quotes は id 順で30件、persons は29人', () => {
    expect(allQuotes.map((q) => q.id)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(allPersons).toHaveLength(29);
    expect(new Set(allPersons.map((p) => p.id)).size).toBe(29);
  });

  it('person_id はすべて persons に存在する', () => {
    const missing = allQuotes.filter((q) => !findPerson(q.person_id)).map((q) => q.id);
    expect(missing).toEqual([]);
  });

  it('mood_tags にマスターにない値がない', () => {
    expect(findUnknownMoodTags(allQuotes)).toEqual([]);
  });

  it('意味・たとえばはすべて入っている', () => {
    for (const q of allQuotes) {
      expect(q.meaning).not.toBe('');
      expect(q.example).not.toBe('');
    }
  });

  it('以前のサンプル3件は第1・3・10回', () => {
    expect(allQuotes[0]?.text).toBe('過ちて改めざる、是を過ちと謂う');
    expect(allQuotes[2]?.text).toBe('千日の稽古を鍛とし、万日の稽古を錬とす');
    expect(allQuotes[9]?.text).toBe('天は人の上に人を造らず人の下に人を造らずと云えり');
  });

  it('video_url は id:1 のみ', () => {
    expect(allQuotes.filter((q) => q.video_url).map((q) => q.id)).toEqual([1]);
  });
});

describe('配信対象の status', () => {
  it('本番は「公開」のみ、開発中は「下書き」「確認済み」も含めてすべて', () => {
    expect(deliverableStatuses(false)).toEqual(['公開']);
    expect(deliverableStatuses(true)).toEqual(['下書き', '確認済み', '公開']);
  });

  it('いまは30件すべて「下書き」なので、開発中は30件・本番は0件', () => {
    expect(getDeliverableQuotes(true)).toHaveLength(30);
    expect(getDeliverableQuotes(false)).toHaveLength(0);
  });
});

describe('parseQuotes', () => {
  const base = allQuotes[0]!;

  it('不正な verification は例外にする', () => {
    expect(() => parseQuotes([{ ...base, verification: '不明' }])).toThrow('verification');
  });

  it('id が連番でなければ例外にする', () => {
    expect(() => parseQuotes([{ ...base, id: 2 }])).toThrow('連番');
  });

  it('meaning・example が空・未設定なら例外にする', () => {
    expect(() => parseQuotes([{ ...base, meaning: '' }])).toThrow('meaning');
    const { example: _example, ...noExample } = base;
    expect(() => parseQuotes([noExample])).toThrow('example');
  });

  it('review_note は任意（なくてもよい）。文字列以外は例外にする', () => {
    const { review_note: _note, ...noNote } = base;
    expect(parseQuotes([noNote])).toHaveLength(1);
    expect(() => parseQuotes([{ ...base, review_note: 1 }])).toThrow('review_note');
  });
});
