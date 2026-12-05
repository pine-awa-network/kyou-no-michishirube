import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, MIN_TOUCH_HEIGHT, radius, spacing } from '../../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * 保存／コピー／共有。今回は見た目だけで、押しても何もしない。
 */
export function ActionButtons() {
  return (
    <View style={styles.row}>
      <ActionButton icon="bookmark-outline" label="保存" />
      <ActionButton icon="copy-outline" label="コピー" />
      <ActionButton icon="share-social-outline" label="共有" primary />
    </View>
  );
}

function ActionButton({
  icon,
  label,
  primary = false,
}: {
  icon: IconName;
  label: string;
  primary?: boolean;
}) {
  const fg = primary ? colors.onAccent : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        // TODO: 次回以降で実装（お気に入り保存・クリップボード・共有）
      }}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  button: {
    flex: 1,
    minHeight: MIN_TOUCH_HEIGHT + 4,
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
  secondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  primary: { backgroundColor: colors.accent },
  pressed: { opacity: 0.7 },
  label: { fontFamily: fonts.sansBold, fontSize: 14 },
});
