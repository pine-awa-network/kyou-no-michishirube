import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdBannerPlaceholder } from '../../components/AdBannerPlaceholder';
import { DevDateBar } from '../../components/DevDateBar';
import { EpisodeDateRow, QuoteDetail } from '../../components/quote/QuoteDetail';
import { Section, sectionText } from '../../components/quote/Section';
import { findPerson } from '../../lib/content';
import { formatJstDate } from '../../lib/delivery';
import { useDelivery } from '../../lib/useDelivery';
import { colors, fonts, MIN_TOUCH_HEIGHT, spacing } from '../../theme';

export default function TodayScreen() {
  const { now, todayEntry: entry, deliveredIds } = useDelivery();
  const quote = entry?.item;
  const person = quote ? findPerson(quote.person_id) : undefined;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* ヘッダー */}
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

        {entry && quote ? (
          <>
            {/* 日付と回 */}
            <EpisodeDateRow dateLabel={formatJstDate(now)} episode={entry.episode} />
            <QuoteDetail quote={quote} person={person} deliveredIds={deliveredIds} />
          </>
        ) : (
          <Section title="準備中">
            <Text style={sectionText.body}>今日の言葉はただいま準備中です。</Text>
          </Section>
        )}
      </ScrollView>

      {/* 広告バナーの仮枠（タブの上に固定） */}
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
  tagline: { fontSize: 12, lineHeight: 18, color: colors.subText },
  gear: {
    width: MIN_TOUCH_HEIGHT,
    height: MIN_TOUCH_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
