import { allQuotes } from '../content';
import { splitParagraphs } from '../paragraphs';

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

describe('全240件の background と example', () => {
  it('段落を全部つなぐと元の文と同じで、どの段落も句点（または閉じかっこ）で終わる', () => {
    expect(allQuotes).toHaveLength(240);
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
