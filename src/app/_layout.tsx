import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// 明朝の 500 / 700 だけを個別に読み込む（パッケージ直下から import すると全ウェイトが同梱される）。
// 本文はシステムフォントなので読み込まない
import { NotoSerifJP_500Medium } from '@expo-google-fonts/noto-serif-jp/500Medium';
import { NotoSerifJP_700Bold } from '@expo-google-fonts/noto-serif-jp/700Bold';

import { colors, fonts } from '../theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    [fonts.serif]: NotoSerifJP_500Medium,
    [fonts.serifBold]: NotoSerifJP_700Bold,
  });

  // フォントの読み込み中は背景色だけを出す。失敗時は端末標準フォントで表示を続ける
  if (!loaded && !error) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fonts.serif, color: colors.text },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: '設定' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
