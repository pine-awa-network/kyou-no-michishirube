/**
 * 「言葉の背景」「たとえば」の本文を、句点（。）ごとの段落に分ける。
 * - 句点の直後で分ける。読点（、）や英語のピリオドでは分けない
 * - 「」『』（）の中の句点では分けない
 * - 「。」」のように句点の直後に閉じかっこが続く場合は、閉じかっこの後で分ける
 * - 句点で終わらない残り（空白だけの残りを含む）は、直前の段落につなげる
 * - 段落を全部つなぐと元の文と一字一句同じになる
 */

const OPENERS = new Set(['「', '『', '（']);
const CLOSERS = new Set(['」', '』', '）']);

export function splitParagraphs(text: string): string[] {
  const paragraphs: string[] = [];
  let depth = 0;
  let start = 0;
  let i = 0;
  while (i < text.length) {
    const ch = text[i]!;
    i += 1;
    if (OPENERS.has(ch)) {
      depth += 1;
    } else if (CLOSERS.has(ch)) {
      depth = Math.max(0, depth - 1);
    } else if (ch === '。') {
      // 句点の直後の閉じかっこは、句点と同じ段落に含める
      while (i < text.length && CLOSERS.has(text[i]!)) {
        depth = Math.max(0, depth - 1);
        i += 1;
      }
      if (depth === 0) {
        paragraphs.push(text.slice(start, i));
        start = i;
      }
    }
  }
  const rest = text.slice(start);
  if (rest !== '') {
    if (paragraphs.length > 0) {
      paragraphs[paragraphs.length - 1] += rest;
    } else {
      paragraphs.push(rest);
    }
  }
  return paragraphs;
}

/**
 * 「うんちく」の説明文を、句点（。）の直後で改行する（表示用。段落の間は空けない）。
 * - 「」『』（）の中の句点では改行しない。「「〜です。」と言いました。」は全体で1文として扱う
 *   （splitParagraphs は閉じかっこの後で分けるので、扱いが違う）
 * - 文末の句点の後には改行を入れない
 */
export function breakAfterPeriods(text: string): string {
  const source = text.trim();
  let result = '';
  let depth = 0;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i]!;
    result += ch;
    if (OPENERS.has(ch)) {
      depth += 1;
    } else if (CLOSERS.has(ch)) {
      depth = Math.max(0, depth - 1);
    } else if (ch === '。' && depth === 0) {
      const next = source[i + 1];
      if (next !== undefined && next !== '。' && !/\s/.test(next) && !CLOSERS.has(next)) {
        result += '\n';
      }
    }
  }
  return result;
}
