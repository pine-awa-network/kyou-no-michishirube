import { render, screen } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { shareQuote } from '../../components/quote/ActionButtons';
import { ShareCard } from '../../components/quote/ShareCard';
import type { Person, Quote } from '../../types';
import {
  fitShareFontSize,
  SHARE_FONT_MAX,
  SHARE_FONT_MIN,
  shareFallbackText,
  shareQuoteText,
} from '../shareCard';

const quote = (text: string, verification: Quote['verification'] = '確認済み'): Quote => ({
  id: 1,
  person_id: 1,
  text,
  meaning: '',
  background: '',
  example: '',
  trivia: '',
  proverb: '',
  proverb_reading: '',
  proverb_meaning: '',
  mood_tags: [],
  source: '',
  verification,
  status: '公開',
  video_query: '',
});
const person: Person = {
  id: 1,
  name: '宮本武蔵',
  years: '',
  title: '',
  profile: '',
  category: '偉人・思想家',
  wiki_title: '宮本武蔵',
};

describe('画像カードの文字', () => {
  it('伝承は「と言われる」を添える（最後の行が長い時は改行して次の行に）', () => {
    expect(shareQuoteText(quote('言葉', '伝承'))).toBe('言葉　と言われる');
    expect(shareQuoteText(quote('本ではなく、自然を学べ', '伝承'))).toBe('本ではなく、自然を学べ\nと言われる');
    expect(shareQuoteText(quote('言葉'))).toBe('言葉');
  });

  it('文字で共有する時の文字列', () => {
    expect(shareFallbackText(quote('言葉'), person)).toBe('言葉 ── 宮本武蔵 #今日の道しるべ');
    expect(shareFallbackText(quote('言葉', '伝承'), person)).toBe(
      '言葉　と言われる ── 宮本武蔵 #今日の道しるべ',
    );
    // 文字での共有は1行なので、長くても改行しない
    expect(shareFallbackText(quote('本ではなく、自然を学べ', '伝承'), person)).toBe(
      '本ではなく、自然を学べ　と言われる ── 宮本武蔵 #今日の道しるべ',
    );
  });

  it('短い言葉は大きく、長い言葉ほど小さく（最小値より下げない）', () => {
    expect(fitShareFontSize('一日一歩')).toBe(SHARE_FONT_MAX);
    const mid = fitShareFontSize('あ'.repeat(40));
    const long = fitShareFontSize('あ'.repeat(120));
    expect(mid).toBeLessThan(SHARE_FONT_MAX);
    expect(long).toBeLessThan(mid);
    expect(fitShareFontSize('あ'.repeat(1000))).toBe(SHARE_FONT_MIN);
  });

  it('カードに言葉・人物名・アプリ名を出す', async () => {
    await render(<ShareCard quote={quote('言葉', '伝承')} person={person} />);
    expect(screen.getByText('言葉　と言われる')).toBeTruthy();
    expect(screen.getByText('── 宮本武蔵')).toBeTruthy();
    expect(screen.getByText('今日の道しるべ')).toBeTruthy();
  });
});

describe('shareQuote', () => {
  const ref = { current: {} as never };
  const shareText = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });

  beforeEach(() => jest.clearAllMocks());

  it('1080×1080 の画像を書き出して共有シートを開く', async () => {
    expect(await shareQuote(ref, quote('言葉'), person)).toBe('image');
    expect(captureRef).toHaveBeenCalledWith(ref, expect.objectContaining({ width: 1080, height: 1080 }));
    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///tmp/share.png', expect.anything());
    expect(shareText).not.toHaveBeenCalled();
  });

  it('画像で共有できない時は文字で共有', async () => {
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValueOnce(false);
    expect(await shareQuote(ref, quote('言葉'), person)).toBe('text');
    expect(shareText).toHaveBeenCalledWith({ message: '言葉 ── 宮本武蔵 #今日の道しるべ' });
  });

  it('書き出しに失敗した時も文字で共有', async () => {
    jest.mocked(captureRef).mockRejectedValueOnce(new Error('x'));
    jest.spyOn(console, 'warn').mockImplementationOnce(() => {});
    expect(await shareQuote(ref, quote('言葉'), person)).toBe('text');
  });
});
