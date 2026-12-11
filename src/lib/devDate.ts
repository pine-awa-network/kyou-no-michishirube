import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { jstDayNumber, msUntilNextJstMidnight, parseDateToDayNumber } from './delivery';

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

/** 開発ビルド専用：ボタン1つで移動できる日付（開始日・年末年始・うるう年の366日目） */
export const DEV_JUMP_DATES = ['2027-01-01', '2027-12-31', '2028-01-01', '2028-12-31'] as const;

/** 開発ビルド専用：指定した日付（日本時間 "YYYY-MM-DD"）に移動する */
export function jumpToDevDate(ymd: string) {
  if (!isDevDateOverrideEnabled) return;
  offsetDays = parseDateToDayNumber(ymd) - jstDayNumber(new Date());
  emit();
}

/** テスト用：開発用の上書きをすべて戻す */
export function __resetDevOverridesForTest() {
  offsetDays = 0;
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
