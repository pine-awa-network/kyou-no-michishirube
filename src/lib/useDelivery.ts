import { useMemo } from 'react';

import type { Quote } from '../types';
import { getDeliverableQuotes } from './content';
import {
  getDeliveredEntries,
  getDeliveryHistory,
  getTodayEntry,
  jstDateString,
  type DeliveredDay,
  type DeliveryEntry,
} from './delivery';
import { useDeliveryStartDate, useNow } from './devDate';

export type DeliveryState = {
  now: Date;
  /** 今日の日本時間の日付 "YYYY-MM-DD" */
  today: string;
  startDate: string;
  /** 配信対象の言葉（id 順） */
  quotes: Quote[];
  todayEntry: DeliveryEntry<Quote> | null;
  /** 配信済みの回（第1回から順、重複なし） */
  delivered: DeliveryEntry<Quote>[];
  /** 配信済みの言葉の id（お気に入り登録の可否に使う） */
  deliveredIds: ReadonlySet<number>;
  /** 1日ごとの配信記録（新しい順） */
  history: DeliveredDay<Quote>[];
};

/**
 * 画面で使う配信情報をまとめて返す。日付（開発用の上書きを含む）と開始日が変わると計算し直す。
 */
export function useDelivery(): DeliveryState {
  const now = useNow();
  const startDate = useDeliveryStartDate();
  const today = jstDateString(now);
  const quotes = useMemo(() => getDeliverableQuotes(), []);

  return useMemo(() => {
    // 計算は日単位で十分なので、その日の正午（日本時間）を基準にする
    const ref = new Date(`${today}T03:00:00Z`);
    const delivered = getDeliveredEntries(quotes, ref, startDate);
    return {
      now,
      today,
      startDate,
      quotes,
      todayEntry: getTodayEntry(quotes, ref, startDate),
      delivered,
      deliveredIds: new Set(delivered.map((e) => e.item.id)),
      history: getDeliveryHistory(quotes, ref, startDate),
    };
    // now は毎回新しい Date になるため、依存は日付（today）で判定する
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today, startDate, quotes]);
}
