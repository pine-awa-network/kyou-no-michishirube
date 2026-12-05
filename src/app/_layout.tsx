import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// 明朝の 500 / 700 だけを個別に読み込む（パッケージ直下から import すると全ウェイトが同梱される）。
// 本文はシステムフォントなので読み込まない
import { NotoSerifJP_500Medium } from '@expo-google-fonts/noto-serif-jp/500Medium';
import { NotoSerifJP_700Bold } from '@expo-google-fonts/noto-serif-jp/700Bold';

import { ToastHost } from '../components/ToastHost';
import { initAds } from '../lib/ads';
import { loadFavorites } from '../lib/favorites';
import { useNotificationBootstrap } from '../lib/notificationController';
import { loadSettings } from '../lib/settings';
import { colors, fonts } from '../theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    [fonts.serif]: NotoSerifJP_500Medium,
    [fonts.serifBold]: NotoSerifJP_700Bold,
  });

  // お気に入り・設定はフォントと並行して先に読み込んでおく（保存ボタンや文字の大きさがちらつかないように）
  useEffect(() => {
    void loadFavorites();
    void loadSettings();
    // 広告 SDK の初期化（広告の内容の上限などを設定してから）
    void initAds();
  }, []);

  // 毎朝のお知らせの予約と、通知を押した時の画面遷移
  useNotificationBootstrap();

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
        <Stack.Screen name="episode/[episode]" options={{ title: '' }} />
        <Stack.Screen name="archive/[month]" options={{ title: '' }} />
        <Stack.Screen name="tag/[tag]" options={{ title: '' }} />
        <Stack.Screen name="about/sources" options={{ title: '言葉の出典について' }} />
      </Stack>
      <ToastHost />
    </SafeAreaProvider>
  );
}
