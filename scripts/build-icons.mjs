/**
 * アプリアイコン一式を assets/icon-source/icon.svg から作り直す（npm run build-icons）。
 *
 * 1. icon.svg の <text>（「道」）を、同梱の Noto Serif JP 700 で輪郭（path）に変換 → icon-outlined.svg
 *    フォントの入っていない環境でも同じ形になるよう、画像はすべて輪郭化した SVG から書き出す
 * 2. 輪郭化した SVG から、背景なし・白一色などの派生 SVG を作り、@resvg/resvg-js で PNG にする（ブラウザは使わない）
 * 3. アダプティブアイコンの円マスク（中心から半径 36dp）と、Android 12 以降のスプラッシュの円（直径 192dp）に
 *    収まっているかを数値で確かめる。はみ出していれば終了コード 1
 * 4. 確認用の assets/icon-source/preview.html を作る（画像は data URI で埋め込むので、単体で開ける）
 *
 * 座標は Android のアダプティブアイコンと同じ 108×108（1 単位 = 1dp）。
 * 開発用のスクリプト。opentype.js / @resvg/resvg-js は devDependencies で、アプリには含まれない。
 */
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = path.join(root, 'assets/icon-source');
const IMAGE_DIR = path.join(root, 'assets/images');
const FONT_PATH = path.join(
  root,
  'node_modules/@expo-google-fonts/noto-serif-jp/700Bold/NotoSerifJP_700Bold.ttf',
);

const CANVAS = 108; // アダプティブアイコンの枠（dp）
const CENTER = CANVAS / 2;
const ADAPTIVE_VISIBLE_RADIUS = 36; // 丸型マスクで見える範囲（中心から 36dp）
const SPLASH_CANVAS = 288; // Android 12+ のスプラッシュのアイコン枠（背景なしのアイコン）
const SPLASH_VISIBLE_RADIUS = 96; // その中で見える円（直径 192dp）
const NOTIFICATION_LIVE_RATIO = 20 / 24; // 通知アイコン 24dp のうち、絵を置く範囲（周囲 2dp の余白）

// ---------- SVG の読み取り ----------

