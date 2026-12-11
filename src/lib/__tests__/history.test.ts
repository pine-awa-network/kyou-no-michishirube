import {
  formatDateLabel,
  formatMonthLabel,
  getDeliveryHistory,
  getTodayEntry,
  groupByMonth,
  groupMonthsByYear,
  jstDateString,
} from '../delivery';

const items = ['A', 'B', 'C'] as const;
const utc = (iso: string) => new Date(`${iso}Z`);

describe('getDeliveryHistory（1日ごとの配信記録）', () => {
  it('開始日から今日まで新しい順。年をまたいで再び配信された言葉は日付ごとに現れる', () => {
    const year = Array.from({ length: 365 }, (_, i) => i + 1);
    const days = getDeliveryHistory(year, utc('2028-01-02T03:00:00'), '2027-01-01');
    expect(days).toHaveLength(367);
    expect(days.slice(0, 3)).toEqual([
      { date: '2028-01-02', episode: 2, item: 2, year: 2028, yearEpisode: 2 },
      { date: '2028-01-01', episode: 1, item: 1, year: 2028, yearEpisode: 1 },
      { date: '2027-12-31', episode: 365, item: 365, year: 2027, yearEpisode: 365 },
    ]);
    expect(days.at(-1)).toEqual({ date: '2027-01-01', episode: 1, item: 1, year: 2027, yearEpisode: 1 });
  });

  it('先頭（今日）は今日の画面の回と同じ', () => {
    for (const iso of ['2026-12-01T03:00:00', '2026-12-31T14:59:00', '2027-02-10T15:00:00']) {
      const now = utc(iso);
      const [first] = getDeliveryHistory(items, now, '2026-09-01');
      const today = getTodayEntry(items, now, '2026-09-01');
      expect(first?.episode).toBe(today?.episode);
      expect(first?.date).toBe(jstDateString(now));
    }
  });

  it('未来の日は含まない（日本時間 0:00 の前後）', () => {
    // UTC 12/2 14:59 = 日本時間 12/2 23:59 → 12/3 はまだ無い
    expect(getDeliveryHistory(items, utc('2026-12-02T14:59:00'), '2026-12-01')[0]?.date).toBe(
      '2026-12-02',
    );
    // UTC 12/2 15:00 = 日本時間 12/3 0:00
    expect(getDeliveryHistory(items, utc('2026-12-02T15:00:00'), '2026-12-01')[0]?.date).toBe(
      '2026-12-03',
    );
  });

  it('開始日前は「今日・2027年 第1回」の1件だけ', () => {
    expect(getDeliveryHistory(items, utc('2026-12-20T03:00:00'), '2027-01-01')).toEqual([
      { date: '2026-12-20', episode: 1, item: 'A', year: 2027, yearEpisode: 1 },
    ]);
  });

  it('ストックが空なら空', () => {
    expect(getDeliveryHistory([], utc('2026-12-05T03:00:00'), '2026-12-01')).toEqual([]);
  });
});

describe('groupByMonth（月ごとのまとめ・日本時間）', () => {
  const groups = (iso: string, start = '2026-09-01') =>
    groupByMonth(getDeliveryHistory(items, utc(iso), start)).map((g) => [
      g.key,
      g.entries.length,
    ]);

  it('9/1 開始・12/5 時点: 12月5件、11月30件、10月31件、9月30件（新しい月から）', () => {
    expect(groups('2026-12-05T03:00:00')).toEqual([
      ['2026-12', 5],
      ['2026-11', 30],
      ['2026-10', 31],
      ['2026-09', 30],
    ]);
  });

  it('月末: 日本時間 11/30 23:59（UTC 14:59）はまだ11月', () => {
    expect(groups('2026-11-30T14:59:00')[0]).toEqual(['2026-11', 30]);
  });

  it('月初: 日本時間 12/1 0:00（UTC 11/30 15:00）で12月が1件になる', () => {
    expect(groups('2026-11-30T15:00:00').slice(0, 2)).toEqual([
      ['2026-12', 1],
      ['2026-11', 30],
    ]);
  });

  it('年をまたぐ（日本時間 2027/1/1 0:00）', () => {
    expect(groups('2026-12-31T15:00:00').slice(0, 2)).toEqual([
      ['2027-01', 1],
      ['2026-12', 31],
    ]);
  });

  it('月の中は新しい順のまま', () => {
    const [dec] = groupByMonth(getDeliveryHistory(items, utc('2026-12-05T03:00:00'), '2026-09-01'));
    expect(dec?.entries.map((d) => d.date)).toEqual([
      '2026-12-05',
      '2026-12-04',
      '2026-12-03',
      '2026-12-02',
      '2026-12-01',
    ]);
  });
});

describe('groupMonthsByYear（年ごとのまとめ）', () => {
  const years = (iso: string) =>
    groupMonthsByYear(
      groupByMonth(getDeliveryHistory(items, utc(iso), '2027-01-01')),
    ).map((y) => [y.year, y.months.map((m) => m.key.slice(5))]);

  it('1年目は年が1つだけ', () => {
    expect(years('2027-03-10T03:00:00')).toEqual([[2027, ['03', '02', '01']]]);
  });

  it('年をまたぐと、新しい年から順に並ぶ', () => {
    const result = years('2028-02-10T03:00:00');
    expect(result.map(([year]) => year)).toEqual([2028, 2027]);
    expect(result[0]![1]).toEqual(['02', '01']);
    expect(result[1]![1]).toHaveLength(12);
  });

  it('空なら空', () => {
    expect(groupMonthsByYear([])).toEqual([]);
  });
});

describe('表示用の書式', () => {
  it('月: 2026年11月', () => {
    expect(formatMonthLabel('2026-11')).toBe('2026年11月');
    expect(formatMonthLabel('2027-01')).toBe('2027年1月');
  });

  it('日付: 12月3日（木）', () => {
    expect(formatDateLabel('2026-12-03')).toBe('12月3日（木）');
    expect(formatDateLabel('2027-01-01')).toBe('1月1日（金）');
  });
});
