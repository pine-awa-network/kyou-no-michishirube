import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { syncDailyNotifications } from './notifications';
import { getSettings, isFirstLaunch, loadSettings, updateSettings } from './settings';

/** アプリを開いている間に届いた通知も、バナーで表示する */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function syncWithCurrentSettings(askPermission = false) {
  const s = getSettings();
  return syncDailyNotifications({
    enabled: s.notificationsEnabled,
    hour: s.notifyHour,
    minute: s.notifyMinute,
    askPermission,
  });
}

/**
 * アプリ全体で1回だけ使う（app/_layout.tsx）。
 * - 起動時：設定を読み、通知を予約し直す。初回起動時はお知らせオンなので許可を求め、既定値を保存する
 * - アプリが前面に戻るたび：予約し直す（30日分の先頭を最新に保つ）
 * - 通知を押されたら今日の画面を開く
 */
export function useNotificationBootstrap() {
  useEffect(() => {
    void (async () => {
      await loadSettings();
      const first = isFirstLaunch();
      await syncWithCurrentSettings(first && getSettings().notificationsEnabled);
      if (first) await updateSettings({});
    })();

    const appState = AppState.addEventListener('change', (s) => {
      if (s === 'active') void syncWithCurrentSettings();
    });
    const response = Notifications.addNotificationResponseReceivedListener(() => {
      router.navigate('/');
    });
    return () => {
      appState.remove();
      response.remove();
    };
  }, []);
}

/** 設定画面：お知らせのオン／オフ（オンにした時は許可を求める） */
export async function setNotificationsEnabled(enabled: boolean) {
  await updateSettings({ notificationsEnabled: enabled });
  return syncWithCurrentSettings(enabled);
}

/** 設定画面：お知らせの時刻 */
export async function setNotifyTime(hour: number, minute: number) {
  await updateSettings({ notifyHour: hour, notifyMinute: minute });
  return syncWithCurrentSettings();
}
