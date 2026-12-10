/**
 * 言葉（quotes.json の text）の改行の扱い。
 * - text には改行（\n）を入れて、言葉カードと共有の画像カードでの改行位置を指定できる
 * - 1行にまとめる時（一覧・お気に入りのカード、検索、通知の本文、コピー、文字での共有）は改行を取り除くだけ。
 *   つないだ所にスペースが必要な場合は、データ側で改行の直前に全角スペースを書いておく
 *   （例：「為せば成る　\n為さねば成らぬ何事も」→「為せば成る　為さねば成らぬ何事も」）
 * - 言葉カード・画像カードでは、各行の末尾の全角スペースを取り除いて表示する
 */

/** 1行にまとめた文（改行を取り除くだけ。何も足さない） */
export function quoteOneLine(text: string): string {
  return text.replace(/\n/g, '');
}

/** 表示用の行（各行の末尾の全角スペースを取り除く） */
export function quoteLines(text: string): string[] {
  return text.split('\n').map((line) => line.replace(/　+$/, ''));
}

/** 言葉カード・画像カードに表示する文（改行は残し、各行の末尾の全角スペースを取り除く） */
export function quoteDisplayText(text: string): string {
  return quoteLines(text).join('\n');
}

/** 伝承の言葉に添える文 */
export const LEGEND_NOTE = 'と言われる';
/** 「　と言われる」を最後の行に続けてよい文字数の上限 */
export const LEGEND_NOTE_LINE_MAX = 12;

/**
 * 「と言われる」の前に置く区切り。
 * 最後の行（行末の全角スペースは数えない）＋「　と言われる」が LEGEND_NOTE_LINE_MAX 文字を超えるなら改行、
 * 収まるなら全角スペース（「と言われ／る」のように途中で折り返されるのを防ぐ）。
 */
export function legendNoteSeparator(text: string): '　' | '\n' {
  const lines = quoteLines(text);
  const lastLength = Array.from(lines[lines.length - 1] ?? '').length;
  return lastLength + 1 + LEGEND_NOTE.length > LEGEND_NOTE_LINE_MAX ? '\n' : '　';
}

/** 表示用の文に、伝承なら「と言われる」を添える（区切りは legendNoteSeparator） */
export function quoteDisplayTextWithNote(text: string, verification: string): string {
  const display = quoteDisplayText(text);
  return verification === '伝承' ? `${display}${legendNoteSeparator(text)}${LEGEND_NOTE}` : display;
}
