import { useSyncExternalStore } from 'react';
import mobileAds, { MaxAdContentRating, TestIds } from 'react-native-google-mobile-ads';

import admob from '../constants/admob.json';

/**
 * 広告（AdMob のバナーのみ。画面全体をふさぐ広告は使わない）。
 * 出すかどうか（adsEnabled）と ID は src/constants/admob.json の1か所で管理する。
 * 配信は日本のみの予定のため、同意画面（UMP）は入れていない。
 */

/** 広告を出すか。false の間は SDK を初期化せず、バナーも出さない（開発ビルドも同じ） */
export const ADS_ENABLED: boolean = admob.adsEnabled;

/** バナーの広告ユニット ID。開発ビルドと、本番の ID が未設定の間は Google のテスト用 ID */
export function resolveBannerUnitId(
  isDev: boolean,
  configured: string | null | undefined = admob.androidBannerUnitId,
): string {
  if (isDev) return TestIds.BANNER;
  return typeof configured === 'string' && configured.trim() ? configured.trim() : TestIds.BANNER;
}

export const BANNER_UNIT_ID = resolveBannerUnitId(__DEV__);

// ---- SDK の初期化 ----

export type AdsStatus = 'pending' | 'ready' | 'failed';

let status: AdsStatus = 'pending';
let started: Promise<void> | null = null;
const listeners = new Set<() => void>();

function setStatus(next: AdsStatus) {
  status = next;
  for (const l of listeners) l();
}

/**
 * 広告 SDK を初期化する（アプリ全体で1回。app/_layout.tsx）。
 * adsEnabled が false なら何もしない。
 * 対象年齢13歳以上に合わせ、広告の内容の上限は "T"（Teen）。子ども向けの扱いにはしない。
 */
export function initAds(): Promise<void> {
  if (!ADS_ENABLED) return Promise.resolve();
  if (!started) {
    started = (async () => {
      try {
        await mobileAds().setRequestConfiguration({
          maxAdContentRating: MaxAdContentRating.T,
          tagForChildDirectedTreatment: false,
          tagForUnderAgeOfConsent: false,
        });
        await mobileAds().initialize();
        setStatus('ready');
      } catch (e) {
        // 初期化に失敗しても、広告を出さないだけでアプリは使える
        console.warn('広告を初期化できませんでした', e);
        setStatus('failed');
      }
    })();
  }
  return started;
}

export function useAdsStatus(): AdsStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => status,
  );
}

/** テスト用 */
export function __resetAdsForTest() {
  status = 'pending';
  started = null;
}
