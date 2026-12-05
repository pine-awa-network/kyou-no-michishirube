/**
 * Jest 用の react-native-google-mobile-ads（ネイティブモジュールなし）。
 * BannerAd は View として描画し、テストから fireEvent(el, 'adLoaded') / fireEvent(el, 'adFailedToLoad') で
 * 読み込みの成功・失敗を起こせる。
 */
import { View } from 'react-native';

export const MaxAdContentRating = { G: 'G', PG: 'PG', T: 'T', MA: 'MA' };

export const TestIds = {
  BANNER: 'ca-app-pub-3940256099942544/6300978111',
  ADAPTIVE_BANNER: 'ca-app-pub-3940256099942544/9214589741',
};

export const BannerAdSize = {
  BANNER: 'BANNER',
  ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER',
  INLINE_ADAPTIVE_BANNER: 'INLINE_ADAPTIVE_BANNER',
};

type BannerProps = {
  unitId: string;
  size: string;
  onAdLoaded?: (d: { width: number; height: number }) => void;
  onAdFailedToLoad?: (e: Error) => void;
  [key: string]: unknown;
};

export function BannerAd({ onAdLoaded, onAdFailedToLoad, ...rest }: BannerProps) {
  return (
    <View
      testID="mock-banner-ad"
      {...rest}
      {...({
        onAdLoaded: () => onAdLoaded?.({ width: 320, height: 50 }),
        onAdFailedToLoad: () => onAdFailedToLoad?.(new Error('no fill')),
      } as object)}
    />
  );
}

const mobileAdsInstance = {
  initialize: jest.fn(async () => []),
  setRequestConfiguration: jest.fn(async () => {}),
};

const mobileAds = jest.fn(() => mobileAdsInstance);
export default mobileAds;
