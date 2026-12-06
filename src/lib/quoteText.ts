/**
 * 言葉（quotes.json の text）の改行の扱い。
 * text には改行（\n）を入れて、言葉カードと共有の画像カードでの改行位置を指定できる。
 * それ以外（一覧などのカード・検索・通知・コピー）では1行の文として扱う。
 */

/** 改行を取り除いた1行の文（一覧・お気に入りのカード、検索、通知の本文） */
export function quoteOneLine(text: string): string {
  return text.replace(/\n/g, '');
}

/** 改行を全角スペースに置き換えた1行の文（コピー・文字での共有） */
export function quoteSpaced(text: string): string {
  return text.replace(/\n/g, '　');
}

/** 改行で区切った行（言葉カード・画像カードの行） */
export function quoteLines(text: string): string[] {
  return text.split('\n');
}
