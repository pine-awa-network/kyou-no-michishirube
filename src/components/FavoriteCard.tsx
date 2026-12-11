import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { ScaledText } from './ScaledText';
import { formatYearEpisode, type YearEpisode } from '../lib/delivery';
import { quoteOneLine } from '../lib/quoteText';
import { colors, fonts, MIN_TOUCH_HEIGHT, radius, spacing } from '../theme';
import type { Person, Quote } from '../types';

/**
 * お気に入り画面のカード。カードを押すと詳細、右の保存アイコンを押すと解除。
 */
export function FavoriteCard({
  quote,
  person,
  yearEpisode,
  onPress,
  onRemove,
}: {
  quote: Quote;
  person: Person | undefined;
  /** その言葉の最初の配信日の、年と年内の回 */
  yearEpisode: YearEpisode;
  onPress: () => void;
  onRemove: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${quoteOneLine(quote.text)}、${person?.name ?? ''}、${formatYearEpisode(yearEpisode)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.body}>
        <ScaledText style={styles.text}>{quoteOneLine(quote.text)}</ScaledText>
        <ScaledText style={styles.meta}>
          {person ? `${person.name}　` : ''}
          {formatYearEpisode(yearEpisode)}
        </ScaledText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="保存を解除"
        hitSlop={8}
        onPress={onRemove}
        style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
      >
        <Ionicons name="bookmark" size={24} color={colors.accent} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.quoteCard,
    borderRadius: radius.card,
    paddingVertical: spacing.lg,
    paddingLeft: spacing.lg + 2,
    paddingRight: spacing.sm,
  },
  pressed: { opacity: 0.7 },
  body: { flex: 1, gap: spacing.sm },
  text: { fontFamily: fonts.serifBold, fontSize: 17, lineHeight: 28, color: colors.text },
  meta: { fontSize: 13, color: colors.text },
  icon: {
    width: MIN_TOUCH_HEIGHT,
    height: MIN_TOUCH_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
