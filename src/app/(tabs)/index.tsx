import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButtons } from '../../components/today/ActionButtons';
import { AdBannerPlaceholder } from '../../components/today/AdBannerPlaceholder';
import { DevDateBar } from '../../components/today/DevDateBar';
import { PersonSection } from '../../components/today/PersonSection';
import { QuoteCard } from '../../components/today/QuoteCard';
import { Section, sectionText } from '../../components/today/Section';
import { VideoSection } from '../../components/today/VideoSection';
import { findPerson, getDeliverableQuotes } from '../../lib/content';
import { formatJstDate, getTodayEntry } from '../../lib/delivery';
import { useNow } from '../../lib/devDate';
import { colors, fonts, MIN_TOUCH_HEIGHT, radius, spacing } from '../../theme';

export default function TodayScreen() {
  const now = useNow();
  const quotes = useMemo(() => getDeliverableQuotes(), []);
  const entry = getTodayEntry(quotes, now);
  const quote = entry?.item;
  const person = quote ? findPerson(quote.person_id) : undefined;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* 1. ヘッダー */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.appName} accessibilityRole="header">
              今日の道しるべ
            </Text>
            <Text style={styles.tagline}>いつも頑張っている人へ、少しでもエールを</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="設定"
            hitSlop={8}
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.gear, pressed && { opacity: 0.6 }]}
          >
            <Ionicons name="settings-outline" size={24} color={colors.text} />
          </Pressable>
        </View>

        <DevDateBar now={now} />

        {/* 2. 日付と回 */}
        <View style={styles.dateRow}>
          <Text style={styles.date}>{formatJstDate(now)}</Text>
          {entry && (
            <View style={styles.episodeBadge}>
              <Text style={styles.episodeText}>第{entry.episode}回</Text>
            </View>
          )}
        </View>

        {quote ? (
          <>
            {/* 3. 言葉カード */}
            <QuoteCard quote={quote} person={person} />
            {/* 4. 保存／コピー／共有 */}
            <ActionButtons />
            {/* 5. 言葉の背景 */}
            <Section title="言葉の背景">
              <Text style={sectionText.body}>{quote.background}</Text>
            </Section>
            {/* 6. うんちく */}
            <Section title="うんちく">
              <Text style={sectionText.body}>{quote.trivia}</Text>
            </Section>
            {/* 7. 関連動画 */}
            <VideoSection quote={quote} />
            {/* 8. 関連することわざ */}
            <Section title="関連することわざ">
              <Text style={styles.proverb}>{quote.proverb}</Text>
              <Text style={sectionText.sub}>{quote.proverb_meaning}</Text>
            </Section>
            {/* 9. 人物紹介 */}
            {person && <PersonSection person={person} />}
            {/* 10. こんな時に */}
            {quote.mood_tags.length > 0 && (
              <Section title="こんな時に">
                <View style={styles.chips}>
                  {quote.mood_tags.map((tag) => (
                    <View key={tag} style={styles.chip}>
                      <Text style={styles.chipText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </Section>
            )}
          </>
        ) : (
          <Section title="準備中">
            <Text style={sectionText.body}>今日の言葉はただいま準備中です。</Text>
          </Section>
        )}
      </ScrollView>

      {/* 11. 広告バナーの仮枠（タブの上に固定） */}
      <AdBannerPlaceholder />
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
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  headerText: { flex: 1, gap: 2 },
  appName: { fontFamily: fonts.serifBold, fontSize: 26, lineHeight: 38, color: colors.text },
  tagline: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 18, color: colors.subText },
  gear: {
    width: MIN_TOUCH_HEIGHT,
    height: MIN_TOUCH_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  date: { fontFamily: fonts.sansBold, fontSize: 16, color: colors.text },
  episodeBadge: {
    backgroundColor: colors.selected,
    borderRadius: radius.badge,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
  },
  episodeText: { fontFamily: fonts.sansBold, fontSize: 12, color: colors.onAccent },
  proverb: { fontFamily: fonts.serifBold, fontSize: 19, lineHeight: 30, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.chip,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.quoteCard,
  },
  chipText: { fontFamily: fonts.sans, fontSize: 13, color: colors.accent },
});
