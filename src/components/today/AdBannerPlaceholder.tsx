import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../../theme';

/** 広告バナーの仮枠（高さ50）。広告 SDK の組み込みは次回以降 */
export function AdBannerPlaceholder() {
  return (
    <View style={styles.wrap}>
      <View style={styles.frame}>
        <Text style={styles.label}>広告バナー</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  frame: {
    height: 50,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.subText,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.sans, fontSize: 12, color: colors.subText },
});
