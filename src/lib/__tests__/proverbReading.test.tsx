import { render, screen } from '@testing-library/react-native';

import quotesJson from '../../../assets/data/quotes.json';
import { QuoteCard } from '../../components/quote/QuoteCard';
import { QuoteDetail } from '../../components/quote/QuoteDetail';
import { ShareCard } from '../../components/quote/ShareCard';
import { colors } from '../../theme';
import { allQuotes, findPerson, parseQuotes } from '../content';

describe('ことわざの読み（proverb_reading）', () => {
  it('365本すべてに、空でない proverb_reading がある', () => {
    expect(quotesJson).toHaveLength(365);
    for (const q of quotesJson as Record<string, unknown>[]) {
      expect(typeof q.proverb_reading).toBe('string');
      expect((q.proverb_reading as string).trim()).not.toBe('');
    }
  });

  it('第1回の読み', () => {
    expect(allQuotes[0]!.proverb).toBe('過ちては改むるに憚ること勿れ');
    expect(allQuotes[0]!.proverb_reading).toBe('あやまちてはあらたむるにはばかることなかれ');
  });

  it('読み込みチェックで proverb_reading がない・空なら例外にする', () => {
    const { proverb_reading: _omit, ...missing } = allQuotes[0]!;
    expect(() => parseQuotes([missing])).toThrow('proverb_reading');
    expect(() => parseQuotes([{ ...allQuotes[0]!, proverb_reading: '' }])).toThrow('proverb_reading');
  });

  it('「関連することわざ」で、ことわざ・読み・意味の順に表示する', async () => {
    const q = allQuotes[0]!;
    await render(<QuoteDetail quote={q} person={findPerson(q.person_id)} deliveredIds={new Set([q.id])} />);
    const proverb = screen.getByText(q.proverb);
    const reading = screen.getByText(q.proverb_reading);
    const meaning = screen.getByText(q.proverb_meaning);
    const order = screen.toJSON();
    const texts = JSON.stringify(order);
    expect(proverb && reading && meaning).toBeTruthy();
    expect(texts.indexOf(q.proverb)).toBeLessThan(texts.indexOf(q.proverb_reading));
    expect(texts.indexOf(q.proverb_reading)).toBeLessThan(texts.indexOf(q.proverb_meaning));
    expect(reading).toHaveStyle({ fontSize: 12 });
  });
});

describe('言葉カードの「意味」', () => {
  it('句点ごとに改行して表示する', async () => {
    const q = allQuotes.find((x) => x.id === 1)!;
    await render(<QuoteCard quote={q} person={findPerson(q.person_id)} />);
    expect(
      screen.getByText('失敗は誰にでもある。\n本当にいけないのは、失敗に気づいても直さないこと。', {
        normalizer: (s) => s,
      }),
    ).toBeTruthy();
  });
});

describe('「道」のマーク', () => {
  const q = allQuotes[0]!;
  const person = findPerson(q.person_id);

  it('言葉カードにはマークがない', async () => {
    await render(<QuoteCard quote={q} person={person} />);
    expect(screen.getByText(person!.name)).toBeTruthy();
    expect(screen.queryByTestId('michi-mark', { includeHiddenElements: true })).toBeNull();
  });

  it('シェア画像には B のマークが大きさ44で表示される', async () => {
    await render(<ShareCard quote={q} person={person} />);
    const mark = screen.getByTestId('michi-mark');
    expect(mark).toHaveStyle({ width: 44, height: 44 });
    expect(mark.props.tintColor).toBe(colors.accent);
    expect(mark.props.source).toEqual(require('../../../assets/images/michi-mark-circle-B.png'));
  });
});
