import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { ScaledText } from '../ScaledText';
import { breakAfterPeriods } from '../../lib/paragraphs';
import { LEGEND_NOTE, legendNoteSeparator, quoteDisplayText } from '../../lib/quoteText';
import { colors, fonts, radius, spacing } from '../../theme';
import type { Person, Quote } from '../../types';

/** 言葉カード（見出しカード） */
export function QuoteCard({ quote, person }: { quote: Quote; person: Person | undefined }) {
  const isLegend = quote.verification === '伝承';
  const credit = [person?.title, quote.source].filter(Boolean).join('／');

  return (
    <View style={styles.card}>
      <ScaledText style={styles.text} accessibilityRole="header">
        {quoteDisplayText(quote.text)}
        {isLegend && (
          <ScaledText style={styles.legendNote}>
            {legendNoteSeparator(quote.text)}
            {LEGEND_NOTE}
          </ScaledText>
        )}
      </ScaledText>

      <View style={styles.meaningBlock}>
        <ScaledText style={styles.meaning}>{breakAfterPeriods(quote.meaning)}</ScaledText>
      </View>

      <View style={styles.footer}>
        {person && <ScaledText style={styles.name}>{person.name}</ScaledText>}
        {credit !== '' && <ScaledText style={styles.credit}>{credit}</ScaledText>}
        <VerificationBadge quote={quote} />
      </View>
    </View>
  );
}

function VerificationBadge({ quote }: { quote: Quote }) {
  switch (quote.verification) {
    case '確認済み':
      return (
        <View style={[styles.badge, styles.badgeVerified]}>
          <Ionicons name="checkmark-circle" size={14} color={colors.accent} />
          <ScaledText style={[styles.badgeText, { color: colors.accent }]}>出典確認済み</ScaledText>
        </View>
      );
    case '諸説あり':
      return (
        <View style={styles.badge}>
          <ScaledText style={styles.badgeText}>諸説あり</ScaledText>
        </View>
      );
    case '伝承':
      return (
        <View style={styles.badge}>
          <ScaledText style={styles.badgeText}>伝承</ScaledText>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.quoteCard,
    borderRadius: radius.card + 2,
    paddingHorizontal: spacing.xl,
    /** 以前あった冒頭のマーク（高さ 30）と、その下の間の分も空けて、本文を同じ位置に置く */
    paddingTop: spacing.xl + 30 + spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  text: {
    fontFamily: fonts.serifBold,
    fontSize: 24,
    lineHeight: 40,
    color: colors.text,
  },
  legendNote: { fontSize: 13, color: colors.subText },
  /** 言葉の下の細い区切り線＋意味（本文用の文字で、区画の本文より少し小さめ） */
  meaningBlock: {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: colors.quoteDivider,
    paddingTop: spacing.md,
    /** card の gap に足して、本文の下にもゆとりを持たせる */
    marginTop: spacing.xl,
  },
  meaning: { fontSize: 14, lineHeight: 24, color: colors.text },
  footer: { gap: spacing.xs, alignItems: 'flex-start' },
  name: { fontFamily: fonts.serif, fontSize: 17, lineHeight: 26, color: colors.text },
  credit: { fontSize: 13, lineHeight: 20, color: colors.subText },
  badge: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.badge,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  badgeVerified: { borderColor: colors.accent },
  badgeText: { fontWeight: '700', fontSize: 12, lineHeight: 18, color: colors.subText },
});
