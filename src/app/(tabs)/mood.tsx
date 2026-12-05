import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdBanner } from '../../components/AdBanner';
import { MOOD_TAG_GROUPS } from '../../constants/moodTags';
import { openMoodTag } from '../../lib/navigation';
import { colors, fonts, radius, spacing } from '../../theme';

/** いまの気分から探す。タグを押すと、そのタグを持つ配信済みの言葉の一覧を開く */
export default function MoodScreen() {
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          いまの気分から探す
        </Text>
        <Text style={styles.lead}>
          今の自分に近いものを選ぶと、これまでに届いた言葉から合うものを表示します。
        </Text>

        {MOOD_TAG_GROUPS.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.grid}>
              {group.tags.map((tag) => (
                <Pressable
                  key={tag}
                  accessibilityRole="button"
                  onPress={() => openMoodTag(tag)}
                  style={({ pressed }) => [styles.tag, pressed && styles.pressed]}
                >
                  <Text style={styles.tagText}>{tag}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        <Text style={styles.note}>※ 試験導入中の機能です</Text>
      </ScrollView>
      <AdBanner />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  title: { fontFamily: fonts.serifBold, fontSize: 24, lineHeight: 36, color: colors.text },
  lead: { fontSize: 14, lineHeight: 22, color: colors.subText },
  group: { gap: spacing.md },
  groupTitle: { fontFamily: fonts.serif, fontSize: 17, lineHeight: 26, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  tag: {
    width: '48.5%',
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagText: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.text, textAlign: 'center' },
  pressed: { backgroundColor: colors.quoteCard, borderColor: colors.accent },
  note: { fontSize: 12, color: colors.subText, textAlign: 'center', marginTop: spacing.sm },
});
