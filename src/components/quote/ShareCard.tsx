import { forwardRef, type ComponentRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import {
  fitShareFontSize,
  SHARE_CARD_PADDING,
  SHARE_CARD_SIZE,
  SHARE_LINE_HEIGHT_RATIO,
  SHARE_TEXT_MAX_HEIGHT,
  shareQuoteText,
} from '../../lib/shareCard';
import { colors, fonts, spacing } from '../../theme';
import type { Person, Quote } from '../../types';

/** 冒頭の「道」のマーク（塗りつぶしの円に字を白抜き。黒一色の透過PNGに tintColor で色を付ける） */
const michiMark = require('../../../assets/images/michi-mark-circle-B.png');

export type ShareCardRef = ComponentRef<typeof View>;

/**
 * 共有の画像カード（正方形）。画面の外に置いておき、共有の時に画像に書き出す。
 * 文字の大きさの設定は反映しない（画像は常に同じ見た目）。
 */
export const ShareCard = forwardRef<ShareCardRef, { quote: Quote; person: Person | undefined }>(
  function ShareCard({ quote, person }, ref) {
    const text = shareQuoteText(quote);
    const size = fitShareFontSize(text);
    return (
      <View ref={ref} collapsable={false} style={styles.card}>
        <Image
          source={michiMark}
          style={styles.mark}
          tintColor={colors.accent}
          testID="michi-mark"
        />
        <View style={styles.body}>
          <Text
            style={[
              styles.text,
              { fontSize: size, lineHeight: Math.round(size * SHARE_LINE_HEIGHT_RATIO) },
            ]}
          >
            {text}
          </Text>
        </View>
        {person && <Text style={styles.name}>── {person.name}</Text>}
        <Text style={styles.app}>今日の道しるべ</Text>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    width: SHARE_CARD_SIZE,
    height: SHARE_CARD_SIZE,
    padding: SHARE_CARD_PADDING,
    paddingTop: 28,
    paddingBottom: 20,
    backgroundColor: colors.quoteCard,
    alignItems: 'center',
  },
  /** 「道」のマーク（元画像は正方形。円で囲むと字が小さく見えるので 44） */
  mark: { width: 44, height: 44 },
  body: {
    flex: 1,
    maxHeight: SHARE_TEXT_MAX_HEIGHT + spacing.xl,
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  text: { fontFamily: fonts.serifBold, color: colors.text, textAlign: 'center' },
  name: { fontFamily: fonts.serif, fontSize: 16, lineHeight: 24, color: colors.text, marginTop: spacing.sm },
  app: { marginTop: 'auto', fontSize: 11, color: colors.subText, letterSpacing: 1 },
});
