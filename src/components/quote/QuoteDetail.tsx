import { Pressable, StyleSheet, View } from 'react-native';

import { ScaledText } from '../ScaledText';
import { openMoodTag } from '../../lib/navigation';
import { colors, fonts, radius, spacing } from '../../theme';
import type { Person, Quote } from '../../types';
import { ActionButtons } from './ActionButtons';
import { PersonSection } from './PersonSection';
import { QuoteCard } from './QuoteCard';
import { Section, sectionText } from './Section';
import { VideoSection } from './VideoSection';

/** 日付と「第◯回」バッジ（日付がない場合はバッジだけ） */
export function EpisodeDateRow({
  dateLabel,
  episode,
}: {
  dateLabel?: string;
  episode: number;
}) {
  return (
    <View style={styles.dateRow}>
      {dateLabel ? <ScaledText style={styles.date}>{dateLabel}</ScaledText> : null}
      <View style={styles.episodeBadge}>
        <ScaledText style={styles.episodeText}>第{episode}回</ScaledText>
      </View>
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
        <ScaledText style={sectionText.body}>{quote.background}</ScaledText>
      </Section>
      {/* たとえば */}
      <Section title="たとえば">
        <ScaledText style={sectionText.body}>{quote.example}</ScaledText>
      </Section>
      {/* うんちく */}
      <Section title="うんちく">
        <ScaledText style={sectionText.body}>{quote.trivia}</ScaledText>
      </Section>
      {/* 関連動画 */}
      <VideoSection quote={quote} />
      {/* 関連することわざ */}
      <Section title="関連することわざ">
        <ScaledText style={styles.proverb}>{quote.proverb}</ScaledText>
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
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  date: { fontWeight: '700', fontSize: 16, color: colors.text },
  episodeBadge: {
    backgroundColor: colors.selected,
    borderRadius: radius.badge,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
  },
  episodeText: { fontWeight: '700', fontSize: 12, color: colors.onAccent },
  proverb: { fontFamily: fonts.serif, fontSize: 19, lineHeight: 30, color: colors.text },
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
  chipText: { fontSize: 13, color: colors.accent },
});
