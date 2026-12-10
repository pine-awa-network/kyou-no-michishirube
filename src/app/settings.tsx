import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { LINKS } from '../constants/links';
import { setNotificationsEnabled, setNotifyTime } from '../lib/notificationController';
import { scheduleTestNotification, useNotificationPermission } from '../lib/notifications';
import { formatTime, TEXT_SCALE_OPTIONS, updateSettings, useSettings } from '../lib/settings';
import { showToast } from '../lib/toast';
import { colors, fonts, MIN_TOUCH_HEIGHT, radius, spacing } from '../theme';

/**
 * 設定。見出しはスタックのヘッダー（「設定」）だけにする。
 */
export default function SettingsScreen() {
  const { loaded, settings } = useSettings();
  const permission = useNotificationPermission();
  const [iosPickerOpen, setIosPickerOpen] = useState(false);
  const version = Constants.expoConfig?.version ?? '-';

  // 時刻の選択は端末の時計の時・分をそのまま使う（日本時間として扱う）
  const timeValue = new Date(2000, 0, 1, settings.notifyHour, settings.notifyMinute);
  const onPickTime = (date: Date | undefined) => {
    if (date) void setNotifyTime(date.getHours(), date.getMinutes());
  };
  const openTimePicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: timeValue,
        mode: 'time',
        is24Hour: true,
        // OK を押した時だけ呼ばれる（キャンセル時は onDismiss）
        onValueChange: (_event, date) => onPickTime(date),
      });
    } else {
      setIosPickerOpen((v) => !v);
    }
  };

  const notifyOn = settings.notificationsEnabled;
  const showPermissionHelp = loaded && notifyOn && permission === 'denied';

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Group title="毎朝のお知らせ">
        <Row>
          <Text style={styles.rowLabel}>お知らせを受け取る</Text>
          <Switch
            accessibilityLabel="毎朝のお知らせ"
            value={notifyOn}
            onValueChange={(v) => void setNotificationsEnabled(v)}
            trackColor={{ true: colors.selected, false: colors.border }}
            thumbColor={colors.card}
          />
        </Row>
        {showPermissionHelp && (
          <View style={styles.help}>
            <Text style={styles.helpText}>
              通知が許可されていないため、お知らせが届きません。端末の設定でこのアプリの通知を許可してください。
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void Linking.openSettings()}
              style={({ pressed }) => [styles.helpButton, pressed && styles.pressed]}
            >
              <Text style={styles.helpButtonText}>端末の設定を開く</Text>
            </Pressable>
          </View>
        )}
        <Row
          border
          onPress={notifyOn ? openTimePicker : undefined}
          accessibilityLabel={`お知らせの時刻、${formatTime(settings.notifyHour, settings.notifyMinute)}`}
        >
          <Text style={[styles.rowLabel, !notifyOn && styles.disabled]}>お知らせの時刻</Text>
          <Text style={[styles.rowValue, !notifyOn && styles.disabled]}>
            {formatTime(settings.notifyHour, settings.notifyMinute)}
          </Text>
          <Ionicons name="chevron-forward" size={18} color={notifyOn ? colors.subText : colors.border} />
        </Row>
        {Platform.OS !== 'android' && iosPickerOpen && (
          <DateTimePicker
            value={timeValue}
            mode="time"
            display="spinner"
            onValueChange={(_e, date) => onPickTime(date)}
          />
        )}
        {__DEV__ && (
          <Row
            border
            onPress={() =>
              void scheduleTestNotification(10).then((ok) =>
                showToast(ok ? '10秒後にテスト通知を出します' : 'テスト通知を出せませんでした'),
              )
            }
          >
            <Text style={styles.rowLabel}>開発用：10秒後にテスト通知</Text>
          </Row>
        )}
      </Group>

      <Group title="文字の大きさ">
        <View style={styles.segment}>
          {TEXT_SCALE_OPTIONS.map((o) => {
            const selected = settings.textScale === o.key;
            return (
              <Pressable
                key={o.key}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => void updateSettings({ textScale: o.key })}
                style={[styles.segmentButton, selected && styles.segmentSelected]}
              >
                <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
                  {o.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.note}>言葉・本文・見出しの文字の大きさが変わります。</Text>
      </Group>

      <Group title="このアプリについて">
        <Row onPress={() => router.push('/about/sources')} chevron>
          <Text style={styles.rowLabel}>言葉の出典について</Text>
        </Row>
        <Row border onPress={() => void Linking.openURL(LINKS.terms)} chevron external>
          <Text style={styles.rowLabel}>利用規約</Text>
        </Row>
        <Row border onPress={() => void Linking.openURL(LINKS.privacyPolicy)} chevron external>
          <Text style={styles.rowLabel}>プライバシーポリシー</Text>
        </Row>
        <Row border onPress={() => void openContact()} chevron external>
          <Text style={styles.rowLabel}>お問い合わせ</Text>
        </Row>
        <Row border>
          <Text style={styles.rowLabel}>バージョン</Text>
          <Text style={styles.rowValue}>{version}</Text>
        </Row>
      </Group>
    </ScrollView>
  );
}

/**
 * お問い合わせ（mailto）を開く。メールアプリがない端末では失敗するので、
 * そのときはメールアドレスを表示してコピーできるようにする。
 */
async function openContact() {
  try {
    await Linking.openURL(LINKS.contact);
  } catch {
    const address = LINKS.contact.replace(/^mailto:/, '');
    Alert.alert('お問い合わせ', `メールアプリを開けませんでした。\n次のアドレスまでご連絡ください。\n\n${address}`, [
      { text: '閉じる', style: 'cancel' },
      {
        text: 'コピー',
        onPress: () =>
          void Clipboard.setStringAsync(address).then(() => showToast('メールアドレスをコピーしました')),
      },
    ]);
  }
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function Row({
  children,
  onPress,
  border = false,
  chevron = false,
  external = false,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  border?: boolean;
  chevron?: boolean;
  external?: boolean;
  accessibilityLabel?: string;
}) {
  const content = (
    <>
      {children}
      {chevron && (
        <Ionicons
          name={external ? 'open-outline' : 'chevron-forward'}
          size={18}
          color={colors.subText}
          style={styles.chevron}
        />
      )}
    </>
  );
  if (!onPress) {
    return <View style={[styles.row, border && styles.rowBorder]}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.row, border && styles.rowBorder, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.xl },
  group: { gap: spacing.sm },
  groupTitle: { fontFamily: fonts.serif, fontSize: 16, lineHeight: 24, color: colors.text },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_HEIGHT + 12,
    gap: spacing.md,
  },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  rowLabel: { flex: 1, fontSize: 15, color: colors.text },
  rowValue: { fontSize: 15, color: colors.subText },
  chevron: { marginLeft: 'auto' },
  disabled: { color: colors.border },
  pressed: { opacity: 0.6 },
  help: { paddingBottom: spacing.md, gap: spacing.sm },
  helpText: { fontSize: 13, lineHeight: 20, color: colors.accent },
  helpButton: {
    alignSelf: 'flex-start',
    minHeight: MIN_TOUCH_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  helpButtonText: { fontSize: 14, fontWeight: '700', color: colors.accent },
  segment: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.md },
  segmentButton: {
    flex: 1,
    minHeight: MIN_TOUCH_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  segmentSelected: { backgroundColor: colors.selected, borderColor: colors.selected },
  segmentText: { fontSize: 15, color: colors.text },
  segmentTextSelected: { color: colors.onAccent, fontWeight: '700' },
  note: { fontSize: 12, color: colors.subText, paddingBottom: spacing.md },
});
