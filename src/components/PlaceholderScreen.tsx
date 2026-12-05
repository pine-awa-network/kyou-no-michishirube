import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, spacing } from '../theme';

/** 今回は見出しだけの仮画面 */
export function PlaceholderScreen({
  title,
  withTopInset = true,
}: {
  title: string;
  /** スタックのヘッダーがある画面では上の余白を取らない */
  withTopInset?: boolean;
}) {
  return (
    <SafeAreaView style={styles.root} edges={withTopInset ? ['top'] : []}>
      <View style={styles.inner}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.note}>準備中です</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  inner: { padding: spacing.xl, gap: spacing.sm },
  title: { fontFamily: fonts.serifBold, fontSize: 24, color: colors.text },
  note: { fontFamily: fonts.sans, fontSize: 14, color: colors.subText },
});
