import type { Person, Quote } from '../types';

/**
 * 共有の画像カードの寸法と文字の自動縮小。
 * カードは 1 辺 SHARE_CARD_SIZE(dp) の正方形で描き、1080×1080 px に書き出す。
 */
export const SHARE_CARD_SIZE = 360;
export const SHARE_IMAGE_PX = 1080;
export const SHARE_CARD_PADDING = 36;
/** 言葉に使える高さ（アイコン・人物名・アプリ名・余白を除いた分） */
export const SHARE_TEXT_MAX_HEIGHT = 168;
export const SHARE_LINE_HEIGHT_RATIO = 1.55;
export const SHARE_FONT_MAX = 30;
export const SHARE_FONT_MIN = 13;

/** 画像に載せる本文（伝承は「と言われる」を添える） */
export function shareQuoteText(quote: Quote): string {
  return quote.verification === '伝承' ? `${quote.text}　と言われる` : quote.text;
}

/** 画像で共有できない時の文字列 */
export function shareFallbackText(quote: Quote, person: Person | undefined): string {
  const text = shareQuoteText(quote);
  return person ? `${text} ── ${person.name} #今日の道しるべ` : `${text} #今日の道しるべ`;
}

/** 1文字の幅の目安（全角=1、半角=0.55） */
function textWidthEm(text: string): number {
  let w = 0;
  for (const ch of text) w += /[\u0000-ÿ]/.test(ch) ? 0.55 : 1;
  return w;
}

/**
 * 言葉がはみ出さない最大の文字サイズ。
 * 行数 = ceil(文字幅×サイズ ÷ 幅)（余裕を見て1割増し）、高さ = 行数 × 行の高さ。
 */
export function fitShareFontSize(
  text: string,
  width: number = SHARE_CARD_SIZE - SHARE_CARD_PADDING * 2,
  maxHeight: number = SHARE_TEXT_MAX_HEIGHT,
): number {
  const em = textWidthEm(text) * 1.1;
  for (let size = SHARE_FONT_MAX; size > SHARE_FONT_MIN; size--) {
    const lines = Math.max(1, Math.ceil((em * size) / width));
    if (lines * size * SHARE_LINE_HEIGHT_RATIO <= maxHeight) return size;
  }
  return SHARE_FONT_MIN;
}
