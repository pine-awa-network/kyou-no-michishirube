import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  __resetFavoritesMemoryForTest,
  FAVORITES_STORAGE_KEY,
  getFavorites,
  isFavorite,
  loadFavorites,
  parseFavorites,
  removeFavorite,
  toggleFavorite,
} from '../favorites';

const delivered = new Set([1, 2, 3]);

beforeEach(async () => {
  await AsyncStorage.clear();
  __resetFavoritesMemoryForTest();
});

describe('お気に入りの登録・解除', () => {
  it('押すたびに登録と解除が切り替わる', async () => {
    expect(await toggleFavorite(1, delivered)).toBe('added');
    expect(isFavorite(1)).toBe(true);
    expect(await toggleFavorite(1, delivered)).toBe('removed');
    expect(isFavorite(1)).toBe(false);
  });

  it('新しく登録した順に並ぶ', async () => {
    await toggleFavorite(2, delivered, 1000);
    await toggleFavorite(3, delivered, 2000);
    await toggleFavorite(1, delivered, 3000);
    expect(getFavorites().map((f) => f.id)).toEqual([1, 3, 2]);
  });

  it('配信済みでない言葉は登録できない', async () => {
    expect(await toggleFavorite(99, delivered)).toBe('not-delivered');
    expect(getFavorites()).toEqual([]);
  });

  it('解除は配信済みかどうかに関係なくできる', async () => {
    await toggleFavorite(3, delivered);
    expect(await toggleFavorite(3, new Set([1]))).toBe('removed');
  });

  it('removeFavorite で解除できる（未登録なら何もしない）', async () => {
    await toggleFavorite(2, delivered);
    await removeFavorite(2);
    await removeFavorite(2);
    expect(getFavorites()).toEqual([]);
  });
});

describe('永続化', () => {
  it('再読み込み（アプリ再起動）後も残る', async () => {
    await toggleFavorite(2, delivered, 1000);
    await toggleFavorite(1, delivered, 2000);

    __resetFavoritesMemoryForTest();
    expect(getFavorites()).toEqual([]);

    await loadFavorites();
    expect(getFavorites()).toEqual([
      { id: 1, savedAt: 2000 },
      { id: 2, savedAt: 1000 },
    ]);
  });

  it('解除も保存される', async () => {
    await toggleFavorite(1, delivered);
    await toggleFavorite(2, delivered);
    await toggleFavorite(1, delivered);

    __resetFavoritesMemoryForTest();
    await loadFavorites();
    expect(getFavorites().map((f) => f.id)).toEqual([2]);
  });

  it('保存形式は { version: 1, items }', async () => {
    await toggleFavorite(3, delivered, 5000);
    const raw = await AsyncStorage.getItem(FAVORITES_STORAGE_KEY);
    expect(JSON.parse(raw!)).toEqual({ version: 1, items: [{ id: 3, savedAt: 5000 }] });
  });

  it('連続して押しても最後の状態が保存される', async () => {
    await Promise.all([
      toggleFavorite(1, delivered),
      toggleFavorite(2, delivered),
      toggleFavorite(3, delivered),
    ]);
    __resetFavoritesMemoryForTest();
    await loadFavorites();
    expect(new Set(getFavorites().map((f) => f.id))).toEqual(new Set([1, 2, 3]));
  });
});

describe('parseFavorites（壊れたデータへの備え）', () => {
  it('空・壊れた JSON・形式違いは空として扱う', () => {
    expect(parseFavorites(null)).toEqual([]);
    expect(parseFavorites('{')).toEqual([]);
    expect(parseFavorites('[1,2]')).toEqual([]);
    expect(parseFavorites('{"items": "x"}')).toEqual([]);
  });

  it('不正な要素と重複は捨てる', () => {
    const raw = JSON.stringify({
      version: 1,
      items: [{ id: 1, savedAt: 1 }, { id: 'x', savedAt: 2 }, { id: 1, savedAt: 3 }, { id: 2 }],
    });
    expect(parseFavorites(raw)).toEqual([{ id: 1, savedAt: 1 }]);
  });
});
