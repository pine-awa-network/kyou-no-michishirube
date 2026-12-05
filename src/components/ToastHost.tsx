import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToast } from '../lib/toast';
import { colors, radius, spacing } from '../theme';

/**
 * トーストの表示場所。タブバーと広告枠に重ならない高さに出す。
 * 画面の操作を妨げないよう、タップは下の画面へ通す（pointerEvents="none"）。
 */
const BOTTOM_OFFSET = 130;

export function ToastHost() {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { bottom: BOTTOM_OFFSET + insets.bottom }]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.toast}>
        <Text style={styles.text}>{toast.message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  toast: {
    backgroundColor: colors.selected,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    maxWidth: '86%',
  },
  text: { color: colors.onAccent, fontSize: 14, fontWeight: '700' },
});
