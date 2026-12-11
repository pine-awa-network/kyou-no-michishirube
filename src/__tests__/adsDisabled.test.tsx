// 広告オフ（admob.json の adsEnabled: false）のときのテスト。オンのときは ads.test.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import type { ComponentType } from 'react';
import mobileAds from 'react-native-google-mobile-ads';

import FavoritesScreen from '../app/(tabs)/favorites';
import TodayScreen from '../app/(tabs)/index';
import ListScreen from '../app/(tabs)/list';
import MoodScreen from '../app/(tabs)/mood';
import ArchiveMonthScreen from '../app/archive/[month]';
import EpisodeScreen from '../app/episode/[episode]';
import MoodTagScreen from '../app/tag/[tag]';
import { AdBanner } from '../components/AdBanner';
import { __resetAdsForTest, initAds } from '../lib/ads';
import { __resetFavoritesMemoryForTest } from '../lib/favorites';

// 実際の admob.json の値には左右されない。本番の ID が入っていても、オフなら出さない
jest.mock('../constants/admob.json', () => ({
  ...jest.requireActual('../constants/admob.json'),
  adsEnabled: false,
  androidBannerUnitId: 'ca-app-pub-1/2',
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  Stack: { Screen: () => null },
}));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const params = jest.mocked(useLocalSearchParams);

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2027-01-05T03:00:00Z'));
  jest.clearAllMocks();
  await AsyncStorage.clear();
  __resetFavoritesMemoryForTest();
  __resetAdsForTest();
  params.mockReturnValue({});
});
afterEach(() => jest.useRealTimers());

describe('広告オフ（adsEnabled: false）', () => {
  it('広告 SDK に一切触れない（設定も初期化もしない）', async () => {
    await initAds();
    expect(mobileAds).not.toHaveBeenCalled();
  });

  it('バナーは何も描画しない（余白も残さない）', async () => {
    const { toJSON } = await render(<AdBanner />);
    await act(async () => {
      await initAds();
    });
    expect(toJSON()).toBeNull();
  });

  const screens: [string, ComponentType, Record<string, string>][] = [
    ['今日', TodayScreen, {}],
    ['一覧', ListScreen, {}],
    ['気分から', MoodScreen, {}],
    ['お気に入り', FavoritesScreen, {}],
    ['詳細', EpisodeScreen, { episode: '1' }],
    ['過去の月', ArchiveMonthScreen, { month: '2027-01' }],
    ['タグ別一覧', MoodTagScreen, { tag: '失敗した時' }],
  ];
  it.each(screens)('%s の画面にバナーを出さない', async (_, Screen, p) => {
    params.mockReturnValue(p);
    await initAds();
    await render(<Screen />);
    await act(async () => {});
    expect(screen.queryByTestId('ad-banner')).toBeNull();
    expect(screen.queryByTestId('mock-banner-ad')).toBeNull();
    expect(mobileAds).not.toHaveBeenCalled();
  });
});
