import { Pressable, StyleSheet, View } from 'react-native';

import { ScaledText } from './ScaledText';
import { formatDateLabel, formatYearEpisode, type DeliveredDay } from '../lib/delivery';
import { quoteOneLine } from '../lib/quoteText';
import { colors, fonts, radius, spacing } from '../theme';
import type { Person, Quote } from '../types';

/**
 * 一覧画面の1回分のカード（◯年 第◯回・日付・言葉・人物名）。
 * 今日の回は「◯年 第◯回・今日」を琥珀色にし、枠線も琥珀にする。
 */
export function EpisodeCard({
  day,
  person,
  isToday,
  onPress,
}: {
  day: DeliveredDay<Quote>;
  person: Person | undefined;
  isToday: boolean;
  onPress: () => void;
}) {
  const episodeLabel = `${formatYearEpisode(day)}${isToday ? '・今日' : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${episodeLabel}、${formatDateLabel(day.date)}、${quoteOneLine(day.item.text)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, isToday && styles.today, pressed && styles.pressed]}
    >
      <View style={styles.meta}>
        <ScaledText style={[styles.episode, isToday && styles.episodeToday]}>{episodeLabel}</ScaledText>
        <ScaledText style={styles.date}>{formatDateLabel(day.date)}</ScaledText>
      </View>
      <ScaledText style={styles.text}>{quoteOneLine(day.item.text)}</ScaledText>
      {person && <ScaledText style={styles.person}>{person.name}</ScaledText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  today: { borderColor: colors.accent, borderWidth: 2 },
  pressed: { opacity: 0.7 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm },
  episode: { fontSize: 13, fontWeight: '700', color: colors.selected },
  episodeToday: { color: colors.accent },
  date: { fontSize: 13, color: colors.subText },
  text: { fontFamily: fonts.serifBold, fontSize: 17, lineHeight: 28, color: colors.text },
  person: { fontSize: 13, color: colors.subText },
});
