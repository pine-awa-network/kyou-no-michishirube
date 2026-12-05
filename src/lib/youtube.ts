import { Linking } from 'react-native';

/**
 * YouTube の検索結果ページの URL。API は使わず、ブラウザ／YouTube アプリで開く。
 */
export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

/** 検索結果を開く。YouTube アプリがあれば Android がアプリに振り分ける */
export async function openYoutubeSearch(query: string): Promise<void> {
  try {
    await Linking.openURL(youtubeSearchUrl(query));
  } catch (e) {
    // ブラウザが一つもない等で開けない場合。今回は表示せずログのみ
    console.warn('YouTube を開けませんでした', e);
  }
}
