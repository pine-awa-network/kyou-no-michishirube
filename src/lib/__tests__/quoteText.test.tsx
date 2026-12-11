import { getDefaultNormalizer, render, screen } from '@testing-library/react-native';

import { EpisodeCard } from '../../components/EpisodeCard';
import { FavoriteCard } from '../../components/FavoriteCard';
import { copyText } from '../../components/quote/ActionButtons';
import { QuoteCard } from '../../components/quote/QuoteCard';
import { ShareCard } from '../../components/quote/ShareCard';
import { searchDeliveredQuotes } from '../archive';
import { allQuotes, findPerson, parseQuotes } from '../content';
import { getDeliveryHistory } from '../delivery';
import { notificationBody } from '../notifications';
import {
  legendNoteSeparator,
  quoteDisplayText,
  quoteDisplayTextWithNote,
  quoteLines,
  quoteOneLine,
} from '../quoteText';
import {
  fitShareFontSize,
  SHARE_CARD_PADDING,
  SHARE_CARD_SIZE,
  SHARE_FONT_MAX,
  SHARE_FONT_NO_WRAP_MIN,
  shareFallbackText,
  shareQuoteText,
} from '../shareCard';

const q12 = allQuotes[11]!;
const q24 = allQuotes[23]!;
const pasteur = findPerson(q12.person_id);
const yozan = findPerson(q24.person_id);

/** 改行・全角スペースの違いを見分けるため、空白をまとめずにそのまま比べる */
const exact = { normalizer: getDefaultNormalizer({ trim: false, collapseWhitespace: false }) };

const Q12_ONE_LINE = '観察の場において、偶然は準備のできた心にしか味方しない';
const Q24_ONE_LINE = '為せば成る　為さねば成らぬ何事も　成らぬは人の為さぬなりけり';
const Q24_DISPLAY = '為せば成る\n為さねば成らぬ何事も\n成らぬは人の為さぬなりけり';

describe('言葉の改行（quoteText）', () => {
  it('1行にまとめる時は改行を取り除くだけ（何も足さない）', () => {
    expect(quoteOneLine('あ、\nい\nう')).toBe('あ、いう');
    // スペースが要る所は、データ側で改行の直前に全角スペースを書く
    expect(quoteOneLine('あ　\nい　\nう')).toBe('あ　い　う');
  });

  it('表示用の行は、各行の末尾の全角スペースを取り除く', () => {
    expect(quoteLines('あ　\nい　　\nう')).toEqual(['あ', 'い', 'う']);
    expect(quoteDisplayText('あ　\nい\nう')).toBe('あ\nい\nう');
    // 行の途中・先頭の全角スペースはそのまま
    expect(quoteDisplayText('あ　い\nう')).toBe('あ　い\nう');
    expect(quoteDisplayText('改行なし')).toBe('改行なし');
  });

  it('第12回・第24回の text', () => {
    expect(q12.text).toBe('観察の場において、\n偶然は準備のできた心にしか\n味方しない');
    expect(q24.text).toBe('為せば成る　\n為さねば成らぬ何事も　\n成らぬは人の為さぬなりけり');
    expect(quoteOneLine(q12.text)).toBe(Q12_ONE_LINE);
    expect(quoteOneLine(q24.text)).toBe(Q24_ONE_LINE);
    expect(quoteDisplayText(q24.text)).toBe(Q24_DISPLAY);
  });

  it('第24回の「たとえば」は家計の見直しの話', () => {
    expect(q24.example).toMatch(/^家計が赤字続きで「もうどうにもならない」/);
    expect(q24.example).toMatch(/まだ手をつけていなかっただけだった。$/);
  });
});

