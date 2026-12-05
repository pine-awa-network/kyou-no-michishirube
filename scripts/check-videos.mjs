/**
 * 関連動画のリンク切れチェック（手動で実行する。アプリには含めない）。
 *
 *   npm run check-videos
 *   npm run check-videos -- <別の quotes.json>   （確認用。省略時は assets/data/quotes.json）
 *
 * assets/data/quotes.json の video_url をすべて、YouTube の oEmbed で確かめる（API キーは使わない）。
 *   https://www.youtube.com/oembed?url=<video_url>&format=json
 * - 200: 見られる（埋め込みも可）
 * - 401 / 403: 埋め込みが許可されていない・非公開（アプリ内では再生できない）
 * - 400 / 404: 削除された・URL が正しくない
 * 見られない動画があれば id と URL を一覧で出し、終了コード 1 で終わる。
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const quotesFile = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(root, 'assets', 'data', 'quotes.json');

const REASONS = {
  400: 'URL が正しくない',
  401: '埋め込みが許可されていない／非公開',
  403: '埋め込みが許可されていない／非公開',
  404: '削除された／見つからない',
};

/** 1件を確かめる。見られれば null、見られなければ理由 */
async function check(url) {
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(endpoint, { signal: AbortSignal.timeout(15_000) });
      if (res.ok) {
        const json = await res.json();
        return { ok: true, title: json.title, channel: json.author_name };
      }
      // 混雑などの一時的なエラーは少し待ってやり直す
      if (res.status >= 500 && attempt < 3) {
        await new Promise((r) => setTimeout(r, 1000 * attempt));
        continue;
      }
      return { ok: false, reason: `HTTP ${res.status}${REASONS[res.status] ? `（${REASONS[res.status]}）` : ''}` };
    } catch (e) {
      if (attempt < 3) continue;
      return { ok: false, reason: `通信エラー（${e instanceof Error ? e.message : e}）` };
    }
  }
}

const quotes = JSON.parse(await readFile(quotesFile, 'utf8'));
const targets = quotes.filter((q) => typeof q.video_url === 'string' && q.video_url.trim() !== '');
console.log(`video_url のある言葉: ${targets.length}件（全${quotes.length}件）を確認します`);

const broken = [];
for (const q of targets) {
  const result = await check(q.video_url.trim());
  if (result.ok) {
    console.log(`  OK   id:${q.id}  ${result.title}（${result.channel}）`);
  } else {
    console.log(`  NG   id:${q.id}  ${result.reason}`);
    broken.push({ id: q.id, url: q.video_url, reason: result.reason });
  }
}

if (broken.length === 0) {
  console.log('\nすべての動画を見られます。');
} else {
  console.log(`\n見られない動画: ${broken.length}件`);
  console.table(broken);
  process.exitCode = 1;
}
