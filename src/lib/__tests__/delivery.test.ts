import {
  DELIVERY_START_DATE,
  elapsedDays,
  formatJstDate,
  formatYearEpisode,
  getDeliveredEntries,
  getTodayEntry,
  getYearEpisode,
  msUntilNextJstMidnight,
} from '../delivery';

const START = '2026-12-01';
const items = ['A', 'B', 'C'] as const;

/** UTC の日時を作る（テストを端末のタイムゾーンに依存させないため、常に UTC で指定する） */
const utc = (iso: string) => new Date(`${iso}Z`);

describe('DELIVERY_START_DATE', () => {
  it('2027-01-01', () => {
    expect(DELIVERY_START_DATE).toBe('2027-01-01');
  });
});

describe('getTodayEntry', () => {
  it('開始日当日（日本時間 12/1 0:00 = UTC 11/30 15:00）は第1回', () => {
    expect(getTodayEntry(items, utc('2026-11-30T15:00:00'), START)).toMatchObject({
      episode: 1,
      item: 'A',
    });
  });

  it('開始日当日の昼（日本時間 12/1 12:00）も第1回', () => {
    expect(getTodayEntry(items, utc('2026-12-01T03:00:00'), START)?.episode).toBe(1);
  });

  it('翌日は第2回', () => {
    expect(getTodayEntry(items, utc('2026-12-02T03:00:00'), START)).toMatchObject({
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

  it('全部を配信した後はすべての言葉（1件ずつ）', () => {
    expect(episodes('2026-12-03T03:00:00')).toEqual([1, 2, 3]);
    expect(episodes('2026-12-10T03:00:00')).toEqual([1, 2, 3]);
  });

  it('ストックが空なら空配列', () => {
    expect(getDeliveredEntries([], utc('2026-12-02T03:00:00'), START)).toEqual([]);
  });
});

describe('年と年内の回', () => {
  it.each([
    ['2026-12-20', '2027年 第1回'], // 開始前
    ['2027-01-01', '2027年 第1回'],
    ['2027-02-14', '2027年 第45回'],
    ['2027-12-31', '2027年 第365回'],
    ['2028-01-01', '2028年 第1回'],
    ['2028-12-31', '2028年 第366回'], // うるう年
    ['2029-01-01', '2029年 第1回'],
  ])('%s → %s', (ymd, label) => {
    expect(formatYearEpisode(getYearEpisode(ymd))).toBe(label);
  });

  it('配信済みの言葉の年と回は、最初の配信日のもの', () => {
    const all = Array.from({ length: 366 }, (_, i) => i + 1);
    const entries = getDeliveredEntries(all, utc('2029-05-01T03:00:00'));
    expect(formatYearEpisode(entries[44]!)).toBe('2027年 第45回');
    expect(formatYearEpisode(entries[364]!)).toBe('2027年 第365回');
    expect(formatYearEpisode(entries[365]!)).toBe('2028年 第1回');
  });
});

describe('その日のデータがない時', () => {
  /** n 件のデータ（中身は通し番号）で、その日に出る言葉の通し番号 */
  const episodeOn = (ymd: string, n: number) => {
    const entry = getTodayEntry(
      Array.from({ length: n }, (_, i) => i + 1),
      utc(`${ymd}T03:00:00`),
    );
    // episode は、実際に表示する言葉の通し番号
    expect(entry?.item).toBe(entry?.episode);
    return entry?.episode;
  };

  it('2027年分（365件）だけ：同じ年内の回の言葉。第366回は最後の言葉', () => {
    expect(episodeOn('2027-12-31', 365)).toBe(365);
    expect(episodeOn('2028-01-01', 365)).toBe(1);
    // うるう年の 2/29 は年内60回目 → 2027年の60回目（3/1）の言葉。以降も「回」でそろえる
    expect(episodeOn('2028-02-29', 365)).toBe(60);
    expect(episodeOn('2028-12-30', 365)).toBe(365);
    expect(episodeOn('2028-12-31', 365)).toBe(365);
    expect(episodeOn('2029-01-01', 365)).toBe(1);
  });

  it('余りで計算しない（データが365件未満でも第1回に戻らない）', () => {
    expect(episodeOn('2027-01-04', 3)).toBe(3);
    expect(episodeOn('2027-06-01', 3)).toBe(3);
    expect(episodeOn('2028-01-02', 3)).toBe(2);
  });

  it('2028年分まで（365 + 366件）：2028年はそのまま、2029年は2028年の同じ回', () => {
    expect(episodeOn('2028-01-01', 731)).toBe(366);
    expect(episodeOn('2028-12-31', 731)).toBe(731);
    expect(episodeOn('2029-01-01', 731)).toBe(366);
    expect(episodeOn('2029-12-31', 731)).toBe(730);
  });

  it('2028年分が途中まで（365 + 100件）：まだ入っていない回は2027年の同じ回', () => {
    expect(episodeOn('2028-04-09', 465)).toBe(465); // 第100回
    expect(episodeOn('2028-04-10', 465)).toBe(101); // 第101回
    expect(episodeOn('2028-12-31', 465)).toBe(365);
    expect(episodeOn('2029-01-01', 465)).toBe(366);
    expect(episodeOn('2029-12-31', 465)).toBe(365);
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
