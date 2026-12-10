import type { Person, Quote } from '../types';
import { LEGEND_NOTE, quoteDisplayTextWithNote, quoteLines, quoteOneLine } from './quoteText';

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
/** 改行入りの言葉で「どの行も折り返さない」大きさを優先する時の下限（これより小さくなるなら折り返しを許す） */
export const SHARE_FONT_NO_WRAP_MIN = 20;

/**
 * 画像に載せる本文。改行は残し、各行の末尾の全角スペースは取り除く。
 * 伝承は「と言われる」を添える（最後の行が長い時は改行して次の行に置く）
 */
export function shareQuoteText(quote: Quote): string {
  return quoteDisplayTextWithNote(quote.text, quote.verification);
}

/** 画像で共有できない時の文字列（言葉は改行を取り除いた1行。伝承は「　と言われる」を続ける） */
export function shareFallbackText(quote: Quote, person: Person | undefined): string {
  const oneLine = quoteOneLine(quote.text);
  const text = quote.verification === '伝承' ? `${oneLine}　${LEGEND_NOTE}` : oneLine;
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
 * 改行で区切った行ごとに、行数 = ceil(文字幅×サイズ ÷ 幅)（余裕を見て1割増し）を足し、
 * 高さ = 行数 × 行の高さ。
 * 改行入りの言葉は、指定の位置以外で折り返さないよう、まず「どの行も1行に収まる」大きさを探す
 * （SHARE_FONT_NO_WRAP_MIN 未満になる長い行がある時だけ、行の途中での折り返しを許す）。
 */
export function fitShareFontSize(
  text: string,
  width: number = SHARE_CARD_SIZE - SHARE_CARD_PADDING * 2,
  maxHeight: number = SHARE_TEXT_MAX_HEIGHT,
): number {
  const ems = quoteLines(text).map((line) => textWidthEm(line) * 1.1);
  if (ems.length > 1) {
    for (let size = SHARE_FONT_MAX; size >= SHARE_FONT_NO_WRAP_MIN; size--) {
      const noWrap = ems.every((em) => em * size <= width);
      if (noWrap && ems.length * size * SHARE_LINE_HEIGHT_RATIO <= maxHeight) return size;
    }
  }
  for (let size = SHARE_FONT_MAX; size > SHARE_FONT_MIN; size--) {
    const lines = ems.reduce((n, em) => n + Math.max(1, Math.ceil((em * size) / width)), 0);
    if (lines * size * SHARE_LINE_HEIGHT_RATIO <= maxHeight) return size;
  }
  return SHARE_FONT_MIN;
}
