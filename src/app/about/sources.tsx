import { ScrollView, StyleSheet } from 'react-native';

import { ScaledText } from '../../components/ScaledText';
import { colors, spacing } from '../../theme';

/** 言葉の出典について（仮の説明） */
export default function AboutSourcesScreen() {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <ScaledText style={styles.body}>
        このアプリの言葉は、出典（書名・篇・演説名など）を確認したものを中心に掲載しています。出典が確認できず、広く伝わっているものは「伝承」と表示し、本文の後に「と言われる」と添えています。海外の言葉は原文からアプリ独自に訳しています。
      </ScaledText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl },
  body: { fontSize: 15, lineHeight: 27, color: colors.text },
});
