import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * お気に入り（保存した言葉）。端末内の AsyncStorage にだけ保存する（機種変更では引き継がれない）。
 *
 * 保存形式: { version: 1, items: [{ id, savedAt }] }（items は新しく登録した順）
 * id は quotes.json の id。回の番号ではなく言葉そのものを保存するので、年をまたいで同じ言葉が再配信されても1件。
 */

export const FAVORITES_STORAGE_KEY = 'kyou-no-michishirube:favorites:v1';

export type FavoriteRecord = {
  /** quote の id */
  id: number;
  /** 登録した時刻（ミリ秒） */
  savedAt: number;
};

type State = {
  loaded: boolean;
  items: readonly FavoriteRecord[];
};

let state: State = { loaded: false, items: [] };
let loading: Promise<void> | null = null;
/** 書き込みは順番に行う（連打しても古い内容で上書きしない） */
let writeChain: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

function setState(next: State) {
  state = next;
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 保存データを読み取る。壊れている・形式が違う場合は空として扱う */
export function parseFavorites(raw: string | null): FavoriteRecord[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return [];
    const items = (data as { items?: unknown }).items;
    if (!Array.isArray(items)) return [];
    const seen = new Set<number>();
    const result: FavoriteRecord[] = [];
    for (const it of items) {
      const id = (it as FavoriteRecord)?.id;
      const savedAt = (it as FavoriteRecord)?.savedAt;
      if (!Number.isInteger(id) || typeof savedAt !== 'number' || seen.has(id)) continue;
      seen.add(id);
      result.push({ id, savedAt });
    }
    return result;
  } catch {
    return [];
  }
}

/** 保存データを読み込む（何度呼んでも読み込みは1回） */
export function loadFavorites(): Promise<void> {
  if (state.loaded) return Promise.resolve();
  if (!loading) {
    loading = AsyncStorage.getItem(FAVORITES_STORAGE_KEY)
      .catch((e) => {
        console.warn('お気に入りを読み込めませんでした', e);
        return null;
      })
      .then((raw) => {
        setState({ loaded: true, items: parseFavorites(raw) });
      });
  }
  return loading;
}

function persist(items: readonly FavoriteRecord[]): Promise<void> {
  const json = JSON.stringify({ version: 1, items });
  writeChain = writeChain
    .then(() => AsyncStorage.setItem(FAVORITES_STORAGE_KEY, json))
    .catch((e) => {
      console.warn('お気に入りを保存できませんでした', e);
    });
  return writeChain;
}

export function getFavorites(): readonly FavoriteRecord[] {
  return state.items;
}

export function isFavorite(id: number): boolean {
  return state.items.some((f) => f.id === id);
}

export type ToggleResult = 'added' | 'removed' | 'not-delivered';

/**
 * 登録／解除を切り替える。
 * 登録できるのは配信済みの言葉だけ（deliveredIds に含まれる id）。解除はいつでもできる。
 */
export async function toggleFavorite(
  id: number,
  deliveredIds: ReadonlySet<number>,
  now: number = Date.now(),
): Promise<ToggleResult> {
  await loadFavorites();
  if (isFavorite(id)) {
    const items = state.items.filter((f) => f.id !== id);
    setState({ ...state, items });
    await persist(items);
    return 'removed';
  }
  if (!deliveredIds.has(id)) return 'not-delivered';
  const items = [{ id, savedAt: now }, ...state.items];
  setState({ ...state, items });
  await persist(items);
  return 'added';
}

/** 解除だけを行う（お気に入り画面のアイコン用） */
export async function removeFavorite(id: number): Promise<void> {
  await loadFavorites();
  if (!isFavorite(id)) return;
  const items = state.items.filter((f) => f.id !== id);
  setState({ ...state, items });
  await persist(items);
}

/** お気に入りの一覧（新しく登録した順）。初回は保存データの読み込みを始める */
export function useFavorites(): State {
  const snapshot = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    void loadFavorites();
  }, []);
  return snapshot;
}

/** テスト用：メモリ上の状態だけを捨てる（アプリの再起動に相当。保存データは残る） */
export function __resetFavoritesMemoryForTest() {
  state = { loaded: false, items: [] };
  loading = null;
  writeChain = Promise.resolve();
}
