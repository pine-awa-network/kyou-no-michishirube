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
