import { render, screen } from '@testing-library/react-native';

import { EpisodeCard } from '../../components/EpisodeCard';
import { FavoriteCard } from '../../components/FavoriteCard';
import { copyText } from '../../components/quote/ActionButtons';
import { QuoteCard } from '../../components/quote/QuoteCard';
import { ShareCard } from '../../components/quote/ShareCard';
import { searchDeliveredQuotes } from '../archive';
import { allQuotes, findPerson, parseQuotes } from '../content';
import { getDeliveryHistory } from '../delivery';
import { notificationBody } from '../notifications';
import { quoteLines, quoteOneLine, quoteSpaced } from '../quoteText';
import {
  fitShareFontSize,
  SHARE_CARD_PADDING,
  SHARE_CARD_SIZE,
  SHARE_FONT_MAX,
  SHARE_FONT_NO_WRAP_MIN,
  shareFallbackText,
} from '../shareCard';

const q12 = allQuotes[11]!;
const q24 = allQuotes[23]!;
const yozan = findPerson(q24.person_id);

describe('言葉の改行（quoteText）', () => {
  it('1行にする（改行を取り除く）・全角スペースにする・行に分ける', () => {
    expect(quoteOneLine('あ\nい\nう')).toBe('あいう');
    expect(quoteSpaced('あ\nい\nう')).toBe('あ　い　う');
    expect(quoteLines('あ\nい\nう')).toEqual(['あ', 'い', 'う']);
    expect(quoteLines('改行なし')).toEqual(['改行なし']);
  });

  it('第12回・第24回の text に改行が入っている', () => {
    expect(q12.text).toBe('観察の場において、\n偶然は準備のできた心にしか味方しない');
    expect(q24.text).toBe('為せば成る\n為さねば成らぬ何事も\n成らぬは人の為さぬなりけり');
  });

  it('第24回の「たとえば」は家計の見直しの話', () => {
    expect(q24.example).toMatch(/^家計が赤字続きで「もうどうにもならない」/);
    expect(q24.example).toMatch(/まだ手をつけていなかっただけだった。$/);
  });
});

describe('改行の入った text の読み込みチェック', () => {
  it('行の間の改行は通す', () => {
    expect(parseQuotes([{ ...q24, id: 1 }])[0]?.text).toBe(q24.text);
  });

  it('先頭・末尾の改行、空行、\\r は例外にする', () => {
    for (const text of ['\n言葉', '言葉\n', '言\n\n葉', '言\r\n葉']) {
      expect(() => parseQuotes([{ ...q24, id: 1, text }])).toThrow('改行');
    }
  });
});

describe('改行の扱い（表示・コピー・検索・通知）', () => {
  it('コピーは改行を全角スペースにする', () => {
    expect(copyText(q24, yozan)).toBe(
      '為せば成る　為さねば成らぬ何事も　成らぬは人の為さぬなりけり ── 上杉鷹山',
    );
    expect(copyText(q12, undefined)).not.toContain('\n');
  });

  it('文字での共有も改行を全角スペースにする', () => {
    expect(shareFallbackText(q24, yozan)).toBe(
      '為せば成る　為さねば成らぬ何事も　成らぬは人の為さぬなりけり ── 上杉鷹山 #今日の道しるべ',
    );
  });

  it('通知の本文は改行を取り除く', () => {
    const body = notificationBody(q12, findPerson(q12.person_id));
    expect(body).not.toContain('\n');
    expect(body.startsWith('観察の場において、偶然は')).toBe(true);
  });

  it('検索は改行をまたぐ語でも見つかる', () => {
    // 9/1 開始・12/5 時点 → 30本すべて配信済み
    const history = getDeliveryHistory(allQuotes, new Date('2026-12-05T03:00:00Z'), '2026-09-01');
    const ids = (query: string) =>
      searchDeliveredQuotes(history, query, findPerson).map((d) => d.item.id);
    expect(ids('において、偶然')).toEqual([12]);
    expect(ids('成る為さねば')).toEqual([24]);
    expect(ids('何事も 成らぬは')).toEqual([24]);
  });

  it('言葉カード・画像カードは改行を残し、一覧・お気に入りのカードは1行', async () => {
    const day = { date: '2026-12-24', episode: 24, item: q24 };
    await render(
      <>
        <QuoteCard quote={q24} person={yozan} />
        <ShareCard quote={q24} person={yozan} />
        <EpisodeCard day={day} person={yozan} isToday={false} onPress={() => {}} />
        <FavoriteCard quote={q24} person={yozan} episode={24} onPress={() => {}} onRemove={() => {}} />
      </>,
    );
    // 言葉カード（見出し）と画像カードは改行入りのまま
    expect(screen.getAllByText(q24.text)).toHaveLength(2);
    // 一覧・お気に入りのカードは改行を取り除いた1行
    expect(screen.getAllByText('為せば成る為さねば成らぬ何事も成らぬは人の為さぬなりけり')).toHaveLength(2);
  });

  it('画像カードの文字サイズは、改行で増えた行数も数えて決める', () => {
    const oneLine = fitShareFontSize('為せば成る為さねば成らぬ何事も');
    const twoLines = fitShareFontSize('為せば成る\n為さねば成らぬ何事も');
    expect(twoLines).toBeLessThanOrEqual(oneLine);
    // 短い行でも行数が多ければ小さくなる
    expect(fitShareFontSize('あ\nい\nう\nえ\nお')).toBeLessThan(fitShareFontSize('あいうえお'));
  });

  it('改行入りの言葉は、どの行も途中で折り返さない大きさにする（第24回）', () => {
    const width = SHARE_CARD_SIZE - SHARE_CARD_PADDING * 2;
    const size = fitShareFontSize(q24.text);
    expect(size).toBeGreaterThanOrEqual(SHARE_FONT_NO_WRAP_MIN);
    // いちばん長い行「成らぬは人の為さぬなりけり」（13文字）が1行に収まる
    expect(13 * size).toBeLessThanOrEqual(width);
  });

  it('1行に収めると小さくなりすぎる長い行がある時は、折り返しを許す（第12回）', () => {
    const size = fitShareFontSize(q12.text);
    // 2行目（18文字）を1行に収める大きさは下限未満になるので、下限より大きい文字で折り返す
    expect(size).toBeGreaterThan(SHARE_FONT_NO_WRAP_MIN);
  });

  it('改行のない言葉の大きさは変わらない', () => {
    expect(fitShareFontSize('一日一歩')).toBe(SHARE_FONT_MAX);
  });
});
