import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { ScaledText } from '../ScaledText';
import { openPersonLink, personLink } from '../../lib/personLink';
import { colors, fonts, spacing } from '../../theme';
import type { Person } from '../../types';
import { Section, sectionText } from './Section';

/** 人物紹介（頭文字の丸アイコン・名前・生没年・調べるリンク・紹介文） */
export function PersonSection({ person }: { person: Person }) {
  const link = personLink(person);
  return (
    <Section title="人物紹介">
      <View style={styles.header}>
        <View style={styles.avatar} accessibilityElementsHidden>
          <ScaledText style={styles.initial}>{Array.from(person.name)[0]}</ScaledText>
        </View>
        <View style={styles.headerText}>
          <ScaledText style={styles.name}>{person.name}</ScaledText>
          <ScaledText style={sectionText.sub}>{person.years}</ScaledText>
          <Pressable
            accessibilityRole="link"
            accessibilityHint="ブラウザが開きます"
            onPress={() => openPersonLink(person)}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 12 }}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <ScaledText style={styles.linkText}>{link.label}</ScaledText>
            <Ionicons name="open-outline" size={13} color={colors.accent} />
          </Pressable>
        </View>
      </View>
      <ScaledText style={sectionText.body}>{person.profile}</ScaledText>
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
  name: { fontFamily: fonts.serif, fontSize: 17, lineHeight: 26, color: colors.text },
  /** 動画の「他の動画も探す」リンクと同じ色・下線で、少し小さく */
  link: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 3, marginTop: 2 },
  linkText: { fontSize: 12, lineHeight: 18, color: colors.accent, textDecorationLine: 'underline' },
  pressed: { opacity: 0.7 },
});
