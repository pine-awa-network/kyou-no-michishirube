import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FavoriteCard } from '../../components/FavoriteCard';
import { findPerson } from '../../lib/content';
import { removeFavorite, useFavorites } from '../../lib/favorites';
import { openEpisode } from '../../lib/navigation';
import { useDelivery } from '../../lib/useDelivery';
import { colors, fonts, spacing } from '../../theme';

/**
 * お気に入り。新しく登録した順に並べる。
 * 配信済みの回だけを出す（開発中に配信開始日を動かして未配信になった回は隠れる）。
 */
export default function FavoritesScreen() {
  const { loaded, items } = useFavorites();
  const { delivered } = useDelivery();

  const cards = useMemo(() => {
    const byId = new Map(delivered.map((e) => [e.item.id, e]));
    return items.flatMap((f) => {
      const entry = byId.get(f.id);
      return entry ? [entry] : [];
    });
  }, [items, delivered]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title} accessibilityRole="header">
            お気に入り
          </Text>
          {loaded && <Text style={styles.count}>{cards.length}件</Text>}
        </View>

        {loaded && cards.length === 0 && (
          <Text style={styles.empty}>気に入った言葉を保存すると、ここに並びます</Text>
        )}

        {cards.map((entry) => (
          <FavoriteCard
            key={entry.item.id}
            quote={entry.item}
            person={findPerson(entry.item.person_id)}
            episode={entry.episode}
            onPress={() => openEpisode(entry.episode)}
            onRemove={() => void removeFavorite(entry.item.id)}
          />
        ))}

        <Text style={styles.note}>
          お気に入りはこの端末に保存されます。機種変更すると引き継がれません。
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.md },
  title: { fontFamily: fonts.serifBold, fontSize: 24, lineHeight: 36, color: colors.text },
  count: { fontSize: 14, color: colors.subText },
  empty: {
    fontSize: 15,
    lineHeight: 24,
    color: colors.subText,
    textAlign: 'center',
    paddingVertical: spacing.xl * 2,
  },
  note: {
    marginTop: 'auto',
    paddingTop: spacing.xl,
    fontSize: 12,
    lineHeight: 18,
    color: colors.subText,
    textAlign: 'center',
  },
});
