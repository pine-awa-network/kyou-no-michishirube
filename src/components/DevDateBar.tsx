import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDateLabel, formatJstDate } from '../../lib/delivery';
import {
  DEV_ALT_START_DATE,
  isDevDateOverrideEnabled,
  resetDevDays,
  shiftDevDays,
  toggleDevStartDate,
  useDeliveryStartDate,
  useDevOffsetDays,
} from '../../lib/devDate';
import { MIN_TOUCH_HEIGHT } from '../../theme';

/**
 * 開発ビルド専用：日付・配信開始日をずらして表示を確認するためのバー。
 * 本番（__DEV__ が false）では何も描画しない。
 */
export function DevDateBar({ now }: { now: Date }) {
  const offset = useDevOffsetDays();
  const startDate = useDeliveryStartDate();
  if (!isDevDateOverrideEnabled) return null;

  const startShifted = startDate === DEV_ALT_START_DATE;

  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        <Text style={styles.label}>
          開発用 {formatJstDate(now)}
          {offset !== 0 ? `（${offset > 0 ? '+' : ''}${offset}日）` : ''}
        </Text>
        <DevButton label="◀ 前日" onPress={() => shiftDevDays(-1)} />
        <DevButton label="翌日 ▶" onPress={() => shiftDevDays(1)} />
        <DevButton label="今日" onPress={resetDevDays} />
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>配信開始日 {formatDateLabel(startDate)}</Text>
        <DevButton
          label={startShifted ? '開始日を戻す' : '開始日を9/1にする'}
          onPress={toggleDevStartDate}
        />
      </View>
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
    paddingHorizontal: 10,
    backgroundColor: '#FFF4CC',
    borderWidth: 1,
    borderColor: '#E0B400',
    borderRadius: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { flex: 1, fontSize: 12, color: '#5C4A00' },
  button: {
    minHeight: MIN_TOUCH_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  buttonText: { fontSize: 13, fontWeight: '700', color: '#5C4A00' },
});
