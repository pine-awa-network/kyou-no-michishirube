import { act, fireEvent, render, screen } from '@testing-library/react-native';

import TodayScreen from '../app/(tabs)/index';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

/** 日本時間で指定日の正午にする */
function setJstNoon(ymd: string) {
  jest.setSystemTime(new Date(`${ymd}T03:00:00Z`));
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('今日の画面', () => {
  it('第1回（12/1）: 言葉・人物・各区画・おすすめ動画が表示される', async () => {
    setJstNoon('2026-12-01');
    await render(<TodayScreen />);

    expect(screen.getByText('今日の道しるべ')).toBeTruthy();
    expect(screen.getByText('いつも頑張っている人へ、少しでもエールを')).toBeTruthy();
    expect(screen.getByText('第1回')).toBeTruthy();
    expect(screen.getByText('過ちて改めざる、是を過ちと謂う')).toBeTruthy();
    expect(screen.getAllByText('孔子').length).toBeGreaterThan(0);
    expect(screen.getByText('思想家／『論語』衛霊公篇')).toBeTruthy();
    expect(screen.getByText('出典確認済み')).toBeTruthy();
    for (const title of ['言葉の背景', 'うんちく', '関連することわざ', '人物紹介', 'こんな時に']) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    expect(screen.getByText('おすすめの関連動画')).toBeTruthy();
    expect(screen.getByText('YouTubeで他の動画も探す（孔子 生涯）')).toBeTruthy();
    expect(screen.getByText('失敗した時')).toBeTruthy();
    expect(screen.getByText('広告バナー')).toBeTruthy();
  });

  it('第2回（12/2）: video_url がないので検索ボタンと注記', async () => {
    setJstNoon('2026-12-02');
    await render(<TodayScreen />);

    expect(screen.getByText('第2回')).toBeTruthy();
    expect(screen.getByText('千日の稽古を鍛とし、万日の稽古を錬とす')).toBeTruthy();
    expect(screen.getByText('関連動画')).toBeTruthy();
    expect(screen.getByText('YouTubeで関連動画を探す')).toBeTruthy();
    expect(screen.getByText('検索ワード：宮本武蔵 五輪書')).toBeTruthy();
    expect(
      screen.getByText('YouTubeが開きます。動画の内容はアプリが確認したものではありません。'),
    ).toBeTruthy();
  });

  it('第3回（12/3）', async () => {
    setJstNoon('2026-12-03');
    await render(<TodayScreen />);
    expect(screen.getByText('12月3日（木）')).toBeTruthy();
    expect(screen.getByText('第3回')).toBeTruthy();
    expect(screen.getByText('天は人の上に人を造らず人の下に人を造らずと云えり')).toBeTruthy();
    expect(screen.getAllByText('福沢諭吉').length).toBeGreaterThan(0);
  });

  it('4日目（12/4）はストックを使い切ったので第1回に戻る', async () => {
    setJstNoon('2026-12-04');
    await render(<TodayScreen />);
    expect(screen.getByText('12月4日（金）')).toBeTruthy();
    expect(screen.getByText('第1回')).toBeTruthy();
    expect(screen.getByText('過ちて改めざる、是を過ちと謂う')).toBeTruthy();
  });

  it('開発用バーで翌日に切り替えると次の回が表示される', async () => {
    setJstNoon('2026-12-01');
    await render(<TodayScreen />);
    expect(screen.getByText('第1回')).toBeTruthy();

    await act(async () => {
      fireEvent.press(screen.getByText('翌日 ▶'));
    });
    expect(screen.getByText('第2回')).toBeTruthy();

    await act(async () => {
      fireEvent.press(screen.getByText('今日'));
    });
    expect(screen.getByText('第1回')).toBeTruthy();
  });
});
