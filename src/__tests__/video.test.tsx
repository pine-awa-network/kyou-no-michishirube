import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import TodayScreen from '../app/(tabs)/index';
import { VideoSection } from '../components/quote/VideoSection';
import { allQuotes } from '../lib/content';
import { __resetDevOverridesForTest } from '../lib/devDate';
import type { Quote } from '../types';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const kongzi = allQuotes.find((q) => q.id === 1)!;

function quoteWith(patch: Partial<Quote>): Quote {
  return { ...kongzi, ...patch };
}

/** 動画枠の幅を決める（プレーヤーは幅が決まってから置く） */
async function layoutFrame(width = 320) {
  const frame = screen.getByLabelText(/^動画を再生/).parent!;
  await act(async () => {
    fireEvent(frame, 'layout', { nativeEvent: { layout: { width, height: 180, x: 0, y: 0 } } });
  });
}

function expectSearchFallback(query: string) {
  expect(screen.getByText('関連動画')).toBeTruthy();
  expect(screen.getByText('YouTubeで関連動画を探す')).toBeTruthy();
  expect(screen.getByText(`検索ワード：${query}`)).toBeTruthy();
  expect(screen.queryByTestId('video-thumbnail')).toBeNull();
  expect(screen.queryByTestId('youtube-player')).toBeNull();
}

describe('関連動画（video_url がある回）', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-01T03:00:00Z')); // 第1回（孔子）
    __resetDevOverridesForTest();
  });
  afterEach(() => jest.useRealTimers());

  it('今日の画面: サムネイル（hqdefault）・再生マーク・タイトル・「チャンネル名・YouTube」', async () => {
    await render(<TodayScreen />);
    expect(screen.getByText('おすすめの関連動画')).toBeTruthy();
    expect(screen.getByTestId('video-thumbnail').props.source).toEqual({
      uri: 'https://img.youtube.com/vi/kLWnbXByJAI/hqdefault.jpg',
    });
    expect(
      screen.getByLabelText('動画を再生：歴史的偉人が現代人を論破するアニメ【第３弾】'),
    ).toBeTruthy();
    expect(screen.getByText('歴史的偉人が現代人を論破するアニメ【第３弾】')).toBeTruthy();
    expect(screen.getByText('ぴよぴーよ速報・YouTube')).toBeTruthy();
    expect(screen.getByText('YouTubeで他の動画も探す（孔子 論語）')).toBeTruthy();
    expect(screen.queryByTestId('youtube-player')).toBeNull();
  });

  it('サムネイルを押すと、その場で埋め込みプレーヤー（16:9）に切り替わって再生する', async () => {
    await render(<VideoSection quote={kongzi} />);
    await layoutFrame(320);
    await fireEvent.press(screen.getByLabelText(/^動画を再生/));
    const player = screen.getByTestId('youtube-player');
    expect(player.props.videoId).toBe('kLWnbXByJAI');
    expect(player.props.width).toBe(320);
    expect(player.props.height).toBe(180);
    expect(player.props.play).toBe(true);
    expect(screen.queryByTestId('video-thumbnail')).toBeNull();
    // タイトルはそのまま
    expect(screen.getByText('ぴよぴーよ速報・YouTube')).toBeTruthy();
  });

  it('サムネイルを読み込めない時は、検索ボタンに切り替わる', async () => {
    await render(<VideoSection quote={kongzi} />);
    await act(async () => fireEvent(screen.getByTestId('video-thumbnail'), 'error', { nativeEvent: { error: 'HTTP 404' } }));
    expectSearchFallback('孔子 論語');
  });

  it('再生できない時（埋め込み不可・削除済みなど）は、検索ボタンに切り替わる', async () => {
    await render(<VideoSection quote={kongzi} />);
    await layoutFrame();
    await fireEvent.press(screen.getByLabelText(/^動画を再生/));
    await act(async () => fireEvent(screen.getByTestId('youtube-player'), 'error', 'video_not_found'));
    expectSearchFallback('孔子 論語');
  });

  it('検索ボタンを押すと YouTube の検索結果を開く', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockImplementation(async () => {});
    await render(<VideoSection quote={quoteWith({ video_url: undefined })} />);
    await fireEvent.press(screen.getByText('YouTubeで関連動画を探す'));
    expect(open).toHaveBeenCalledWith(
      'https://www.youtube.com/results?search_query=%E5%AD%94%E5%AD%90%20%E8%AB%96%E8%AA%9E',
    );
    open.mockRestore();
  });

  it('動画 ID を取り出せない URL は、最初から検索ボタン', async () => {
    await render(
      <VideoSection quote={quoteWith({ video_url: 'https://www.youtube.com/watch?v=TODO' })} />,
    );
    expectSearchFallback('孔子 論語');
  });

  it('タイトル・チャンネル名がない時は「関連動画」「YouTube」', async () => {
    await render(
      <VideoSection
        quote={quoteWith({
          video_url: 'https://youtu.be/kLWnbXByJAI',
          video_title: undefined,
          video_channel: undefined,
        })}
      />,
    );
    expect(screen.getByLabelText('動画を再生：関連動画')).toBeTruthy();
    expect(screen.getByText('YouTube')).toBeTruthy();
  });
});
