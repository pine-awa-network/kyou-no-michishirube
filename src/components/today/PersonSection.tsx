import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, spacing } from '../../theme';
import type { Person } from '../../types';
import { Section, sectionText } from './Section';

/** 人物紹介（頭文字の丸アイコン・名前・生没年・紹介文） */
export function PersonSection({ person }: { person: Person }) {
  return (
    <Section title="人物紹介">
      <View style={styles.header}>
        <View style={styles.avatar} accessibilityElementsHidden>
          <Text style={styles.initial}>{Array.from(person.name)[0]}</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.name}>{person.name}</Text>
          <Text style={sectionText.sub}>{person.years}</Text>
        </View>
      </View>
      <Text style={sectionText.body}>{person.profile}</Text>
    </Section>
  );
}

const AVATAR = 52;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.quoteCard,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { fontFamily: fonts.serifBold, fontSize: 22, color: colors.accent },
  headerText: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.serifBold, fontSize: 17, lineHeight: 26, color: colors.text },
});
