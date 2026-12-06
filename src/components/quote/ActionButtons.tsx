import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentProps, type RefObject } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { toggleFavorite, useFavorites } from '../../lib/favorites';
import { quoteSpaced } from '../../lib/quoteText';
import { SHARE_IMAGE_PX, shareFallbackText } from '../../lib/shareCard';
import { showToast } from '../../lib/toast';
import { colors, MIN_TOUCH_HEIGHT, radius, spacing } from '../../theme';
import type { Person, Quote } from '../../types';
import { ShareCard, type ShareCardRef } from './ShareCard';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** コピーする文字列: 「言葉 ── 人物名」（言葉の改行は全角スペースにする） */
export function copyText(quote: Quote, person: Person | undefined): string {
  const text = quoteSpaced(quote.text);
  return person ? `${text} ── ${person.name}` : text;
}

/**
 * 画像カードを書き出して共有シートを開く。
 * 画像で共有できない時（共有機能がない・書き出しに失敗）は文字で共有する。
 */
export async function shareQuote(
  cardRef: RefObject<ShareCardRef | null>,
  quote: Quote,
  person: Person | undefined,
): Promise<'image' | 'text'> {
  try {
    if (cardRef.current && (await Sharing.isAvailableAsync())) {
      const uri = await captureRef(cardRef, {
        format: 'png',
        width: SHARE_IMAGE_PX,
        height: SHARE_IMAGE_PX,
        result: 'tmpfile',
      });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: '言葉を共有' });
      return 'image';
    }
  } catch (e) {
    console.warn('画像で共有できませんでした', e);
  }
  await Share.share({ message: shareFallbackText(quote, person) });
  return 'text';
}

/**
 * 保存／コピー／共有。
 * - 保存: お気に入りの登録・解除（配信済みの言葉だけ登録できる）
 * - コピー: 「言葉 ── 人物名」をクリップボードへ
 * - 共有: 画像カード（1080×1080）を共有シートで送る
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

  const cardRef = useRef<ShareCardRef>(null);
  const [sharing, setSharing] = useState(false);
  const onShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      await shareQuote(cardRef, quote, person);
    } catch (e) {
      console.warn('共有できませんでした', e);
      showToast('共有できませんでした');
    } finally {
      setSharing(false);
    }
  };

  return (
    <View style={styles.row}>
      {/* 画像に書き出すカード（画面の外に置く） */}
      <View style={styles.offscreen} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <ShareCard ref={cardRef} quote={quote} person={person} />
      </View>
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
        onPress={onShare}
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
  offscreen: { position: 'absolute', left: -10000, top: 0 },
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
