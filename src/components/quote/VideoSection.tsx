import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

import { ScaledText } from '../ScaledText';
import { openYoutubeSearch, parseYoutubeVideoId, youtubeThumbnailUrl } from '../../lib/youtube';
import { colors, MIN_TOUCH_HEIGHT, radius, spacing } from '../../theme';
import type { Quote } from '../../types';
import { Section, sectionText } from './Section';

/**
 * 関連動画。
 * - video_url から動画 ID が取れる回: サムネイル（押すとアプリ内の YouTube 公式埋め込みプレーヤーで再生）
 *   ＋タイトル・チャンネル名＋他の動画を探すリンク
 * - video_url がない・ID が取れない・サムネイルや動画を読み込めない時: YouTube の検索結果を開くボタン
 */
export function VideoSection({ quote }: { quote: Quote }) {
  const videoId = parseYoutubeVideoId(quote.video_url);
  // 読み込みに失敗した動画 ID（別の回に切り替わったら、その回の動画をもう一度試す）
  const [failedId, setFailedId] = useState<string | null>(null);

  if (!videoId || failedId === videoId) {
    return <SearchFallback query={quote.video_query} />;
  }

  return (
    <Section title="おすすめの関連動画">
      <VideoCard
        key={videoId}
        videoId={videoId}
        title={quote.video_title}
        channel={quote.video_channel}
        onFail={() => setFailedId(videoId)}
      />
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

/** サムネイル → 押すとその場で埋め込みプレーヤーに切り替えて再生する */
function VideoCard({
  videoId,
  title,
  channel,
  onFail,
}: {
  videoId: string;
  title: string | undefined;
  channel: string | undefined;
  onFail: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  const [width, setWidth] = useState(0);
  const displayTitle = title ?? '関連動画';

  return (
    <View style={styles.card}>
      <View
        style={styles.frame}
        onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}
      >
        {playing ? (
          width > 0 && (
            <YoutubePlayer
              videoId={videoId}
              width={width}
              height={Math.round((width * 9) / 16)}
              play
              onError={(e: string) => {
                if (__DEV__) console.info('[video] 再生できませんでした', e);
                onFail();
              }}
              // 再生後に出るおすすめ動画を、同じチャンネルのものに限る
              initialPlayerParams={{ rel: false }}
            />
          )
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`動画を再生：${displayTitle}`}
            onPress={() => setPlaying(true)}
            style={({ pressed }) => [styles.fill, pressed && styles.pressed]}
          >
            <Image
              source={{ uri: youtubeThumbnailUrl(videoId) }}
              style={styles.fill}
              resizeMode="cover"
              onError={(e) => {
                if (__DEV__) console.info('[video] サムネイルを読み込めませんでした', e.nativeEvent.error);
                onFail();
              }}
              testID="video-thumbnail"
            />
            <View style={styles.playOverlay} pointerEvents="none">
              <View style={styles.playButton}>
                <Ionicons name="play" size={30} color={colors.onAccent} style={styles.playIcon} />
              </View>
            </View>
          </Pressable>
        )}
      </View>
      <View style={styles.meta}>
        <ScaledText style={styles.title} numberOfLines={2}>
          {displayTitle}
        </ScaledText>
        <ScaledText style={sectionText.sub}>
          {channel ? `${channel}・YouTube` : 'YouTube'}
        </ScaledText>
      </View>
    </View>
  );
}

/** 動画を表示できない回: YouTube の検索結果を開く */
function SearchFallback({ query }: { query: string }) {
  return (
    <Section title="関連動画">
      <Pressable
        accessibilityRole="button"
        accessibilityHint="YouTubeが開きます"
        onPress={() => openYoutubeSearch(query)}
        style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}
      >
        <View style={styles.searchButtonRow}>
          <Ionicons name="logo-youtube" size={20} color={colors.onAccent} />
          <Text style={styles.searchButtonText}>YouTubeで関連動画を探す</Text>
        </View>
        <Text style={styles.searchQuery}>検索ワード：{query}</Text>
      </Pressable>
      <ScaledText style={sectionText.sub}>
        YouTubeが開きます。動画の内容はアプリが確認したものではありません。
      </ScaledText>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  frame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.button,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  fill: { width: '100%', height: '100%' },
  playOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 64,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 三角形の見た目の重心を中央に寄せる
  playIcon: { marginLeft: 3 },
  meta: { gap: 2 },
  title: { fontWeight: '700', fontSize: 15, lineHeight: 22, color: colors.text },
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
