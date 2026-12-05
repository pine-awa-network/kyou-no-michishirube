import { allPersons, allQuotes, findPerson, getDeliverableQuotes, parseQuotes } from '../content';

describe('同梱データ', () => {
  it('quotes は id 順で3件、すべての person_id に人物がいる', () => {
    expect(allQuotes.map((q) => q.id)).toEqual([1, 2, 3]);
    for (const q of allQuotes) {
      expect(findPerson(q.person_id)).toBeDefined();
    }
    expect(allPersons).toHaveLength(3);
  });

  it('video_url は id:1 のみ', () => {
    expect(allQuotes.filter((q) => q.video_url).map((q) => q.id)).toEqual([1]);
  });

  it('開発中は「確認済み」も配信対象、本番は「公開」のみ', () => {
    expect(getDeliverableQuotes(true)).toHaveLength(3);
    expect(getDeliverableQuotes(false)).toHaveLength(0);
  });

  it('不正な verification は例外にする', () => {
    const bad = [{ ...allQuotes[0], verification: '不明' }];
    expect(() => parseQuotes(bad)).toThrow('verification');
  });

  it('id が連番でなければ例外にする', () => {
    const bad = [{ ...allQuotes[0], id: 2 }];
    expect(() => parseQuotes(bad)).toThrow('連番');
  });
});
