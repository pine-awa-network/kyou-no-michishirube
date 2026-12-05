import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// 使う太さだけを個別に読み込む（パッケージ直下から import すると全ウェイトが同梱される）
import { NotoSansJP_400Regular } from '@expo-google-fonts/noto-sans-jp/400Regular';
import { NotoSansJP_700Bold } from '@expo-google-fonts/noto-sans-jp/700Bold';
import { NotoSerifJP_400Regular } from '@expo-google-fonts/noto-serif-jp/400Regular';
import { NotoSerifJP_700Bold } from '@expo-google-fonts/noto-serif-jp/700Bold';

import { colors, fonts } from '../theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    [fonts.serif]: NotoSerifJP_400Regular,
    [fonts.serifBold]: NotoSerifJP_700Bold,
    [fonts.sans]: NotoSansJP_400Regular,
    [fonts.sansBold]: NotoSansJP_700Bold,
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
          headerTitleStyle: { fontFamily: fonts.serifBold, color: colors.text },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: '設定' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
