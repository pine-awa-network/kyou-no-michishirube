import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { DELIVERY_START_DATE, msUntilNextJstMidnight } from './delivery';

/**
 * 開発ビルド専用の日付上書き。
 * 今日の画面の開発用バー（DevDateBar）から日をずらし、各回の表示を確認するために使う。
 * 本番（__DEV__ が false）では上書き値を一切参照しない。保存もしないので、アプリを再起動すると元に戻る。
 */

const DAY_MS = 24 * 60 * 60 * 1000;

let offsetDays = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 日付上書きが使えるか（開発ビルドのみ） */
export const isDevDateOverrideEnabled: boolean = __DEV__;

export function shiftDevDays(delta: number) {
  if (!isDevDateOverrideEnabled) return;
  offsetDays += delta;
  emit();
}

export function resetDevDays() {
  if (!isDevDateOverrideEnabled) return;
  offsetDays = 0;
  emit();
}

export function useDevOffsetDays(): number {
  return useSyncExternalStore(subscribe, () => (isDevDateOverrideEnabled ? offsetDays : 0));
}

/**
 * 開発ビルド専用：配信開始日を過去にずらす（一覧画面の月別表示を確認するため）。
 * 2026-09-01 にすると、サンプル3件がループして 9月〜今日まで毎日の回が並ぶ。
 */
export const DEV_ALT_START_DATE = '2026-09-01';

let devStartDate: string | null = null;

export function toggleDevStartDate() {
  if (!isDevDateOverrideEnabled) return;
  devStartDate = devStartDate ? null : DEV_ALT_START_DATE;
  emit();
}

/** 配信開始日（フック以外から使う版）。本番では常に DELIVERY_START_DATE */
export function getDeliveryStartDate(): string {
  return isDevDateOverrideEnabled && devStartDate ? devStartDate : DELIVERY_START_DATE;
}

/** 配信開始日。本番では常に DELIVERY_START_DATE */
export function useDeliveryStartDate(): string {
  return useSyncExternalStore(subscribe, () =>
    isDevDateOverrideEnabled && devStartDate ? devStartDate : DELIVERY_START_DATE,
  );
}

/** テスト用：開発用の上書きをすべて戻す */
export function __resetDevOverridesForTest() {
  offsetDays = 0;
  devStartDate = null;
  emit();
}

/**
 * 「いま」を返すフック。
 * - 日本時間 0:00 を過ぎたら再描画する（画面を開いたまま日付をまたいだ場合）
 * - アプリが前面に戻った時にも再描画する（バックグラウンド中の日付変更）
 * - 開発ビルドでは日付上書きの日数を足す
 */
export function useNow(): Date {
  // 描画中に Date.now() を呼ばないよう、時刻は state に持って節目で更新する
  const [time, setTime] = useState(() => Date.now());
  const offset = useDevOffsetDays();

  useEffect(() => {
    // 0:00 ちょうどの境界で取りこぼさないよう少し余裕を持たせる
    const timer = setTimeout(() => setTime(Date.now()), msUntilNextJstMidnight(new Date(time)) + 1000);
    return () => clearTimeout(timer);
  }, [time]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setTime(Date.now());
    });
    return () => sub.remove();
  }, []);

  return new Date(time + offset * DAY_MS);
}
