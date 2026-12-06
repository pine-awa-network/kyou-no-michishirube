import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import type { Person, Quote } from '../types';
import { getDeliverableQuotes, findPerson } from './content';
import { dayNumberToDate, getTodayEntry, jstDayNumber } from './delivery';
import { getDeliveryStartDate } from './devDate';
import { quoteOneLine } from './quoteText';

/**
 * 毎朝のお知らせ（ローカル通知）。
 * 通知の内容は日ごとに違うため、毎日繰り返す通知1つではなく、これから30回分を1日ずつ日時指定で予約する。
 * アプリを開くたび・設定を変えるたびに、全部取り消してから予約し直す。
 * 時刻は日本時間で指定する（端末のタイムゾーンに関係なく、その日の日本時間 HH:MM の瞬間に届く）。
 */

export const NOTIFICATION_DAYS = 30;
export const NOTIFICATION_TITLE = '今日の道しるべ';
export const NOTIFICATION_CHANNEL_ID = 'daily-quote';
/** 本文に入れる言葉の長さ（これより長い言葉は切って「…」） */
export const NOTIFICATION_TEXT_LENGTH = 30;

/** 言葉の冒頭を切り出す（絵文字等の合成文字を壊さないよう文字単位で数える） */
export function truncateText(text: string, max: number = NOTIFICATION_TEXT_LENGTH): string {
  const chars = Array.from(text);
  return chars.length <= max ? text : `${chars.slice(0, max).join('')}…`;
}

/** 本文：「（言葉の冒頭30文字程度）── 人物名」。言葉の改行は取り除く */
export function notificationBody(quote: Quote, person: Person | undefined): string {
  const text = truncateText(quoteOneLine(quote.text));
  return person ? `${text} ── ${person.name}` : text;
}

export type PlannedNotification = {
  /** 届く日（日本時間 "YYYY-MM-DD"） */
  date: string;
  /** 届く時刻（ミリ秒） */
  triggerAt: number;
  episode: number;
  quoteId: number;
  title: string;
  body: string;
};

const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * これから届く通知を、指定時刻（日本時間）の早い順に days 件作る。
 * 今日の時刻を過ぎていれば明日から数える。各日の言葉はその日の配信の回。
 */
export function buildNotificationSchedule(opts: {
  quotes: readonly Quote[];
  findPerson: (id: number) => Person | undefined;
  now: Date;
  startDate: string;
  hour: number;
  minute: number;
  days?: number;
}): PlannedNotification[] {
  const { quotes, now, startDate, hour, minute, days = NOTIFICATION_DAYS } = opts;
  const plans: PlannedNotification[] = [];
  if (quotes.length === 0) return plans;
  for (let day = jstDayNumber(now); plans.length < days; day++) {
    const date = dayNumberToDate(day);
    const triggerAt = new Date(`${date}T${pad2(hour)}:${pad2(minute)}:00+09:00`).getTime();
    if (triggerAt <= now.getTime()) continue;
    const entry = getTodayEntry(quotes, new Date(triggerAt), startDate);
    if (!entry) break;
    plans.push({
      date,
      triggerAt,
      episode: entry.episode,
      quoteId: entry.item.id,
      title: NOTIFICATION_TITLE,
      body: notificationBody(entry.item, opts.findPerson(entry.item.person_id)),
    });
  }
  return plans;
}

// ---- 通知の許可 ----

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unknown';

let permission: PermissionState = 'unknown';
const listeners = new Set<() => void>();

function setPermission(next: PermissionState) {
  if (permission === next) return;
  permission = next;
  for (const l of listeners) l();
}

/** 通知の許可の状態（設定画面の案内表示用） */
export function useNotificationPermission(): PermissionState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => permission,
  );
}

/**
 * 許可を確かめる。ask が true のときだけ許可を求める（Android 13 以上では許可画面が出る。12 以下は常に許可済み）。
 */
async function ensurePermission(ask: boolean): Promise<PermissionState> {
  let status = await Notifications.getPermissionsAsync();
  if (!status.granted && ask && status.canAskAgain) {
    status = await Notifications.requestPermissionsAsync();
  }
  const state: PermissionState = status.granted
    ? 'granted'
    : status.status === 'undetermined'
      ? 'undetermined'
      : 'denied';
  setPermission(state);
  return state;
}

/**
 * Android の通知チャンネル（端末の設定に「毎朝のお知らせ」として出る）を作る。
 * 作れなかった時は undefined を返し、既定のチャンネルで予約する（Expo Go では作成に失敗することがある）。
 */
async function ensureChannel(): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined;
  try {
    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
      name: '毎朝のお知らせ',
      importance: AndroidImportance.DEFAULT,
    });
    return NOTIFICATION_CHANNEL_ID;
  } catch (e) {
    console.warn('通知チャンネルを作れませんでした。既定のチャンネルを使います', e);
    return undefined;
  }
}

// ---- 予約 ----

export type SyncResult = { scheduled: number; permission: PermissionState };

let syncChain: Promise<unknown> = Promise.resolve();

/**
 * 通知の予約をやり直す（全部取り消してから、オンなら30回分を予約）。
 * 同時に呼ばれても順番に実行する。
 */
export function syncDailyNotifications(opts: {
  enabled: boolean;
  hour: number;
  minute: number;
  /** 許可を求めてよいか（初回起動時と、スイッチをオンにした時だけ true） */
  askPermission?: boolean;
  now?: Date;
}): Promise<SyncResult> {
  const run = async (): Promise<SyncResult> => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!opts.enabled) {
      return { scheduled: 0, permission: await ensurePermission(false) };
    }
    const state = await ensurePermission(opts.askPermission ?? false);
    if (state !== 'granted') return { scheduled: 0, permission: state };
    const channelId = await ensureChannel();
    const plans = buildNotificationSchedule({
      quotes: getDeliverableQuotes(),
      findPerson,
      now: opts.now ?? new Date(),
      startDate: getDeliveryStartDate(),
      hour: opts.hour,
      minute: opts.minute,
    });
    for (const p of plans) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: p.title,
          body: p.body,
          // 押したときに開く画面（今日の画面）
          data: { url: '/', date: p.date },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: p.triggerAt,
          ...(channelId ? { channelId } : {}),
        },
      });
    }
    return { scheduled: plans.length, permission: state };
  };
  const next = syncChain.then(run, run);
  syncChain = next.catch((e) => console.warn('通知を予約できませんでした', e));
  return next;
}

/**
 * 開発ビルド専用: 数秒後に、毎朝のお知らせと同じチャンネル・同じ内容（今日の回）の通知を1件出す。
 * 通知を押した時の動き（今日の画面が開くか）を、指定時刻を待たずに確かめるためのもの。
 */
export async function scheduleTestNotification(seconds = 10, now: Date = new Date()): Promise<boolean> {
  if (!__DEV__) return false;
  const state = await ensurePermission(true);
  if (state !== 'granted') return false;
  const channelId = await ensureChannel();
  const entry = getTodayEntry(getDeliverableQuotes(), now, getDeliveryStartDate());
  if (!entry) return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: NOTIFICATION_TITLE,
      body: notificationBody(entry.item, findPerson(entry.item.person_id)),
      data: { url: '/', date: dayNumberToDate(jstDayNumber(now)) },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: now.getTime() + seconds * 1000,
      ...(channelId ? { channelId } : {}),
    },
  });
  return true;
}

/** テスト用 */
export function __resetNotificationStateForTest() {
  permission = 'unknown';
  syncChain = Promise.resolve();
}
