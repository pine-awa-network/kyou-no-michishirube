export const VERIFICATIONS = ['確認済み', '諸説あり', '伝承'] as const;
export type Verification = (typeof VERIFICATIONS)[number];

export const QUOTE_STATUSES = ['下書き', '確認済み', '公開'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const PERSON_CATEGORIES = [
  '経営者',
  '偉人・思想家',
  '科学者',
  '政治家',
  'スポーツ選手',
  '芸術家・著名人',
] as const;
export type PersonCategory = (typeof PERSON_CATEGORIES)[number];

/** assets/data/quotes.json の1件 */
export type Quote = {
  /** 通し番号（1始まり・重複なし）。配信順はこの番号順 */
  id: number;
  person_id: number;
  text: string;
  original_text?: string;
  /** 意味（言葉カードの中、言葉の直下に出す短い言い換え） */
  meaning: string;
  background: string;
  /** たとえば（身近な場面にあてはめた例） */
  example: string;
  trivia: string;
  proverb: string;
  /** ことわざの読み（平仮名。ことわざにカタカナがあればそのまま） */
  proverb_reading: string;
  proverb_meaning: string;
  mood_tags: string[];
  source: string;
  verification: Verification;
  status: QuoteStatus;
  /** YouTube 検索用のワード */
  video_query: string;
  /** 関連動画（YouTube）の URL。watch?v= / youtu.be/ / shorts/ の形式 */
  video_url?: string;
  /** 関連動画のタイトル（表示用） */
  video_title?: string;
  /** 関連動画のチャンネル名（表示用） */
  video_channel?: string;
  /** 社内用メモ（確認事項など）。画面には出さない */
  review_note?: string;
};

/** assets/data/persons.json の1件 */
export type Person = {
  id: number;
  name: string;
  years: string;
  title: string;
  profile: string;
  category: PersonCategory;
  /** 日本語版 Wikipedia のページ名。ページがない人は null（Google 検索を開く） */
  wiki_title: string | null;
};
