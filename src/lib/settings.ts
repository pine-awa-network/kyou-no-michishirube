import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * 設定（毎朝のお知らせ・文字の大きさ）。端末内の AsyncStorage に保存する。
 * 保存データがない＝初回起動時は既定値（お知らせオン・7:00・標準）。
 */

export const SETTINGS_STORAGE_KEY = 'kyou-no-michishirube:settings:v1';

export const TEXT_SCALES = {
  small: 0.9,
  standard: 1.0,
  large: 1.15,
} as const;
export type TextScaleKey = keyof typeof TEXT_SCALES;

export const TEXT_SCALE_OPTIONS: readonly { key: TextScaleKey; label: string }[] = [
  { key: 'small', label: '小' },
  { key: 'standard', label: '標準' },
  { key: 'large', label: '大' },
];

export type Settings = {
  notificationsEnabled: boolean;
  /** お知らせの時刻（日本時間） */
  notifyHour: number;
  notifyMinute: number;
  textScale: TextScaleKey;
};

/** 時刻の表示（例: 7:00） */
export function formatTime(hour: number, minute: number): string {
  return `${hour}:${String(minute).padStart(2, '0')}`;
}

export const DEFAULT_SETTINGS: Settings = {
  notificationsEnabled: true,
  notifyHour: 7,
  notifyMinute: 0,
  textScale: 'standard',
};

type State = {
  loaded: boolean;
  settings: Settings;
  /** 保存データがなかった（初回起動）。一度保存すると false */
  firstLaunch: boolean;
};

let state: State = { loaded: false, settings: DEFAULT_SETTINGS, firstLaunch: false };
let loading: Promise<void> | null = null;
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

function isInt(v: unknown, min: number, max: number): v is number {
  return Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
}

/** 保存データを読み取る。項目ごとに検査し、不正な項目は既定値にする */
export function parseSettings(raw: string | null): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (typeof d !== 'object' || d === null) return DEFAULT_SETTINGS;
    return {
      notificationsEnabled:
        typeof d.notificationsEnabled === 'boolean'
          ? d.notificationsEnabled
          : DEFAULT_SETTINGS.notificationsEnabled,
      notifyHour: isInt(d.notifyHour, 0, 23) ? d.notifyHour : DEFAULT_SETTINGS.notifyHour,
      notifyMinute: isInt(d.notifyMinute, 0, 59) ? d.notifyMinute : DEFAULT_SETTINGS.notifyMinute,
      textScale:
        typeof d.textScale === 'string' && d.textScale in TEXT_SCALES
          ? (d.textScale as TextScaleKey)
          : DEFAULT_SETTINGS.textScale,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function loadSettings(): Promise<void> {
  if (state.loaded) return Promise.resolve();
  if (!loading) {
    loading = AsyncStorage.getItem(SETTINGS_STORAGE_KEY)
      .catch((e) => {
        console.warn('設定を読み込めませんでした', e);
        return null;
      })
      .then((raw) =>
        setState({ loaded: true, settings: parseSettings(raw), firstLaunch: raw === null }),
      );
  }
  return loading;
}

export function getSettings(): Settings {
  return state.settings;
}

export function isFirstLaunch(): boolean {
  return state.firstLaunch;
}

/** 設定を変えて保存する */
export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  await loadSettings();
  const settings = { ...state.settings, ...patch };
  setState({ ...state, settings, firstLaunch: false });
  const json = JSON.stringify({ version: 1, ...settings });
  writeChain = writeChain
    .then(() => AsyncStorage.setItem(SETTINGS_STORAGE_KEY, json))
    .catch((e) => console.warn('設定を保存できませんでした', e));
  await writeChain;
  return settings;
}

export function useSettings(): State {
  const snapshot = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    void loadSettings();
  }, []);
  return snapshot;
}

/** 文字の倍率（0.9／1.0／1.15） */
export function useTextScale(): number {
  const key = useSyncExternalStore(subscribe, () => state.settings.textScale);
  return TEXT_SCALES[key];
}

/** テスト用：メモリ上の状態だけを捨てる（保存データは残る） */
export function __resetSettingsMemoryForTest() {
  state = { loaded: false, settings: DEFAULT_SETTINGS, firstLaunch: false };
  loading = null;
  writeChain = Promise.resolve();
  for (const l of listeners) l();
}
