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

/** YouTube の動画 ID は英数字・「-」「_」の11文字 */
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);

/**
 * 動画の URL から動画 ID を取り出す。対応する形式:
 * - https://www.youtube.com/watch?v={ID}（m. / music. / 他のパラメータ付きも可）
 * - https://youtu.be/{ID}
 * - https://www.youtube.com/shorts/{ID}
 * 取り出せない（YouTube 以外・ID の形が違う・URL として不正）ときは null。
 */
export function parseYoutubeVideoId(url: string | undefined | null): string | null {
  if (!url) return null;
  // URL は React Native では一部の機能が使えないため、正規表現で分解する
  const m = /^https?:\/\/([^/?#]+)(\/[^?#]*)?(\?[^#]*)?/i.exec(url.trim());
  if (!m) return null;
  const host = m[1]!.toLowerCase();
  const path = m[2] ?? '/';
  const query = m[3] ?? '';

  let id: string | undefined;
  if (host === 'youtu.be') {
    id = path.split('/')[1];
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (path === '/watch' || path === '/watch/') {
      id = /[?&]v=([^&]*)/.exec(query)?.[1];
    } else {
      id = /^\/shorts\/([^/]+)\/?$/.exec(path)?.[1];
    }
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

/** サムネイル画像（480x360。16:9 の枠に中央で切り抜いて表示する） */
export function youtubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}
