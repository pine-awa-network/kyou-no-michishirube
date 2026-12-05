import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { ScaledText } from '../../components/ScaledText';
import {
  __resetSettingsMemoryForTest,
  DEFAULT_SETTINGS,
  formatTime,
  getSettings,
  isFirstLaunch,
  loadSettings,
  parseSettings,
  SETTINGS_STORAGE_KEY,
  updateSettings,
} from '../settings';

beforeEach(async () => {
  await AsyncStorage.clear();
  __resetSettingsMemoryForTest();
});

describe('設定の既定値と保存', () => {
  it('初回起動はお知らせオン・7:00・標準', async () => {
    await loadSettings();
    expect(getSettings()).toEqual({
      notificationsEnabled: true,
      notifyHour: 7,
      notifyMinute: 0,
      textScale: 'standard',
    });
    expect(isFirstLaunch()).toBe(true);
  });

  it('文字の大きさを保存し、再読み込み後も残る', async () => {
    await updateSettings({ textScale: 'large' });
    expect(isFirstLaunch()).toBe(false);
    const raw = JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY))!);
    expect(raw.textScale).toBe('large');

    __resetSettingsMemoryForTest();
    await loadSettings();
    expect(getSettings().textScale).toBe('large');
    expect(isFirstLaunch()).toBe(false);
  });

  it('お知らせのオフ・時刻も保存される', async () => {
    await updateSettings({ notificationsEnabled: false, notifyHour: 6, notifyMinute: 45 });
    __resetSettingsMemoryForTest();
    await loadSettings();
    expect(getSettings()).toMatchObject({ notificationsEnabled: false, notifyHour: 6, notifyMinute: 45 });
  });

  it('壊れた保存データ・不正な項目は既定値', () => {
    expect(parseSettings('{')).toEqual(DEFAULT_SETTINGS);
    expect(
      parseSettings(JSON.stringify({ textScale: 'huge', notifyHour: 25, notificationsEnabled: false })),
    ).toEqual({ ...DEFAULT_SETTINGS, notificationsEnabled: false });
  });

  it('時刻の表示', () => {
    expect(formatTime(7, 0)).toBe('7:00');
    expect(formatTime(21, 5)).toBe('21:05');
  });
});

describe('文字の大きさの反映（ScaledText）', () => {
  const fontSizeOf = () => StyleSheet.flatten(screen.getByText('見本').props.style);

  it.each([
    ['small', 18, 27],
    ['standard', 20, 30],
    ['large', 23, 34.5],
  ] as const)('%s: fontSize と lineHeight に倍率をかける', async (key, size, line) => {
    await act(async () => {
      await updateSettings({ textScale: key });
    });
    await render(<ScaledText style={{ fontSize: 20, lineHeight: 30 }}>見本</ScaledText>);
    expect(fontSizeOf().fontSize).toBeCloseTo(size);
    expect(fontSizeOf().lineHeight).toBeCloseTo(line);
  });

  it('設定を変えると表示中の文字も変わる', async () => {
    await render(<ScaledText style={{ fontSize: 20 }}>見本</ScaledText>);
    expect(fontSizeOf().fontSize).toBe(20);
    await act(async () => {
      await updateSettings({ textScale: 'large' });
    });
    expect(fontSizeOf().fontSize).toBeCloseTo(23);
  });
});
