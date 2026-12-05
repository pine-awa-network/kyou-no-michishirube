import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdBanner } from '../../components/AdBanner';
import { DevDateBar } from '../../components/DevDateBar';
import { EpisodeCard } from '../../components/EpisodeCard';
import { CATEGORY_FILTERS, filterByCategory, searchDeliveredQuotes } from '../../lib/archive';
import { findPerson } from '../../lib/content';
import { formatMonthLabel, groupByMonth, monthKeyOf, type DeliveredDay } from '../../lib/delivery';
import { openArchiveMonth, openEpisode } from '../../lib/navigation';
import { useDelivery } from '../../lib/useDelivery';
import { colors, fonts, MIN_TOUCH_HEIGHT, radius, spacing } from '../../theme';
import type { PersonCategory, Quote } from '../../types';

/** 「過去の月から選ぶ」で最初に出す月数 */
const INITIAL_PAST_MONTHS = 3;

/**
 * これまでの言葉。配信記録（未来の回を含まない）から、今月の回・過去の月・検索結果を出す。
 * 月の区切りは日本時間。
 */
export default function ListScreen() {
  const { now, today, history } = useDelivery();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PersonCategory | null>(null);
  const [showAllMonths, setShowAllMonths] = useState(false);

  const filtered = useMemo(
    () => filterByCategory(history, category, findPerson),
    [history, category],
  );
  const searching = query.trim() !== '';
  const results = useMemo(
    () => (searching ? searchDeliveredQuotes(filtered, query, findPerson) : []),
    [filtered, query, searching],
  );
  const groups = useMemo(() => groupByMonth(filtered), [filtered]);

  const currentMonth = monthKeyOf(today);
  const thisMonth = groups.find((g) => g.key === currentMonth)?.entries ?? [];
  const pastMonths = groups.filter((g) => g.key < currentMonth);
  const visiblePastMonths = showAllMonths ? pastMonths : pastMonths.slice(0, INITIAL_PAST_MONTHS);

  const renderCard = ({ item: day }: { item: DeliveredDay<Quote> }) => (
    <EpisodeCard
      day={day}
      person={findPerson(day.item.person_id)}
      isToday={day.date === today}
      onPress={() => openEpisode(day.episode, day.date)}
    />
  );

  // 検索欄は ListHeaderComponent に「要素」として渡す（関数で渡すと入力のたびに作り直され、キーボードが閉じる）
  const header = (
    <View style={styles.header}>
      <Text style={styles.title} accessibilityRole="header">
        これまでの言葉
      </Text>

      <DevDateBar now={now} />

      {/* 検索欄 */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.subText} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="人物名・キーワードで探す（全期間）"
          placeholderTextColor={colors.subText}
          returnKeyType="search"
          style={styles.searchInput}
          accessibilityLabel="人物名・キーワードで探す（全期間）"
        />
        {query !== '' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="検索語を消す"
            onPress={() => setQuery('')}
            hitSlop={8}
            style={styles.clear}
          >
            <Ionicons name="close-circle" size={20} color={colors.subText} />
          </Pressable>
        )}
      </View>

      {/* カテゴリ絞り込み */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipScroller}
        keyboardShouldPersistTaps="handled"
      >
        {CATEGORY_FILTERS.map((f) => {
          const selected = f.category === category;
          return (
            <Pressable
              key={f.label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setCategory(f.category)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={styles.heading}>
        {searching ? `検索結果　${results.length}件` : `今月（${formatMonthLabel(currentMonth)}）`}
      </Text>
    </View>
  );

  const pastMonthsSection = searching ? undefined : (
    <View style={styles.footer}>
      <Text style={[styles.heading, styles.headingSpaced]}>過去の月から選ぶ</Text>
      {pastMonths.length === 0 ? (
        <Text style={styles.empty}>過去の月はまだありません。</Text>
      ) : (
        <View style={styles.monthList}>
          {visiblePastMonths.map((g, i) => (
            <Pressable
              key={g.key}
              accessibilityRole="button"
              accessibilityLabel={`${formatMonthLabel(g.key)}、${g.entries.length}件`}
              onPress={() => openArchiveMonth(g.key, category)}
              style={({ pressed }) => [
                styles.monthRow,
                i > 0 && styles.monthRowBorder,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.monthLabel}>{formatMonthLabel(g.key)}</Text>
              <Text style={styles.monthCount}>{g.entries.length}件</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.subText} />
            </Pressable>
          ))}
        </View>
      )}
      {!showAllMonths && pastMonths.length > INITIAL_PAST_MONTHS && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowAllMonths(true)}
          style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}
        >
          <Text style={styles.moreText}>もっと前の月を見る</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <FlatList
        data={searching ? results : thisMonth}
        keyExtractor={(d) => d.date}
        renderItem={renderCard}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {searching ? '見つかりませんでした。' : '今月の言葉はまだありません。'}
          </Text>
        }
        ListFooterComponent={pastMonthsSection}
      />
      <AdBanner />
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  header: { gap: spacing.md },
  footer: { gap: spacing.md },
  title: { fontFamily: fonts.serifBold, fontSize: 24, lineHeight: 36, color: colors.text },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: MIN_TOUCH_HEIGHT + 4,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    backgroundColor: colors.card,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: spacing.sm },
  clear: {
    width: MIN_TOUCH_HEIGHT - 8,
    height: MIN_TOUCH_HEIGHT - 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipScroller: { marginHorizontal: -spacing.lg },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: {
    minHeight: MIN_TOUCH_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.chip,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipSelected: { backgroundColor: colors.selected, borderColor: colors.selected },
  chipText: { fontSize: 14, color: colors.text },
  chipTextSelected: { color: colors.onAccent, fontWeight: '700' },
  heading: {
    fontFamily: fonts.serif,
    fontSize: 17,
    lineHeight: 26,
    color: colors.text,
    marginTop: spacing.sm,
  },
  headingSpaced: { marginTop: spacing.lg },
  empty: { fontSize: 14, color: colors.subText },
  monthList: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_HEIGHT + 8,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  monthRowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  monthLabel: { flex: 1, fontSize: 15, color: colors.text },
  monthCount: { fontSize: 14, color: colors.subText },
  moreButton: {
    minHeight: MIN_TOUCH_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: { fontSize: 14, fontWeight: '700', color: colors.accent },
  pressed: { opacity: 0.7 },
});
