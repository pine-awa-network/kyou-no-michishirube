import {
  DELIVERY_START_DATE,
  elapsedDays,
  formatJstDate,
  getDeliveredEntries,
  getTodayEntry,
  msUntilNextJstMidnight,
} from '../delivery';

const START = '2026-12-01';
const items = ['A', 'B', 'C'] as const;

/** UTC の日時を作る（テストを端末のタイムゾーンに依存させないため、常に UTC で指定する） */
const utc = (iso: string) => new Date(`${iso}Z`);

describe('DELIVERY_START_DATE', () => {
  it('開発中は 2026-12-01', () => {
    expect(DELIVERY_START_DATE).toBe('2026-12-01');
  });
});

describe('getTodayEntry', () => {
  it('開始日当日（日本時間 12/1 0:00 = UTC 11/30 15:00）は第1回', () => {
    expect(getTodayEntry(items, utc('2026-11-30T15:00:00'), START)).toEqual({
      episode: 1,
      item: 'A',
    });
  });

  it('開始日当日の昼（日本時間 12/1 12:00）も第1回', () => {
    expect(getTodayEntry(items, utc('2026-12-01T03:00:00'), START)?.episode).toBe(1);
  });

  it('翌日は第2回', () => {
    expect(getTodayEntry(items, utc('2026-12-02T03:00:00'), START)).toEqual({
      episode: 2,
      item: 'B',
    });
  });

  it('日本時間 0:00 の直前（UTC 14:59）はまだ前日の回', () => {
    // UTC 12/1 14:59 = 日本時間 12/1 23:59
    expect(getTodayEntry(items, utc('2026-12-01T14:59:00'), START)?.episode).toBe(1);
    expect(getTodayEntry(items, utc('2026-12-01T14:59:59.999'), START)?.episode).toBe(1);
  });

  it('日本時間 0:00 ちょうど（UTC 15:00）で翌日の回に切り替わる', () => {
    // UTC 12/1 15:00 = 日本時間 12/2 0:00
    expect(getTodayEntry(items, utc('2026-12-01T15:00:00'), START)?.episode).toBe(2);
  });

  it('ストックを使い切ったら第1回に戻る（ループ）', () => {
    expect(getTodayEntry(items, utc('2026-12-03T03:00:00'), START)?.episode).toBe(3);
    expect(getTodayEntry(items, utc('2026-12-04T03:00:00'), START)).toEqual({
      episode: 1,
      item: 'A',
    });
    expect(getTodayEntry(items, utc('2026-12-05T03:00:00'), START)?.episode).toBe(2);
    // 100日後: 経過 100 日 → 100 % 3 = 1 → 第2回
    expect(getTodayEntry(items, utc('2027-03-11T03:00:00'), START)?.episode).toBe(2);
  });

  it('開始日より前は第1回', () => {
    expect(getTodayEntry(items, utc('2026-11-30T14:59:59'), START)?.episode).toBe(1);
    expect(getTodayEntry(items, utc('2026-11-01T03:00:00'), START)?.episode).toBe(1);
    expect(getTodayEntry(items, utc('2020-01-01T00:00:00'), START)?.episode).toBe(1);
  });

  it('ストックが空なら null', () => {
    expect(getTodayEntry([], utc('2026-12-02T03:00:00'), START)).toBeNull();
  });
});

describe('getDeliveredEntries（配信済みの回）', () => {
  const episodes = (iso: string) =>
    getDeliveredEntries(items, utc(iso), START).map((e) => e.episode);

  it('開始日前は第1回のみ', () => {
    expect(episodes('2026-11-15T03:00:00')).toEqual([1]);
  });

  it('開始日当日は第1回のみ', () => {
    expect(episodes('2026-12-01T03:00:00')).toEqual([1]);
  });

  it('未来の回は含まない（2日目は第1〜2回）', () => {
    expect(episodes('2026-12-02T03:00:00')).toEqual([1, 2]);
  });

  it('日本時間 0:00 をまたいで1件増える', () => {
    expect(episodes('2026-12-01T14:59:00')).toEqual([1]);
    expect(episodes('2026-12-01T15:00:00')).toEqual([1, 2]);
  });

  it('一巡した後はすべての回', () => {
    expect(episodes('2026-12-03T03:00:00')).toEqual([1, 2, 3]);
    expect(episodes('2026-12-10T03:00:00')).toEqual([1, 2, 3]);
  });

  it('ストックが空なら空配列', () => {
    expect(getDeliveredEntries([], utc('2026-12-02T03:00:00'), START)).toEqual([]);
  });
});

describe('日付ユーティリティ', () => {
  it('経過日数は日本時間で数える', () => {
    expect(elapsedDays(utc('2026-11-30T14:59:00'), START)).toBe(-1);
    expect(elapsedDays(utc('2026-11-30T15:00:00'), START)).toBe(0);
  });

  it('日付表示は日本時間（例: 12月3日（木））', () => {
    expect(formatJstDate(utc('2026-12-03T03:00:00'))).toBe('12月3日（木）');
    // UTC では 12/2 だが日本時間では 12/3 0:00
    expect(formatJstDate(utc('2026-12-02T15:00:00'))).toBe('12月3日（木）');
    expect(formatJstDate(utc('2026-12-02T14:59:00'))).toBe('12月2日（水）');
  });

  it('次の日本時間 0:00 までのミリ秒', () => {
    expect(msUntilNextJstMidnight(utc('2026-12-01T14:59:00'))).toBe(60 * 1000);
    expect(msUntilNextJstMidnight(utc('2026-12-01T15:00:00'))).toBe(24 * 60 * 60 * 1000);
  });
});