function parseAttrs(s) {
  const attrs = {};
  for (const m of s.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[m[1]] = m[2];
  return attrs;
}

function parsePoints(points) {
  return points
    .trim()
    .split(/\s+/)
    .map((p) => p.split(',').map(Number));
}

const sourceSvg = fs.readFileSync(path.join(SOURCE_DIR, 'icon.svg'), 'utf8');

const textMatch = sourceSvg.match(/<text\b([^>]*)>([^<]*)<\/text>/);
if (!textMatch) throw new Error('icon.svg に <text> が見つかりません');
const textAttrs = parseAttrs(textMatch[1]);
const text = textMatch[2].trim();

const bgMatch = sourceSvg.match(/<rect\b[^>]*width="108"[^>]*height="108"[^>]*\/>\s*/);
if (!bgMatch) throw new Error('icon.svg に背景の <rect width="108" height="108"> が見つかりません');

const polygons = [...sourceSvg.matchAll(/<polygon\b([^>]*)\/>/g)].map((m) => {
  const attrs = parseAttrs(m[1]);
  return { attrs, points: parsePoints(attrs.points) };
});
if (polygons.length === 0) throw new Error('icon.svg に星（<polygon>）が見つかりません');

const glowMatch = sourceSvg.match(/<circle\b([^>]*)\/>/);
const glow = glowMatch ? parseAttrs(glowMatch[1]) : null;

// ---------- 1. 「道」を輪郭化 ----------

const font = opentype.parse(fs.readFileSync(FONT_PATH).buffer);
const weight = font.tables.os2?.usWeightClass;
const family = font.names.fontFamily?.en ?? font.names.preferredFamily?.en;
if (weight !== 700) throw new Error(`フォントの太さが 700 ではありません（${weight}）: ${FONT_PATH}`);
for (const ch of text) {
  if (font.charToGlyph(ch).index === 0) throw new Error(`フォントに「${ch}」の字形がありません`);
}

const fontSize = Number(textAttrs['font-size']);
const advance = font.getAdvanceWidth(text, fontSize);
const anchor = textAttrs['text-anchor'] ?? 'start';
const x0 =
  Number(textAttrs.x) - (anchor === 'middle' ? advance / 2 : anchor === 'end' ? advance : 0);
const baseline = Number(textAttrs.y);
const glyphPath = font.getPath(text, x0, baseline, fontSize);
const glyphD = glyphPath.toPathData(3);
const textFill = textAttrs.fill ?? '#000';

const outlinedSvg = sourceSvg.replace(
  textMatch[0],
  `<!-- 「${text}」: ${family} ${weight} を輪郭化（scripts/build-icons.mjs が生成） -->\n` +
    `<path d="${glyphD}" fill="${textFill}"/>`,
);
fs.writeFileSync(path.join(SOURCE_DIR, 'icon-outlined.svg'), outlinedSvg);

// ---------- 2. 派生 SVG ----------

// 前景: 背景の四角だけ取り除く（光のにじみ・道・星）
const foregroundSvg = outlinedSvg.replace(bgMatch[0], '');

// 白一色（Android 13+ のテーマアイコン・通知）: 「道」と星。光のにじみは入れない。
// 縁取りのある星（大きい星）は、縁取りの範囲を「道」から抜いて、星と字の間のすき間にする。
function monochromeSvg(viewBox) {
  const outlined = polygons.filter((p) => p.attrs.stroke);
  const gapShapes = outlined
    .map(
      (p) =>
        `<polygon points="${p.attrs.points}" fill="#000" stroke="#000" stroke-width="${p.attrs['stroke-width']}" stroke-linejoin="${p.attrs['stroke-linejoin'] ?? 'miter'}"/>`,
    )
    .join('');
  const stars = polygons.map((p) => `<polygon points="${p.attrs.points}" fill="#FFFFFF"/>`).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">
<defs><mask id="gap" maskUnits="userSpaceOnUse" x="0" y="0" width="${CANVAS}" height="${CANVAS}"><rect width="${CANVAS}" height="${CANVAS}" fill="#FFFFFF"/>${gapShapes}</mask></defs>
<path d="${glyphD}" fill="#FFFFFF" mask="url(#gap)"/>
${stars}
</svg>
`;
}

const monoSvg = monochromeSvg(`0 0 ${CANVAS} ${CANVAS}`);
fs.writeFileSync(path.join(SOURCE_DIR, 'icon-monochrome.svg'), monoSvg);

// ---------- 3. 形の範囲（マスクに収まるか） ----------

/** 字の輪郭を折れ線に分割した点（曲線は 24 分割） */
function glyphOutlinePoints() {
  const pts = [];
  let cur = [0, 0];
  const N = 24;
  for (const c of glyphPath.commands) {
    if (c.type === 'M' || c.type === 'L') {
      cur = [c.x, c.y];
      pts.push(cur);
    } else if (c.type === 'Q') {
      for (let i = 1; i <= N; i++) {
        const t = i / N;
        const u = 1 - t;
        pts.push([
          u * u * cur[0] + 2 * u * t * c.x1 + t * t * c.x,
          u * u * cur[1] + 2 * u * t * c.y1 + t * t * c.y,
        ]);
      }
      cur = [c.x, c.y];
    } else if (c.type === 'C') {
      for (let i = 1; i <= N; i++) {
        const t = i / N;
        const u = 1 - t;
        pts.push([
          u ** 3 * cur[0] + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x,
          u ** 3 * cur[1] + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y,
        ]);
      }
      cur = [c.x, c.y];
    }
  }
  return pts;
}

const dist = ([x, y]) => Math.hypot(x - CENTER, y - CENTER);
const farthest = (pts) => pts.reduce((a, p) => (dist(p) > dist(a) ? p : a));

const glyphPts = glyphOutlinePoints();
const parts = [
  { name: `「${text}」`, pts: glyphPts },
  ...polygons.map((p, i) => ({
    name: p.attrs.stroke ? '大きい星' : `小さい星${i}`,
    pts: p.points,
  })),
];
const checks = parts.map(({ name, pts }) => {
  const p = farthest(pts);
  return { name, radius: dist(p), at: p };
});
const contentRadius = Math.max(...checks.map((c) => c.radius));
const glowRadius = glow
  ? Math.hypot(Number(glow.cx) - CENTER, Number(glow.cy) - CENTER) + Number(glow.r)
  : 0;

// 白一色の形の外接矩形（通知アイコンの切り抜きに使う）
const allPts = parts.flatMap((p) => p.pts);
const minX = Math.min(...allPts.map((p) => p[0]));
const maxX = Math.max(...allPts.map((p) => p[0]));
const minY = Math.min(...allPts.map((p) => p[1]));
const maxY = Math.max(...allPts.map((p) => p[1]));
const side = Math.max(maxX - minX, maxY - minY) / NOTIFICATION_LIVE_RATIO;
const cx = (minX + maxX) / 2;
const cy = (minY + maxY) / 2;
const notifViewBox = [cx - side / 2, cy - side / 2, side, side].map((v) => v.toFixed(2)).join(' ');
const notifSvg = monochromeSvg(notifViewBox);

// スプラッシュの大きさ（app.json の expo-splash-screen の imageWidth）
const appJson = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
const splashPlugin = appJson.expo.plugins.find(
  (p) => Array.isArray(p) && p[0] === 'expo-splash-screen',
);
const splashOpts = splashPlugin?.[1] ?? {};
const splashWidth = splashOpts.imageWidth ?? 100;
const splashScale = splashWidth / CANVAS; // splash-icon.png は 108 の枠のまま
const splashContentRadius = contentRadius * splashScale;
const splashGlowRadius = glowRadius * splashScale;

// ---------- 4. PNG に書き出す ----------

fs.mkdirSync(IMAGE_DIR, { recursive: true });

function render(svg, size) {
  const img = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
    font: { loadSystemFonts: false }, // 文字は輪郭化済み。フォントには頼らない
  }).render();
  return { png: img.asPng(), pixels: img.pixels, width: img.width, height: img.height };
}

/**
 * 白一色になっているか（透明でない部分に白以外の色がないか）。
 * resvg の pixels はアルファ乗算済み（半透明の白は R=G=B=A）なので、RGB が A と等しいかで判定する。
 */
function nonWhitePixels({ pixels }) {
  let n = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a > 0 && [0, 1, 2].some((k) => Math.abs(pixels[i + k] - a) > 1)) n++;
  }
  return n;
}

const outputs = [
  { file: 'icon.png', svg: outlinedSvg, size: 1024, note: 'デザインそのまま' },
  { file: 'adaptive-foreground.png', svg: foregroundSvg, size: 1024, note: '前景（透明背景）' },
  { file: 'adaptive-monochrome.png', svg: monoSvg, size: 1024, note: 'テーマアイコン（白一色）', white: true },
  { file: 'notification-icon.png', svg: notifSvg, size: 96, note: '通知（白一色・形に合わせて切り抜き）', white: true },
  { file: 'splash-icon.png', svg: foregroundSvg, size: 1024, note: 'スプラッシュ（前景と同じ）' },
  { file: 'store-icon-512.png', svg: outlinedSvg, size: 512, note: 'Google Play 掲載用' },
  { file: 'favicon.png', svg: outlinedSvg, size: 48, note: 'Web の favicon' },
];

const rendered = {};
for (const o of outputs) {
  const r = render(o.svg, o.size);
  if (o.white) {
    const n = nonWhitePixels(r);
    if (n > 0) throw new Error(`${o.file} に白以外のピクセルが ${n} 個あります`);
  }
  fs.writeFileSync(path.join(IMAGE_DIR, o.file), r.png);
  rendered[o.file] = r;
  console.log(
    `  ${o.file.padEnd(26)} ${`${r.width}×${r.height}`.padEnd(10)} ${(r.png.length / 1024).toFixed(1).padStart(6)} KB  ${o.note}`,
  );
}

// ---------- 5. 確認用 HTML ----------

const dataUri = (file) => `data:image/png;base64,${rendered[file].png.toString('base64')}`;
const fmt = (n) => n.toFixed(1);

const checkRows = checks
  .map(
    (c) =>
      `<tr><td>${c.name}</td><td>${fmt(c.radius)}</td><td>${fmt(ADAPTIVE_VISIBLE_RADIUS - c.radius)}</td><td>(${fmt(c.at[0])}, ${fmt(c.at[1])})</td></tr>`,
  )
  .join('');

const BG = '#1E3350';
const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<title>アイコンの確認（今日の道しるべ）</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 24px; color: #222; background: #F3F5F7; }
  h1 { font-size: 20px; } h2 { font-size: 16px; margin-top: 32px; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
  .row { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-end; }
  figure { margin: 0; text-align: center; font-size: 12px; }
  figcaption { margin-top: 6px; color: #555; }
  .checker { background: repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 16px 16px; }
  .dark { background: #333; }
  .adaptive { position: relative; overflow: hidden; background: ${BG}; }
  .adaptive img { position: absolute; width: 150%; height: 150%; left: -25%; top: -25%; }
  .circle { border-radius: 50%; } .rounded { border-radius: 22%; } .square { border-radius: 0; }
  .themed { position: relative; overflow: hidden; border-radius: 50%; }
  .themed div { position: absolute; width: 150%; height: 150%; left: -25%; top: -25%;
    -webkit-mask: url(${dataUri('adaptive-monochrome.png')}) center / contain no-repeat;
            mask: url(${dataUri('adaptive-monochrome.png')}) center / contain no-repeat; }
  .guide { position: relative; width: 324px; height: 324px; }
  .guide img { width: 100%; height: 100%; display: block; }
  .guide svg { position: absolute; inset: 0; }
  .statusbar { background: #111; color: #fff; width: 360px; height: 24px; display: flex; align-items: center;
    padding: 0 8px; gap: 6px; font-size: 12px; box-sizing: border-box; }
  .card { background: #fff; width: 360px; border-radius: 12px; padding: 12px 14px; box-sizing: border-box;
    box-shadow: 0 1px 3px rgba(0,0,0,.2); font-size: 13px; text-align: left; }
  .card .head { display: flex; align-items: center; gap: 6px; color: ${BG}; font-size: 12px; }
  .tint { display: inline-block; -webkit-mask: url(${dataUri('notification-icon.png')}) center / contain no-repeat;
            mask: url(${dataUri('notification-icon.png')}) center / contain no-repeat; }
  .phone { position: relative; width: 360px; height: 760px; background: ${BG}; border-radius: 24px; overflow: hidden; }
  .phone .canvas { position: absolute; left: 50%; top: 50%; width: ${SPLASH_CANVAS}px; height: ${SPLASH_CANVAS}px;
    transform: translate(-50%, -50%); }
  .phone img { position: absolute; left: 50%; top: 50%; width: ${splashWidth}px; transform: translate(-50%, -50%); }
  .phone .mask { position: absolute; left: 50%; top: 50%; width: ${SPLASH_VISIBLE_RADIUS * 2}px; height: ${SPLASH_VISIBLE_RADIUS * 2}px;
    transform: translate(-50%, -50%); border-radius: 50%; border: 1px dashed rgba(255,255,255,.5); box-sizing: border-box; }
  table { border-collapse: collapse; font-size: 13px; } td, th { border: 1px solid #ccc; padding: 4px 8px; text-align: right; }
  td:first-child, th:first-child { text-align: left; }
  .note { font-size: 13px; color: #444; }
</style>
</head>
<body>
<h1>アイコンの確認（今日の道しるべ）</h1>
<p class="note">scripts/build-icons.mjs が生成（npm run build-icons）。元データ: assets/icon-source/icon.svg → icon-outlined.svg（「道」は ${family} ${weight} で輪郭化）</p>

<h2>1. 書き出した画像（assets/images/）</h2>
<div class="row">
${outputs
  .map((o) => {
    const r = rendered[o.file];
    const show = Math.min(r.width, 160);
    const cls = o.white ? 'dark' : 'checker';
    return `<figure><img class="${cls}" src="${dataUri(o.file)}" width="${show}" height="${show}"><figcaption>${o.file}<br>${r.width}×${r.height}<br>${o.note}</figcaption></figure>`;
  })
  .join('\n')}
</div>

<h2>2. ランチャーでの見え方（背景 ${BG} ＋ 前景。108dp の枠の中央 72dp が見える）</h2>
${[128, 64, 40]
  .map(
    (s) => `<div class="row" style="margin-bottom:16px">
${['circle', 'rounded', 'square']
  .map(
    (shape) =>
      `<figure><div class="adaptive ${shape}" style="width:${s}px;height:${s}px"><img src="${dataUri('adaptive-foreground.png')}"></div><figcaption>${{ circle: '丸型', rounded: '角丸型', square: '四角' }[shape]} ${s}px</figcaption></figure>`,
  )
  .join('\n')}
</div>`,
  )
  .join('\n')}

<h2>3. 丸型マスクの範囲（108dp の枠全体。破線 = 見える範囲 半径 36dp、点線 = 安全域 半径 33dp）</h2>
<div class="row">
<figure><div class="guide"><img src="${dataUri('icon.png')}">
<svg viewBox="0 0 108 108"><circle cx="54" cy="54" r="36" fill="none" stroke="#fff" stroke-width="0.4" stroke-dasharray="2 1.5"/>
<circle cx="54" cy="54" r="33" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="0.3" stroke-dasharray="0.5 1"/>
<rect x="18" y="18" width="72" height="72" fill="none" stroke="#f66" stroke-opacity="0.6" stroke-width="0.3"/></svg></div>
<figcaption>赤い四角 = 四角マスクで見える範囲（72dp）</figcaption></figure>
<figure><div class="guide dark"><img src="${dataUri('adaptive-monochrome.png')}">
<svg viewBox="0 0 108 108"><circle cx="54" cy="54" r="36" fill="none" stroke="#fff" stroke-width="0.4" stroke-dasharray="2 1.5"/></svg></div>
<figcaption>白一色（monochrome）</figcaption></figure>
<div>
<table>
<tr><th>部分</th><th>中心からの最大距離 (dp)</th><th>36dp までの余裕</th><th>いちばん遠い点</th></tr>
${checkRows}
<tr><td>光のにじみ（円の外周。外へ向かって透明になる）</td><td>${fmt(glowRadius)}</td><td>${fmt(ADAPTIVE_VISIBLE_RADIUS - glowRadius)}</td><td>—</td></tr>
</table>
<p class="note">字と星はすべて半径 36dp の円の内側（${contentRadius <= ADAPTIVE_VISIBLE_RADIUS ? 'OK' : 'はみ出しあり'}）。</p>
</div>
</div>

<h2>4. テーマアイコン（Android 13 以降。色は端末の壁紙から決まる。ここでは例）</h2>
<div class="row">
<figure><div class="themed" style="width:96px;height:96px;background:#D8E2FF"><div style="background:#1A2E4C"></div></div><figcaption>ライト 96px</figcaption></figure>
<figure><div class="themed" style="width:96px;height:96px;background:#22324A"><div style="background:#D8E2FF"></div></div><figcaption>ダーク 96px</figcaption></figure>
<figure><div class="themed" style="width:48px;height:48px;background:#D8E2FF"><div style="background:#1A2E4C"></div></div><figcaption>ライト 48px</figcaption></figure>
</div>

<h2>5. 通知アイコン（notification-icon.png。Android が白一色の形だけを使い、色を付ける）</h2>
<div class="row">
<figure><div class="statusbar"><span class="tint" style="width:16px;height:16px;background:#fff"></span><span>12:00</span></div><figcaption>ステータスバー（16px）</figcaption></figure>
<figure><div class="card"><div class="head"><span class="tint" style="width:16px;height:16px;background:${BG}"></span>今日の道しるべ ・ 今</div>
<div style="margin-top:6px;font-weight:600">今日の道しるべ</div><div style="color:#555">通知の本文</div></div><figcaption>通知（color ${BG}）</figcaption></figure>
<figure><img class="dark" src="${dataUri('notification-icon.png')}" width="96" height="96"><figcaption>96×96 原寸</figcaption></figure>
</div>

<h2>6. スプラッシュ画面（背景 ${BG}、imageWidth ${splashWidth}dp。1px = 1dp）</h2>
<div class="row">
<figure><div class="phone"><img src="${dataUri('splash-icon.png')}"><div class="mask"></div></div>
<figcaption>破線 = Android 12 以降でアイコンが見える円（直径 192dp）</figcaption></figure>
<p class="note" style="max-width:420px">splash-icon.png（108 の枠）を ${splashWidth}dp で表示。<br>
字と星の最大半径 ${fmt(splashContentRadius)}dp、光のにじみの外周 ${fmt(splashGlowRadius)}dp（見える円の半径 ${SPLASH_VISIBLE_RADIUS}dp）。<br>
「${text}」の字の高さはおよそ ${fmt((Math.max(...glyphPts.map((p) => p[1])) - Math.min(...glyphPts.map((p) => p[1]))) * splashScale)}dp。</p>
</div>
</body>
</html>
`;
fs.writeFileSync(path.join(SOURCE_DIR, 'preview.html'), html);

// ---------- 6. 結果 ----------

console.log('\n丸型マスク（中心から半径 36dp）');
for (const c of checks) {
  console.log(`  ${c.name.padEnd(6)} 最大 ${fmt(c.radius)}dp（余裕 ${fmt(ADAPTIVE_VISIBLE_RADIUS - c.radius)}dp）`);
}
console.log(`  光のにじみ 外周 ${fmt(glowRadius)}dp（外へ向かって透明になる）`);
console.log(
  `スプラッシュ（imageWidth ${splashWidth}dp）: 字と星 半径 ${fmt(splashContentRadius)}dp、光 ${fmt(splashGlowRadius)}dp / 見える円 ${SPLASH_VISIBLE_RADIUS}dp`,
);
console.log(`通知アイコンの切り抜き viewBox: ${notifViewBox}`);
console.log(`確認用: ${path.relative(root, path.join(SOURCE_DIR, 'preview.html'))}`);

let failed = false;
if (contentRadius > ADAPTIVE_VISIBLE_RADIUS) {
  console.error(`字または星が丸型マスクからはみ出しています（${fmt(contentRadius)}dp > 36dp）`);
  failed = true;
}
if (splashGlowRadius > SPLASH_VISIBLE_RADIUS) {
  console.error(`スプラッシュの画像が見える円からはみ出しています（imageWidth を小さくする）`);
  failed = true;
}
if (failed) process.exit(1);
