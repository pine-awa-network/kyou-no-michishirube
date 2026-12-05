import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '../../theme';
import type { Person, Quote } from '../../types';

/** 言葉カード（見出しカード） */
export function QuoteCard({ quote, person }: { quote: Quote; person: Person | undefined }) {
  const isLegend = quote.verification === '伝承';
  const credit = [person?.title, quote.source].filter(Boolean).join('／');

  return (
    <View style={styles.card}>
      <Ionicons name="compass-outline" size={30} color={colors.accent} accessibilityElementsHidden />

      <Text style={styles.text} accessibilityRole="header">
        {quote.text}
        {isLegend && <Text style={styles.legendNote}>　と言われる</Text>}
      </Text>

      <View style={styles.footer}>
        {person && <Text style={styles.name}>{person.name}</Text>}
        {credit !== '' && <Text style={styles.credit}>{credit}</Text>}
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
          <Text style={[styles.badgeText, { color: colors.accent }]}>出典確認済み</Text>
        </View>
      );
    case '諸説あり':
      return (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>諸説あり</Text>
        </View>
      );
    case '伝承':
      return (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>伝承</Text>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.quoteCard,
    borderRadius: radius.card + 2,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  text: {
    fontFamily: fonts.serifBold,
    fontSize: 24,
    lineHeight: 40,
    color: colors.text,
  },
  legendNote: { fontFamily: fonts.sans, fontSize: 13, color: colors.subText },
  footer: { gap: spacing.xs, alignItems: 'flex-start' },
  name: { fontFamily: fonts.serifBold, fontSize: 17, lineHeight: 26, color: colors.text },
  credit: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 20, color: colors.subText },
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
  badgeText: { fontFamily: fonts.sansBold, fontSize: 12, lineHeight: 18, color: colors.subText },
});
