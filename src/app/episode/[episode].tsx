import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdBanner } from '../../components/AdBanner';
import { EpisodeDateRow, QuoteDetail } from '../../components/quote/QuoteDetail';
import { Section, sectionText } from '../../components/quote/Section';
import { findPerson } from '../../lib/content';
import { formatDateLabel, formatYearEpisode } from '../../lib/delivery';
import { useDelivery } from '../../lib/useDelivery';
import { colors, spacing } from '../../theme';

/**
 * 1回分の詳細（お気に入り・一覧から開く）。今日の画面と同じ部品で表示する。
 * 配信済みの回だけを表示し、未来の回の番号を指定されても中身は出さない。
 */
export default function EpisodeScreen() {
  const params = useLocalSearchParams<{ episode: string; date?: string }>();
  const { delivered, deliveredIds, history } = useDelivery();

  const episode = Number(params.episode);
  const entry = Number.isInteger(episode) ? delivered.find((e) => e.episode === episode) : undefined;
  // 配信日は、配信記録に実在する（日付と回が一致する）場合だけ表示する
  const day =
    entry && params.date
      ? history.find((d) => d.date === params.date && d.episode === episode)
      : undefined;
  // 「◯年 第◯回」は、一覧などから開いた時はその配信日、それ以外は最初の配信日のもの
  const yearEpisode = day ?? entry;
  const person = entry ? findPerson(entry.item.person_id) : undefined;

  return (
    <SafeAreaView style={styles.root} edges={[]}>
      <Stack.Screen options={{ title: yearEpisode ? formatYearEpisode(yearEpisode) : '' }} />
      <ScrollView contentContainerStyle={styles.content}>
        {entry && yearEpisode ? (
          <>
            <EpisodeDateRow
              dateLabel={day ? formatDateLabel(day.date) : undefined}
              yearEpisode={yearEpisode}
            />
            <QuoteDetail quote={entry.item} person={person} deliveredIds={deliveredIds} />
          </>
        ) : (
          <Section title="表示できません">
            <Text style={sectionText.body}>この回はまだ配信されていません。</Text>
          </Section>
        )}
      </ScrollView>
      <AdBanner />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
});
