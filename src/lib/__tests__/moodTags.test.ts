import { findUnknownMoodTags, MOOD_TAG_GROUPS, MOOD_TAGS } from '../../constants/moodTags';
import type { Quote } from '../../types';
import { quotesForMoodTag } from '../archive';
import { allQuotes } from '../content';
import { getDeliveryHistory } from '../delivery';

describe('気分タグのマスター', () => {
  it('2グループ×6個、重複なし', () => {
    expect(MOOD_TAG_GROUPS.map((g) => g.tags.length)).toEqual([6, 6]);
    expect(new Set(MOOD_TAGS).size).toBe(12);
  });

  it('同梱データの mood_tags はすべてマスターにある', () => {
    expect(findUnknownMoodTags(allQuotes)).toEqual([]);
  });

  it('マスターにない値を検出できる', () => {
    expect(
      findUnknownMoodTags([
        { id: 1, mood_tags: ['失敗した時', '謝るか迷っている時'] },
        { id: 2, mood_tags: ['疲れた時'] },
      ]),
    ).toEqual([{ id: 1, tag: '謝るか迷っている時' }]);
  });

  it('孔子の回のタグは「失敗した時」「人間関係に悩む時」', () => {
    expect(allQuotes.find((q) => q.id === 1)?.mood_tags).toEqual(['失敗した時', '人間関係に悩む時']);
  });
});

describe('quotesForMoodTag（タグ別一覧）', () => {
  const quote = (id: number, mood_tags: string[]): Quote => ({
    id,
    person_id: id,
    text: `言葉${id}`,
    meaning: '',
    background: '',
    example: '',
    trivia: '',
    proverb: '',
    proverb_reading: '',
    proverb_meaning: '',
    mood_tags,
    source: '',
    verification: '確認済み',
    status: '公開',
    video_query: '',
  });
  const quotes = [quote(1, ['疲れた時']), quote(2, ['挑戦する前']), quote(3, ['疲れた時', '挑戦する前'])];

  it('配信済みの言葉だけ（未来の回は出ない）', () => {
    // 12/2 時点: 配信済みは id 1, 2
    const history = getDeliveryHistory(quotes, new Date('2026-12-02T03:00:00Z'), '2026-12-01');
    expect(quotesForMoodTag(history, '疲れた時').map((d) => d.item.id)).toEqual([1]);
  });

  it('年をまたいで何度も配信された言葉は1件にまとめ、新しい順・いちばん新しい配信日', () => {
    // 2027年は 1,2,3 のあと年末まで 3、2028年は 1,2
    const history = getDeliveryHistory(quotes, new Date('2028-01-02T03:00:00Z'), '2027-01-01');
    const result = quotesForMoodTag(history, '疲れた時');
    expect(result.map((d) => [d.item.id, d.date])).toEqual([
      [1, '2028-01-01'],
      [3, '2027-12-31'],
    ]);
  });

  it('該当がなければ空', () => {
    const history = getDeliveryHistory(quotes, new Date('2026-12-08T03:00:00Z'), '2026-12-01');
    expect(quotesForMoodTag(history, '落ち込んだ時')).toEqual([]);
  });
});
