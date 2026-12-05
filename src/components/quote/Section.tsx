import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ScaledText } from '../ScaledText';
import { colors, fonts, radius, spacing } from '../../theme';

/** 白いカードに明朝の見出しを載せた区画 */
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
  title: { fontFamily: fonts.serif, fontSize: 17, lineHeight: 26, color: colors.text },
});
