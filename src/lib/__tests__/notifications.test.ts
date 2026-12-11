import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Person, Quote } from '../../types';
import { allQuotes, findPerson } from '../content';
import {
  __resetNotificationStateForTest,
  buildNotificationSchedule,
  NOTIFICATION_CHANNEL_ID,
  notificationBody,
  scheduleTestNotification,
  syncDailyNotifications,
  truncateText,
} from '../notifications';

const N = jest.mocked(Notifications);

const quote = (id: number, text: string): Quote => ({
  id,
  person_id: id,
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
});
const persons: Person[] = Array.from({ length: 60 }, (_, i) => i + 1).map((id) => ({
  id,
  name: `人物${id}`,
  years: '',
  title: '',
  profile: '',
  category: '偉人・思想家',
  wiki_title: null,
}));
const quotes = [
  quote(1, '言葉いち'),
  ...Array.from({ length: 59 }, (_, i) => quote(i + 2, `言葉${i + 2}`)),
];
const plan = (nowIso: string, hour = 7, minute = 0) =>
  buildNotificationSchedule({
    quotes,
    findPerson: (id) => persons.find((p) => p.id === id),
    now: new Date(nowIso),
    startDate: '2026-12-01',
    hour,
    minute,
  });

describe('通知の本文', () => {
  it('30文字を超える言葉は切って「…」', () => {
    expect(truncateText('あ'.repeat(30))).toBe('あ'.repeat(30));
    expect(truncateText('あ'.repeat(31))).toBe(`${'あ'.repeat(30)}…`);
  });

  it('「言葉 ── 人物名」', () => {
    expect(notificationBody(quotes[0]!, persons[0])).toBe('言葉いち ── 人物1');
  });

  it('同梱データ（福沢諭吉）の本文', () => {
    const q = { ...quote(10, '天は人の上に人を造らず人の下に人を造らずと云えり'), person_id: 10 };
    expect(notificationBody(q, findPerson(10))).toBe(
      '天は人の上に人を造らず人の下に人を造らずと云えり ── 福沢諭吉',
    );
  });
});

describe('buildNotificationSchedule（予約内容）', () => {
  it('30日分。日本時間 7:00（UTC 22:00）に1日ずつ', () => {
    // 日本時間 12/5 12:00 → 今日の 7:00 は過ぎているので 12/6 から
    const plans = plan('2026-12-05T03:00:00Z');
    expect(plans).toHaveLength(30);
    expect(plans[0]?.date).toBe('2026-12-06');
    expect(new Date(plans[0]!.triggerAt).toISOString()).toBe('2026-12-05T22:00:00.000Z');
    expect(plans[29]?.date).toBe('2027-01-04');
    plans.forEach((p, i) => {
      if (i > 0) expect(p.triggerAt - plans[i - 1]!.triggerAt).toBe(24 * 60 * 60 * 1000);
    });
  });

  it('今日の時刻がまだ来ていなければ今日から', () => {
    // 日本時間 12/5 6:59
    const plans = plan('2026-12-04T21:59:00Z');
    expect(plans[0]?.date).toBe('2026-12-05');
    expect(new Date(plans[0]!.triggerAt).toISOString()).toBe('2026-12-04T22:00:00.000Z');
  });

  it('日ごとにその日の回の言葉', () => {
    const plans = plan('2026-12-05T03:00:00Z');
    // 12/6 は開始から5日 → 6本目
    expect(plans.slice(0, 3).map((p) => [p.date, p.episode, p.body])).toEqual([
      ['2026-12-06', 6, '言葉6 ── 人物6'],
      ['2026-12-07', 7, '言葉7 ── 人物7'],
      ['2026-12-08', 8, '言葉8 ── 人物8'],
    ]);
    plans.forEach((p, i) => {
      if (i > 0) expect(p.quoteId).not.toBe(plans[i - 1]!.quoteId);
    });
    expect(plans.every((p) => p.title === '今日の道しるべ')).toBe(true);
  });

  it('年末年始をまたぐ予約：2028年のデータがない間は、1/1 から2027年の第1回の言葉', () => {
    const plans = buildNotificationSchedule({
      quotes: allQuotes,
      findPerson,
      now: new Date('2027-12-30T03:00:00Z'),
      startDate: '2027-01-01',
      hour: 7,
      minute: 0,
    });
    expect(plans.slice(0, 3).map((p) => [p.date, p.quoteId])).toEqual([
      ['2027-12-31', 365],
      ['2028-01-01', 1],
      ['2028-01-02', 2],
    ]);
    expect(plans[1]!.body).toBe('過ちて改めざる、是を過ちと謂う ── 孔子');
  });

  it('時刻の指定（21:30）も日本時間', () => {
    const plans = plan('2026-12-05T03:00:00Z', 21, 30);
    expect(plans[0]?.date).toBe('2026-12-05');
    expect(new Date(plans[0]!.triggerAt).toISOString()).toBe('2026-12-05T12:30:00.000Z');
  });

  it('ストックが空なら予約しない', () => {
    expect(
      buildNotificationSchedule({
        quotes: [],
        findPerson: () => undefined,
        now: new Date('2026-12-05T03:00:00Z'),
        startDate: '2026-12-01',
        hour: 7,
        minute: 0,
      }),
    ).toEqual([]);
  });
});

