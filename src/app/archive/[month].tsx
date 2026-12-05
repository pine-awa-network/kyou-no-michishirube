import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdBanner } from '../../components/AdBanner';
import { EpisodeCard } from '../../components/EpisodeCard';
import { CATEGORY_FILTERS, filterByCategory } from '../../lib/archive';
import { findPerson } from '../../lib/content';
import { formatMonthLabel, monthKeyOf } from '../../lib/delivery';
import { openEpisode } from '../../lib/navigation';
import { useDelivery } from '../../lib/useDelivery';
import { colors, spacing } from '../../theme';

/**
 * 過去の月の回を新しい順に並べる。一覧画面で選んだカテゴリの絞り込みを引き継ぐ。
 * 配信記録から作るので、未来の回は出ない。
 */
export default function ArchiveMonthScreen() {
  const params = useLocalSearchParams<{ month: string; category?: string }>();
  const { history, today } = useDelivery();
  const month = /^\d{4}-\d{2}$/.test(params.month ?? '') ? params.month : '';
  const category =
    CATEGORY_FILTERS.find((f) => f.category !== null && f.category === params.category)
      ?.category ?? null;
  const categoryLabel = CATEGORY_FILTERS.find((f) => f.category === category)?.label;

  const entries = useMemo(
    () =>
      filterByCategory(history, category, findPerson).filter(
        (d) => monthKeyOf(d.date) === month,
      ),
    [history, category, month],
  );

  return (
    <SafeAreaView style={styles.root} edges={[]}>
      <Stack.Screen options={{ title: month ? formatMonthLabel(month) : '' }} />
      <FlatList
        data={entries}
        keyExtractor={(day) => day.date}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <Text style={styles.summary}>
            {category ? `${categoryLabel}・` : ''}
            {entries.length}件
          </Text>
        }
        ListEmptyComponent={<Text style={styles.empty}>この月の言葉はありません。</Text>}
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
  empty: { fontSize: 14, color: colors.subText, paddingVertical: spacing.lg },
});
