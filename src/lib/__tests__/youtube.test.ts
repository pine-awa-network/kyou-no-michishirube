import { parseYoutubeVideoId, youtubeSearchUrl, youtubeThumbnailUrl } from '../youtube';

describe('youtubeSearchUrl', () => {
  it('検索ワードを URL エンコードする（空白・日本語）', () => {
    expect(youtubeSearchUrl('孔子 生涯')).toBe(
      'https://www.youtube.com/results?search_query=%E5%AD%94%E5%AD%90%20%E7%94%9F%E6%B6%AF',
    );
  });
});

describe('parseYoutubeVideoId', () => {
  const ID = 'kLWnbXByJAI';

  it.each([
    ['watch?v=', `https://www.youtube.com/watch?v=${ID}`],
    ['watch?v=（www なし）', `https://youtube.com/watch?v=${ID}`],
    ['watch?v=（スマホ版）', `https://m.youtube.com/watch?v=${ID}`],
    ['watch?v=（http）', `http://www.youtube.com/watch?v=${ID}`],
    ['watch?v=（他のパラメータが前後にある）', `https://www.youtube.com/watch?feature=share&v=${ID}&t=42s`],
    ['watch?v=（# 付き）', `https://www.youtube.com/watch?v=${ID}#comments`],
    ['youtu.be/', `https://youtu.be/${ID}`],
    ['youtu.be/（?si= 付き）', `https://youtu.be/${ID}?si=abcdef`],
    ['shorts/', `https://www.youtube.com/shorts/${ID}`],
    ['shorts/（末尾の / と ?feature= 付き）', `https://youtube.com/shorts/${ID}/?feature=share`],
    ['前後の空白', `  https://www.youtube.com/watch?v=${ID}  `],
  ])('%s', (_, url) => {
    expect(parseYoutubeVideoId(url)).toBe(ID);
  });

  it('「-」「_」を含む ID', () => {
    expect(parseYoutubeVideoId('https://youtu.be/a-b_c-d_e-f')).toBe('a-b_c-d_e-f');
  });

  it.each([
    ['空', ''],
    ['undefined', undefined],
    ['null', null],
    ['URL でない', 'kLWnbXByJAI'],
    ['YouTube 以外のサイト', `https://example.com/watch?v=${ID}`],
    ['YouTube に似たドメイン', `https://notyoutube.com/watch?v=${ID}`],
    ['v= がない', 'https://www.youtube.com/watch?list=PL123'],
    ['v= が空', 'https://www.youtube.com/watch?v='],
    ['ID が短い', 'https://www.youtube.com/watch?v=abc'],
    ['ID が長い', `https://www.youtube.com/watch?v=${ID}X`],
    ['ID に使えない文字', 'https://www.youtube.com/watch?v=kLWnbXByJA!'],
    ['仮の値', 'https://www.youtube.com/watch?v=TODO'],
    ['チャンネルのページ', 'https://www.youtube.com/@channel'],
    ['再生リスト', 'https://www.youtube.com/playlist?list=PL123'],
    ['youtu.be の ID なし', 'https://youtu.be/'],
    ['shorts の ID なし', 'https://www.youtube.com/shorts/'],
    ['shorts の後ろに余計なパス', `https://www.youtube.com/shorts/${ID}/extra`],
    ['javascript:', 'javascript:alert(1)'],
  ])('取り出せない: %s', (_, url) => {
    expect(parseYoutubeVideoId(url)).toBeNull();
  });
});

describe('youtubeThumbnailUrl', () => {
  it('hqdefault の画像', () => {
    expect(youtubeThumbnailUrl('kLWnbXByJAI')).toBe(
      'https://img.youtube.com/vi/kLWnbXByJAI/hqdefault.jpg',
    );
  });
});
