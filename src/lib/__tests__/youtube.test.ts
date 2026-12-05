import { youtubeSearchUrl } from '../youtube';

describe('youtubeSearchUrl', () => {
  it('検索ワードを URL エンコードする（空白・日本語）', () => {
    expect(youtubeSearchUrl('孔子 生涯')).toBe(
      'https://www.youtube.com/results?search_query=%E5%AD%94%E5%AD%90%20%E7%94%9F%E6%B6%AF',
    );
  });
});
