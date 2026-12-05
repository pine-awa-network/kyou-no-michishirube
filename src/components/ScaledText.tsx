import { StyleSheet, Text, type TextProps } from 'react-native';

import { useTextScale } from '../lib/settings';

/**
 * 設定の「文字の大きさ」の倍率をかける Text。言葉・本文・見出しに使う。
 * style の fontSize と lineHeight に倍率をかける（端末の文字サイズ設定とも掛け合わさる）。
 */
export function ScaledText({ style, ...props }: TextProps) {
  const scale = useTextScale();
  if (scale === 1) return <Text style={style} {...props} />;
  const flat = StyleSheet.flatten(style) ?? {};
  const scaled = {
    ...(typeof flat.fontSize === 'number' ? { fontSize: flat.fontSize * scale } : {}),
    ...(typeof flat.lineHeight === 'number' ? { lineHeight: flat.lineHeight * scale } : {}),
  };
  return <Text style={[style, scaled]} {...props} />;
}
