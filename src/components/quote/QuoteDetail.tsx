import { Pressable, StyleSheet, View } from 'react-native';

import { ScaledText } from '../ScaledText';
import { formatYearEpisode, type YearEpisode } from '../../lib/delivery';
import { openMoodTag } from '../../lib/navigation';
import { breakAfterPeriods, splitParagraphs } from '../../lib/paragraphs';
import { colors, fonts, radius, spacing } from '../../theme';
import type { Person, Quote } from '../../types';
import { ActionButtons } from './ActionButtons';
import { PersonSection } from './PersonSection';
import { QuoteCard } from './QuoteCard';
import { Section, sectionText } from './Section';
import { VideoSection } from './VideoSection';

/** 日付と「◯年 第◯回」バッジ（日付がない場合はバッジだけ） */
export function EpisodeDateRow({
  dateLabel,
  yearEpisode,
}: {
  dateLabel?: string;
  yearEpisode: YearEpisode;
}) {
  return (
    <View style={styles.dateRow}>
      {dateLabel ? <ScaledText style={styles.date}>{dateLabel}</ScaledText> : null}
      <View style={styles.episodeBadge}>
        <ScaledText style={styles.episodeText}>{formatYearEpisode(yearEpisode)}</ScaledText>
      </View>
    </View>
  );
}

/** 句点ごとに段落を分けた本文（段落の間は行間の半分ほど空ける） */
function Paragraphs({ text }: { text: string }) {
  return (
    <View style={styles.paragraphs}>
      {splitParagraphs(text).map((p, i) => (
        <ScaledText key={i} style={sectionText.body}>
          {p}
        </ScaledText>
      ))}
    </View>
  );
}

/**
 * 1回分の本体（言葉カード〜こんな時に）。今日の画面と詳細画面で共通に使う。
 */
export function QuoteDetail({
  quote,
  person,
  deliveredIds,
}: {
  quote: Quote;
  person: Person | undefined;
  deliveredIds: ReadonlySet<number>;
}) {
  return (
    <>
      {/* 言葉カード（言葉・意味・人物） */}
      <QuoteCard quote={quote} person={person} />
      {/* 保存／コピー／共有 */}
      <ActionButtons quote={quote} person={person} deliveredIds={deliveredIds} />
      {/* 言葉の背景 */}
      <Section title="言葉の背景">
        <Paragraphs text={quote.background} />
      </Section>
      {/* たとえば */}
      <Section title="たとえば">
        <Paragraphs text={quote.example} />
      </Section>
      {/* うんちく */}
      <Section title="うんちく">
        <ScaledText style={sectionText.body}>{breakAfterPeriods(quote.trivia)}</ScaledText>
      </Section>
      {/* 関連動画 */}
      <VideoSection quote={quote} />
      {/* 関連することわざ */}
      <Section title="関連することわざ">
        <View>
          <ScaledText style={styles.proverb}>{quote.proverb}</ScaledText>
          <ScaledText style={styles.proverbReading}>{quote.proverb_reading}</ScaledText>
        </View>
        <ScaledText style={sectionText.sub}>{quote.proverb_meaning}</ScaledText>
      </Section>
      {/* 人物紹介 */}
      {person && <PersonSection person={person} />}
      {/* こんな時に */}
      {quote.mood_tags.length > 0 && (
        <Section title="こんな時に">
          <View style={styles.chips}>
            {quote.mood_tags.map((tag) => (
              <Pressable
                key={tag}
                accessibilityRole="button"
                accessibilityHint="この気分の言葉の一覧を開きます"
                onPress={() => openMoodTag(tag)}
                style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
              >
                <ScaledText style={styles.chipText}>{tag}</ScaledText>
              </Pressable>
            ))}
          </View>
        </Section>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  dateRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  date: { fontWeight: '700', fontSize: 16, color: colors.text },
  episodeBadge: {
    backgroundColor: colors.selected,
    borderRadius: radius.badge,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
  },
  episodeText: { fontWeight: '700', fontSize: 12, color: colors.onAccent },
  paragraphs: { gap: 7 },
  proverb: { fontFamily: fonts.serif, fontSize: 19, lineHeight: 30, color: colors.text },
  /** ことわざのすぐ下の読み（小さく控えめに。ことわざとは間を空けない） */
  proverbReading: { fontSize: 12, lineHeight: 18, color: colors.subText },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chipPressed: { opacity: 0.7 },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.chip,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.quoteCard,
  },
  // 文字は紺、枠は琥珀
  chipText: { fontSize: 13, color: colors.text },
});
