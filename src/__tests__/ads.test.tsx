import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import type { ComponentType } from 'react';
import mobileAds, { MaxAdContentRating, TestIds } from 'react-native-google-mobile-ads';

import FavoritesScreen from '../app/(tabs)/favorites';
import TodayScreen from '../app/(tabs)/index';
import ListScreen from '../app/(tabs)/list';
import MoodScreen from '../app/(tabs)/mood';
import SourcesScreen from '../app/about/sources';
import ArchiveMonthScreen from '../app/archive/[month]';
import EpisodeScreen from '../app/episode/[episode]';
import SettingsScreen from '../app/settings';
import MoodTagScreen from '../app/tag/[tag]';
import { AdBanner } from '../components/AdBanner';
import { __resetAdsForTest, initAds, resolveBannerUnitId } from '../lib/ads';
import { __resetFavoritesMemoryForTest } from '../lib/favorites';

// 広告オン（adsEnabled: true）のときのテスト。実際の admob.json の値には左右されない。オフのときは adsDisabled.test.tsx
jest.mock('../constants/admob.json', () => ({
  ...jest.requireActual('../constants/admob.json'),
  adsEnabled: true,
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  Stack: { Screen: () => null },
}));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const params = jest.mocked(useLocalSearchParams);

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2027-01-05T03:00:00Z'));
  await AsyncStorage.clear();
  __resetFavoritesMemoryForTest();
  __resetAdsForTest();
  params.mockReturnValue({});
});
afterEach(() => jest.useRealTimers());

describe('広告の初期化', () => {
  it('内容の上限を "T"（13歳以上）にしてから SDK を初期化する', async () => {
    await initAds();
    const ads = jest.mocked(mobileAds)();
    expect(ads.setRequestConfiguration).toHaveBeenCalledWith({
      maxAdContentRating: MaxAdContentRating.T,
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    });
    expect(ads.initialize).toHaveBeenCalled();
  });

  it('広告ユニット ID: 開発ビルドは常にテスト用、本番は設定値（未設定ならテスト用）', () => {
    expect(resolveBannerUnitId(true, 'ca-app-pub-1/2')).toBe(TestIds.BANNER);
    expect(resolveBannerUnitId(false, 'ca-app-pub-1/2')).toBe('ca-app-pub-1/2');
    expect(resolveBannerUnitId(false, null)).toBe(TestIds.BANNER);
    expect(resolveBannerUnitId(false, ' ')).toBe(TestIds.BANNER);
  });
});

describe('バナー', () => {
  it('初期化が終わるまでは何も出さず、終わったらテスト用 ID の BANNER を置く', async () => {
    await render(<AdBanner />);
    expect(screen.queryByTestId('ad-banner')).toBeNull();
    await act(async () => {
      await initAds();
    });
    const banner = screen.getByTestId('mock-banner-ad');
    expect(banner.props.unitId).toBe(TestIds.BANNER);
    expect(banner.props.size).toBe('BANNER');
    await act(async () => fireEvent(banner, 'adLoaded'));
    expect(screen.getByTestId('ad-banner')).toBeTruthy();
  });

  it('読み込めなかったら枠ごと消す', async () => {
    await initAds();
    await render(<AdBanner />);
    await act(async () => fireEvent(screen.getByTestId('mock-banner-ad'), 'adFailedToLoad'));
    expect(screen.queryByTestId('ad-banner')).toBeNull();
    expect(screen.queryByTestId('mock-banner-ad')).toBeNull();
  });

  it('初期化に失敗したら出さない', async () => {
    jest.mocked(mobileAds().initialize).mockRejectedValueOnce(new Error('init failed'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await initAds();
    await render(<AdBanner />);
    expect(screen.queryByTestId('ad-banner')).toBeNull();
    warn.mockRestore();
  });
});

describe('広告を出す画面・出さない画面', () => {
  const withAds: [string, ComponentType, Record<string, string>][] = [
    ['今日', TodayScreen, {}],
    ['一覧', ListScreen, {}],
    ['気分から', MoodScreen, {}],
    ['お気に入り', FavoritesScreen, {}],
    ['詳細', EpisodeScreen, { episode: '1' }],
    ['過去の月', ArchiveMonthScreen, { month: '2027-01' }],
    ['タグ別一覧', MoodTagScreen, { tag: '失敗した時' }],
  ];
  it.each(withAds)('%s の画面には、画面の一番下にバナーを1つ置く', async (_, Screen, p) => {
    params.mockReturnValue(p);
    await initAds();
    const { toJSON } = await render(<Screen />);
    expect(screen.getAllByTestId('ad-banner')).toHaveLength(1);
    // 画面のルート直下の最後の子（スクロールする本文の外・下部タブの上）
    const root = toJSON() as { children: { props: { testID?: string } }[] };
    expect(root.children.at(-1)?.props.testID).toBe('ad-banner');
  });

  const withoutAds: [string, ComponentType][] = [
    ['設定', SettingsScreen],
    ['出典の説明', SourcesScreen],
  ];
  it.each(withoutAds)('%s の画面には出さない', async (_, Screen) => {
    await initAds();
    await render(<Screen />);
    await act(async () => {});
    expect(screen.queryByTestId('ad-banner')).toBeNull();
    expect(screen.queryByTestId('mock-banner-ad')).toBeNull();
  });
});
