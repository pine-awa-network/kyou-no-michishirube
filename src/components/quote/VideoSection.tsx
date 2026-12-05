import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScaledText } from '../ScaledText';
import { openYoutubeSearch } from '../../lib/youtube';
import { colors, MIN_TOUCH_HEIGHT, radius, spacing } from '../../theme';
import type { Quote } from '../../types';
import { Section, sectionText } from './Section';

/**
 * 関連動画。
 * - video_url がある回: おすすめ動画（今回はサムネイル・タイトルとも仮枠）＋他の動画を探すリンク
 * - ない回: YouTube の検索結果を開くボタン＋注記
 */
export function VideoSection({ quote }: { quote: Quote }) {
  if (quote.video_url) {
    return (
      <Section title="おすすめの関連動画">
        {/* TODO: サムネイル・タイトルの取得と、タップで video_url を開く処理は次回以降 */}
        <View style={styles.thumbnail} accessibilityLabel="動画のサムネイル（仮）">
          <Ionicons name="play-circle" size={48} color={colors.onAccent} />
        </View>
        <View style={styles.titlePlaceholder}>
          <Text style={sectionText.sub}>動画タイトル（仮）</Text>
        </View>
        <Pressable
          accessibilityRole="link"
          onPress={() => openYoutubeSearch(quote.video_query)}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        >
          <Text style={styles.linkText}>YouTubeで他の動画も探す（{quote.video_query}）</Text>
          <Ionicons name="open-outline" size={16} color={colors.accent} />
        </Pressable>
      </Section>
    );
  }

  return (
    <Section title="関連動画">
      <Pressable
        accessibilityRole="button"
        accessibilityHint="YouTubeが開きます"
        onPress={() => openYoutubeSearch(quote.video_query)}
        style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}
      >
        <View style={styles.searchButtonRow}>
          <Ionicons name="logo-youtube" size={20} color={colors.onAccent} />
          <Text style={styles.searchButtonText}>YouTubeで関連動画を探す</Text>
        </View>
        <Text style={styles.searchQuery}>検索ワード：{quote.video_query}</Text>
      </Pressable>
      <ScaledText style={sectionText.sub}>
        YouTubeが開きます。動画の内容はアプリが確認したものではありません。
      </ScaledText>
    </Section>
  );
}

const styles = StyleSheet.create({
  thumbnail: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.button,
    backgroundColor: '#B9C1CB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titlePlaceholder: {
    minHeight: 40,
    borderRadius: 8,
    backgroundColor: colors.placeholder,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  link: {
    minHeight: MIN_TOUCH_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  linkText: {
    flexShrink: 1,
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 22,
    color: colors.accent,
    textDecorationLine: 'underline',
  },
  searchButton: {
    minHeight: MIN_TOUCH_HEIGHT + 12,
    borderRadius: radius.button,
    backgroundColor: colors.selected,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    gap: 2,
  },
  searchButtonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  searchButtonText: { fontWeight: '700', fontSize: 15, color: colors.onAccent },
  searchQuery: { fontSize: 12, color: '#C9D3DF' },
  pressed: { opacity: 0.7 },
});
