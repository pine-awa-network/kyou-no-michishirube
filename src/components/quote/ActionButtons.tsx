import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { toggleFavorite, useFavorites } from '../../lib/favorites';
import { showToast } from '../../lib/toast';
import { colors, MIN_TOUCH_HEIGHT, radius, spacing } from '../../theme';
import type { Person, Quote } from '../../types';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** コピーする文字列: 「言葉 ── 人物名」 */
export function copyText(quote: Quote, person: Person | undefined): string {
  return person ? `${quote.text} ── ${person.name}` : quote.text;
}

/**
 * 保存／コピー／共有。
 * - 保存: お気に入りの登録・解除（配信済みの言葉だけ登録できる）
 * - コピー: 「言葉 ── 人物名」をクリップボードへ
 * - 共有: 今回は見た目だけ（押しても何もしない）
 */
export function ActionButtons({
  quote,
  person,
  deliveredIds,
}: {
  quote: Quote;
  person: Person | undefined;
  deliveredIds: ReadonlySet<number>;
}) {
  const { items } = useFavorites();
  const saved = items.some((f) => f.id === quote.id);

  const onSave = async () => {
    const result = await toggleFavorite(quote.id, deliveredIds);
    if (result === 'not-delivered') showToast('まだ配信されていない回は保存できません');
  };

  const onCopy = async () => {
    try {
      await Clipboard.setStringAsync(copyText(quote, person));
      showToast('コピーしました');
    } catch (e) {
      console.warn('コピーできませんでした', e);
      showToast('コピーできませんでした');
    }
  };

  return (
    <View style={styles.row}>
      <ActionButton
        icon={saved ? 'bookmark' : 'bookmark-outline'}
        label={saved ? '保存済み' : '保存'}
        selected={saved}
        onPress={onSave}
      />
      <ActionButton icon="copy-outline" label="コピー" onPress={onCopy} />
      <ActionButton
        icon="share-social-outline"
        label="共有"
        primary
        onPress={() => {
          // TODO: 共有は次回以降で実装
        }}
      />
    </View>
  );
}

function ActionButton({
  icon,
  label,
  primary = false,
  selected = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  primary?: boolean;
  selected?: boolean;
  onPress: () => void;
}) {
  const fg = primary ? colors.onAccent : selected ? colors.accent : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected ? { selected: true } : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        selected && styles.selected,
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
  selected: { borderColor: colors.accent, backgroundColor: colors.quoteCard },
  primary: { backgroundColor: colors.accent },
  pressed: { opacity: 0.7 },
  label: { fontWeight: '700', fontSize: 14 },
});
