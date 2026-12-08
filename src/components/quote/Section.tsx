import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ScaledText } from '../ScaledText';
import { colors, fonts, radius, spacing } from '../../theme';

/** 白いカードに明朝（太字・琥珀）の見出しを載せた区画 */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <ScaledText style={styles.title} accessibilityRole="header">
        {title}
      </ScaledText>
      {children}
    </View>
  );
}

/** 本文用のテキストスタイル（区画の中で共通に使う） */
export const sectionText = StyleSheet.create({
  body: { fontSize: 15, lineHeight: 26, color: colors.text },
  sub: { fontSize: 13, lineHeight: 21, color: colors.subText },
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg + 2,
    gap: spacing.md,
  },
  // 見出しは明朝の太字・琥珀。明朝の太さは fontFamily で切り替える（fontWeight は指定しない。theme.ts の fonts を参照）
  title: { fontFamily: fonts.serifBold, fontSize: 17, lineHeight: 26, color: colors.accent },
});
