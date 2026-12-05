import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatJstDate } from '../../lib/delivery';
import {
  isDevDateOverrideEnabled,
  resetDevDays,
  shiftDevDays,
  useDevOffsetDays,
} from '../../lib/devDate';
import { MIN_TOUCH_HEIGHT } from '../../theme';

/**
 * 開発ビルド専用：日付をずらして各回の表示を確認するためのバー。
 * 本番（__DEV__ が false）では何も描画しない。
 */
export function DevDateBar({ now }: { now: Date }) {
  const offset = useDevOffsetDays();
  if (!isDevDateOverrideEnabled) return null;

  return (
    <View style={styles.bar}>
      <Text style={styles.label}>
        開発用 {formatJstDate(now)}
        {offset !== 0 ? `（${offset > 0 ? '+' : ''}${offset}日）` : ''}
      </Text>
      <DevButton label="◀ 前日" onPress={() => shiftDevDays(-1)} />
      <DevButton label="翌日 ▶" onPress={() => shiftDevDays(1)} />
      <DevButton label="今日" onPress={resetDevDays} />
    </View>
  );
}

function DevButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.6 }]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

// 本番に出ない画面なので、デザイン定数ではなく目立つ警告色を使う
const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    backgroundColor: '#FFF4CC',
    borderWidth: 1,
    borderColor: '#E0B400',
    borderRadius: 10,
  },
  label: { flex: 1, fontSize: 12, color: '#5C4A00' },
  button: {
    minHeight: MIN_TOUCH_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  buttonText: { fontSize: 13, fontWeight: '700', color: '#5C4A00' },
});