describe('改行の入った text の読み込みチェック', () => {
  it('行の間の改行と、改行の直前の全角スペースは通す', () => {
    expect(parseQuotes([{ ...q24, id: 1 }])[0]?.text).toBe(q24.text);
    expect(parseQuotes([{ ...q12, id: 1 }])[0]?.text).toBe(q12.text);
  });

  it('先頭・末尾の改行、空行、全角スペースだけの行、改行の前後の半角スペース・タブ、\\r は例外にする', () => {
    for (const text of [
      '\n言葉',
      '言葉\n',
      '言\n\n葉',
      '言\n　\n葉',
      '　\n言葉',
      '言 \n葉',
      '言\n 葉',
      '言\t\n葉',
      '言\r\n葉',
    ]) {
      expect(() => parseQuotes([{ ...q24, id: 1, text }])).toThrow('改行');
    }
  });
});

describe('1行にまとめる所（コピー・文字での共有・通知・検索・一覧のカード）', () => {
  it('コピー', () => {
    expect(copyText(q12, pasteur)).toBe(`${Q12_ONE_LINE} ── ルイ・パスツール`);
    expect(copyText(q24, yozan)).toBe(`${Q24_ONE_LINE} ── 上杉鷹山`);
  });

  it('文字での共有', () => {
    expect(shareFallbackText(q12, pasteur)).toBe(`${Q12_ONE_LINE} ── ルイ・パスツール #今日の道しるべ`);
    expect(shareFallbackText(q24, yozan)).toBe(`${Q24_ONE_LINE} ── 上杉鷹山 #今日の道しるべ`);
  });

  it('通知の本文（30文字で切る前に1行にする）', () => {
    expect(notificationBody(q12, pasteur)).toBe(`${Q12_ONE_LINE} ── ルイ・パスツール`);
    // 1行にすると30文字ちょうどなので切らない
    expect(notificationBody(q24, yozan)).toBe(`${Q24_ONE_LINE} ── 上杉鷹山`);
  });

  it('検索は改行・スペースをまたいでも見つかる', () => {
    // 9/1 開始・12/5 時点（96日目）→ 第1〜96回が配信済み
    const history = getDeliveryHistory(allQuotes, new Date('2026-12-05T03:00:00Z'), '2026-09-01');
    const ids = (query: string) =>
      searchDeliveredQuotes(history, query, findPerson).map((d) => d.item.id);
    expect(ids('において、偶然')).toEqual([12]);
    expect(ids('心にしか味方')).toEqual([12]);
    expect(ids('成る為さねば')).toEqual([24]);
    expect(ids('成る　為さねば')).toEqual([24]); // スペース区切りは AND
    expect(ids('何事も成らぬは')).toEqual([24]);
  });

  it('言葉カード・画像カードは改行で表示（行末の全角スペースなし）、一覧・お気に入りのカードは1行', async () => {
    const yearEpisode = { year: 2027, yearEpisode: 24 };
    const day = { date: '2027-01-24', episode: 24, item: q24, ...yearEpisode };
    await render(
      <>
        <QuoteCard quote={q24} person={yozan} />
        <ShareCard quote={q24} person={yozan} />
        <EpisodeCard day={day} person={yozan} isToday={false} onPress={() => {}} />
        <FavoriteCard quote={q24} person={yozan} yearEpisode={yearEpisode} onPress={() => {}} onRemove={() => {}} />
      </>,
    );
    expect(screen.getAllByText(Q24_DISPLAY, exact)).toHaveLength(2);
    expect(screen.getAllByText(Q24_ONE_LINE, exact)).toHaveLength(2);
    expect(screen.queryByText(q24.text, exact)).toBeNull();
  });

  it('画像に載せる本文は表示用の文（伝承は「と言われる」を添える）', () => {
    expect(shareQuoteText(q24)).toBe(Q24_DISPLAY);
    // 最後の行「成らぬは人の為さぬなりけり」は13文字 → 「と言われる」は次の行
    expect(shareQuoteText({ ...q24, verification: '伝承' })).toBe(`${Q24_DISPLAY}\nと言われる`);
  });
});

