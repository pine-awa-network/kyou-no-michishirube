/**
 * デザイン定数。色・フォント・角丸・余白はここだけで定義し、画面側では直接値を書かない。
 */
export const colors = {
  /** 画面背景 */
  background: '#F3F5F7',
  /** カード */
  card: '#FFFFFF',
  /** 見出しカード（言葉）の背景 */
  quoteCard: '#F6EBD9',
  /** 文字 */
  text: '#16263A',
  /** 補助文字 */
  subText: '#5B6776',
  /** アクセント（琥珀） */
  accent: '#A8620F',
  /** 選択中ボタン */
  selected: '#1E3350',
  /** 枠線 */
  border: '#D5DBE2',
  /** アクセント・選択中の上に載せる文字 */
  onAccent: '#FFFFFF',
  /** 仮枠（サムネイル等）の灰色 */
  placeholder: '#E3E7EC',
} as const;

/**
 * フォントファミリー名。app/_layout.tsx の useFonts で読み込むキーと一致させること。
 * Android ではカスタムフォントに fontWeight を併用すると無視・崩れが起きるため、
 * 太さはファミリー名で切り替える（fontWeight は指定しない）。
 */
export const fonts = {
  /** 言葉・見出し（明朝） */
  serif: 'NotoSerifJP_400Regular',
  serifBold: 'NotoSerifJP_700Bold',
  /** 本文（ゴシック） */
  sans: 'NotoSansJP_400Regular',
  sansBold: 'NotoSansJP_700Bold',
} as const;

export const radius = {
  card: 18,
  button: 14,
  chip: 999,
  badge: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

/** タップ領域の最小の高さ */
export const MIN_TOUCH_HEIGHT = 44;