describe('syncDailyNotifications（予約し直し）', () => {
  beforeEach(() => {
    __resetNotificationStateForTest();
    jest.clearAllMocks();
  });

  const setOS = (os: 'ios' | 'android') => {
    Object.defineProperty(Platform, 'OS', { get: () => os, configurable: true });
  };
  afterEach(() => setOS('ios'));

  it('Android: チャンネルを作れなかった時は既定のチャンネルで予約する', async () => {
    setOS('android');
    N.setNotificationChannelAsync.mockRejectedValueOnce(new Error('Expo Go'));
    jest.spyOn(console, 'warn').mockImplementationOnce(() => {});
    const result = await syncDailyNotifications({ enabled: true, hour: 7, minute: 0 });
    expect(result.scheduled).toBe(30);
    expect(N.scheduleNotificationAsync.mock.calls[0]![0].trigger).not.toHaveProperty('channelId');
  });

  it('オン: 全部取り消してから30件を日時指定で予約', async () => {
    setOS('android');
    const result = await syncDailyNotifications({
      enabled: true,
      hour: 7,
      minute: 0,
      now: new Date('2026-12-05T03:00:00Z'),
    });
    expect(result).toEqual({ scheduled: 30, permission: 'granted' });
    expect(N.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(30);
    const first = N.scheduleNotificationAsync.mock.calls[0]![0];
    expect(first.content.title).toBe('今日の道しるべ');
    expect(first.content.data).toEqual({ url: '/', date: '2026-12-06' });
    expect(first.trigger).toEqual({
      type: 'date',
      date: new Date('2026-12-05T22:00:00Z').getTime(),
      channelId: NOTIFICATION_CHANNEL_ID,
    });
    // 取り消しは予約より先
    expect(N.cancelAllScheduledNotificationsAsync.mock.invocationCallOrder[0]!).toBeLessThan(
      N.scheduleNotificationAsync.mock.invocationCallOrder[0]!,
    );
  });

  it('オフ: 全部取り消すだけ', async () => {
    const result = await syncDailyNotifications({ enabled: false, hour: 7, minute: 0 });
    expect(result.scheduled).toBe(0);
    expect(N.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('許可されていなければ予約しない（askPermission なしでは許可を求めない）', async () => {
    N.getPermissionsAsync.mockResolvedValueOnce({
      granted: false,
      status: 'denied',
      canAskAgain: true,
    } as never);
    const result = await syncDailyNotifications({ enabled: true, hour: 7, minute: 0 });
    expect(result).toEqual({ scheduled: 0, permission: 'denied' });
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('askPermission のときは許可を求め、許可されたら予約する', async () => {
    N.getPermissionsAsync.mockResolvedValueOnce({
      granted: false,
      status: 'undetermined',
      canAskAgain: true,
    } as never);
    const result = await syncDailyNotifications({
      enabled: true,
      hour: 7,
      minute: 0,
      askPermission: true,
    });
    expect(N.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(result.permission).toBe('granted');
    expect(result.scheduled).toBe(30);
  });
});

describe('scheduleTestNotification（開発用のテスト通知）', () => {
  beforeEach(() => {
    __resetNotificationStateForTest();
    jest.clearAllMocks();
  });

  it('毎朝のお知らせと同じチャンネル・同じ内容（今日の回）・同じ押した時の画面で、指定秒数後に出す', async () => {
    const now = new Date('2027-01-01T03:00:00Z'); // 日本時間 1/1 正午 → 第1回（孔子）
    await expect(scheduleTestNotification(10, now)).resolves.toBe(true);
    expect(N.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled(); // 毎朝の予約は消さない
    expect(N.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: {
        title: '今日の道しるべ',
        body: '過ちて改めざる、是を過ちと謂う ── 孔子',
        data: { url: '/', date: '2027-01-01' },
      },
      trigger: {
        type: 'date',
        date: now.getTime() + 10_000,
        ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNEL_ID } : {}),
      },
    });
  });
});