describe('伝承の「と言われる」の置き方', () => {
  const q266 = allQuotes.find((q) => q.id === 266)!;
  const Q266_WITH_NOTE = '本ではなく、自然を学べ\nと言われる';

  it('第266回は「と言われる」を改行して次の行に置く（先頭の全角スペースなし）', () => {
    expect(q266.verification).toBe('伝承');
    expect(legendNoteSeparator(q266.text)).toBe('\n');
    expect(shareQuoteText(q266)).toBe(Q266_WITH_NOTE);
    expect(quoteDisplayTextWithNote(q266.text, q266.verification)).toBe(Q266_WITH_NOTE);
  });

  it('最後の行＋「　と言われる」が12文字以内なら同じ行に続ける', () => {
    // 6文字＋6文字＝12文字ちょうど
    expect(shareQuoteText({ ...q266, text: 'あいうえおか' })).toBe('あいうえおか　と言われる');
    // 7文字＋6文字＝13文字 → 改行
    expect(shareQuoteText({ ...q266, text: 'あいうえおかき' })).toBe('あいうえおかき\nと言われる');
    // 数えるのは最後の行だけ。行末の全角スペースは数えない
    expect(shareQuoteText({ ...q266, text: 'とても長い一行目の言葉です　\n短い行　' })).toBe(
      'とても長い一行目の言葉です\n短い行　と言われる',
    );
    expect(legendNoteSeparator('あいうえおか　　')).toBe('　');
  });

  it('伝承以外の言葉には何も付けない', () => {
    for (const verification of ['確認済み', '諸説あり'] as const) {
      expect(shareQuoteText({ ...q266, verification })).toBe('本ではなく、自然を学べ');
      expect(quoteDisplayTextWithNote(q266.text, verification)).toBe('本ではなく、自然を学べ');
    }
  });

  it('言葉カードでも同じ置き方で表示する', async () => {
    const person = findPerson(q266.person_id);
    await render(
      <>
        <QuoteCard quote={q266} person={person} />
        <QuoteCard quote={{ ...q266, id: 9999, text: '一日一歩' }} person={person} />
        <QuoteCard quote={{ ...q266, id: 9998, text: '一期一会', verification: '確認済み' }} person={person} />
      </>,
    );
    expect(screen.getByText(Q266_WITH_NOTE, exact)).toBeTruthy();
    expect(screen.getByText('一日一歩　と言われる', exact)).toBeTruthy();
    expect(screen.getByText('一期一会', exact)).toBeTruthy();
    expect(screen.queryByText(/一期一会.*と言われる/)).toBeNull();
  });
});

describe('画像カードの文字サイズ', () => {
  const width = SHARE_CARD_SIZE - SHARE_CARD_PADDING * 2;

  it('改行で増えた行数も数える', () => {
    expect(fitShareFontSize('あ\nい\nう\nえ\nお')).toBeLessThan(fitShareFontSize('あいうえお'));
  });

  it('第12回・第24回は、どの行も途中で折り返さない大きさ', () => {
    for (const [q, longest] of [
      [q12, 13], // 偶然は準備のできた心にしか
      [q24, 13], // 成らぬは人の為さぬなりけり
    ] as const) {
      const size = fitShareFontSize(shareQuoteText(q));
      expect(size).toBeGreaterThanOrEqual(SHARE_FONT_NO_WRAP_MIN);
      expect(longest * size).toBeLessThanOrEqual(width);
    }
  });

  it('1行に収めると小さくなりすぎる長い行がある時は、折り返しを許す', () => {
    const size = fitShareFontSize('短い行\n'.concat('あ'.repeat(18)));
    expect(size).toBeGreaterThan(SHARE_FONT_NO_WRAP_MIN);
  });

  it('改行のない言葉の大きさは変わらない', () => {
    expect(fitShareFontSize('一日一歩')).toBe(SHARE_FONT_MAX);
  });
});
