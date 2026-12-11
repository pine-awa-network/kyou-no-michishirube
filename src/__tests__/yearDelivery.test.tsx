import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, getDefaultNormalizer, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import FavoritesScreen from '../app/(tabs)/favorites';
import TodayScreen from '../app/(tabs)/index';
import { allQuotes } from '../lib/content';
import { __resetDevOverridesForTest } from '../lib/devDate';
import { __resetFavoritesMemoryForTest, FAVORITES_STORAGE_KEY, loadFavorites } from '../lib/favorites';
import { quoteDisplayTextWithNote, quoteOneLine } from '../lib/quoteText';

/** 年ごとの配信（今日の画面・お気に入り）を、実際のデータで通しで確かめる */

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const exact = { normalizer: getDefaultNormalizer({ trim: false, collapseWhitespace: false }) };

function setJstNoon(ymd: string) {
  jest.setSystemTime(new Date(`${ymd}T03:00:00Z`));
}

const quoteOf = (id: number) => allQuotes.find((q) => q.id === id)!;
const cardText = (id: number) => quoteDisplayTextWithNote(quoteOf(id).text, quoteOf(id).verification);
const savedIds = async () =>
  JSON.parse((await AsyncStorage.getItem(FAVORITES_STORAGE_KEY))!).items.map((f: { id: number }) => f.id);

/** アプリの再起動（端末に保存したお気に入りだけが残る） */
async function restart() {
  __resetFavoritesMemoryForTest();
  await loadFavorites();
}

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
  __resetFavoritesMemoryForTest();
  __resetDevOverridesForTest();
  jest.mocked(router.push).mockClear();
});
afterEach(() => jest.useRealTimers());

describe('今日の画面：日付ごとの言葉と「◯年 第◯回」', () => {
  it.each([
    ['2026-12-20', '2027年 第1回', 1], // 開始前
    ['2027-01-01', '2027年 第1回', 1],
    ['2027-02-14', '2027年 第45回', 45],
    ['2027-12-31', '2027年 第365回', 365],
    ['2028-01-01', '2028年 第1回', 1], // 2028年のデータがない → 2027年の第1回の言葉
    ['2028-12-31', '2028年 第366回', 365], // 2027年に第366回はない → 2027年の最後の言葉
  ])('%s → %s（%i 本目の言葉）', async (ymd, label, id) => {
    setJstNoon(ymd);
    await render(<TodayScreen />);
    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByText(cardText(id), exact)).toBeTruthy();
  });
});

describe('お気に入りは年をまたいでも同じ言葉を指す', () => {
  it('2027年に保存した言葉：2028年も同じ言葉・「2027年 第45回」のまま、詳細も同じ言葉', async () => {
    setJstNoon('2027-02-14');
    const first = await render(<TodayScreen />);
    await fireEvent.press(screen.getByText('保存'));
    expect(await savedIds()).toEqual([45]);
    await first.unmount();

    for (const ymd of ['2027-12-31', '2028-01-01', '2028-02-14', '2028-12-31', '2029-01-01']) {
      setJstNoon(ymd);
      await restart();
      jest.mocked(router.push).mockClear();
      const view = await render(<FavoritesScreen />);
      expect(screen.getByText('1件')).toBeTruthy();
      const text = screen.getByText(quoteOneLine(quoteOf(45).text), exact);
      expect(screen.getByText(/2027年 第45回$/)).toBeTruthy();
      await fireEvent.press(text);
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/episode/[episode]',
        params: { episode: '45' },
      });
      await view.unmount();
    }
    expect(await savedIds()).toEqual([45]);
  });

  it('2028年に再び出た言葉は、2027年に保存していれば「保存済み」', async () => {
    setJstNoon('2027-02-14');
    const first = await render(<TodayScreen />);
    await fireEvent.press(screen.getByText('保存'));
    await first.unmount();

    setJstNoon('2028-02-14');
    await restart();
    await render(<TodayScreen />);
    expect(screen.getByText('2028年 第45回')).toBeTruthy();
    expect(screen.getByText('保存済み')).toBeTruthy();
  });

  it('2028年に保存した言葉：実際に表示された言葉が保存され、お気に入りでは最初の配信日の「2027年」', async () => {
    setJstNoon('2028-12-31');
    const first = await render(<TodayScreen />);
    await fireEvent.press(screen.getByText('保存'));
    expect(await savedIds()).toEqual([365]);
    await first.unmount();

    await render(<FavoritesScreen />);
    expect(screen.getByText(quoteOneLine(quoteOf(365).text), exact)).toBeTruthy();
    expect(screen.getByText(/2027年 第365回$/)).toBeTruthy();
  });
});

describe('開発用バー：年末年始の確認', () => {
  it('日付のボタンで 2027-12-31 に移動し、翌日で 2028年 第1回になる', async () => {
    setJstNoon('2026-12-11');
    await render(<TodayScreen />);
    expect(screen.getByText('2027年 第1回')).toBeTruthy();

    await fireEvent.press(screen.getByText('2027-12-31'));
    expect(screen.getByText('2027年 第365回')).toBeTruthy();

    await fireEvent.press(screen.getByText('翌日 ▶'));
    expect(screen.getByText('2028年 第1回')).toBeTruthy();

    await fireEvent.press(screen.getByText('2028-12-31'));
    expect(screen.getByText('2028年 第366回')).toBeTruthy();

    await fireEvent.press(screen.getByText('今日'));
    expect(screen.getByText('2027年 第1回')).toBeTruthy();
  });
});
