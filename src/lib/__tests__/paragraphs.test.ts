import { allQuotes } from '../content';
import { breakAfterPeriods, splitParagraphs } from '../paragraphs';

describe('句点ごとの段落分け（splitParagraphs）', () => {
  it('普通の文が2文 → 2段落', () => {
    expect(splitParagraphs('今日は晴れ。明日は雨。')).toEqual(['今日は晴れ。', '明日は雨。']);
  });

  it('かっこの中の句点では分けない', () => {
    const text =
      '師はこう言った。「二本目があると思うと、一本目をおろそかにする。毎回この一本で決めると思え」という教え。';
    expect(splitParagraphs(text)).toEqual([
      '師はこう言った。',
      '「二本目があると思うと、一本目をおろそかにする。毎回この一本で決めると思え」という教え。',
    ]);
    expect(splitParagraphs('『上。下』の話。（注。補足）終わり。')).toEqual([
      '『上。下』の話。',
      '（注。補足）終わり。',
    ]);
  });

  it('「。」」で終わる文 → 閉じかっこの後で分ける', () => {
    expect(splitParagraphs('彼は言った。「やってみよう。」次の日、始めた。')).toEqual([
      '彼は言った。',
      '「やってみよう。」',
      '次の日、始めた。',
    ]);
    expect(splitParagraphs('『外「内。」』次。')).toEqual(['『外「内。」』', '次。']);
  });

  it('句点がない文 → 1段落のまま', () => {
    expect(splitParagraphs('句点のない文、読点だけ')).toEqual(['句点のない文、読点だけ']);
  });

  it('句点で終わらない残りや空の段落は作らない（直前の段落につなげる）', () => {
    expect(splitParagraphs('一文目。二文目')).toEqual(['一文目。二文目']);
    expect(splitParagraphs('一文目。二文目。 ')).toEqual(['一文目。', '二文目。 ']);
    expect(splitParagraphs('一文目。。')).toEqual(['一文目。', '。']);
  });

  it('英語の引用のピリオドでは分けない', () => {
    expect(splitParagraphs('原文は「Remember that Time is Money.」という一節。訳は有名。')).toEqual([
      '原文は「Remember that Time is Money.」という一節。',
      '訳は有名。',
    ]);
  });
});

describe('全365件の background と example', () => {
  it('段落を全部つなぐと元の文と同じで、どの段落も句点（または閉じかっこ）で終わる', () => {
    expect(allQuotes).toHaveLength(365);
    for (const q of allQuotes) {
      for (const text of [q.background, q.example]) {
        const ps = splitParagraphs(text);
        expect(ps.join('')).toBe(text);
        for (const p of ps) {
          expect(p).toMatch(/。[」』）]*$/);
        }
      }
    }
  });
});

describe('うんちくの句点での改行（breakAfterPeriods）', () => {
  it('普通の文は「。」ごとに改行する（空行は入れない）', () => {
    expect(breakAfterPeriods('一文目。二文目、続き。三文目。')).toBe('一文目。\n二文目、続き。\n三文目。');
  });

  it('かっこの中の「。」では改行しない', () => {
    expect(breakAfterPeriods('「〜です。」と言いました。次の文。')).toBe('「〜です。」と言いました。\n次の文。');
    expect(breakAfterPeriods('「上。下」の話。次。')).toBe('「上。下」の話。\n次。');
    expect(breakAfterPeriods('『外「内。」続き。』の話（注。補足。）です。次。')).toBe(
      '『外「内。」続き。』の話（注。補足。）です。\n次。',
    );
  });

  it('文末に余分な改行を付けない', () => {
    expect(breakAfterPeriods('一文だけ。')).toBe('一文だけ。');
    expect(breakAfterPeriods('一文目。「二文目。」')).toBe('一文目。\n「二文目。」');
    expect(breakAfterPeriods('一文目。二文目。\n')).toBe('一文目。\n二文目。');
    expect(breakAfterPeriods('句点なし')).toBe('句点なし');
    expect(breakAfterPeriods('')).toBe('');
  });

  it('365本すべての trivia で、空の行や閉じかっこで始まる行ができず、文は変わらない', () => {
    expect(allQuotes).toHaveLength(365);
    for (const q of allQuotes) {
      const result = breakAfterPeriods(q.trivia);
      expect(result.replace(/\n/g, '')).toBe(q.trivia);
      for (const line of result.split('\n')) {
        expect(line.trim()).not.toBe('');
        expect(line).not.toMatch(/^[」』）〉》】〕］｝”’)\]}]/);
      }
    }
  });

  it('365本すべての meaning（言葉カードの「意味」） で、空の行や閉じかっこで始まる行ができず、文は変わらない', () => {
    expect(allQuotes).toHaveLength(365);
    for (const q of allQuotes) {
      const result = breakAfterPeriods(q.meaning);
      expect(result.replace(/\n/g, '')).toBe(q.meaning);
      for (const line of result.split('\n')) {
        expect(line.trim()).not.toBe('');
        expect(line).not.toMatch(/^[」』）〉》】〕］｝”’)\]}]/);
      }
    }
  });
});
