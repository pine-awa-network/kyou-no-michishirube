import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { ADS_ENABLED, BANNER_UNIT_ID, useAdsStatus } from '../lib/ads';
import { colors } from '../theme';

/**
 * 画面下部（タブの上）に固定するバナー広告。スクロールする本文の外に置くので、本文や動画には重ならない。
 * - 広告がオフ（admob.json の adsEnabled が false）なら何も出さない
 * - SDK の初期化が終わるまでは何も出さない
 * - 読み込み中はバナー自体が高さ 0 なので、枠の余白も付けない
 * - 読み込めなかったら枠ごと消す（レイアウトはバナーがない状態に戻る）
 */
export function AdBanner() {
  const ads = useAdsStatus();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!ADS_ENABLED || ads !== 'ready' || failed) return null;

  return (
    <View style={[styles.wrap, loaded && styles.loaded]} testID="ad-banner">
      <BannerAd
        unitId={BANNER_UNIT_ID}
        size={BannerAdSize.BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={(e) => {
          if (__DEV__) console.info('[ads] バナーを読み込めませんでした', e.message);
          setFailed(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', backgroundColor: colors.background },
  loaded: { paddingVertical: 4 },
});
