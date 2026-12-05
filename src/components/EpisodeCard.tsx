import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDateLabel, type DeliveredDay } from '../lib/delivery';
import { colors, fonts, radius, spacing } from '../theme';
import type { Person, Quote } from '../types';

/**
 * 一覧画面の1回分のカード（第◯回・日付・言葉・人物名）。
 * 今日の回は「第◯回・今日」を琥珀色にし、枠線も琥珀にする。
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
  const episodeLabel = isToday ? `第${day.episode}回・今日` : `第${day.episode}回`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${episodeLabel}、${formatDateLabel(day.date)}、${day.item.text}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, isToday && styles.today, pressed && styles.pressed]}
    >
      <View style={styles.meta}>
        <Text style={[styles.episode, isToday && styles.episodeToday]}>{episodeLabel}</Text>
        <Text style={styles.date}>{formatDateLabel(day.date)}</Text>
      </View>
      <Text style={styles.text}>{day.item.text}</Text>
      {person && <Text style={styles.person}>{person.name}</Text>}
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
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  episode: { fontSize: 13, fontWeight: '700', color: colors.selected },
  episodeToday: { color: colors.accent },
  date: { fontSize: 13, color: colors.subText },
  text: { fontFamily: fonts.serifBold, fontSize: 17, lineHeight: 28, color: colors.text },
  person: { fontSize: 13, color: colors.subText },
});
