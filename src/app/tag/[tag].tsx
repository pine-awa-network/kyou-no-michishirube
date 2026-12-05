import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdBanner } from '../../components/AdBanner';
import { EpisodeCard } from '../../components/EpisodeCard';
import { quotesForMoodTag } from '../../lib/archive';
import { findPerson } from '../../lib/content';
import { openEpisode } from '../../lib/navigation';
import { useDelivery } from '../../lib/useDelivery';
import { colors, spacing } from '../../theme';

/**
 * 気分のタグ別一覧。そのタグを持つ配信済みの言葉を新しい順に並べる（同じ言葉は1件）。
 */
export default function MoodTagScreen() {
  const { tag = '' } = useLocalSearchParams<{ tag: string }>();
  const { history, today } = useDelivery();
  const entries = useMemo(() => quotesForMoodTag(history, tag), [history, tag]);

  return (
    <SafeAreaView style={styles.root} edges={[]}>
      <Stack.Screen options={{ title: tag }} />
      <FlatList
        data={entries}
        keyExtractor={(d) => String(d.item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          entries.length > 0 ? <Text style={styles.summary}>{entries.length}件</Text> : undefined
        }
        ListEmptyComponent={<Text style={styles.empty}>まだこの気分の言葉は届いていません</Text>}
        renderItem={({ item: day }) => (
          <EpisodeCard
            day={day}
            person={findPerson(day.item.person_id)}
            isToday={day.date === today}
            onPress={() => openEpisode(day.episode, day.date)}
          />
        )}
      />
      <AdBanner />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  summary: { fontSize: 13, color: colors.subText },
  empty: {
    fontSize: 15,
    lineHeight: 24,
    color: colors.subText,
    textAlign: 'center',
    paddingVertical: spacing.xl * 2,
  },
});
