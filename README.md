# 今日の道しるべ

偉人・経営者・科学者・政治家・スポーツ選手・芸術家の言葉を毎日1つ届ける Android アプリ（Expo SDK 58 / expo-router / TypeScript）。
サーバー・DB は持たず、コンテンツはアプリ同梱の JSON（`assets/data/`）。

## コマンド

```bash
npm install
npx expo start --dev-client  # Metro だけ起動（実機に開発用ビルドがインストール済みのとき。ふだんはこれ）
npx eas-cli@latest build --profile development --platform android --no-wait  # 開発用ビルドを EAS（クラウド）で作る
npm run build-icons  # アイコン一式を assets/icon-source/icon.svg から書き出す
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint
npm test             # jest
npm run check        # typecheck + lint + test
npm run check-videos # 関連動画のリンク切れチェック（手動。アプリには含めない）
```

## 構成

| パス | 内容 |
| --- | --- |
| `src/app/` | 画面（expo-router）。`(tabs)/` に 今日・一覧・気分から・お気に入り、`settings.tsx` は今日の画面の歯車から開く |
| `src/components/` | 画面以外の部品（今日・詳細の画面の各区画は `quote/`） |
| `src/lib/delivery.ts` | 配信ロジック（日本時間 0:00 切り替え。内部は通し番号、表示は暦の年ごと） |
| `src/lib/content.ts` | 同梱 JSON の読み込みと検証、配信対象の絞り込み |
| `src/lib/devDate.ts` | 開発ビルド専用の日付上書き |
| `src/theme.ts` | 色・フォント・角丸などのデザイン定数 |
| `src/types.ts` | Quote / Person の型 |
| `src/constants/admob.json` | AdMob の ID（アプリ ID・バナーの広告ユニット ID）。ここだけで管理する |
| `src/lib/ads.ts` / `src/components/AdBanner.tsx` | 広告 SDK の初期化とバナー |
| `src/lib/youtube.ts` | 動画 ID の取り出し・サムネイル・検索 URL |
| `scripts/` | 開発用ビルドのスクリプト（Windows）・動画のリンク切れチェック |
| `plugins/` | config plugin（Windows のローカルビルド用） |
| `assets/data/` | `quotes.json` / `persons.json`（アプリに同梱するデータ） |
| `content-drafts/` | コンテンツの下書きの記録（`quotes_1-30.json` など）。アプリからは読み込まない（同梱されない） |

## 配信の仕組み

- 配信開始日は `DELIVERY_START_DATE`（`src/lib/delivery.ts`）= 2027-01-01。端末のタイムゾーンに関係なく日本時間（UTC+9）で計算する
- 回の番号は2種類ある
  - **通し番号**（内部の `episode`）：開始日からの経過日数+1。2027-01-01 → 1、2027-12-31 → 365、2028-01-01 → 366。`quotes.json` の並びの位置と同じで、詳細画面のルートに使う（お気に入りは言葉の `id` で保存する）
  - **年内の回**（画面の表示）：その年の何日目か。例：2027-02-14 → 「2027年 第45回」（`getYearEpisode` / `formatYearEpisode`）
- 開始日より前は「2027年 第1回」
- その日のデータがまだない時（次の年の言葉を入れる前など）は、データがある最後の年の「同じ年内の回」の言葉を出す
  - 例：データが2027年分だけの時、2028-01-01 は 2027年 第1回の言葉。表示は「2028年 第1回」、`episode` は実際に出す言葉の通し番号（1）
  - その年にその回がない時（うるう年の第366回など）は、その年の最後の言葉
  - 最後の年のデータが途中までの時、まだ入っていない回はその1つ前の年から出す
- 次の年の言葉は、`quotes.json` に続きの通し番号（2028年分は 366〜731 の366本）で足す
- お気に入りの「◯年 第◯回」は、その言葉の最初の配信日のもの
- 一覧は今月の回と、過去の月（年 → 月で選ぶ）。検索は全期間が対象
- 未来の回を取り出す関数は用意していない（`getTodayEntry` と、一覧用の `getDeliveredEntries` のみ）
- 配信対象の status：本番は「公開」のみ、開発中は「下書き」「確認済み」も含めてすべて
  - いまの365本はすべて「公開」

## 言葉のデータ（quotes.json）

- 必須：`text`（言葉）・`meaning`（意味）・`background`（言葉の背景）・`example`（たとえば）・`trivia`（うんちく）・`proverb` / `proverb_meaning`（関連することわざ）・`mood_tags`・`source`・`verification`・`status`・`video_query`
- 任意：`original_text`・`video_url` / `video_title` / `video_channel`・`review_note`（社内用メモ。画面には出さない）
- `text` には改行（JSON では `\n`）を入れて、言葉カードと共有の画像カードでの改行位置を指定できる（行の間に1つずつ。先頭・末尾・空行は不可）
  - 1行にまとめる所（一覧・お気に入りのカード、検索結果、通知の本文、コピー、文字での共有）では、改行を取り除くだけ（何も足さない）
  - つないだ所にスペースが要る場合は、データ側で改行の直前に全角スペースを書く。言葉カード・画像カードでは各行の末尾の全角スペースを取り除いて表示する（`src/lib/quoteText.ts`）
    - 例：`"為せば成る　\n為さねば成らぬ何事も　\n成らぬは人の為さぬなりけり"` → 1行では「為せば成る　為さねば成らぬ何事も　成らぬは…」
    - 例：`"観察の場において、\n偶然は準備のできた心にしか\n味方しない"` → 1行では「観察の場において、偶然は準備のできた心にしか味方しない」
  - 検索は各項目の改行・スペースを取り除いてから探す（改行・スペースをまたぐ語でも見つかる）
  - 画像カードでは、どの行も途中で折り返さない文字の大きさを優先する（20 未満になる長い行がある時だけ折り返す）
- 起動時に `src/lib/content.ts` が必須項目・列挙値・id の連番を確かめる。`mood_tags` がマスター（`src/constants/moodTags.ts`）にあること、`person_id` が persons にあることはテストで確かめる
- 今日・詳細の画面の並び：言葉カード（言葉・意味・人物）→ 保存／コピー／共有 → 言葉の背景 → たとえば → うんちく → 関連動画 → 関連することわざ → 人物紹介 → こんな時に
- 一覧の検索の対象：人物名・言葉・意味・背景・たとえば・うんちく

## 開発中の日付切り替え

開発ビルド（`__DEV__`）では今日の画面の上部に黄色い「開発用」バーが出る。
「◀ 前日／翌日 ▶／今日」で日付をずらして各回の表示を確かめられる。
「2027-01-01／2027-12-31／2028-01-01／2028-12-31」のボタンで、開始日・年末年始・うるう年の366日目にすぐ移動できる（`DEV_JUMP_DATES`）。
保存はしないので再起動で元に戻る。
本番ビルドではバーも上書きも無効。

## 開発用ビルド（dev-client）

広告・動画プレーヤーなどネイティブのライブラリを使うため、**Expo Go では動かない**。開発用ビルド（expo-dev-client）を使う。
**開発用ビルドは EAS Build（クラウド）で作る。** 手元の PC（メモリ 8GB）での Gradle ビルドはメモリ不足で落ちるため行わない。
`android/` は自動生成なので Git には入れない・手で編集しない（EAS は `.gitignore` に従ってアップロードせず、クラウドで生成する）。

### EAS で作って実機に入れる

1. `npx eas-cli@latest build --profile development --platform android --no-wait`（20〜25 分ほど。状態は `npx eas-cli@latest build:list --limit 1` か、表示される URL で確認）
2. できた APK をダウンロードし、USB でつないだ端末に `adb install -r <APK>`
   （端末のブラウザで EAS のビルドページを開いて入れてもよい）
   - `INSTALL_FAILED_UPDATE_INCOMPATIBLE` と出たら、端末のアプリが別の署名鍵（以前のローカルビルドなど）で入っている。
     アンインストールしてから入れ直す（端末内のお気に入り・設定は消える）
3. `adb reverse tcp:8081 tcp:8081` → `npx expo start --dev-client` → 端末の開発用ビルドで `http://localhost:8081` を開く

### 開発用ビルドを作り直す必要があるとき

JS・TypeScript・画面・`assets/data/` の JSON の変更は、Metro だけで反映される（作り直し不要）。次のときは作り直す。

- ネイティブのコードを含むライブラリを追加・削除・更新したとき（`npx expo install` で入れたもの。Expo SDK の更新を含む）
- `app.json` / `app.config.js` を変えたとき（アイコン・スプラッシュ・通知アイコン・パッケージ名・権限・plugins など）
- `plugins/` の config plugin を変えたとき
- `src/constants/admob.json` の `androidAppId`（AdMob のアプリ ID）を変えたとき
- アイコン・スプラッシュ・通知アイコンの画像（`assets/images/`）を変えたとき
- `package.json` の `expo.autolinking` など、ネイティブのビルド設定を変えたとき

迷ったら `npx expo-doctor` で確認し、ネイティブ側に関わる変更なら作り直す。

### ローカルビルド（参考。この PC では使わない）

- JDK 17（Temurin 17。`C:\Program Files\Eclipse Adoptium\jdk-17*`）と Android SDK（`%LOCALAPPDATA%\Android\Sdk`）を入れる
- Android SDK に CMake 3.31.6 を入れる（`sdkmanager "cmake;3.31.6"`。Windows の長いパス対策。`plugins/with-windows-cmake.js`）
- システムの環境変数（`JAVA_HOME` など）は変えない。`scripts/android-env.ps1` がそのシェルの中だけで設定する
  （別の JDK・SDK を使うときは、読み込む前に `$KNN_JAVA_HOME` / `$KNN_ANDROID_HOME` を設定）

- メモリに余裕のある PC でだけ: `npm run android`（`scripts/run-android.ps1`。ネイティブビルド → インストール → Gradle 停止 → Metro 起動）
- ローカルビルドはデバッグ用の署名鍵、EAS は EAS の署名鍵で署名するため、入れ替えるときはアンインストールが必要

### EAS

- プロジェクト: `@pa-network/kyou-no-michishirube`（`app.json` の `extra.eas.projectId`）
- production のビルドでは、使わない `SYSTEM_ALERT_WINDOW`（他のアプリの上に表示）の権限を `app.config.js` で外している（development / preview では残す）
- `eas.json` のプロファイル: `development`（開発用ビルドの APK）・`preview`（APK）・`production`（AAB、versionCode は EAS のリモート管理）
- Android の署名鍵（keystore）は EAS のサーバーで管理（初回ビルドで作成）

## アイコン

- 元データは `assets/icon-source/icon.svg`（108×108、Android のアダプティブアイコンと同じ座標）。編集したら `npm run build-icons`
- スクリプトは「道」を Noto Serif JP 700 で輪郭化し、`@resvg/resvg-js` で `assets/images/` に PNG を書き出す（ブラウザは使わない）。
  丸型マスク・スプラッシュの円からはみ出すと失敗する
- 見え方の確認は `assets/icon-source/preview.html`（単体で開ける）
- 画像を変えたら開発用ビルドの作り直しが必要

## 広告

- AdMob のバナーのみ（画面全体をふさぐ広告は使わない）。今日・一覧・気分から・お気に入り・詳細・過去の月・タグ別一覧の画面の下部（タブの上）に置く。設定・出典の説明の画面には出さない
- 広告を出すかどうかは `src/constants/admob.json` の `adsEnabled` で切り替える。最初の公開版は `false`（SDK を初期化せず、バナーも余白も出さない。開発ビルドも同じ）。AdMob の審査が通ったら `true` にし、本番の `androidAppId` と `androidBannerUnitId` を入れてビルドし直す。`false` の間は広告 ID の権限（`AD_ID` など）も `app.config.js` で外しているので、`true` にしたら Play Console の広告 ID の申告を「はい」に変える
- ID は `src/constants/admob.json` だけで管理する。いまは Google 公式のテスト用 ID
  - `androidAppId`: アプリ ID（`app.config.js` がビルド時にマニフェストへ書き込む。変えたらネイティブビルドが必要）
  - `androidBannerUnitId`: バナーの広告ユニット ID。`null` の間は `TestIds.BANNER`。開発ビルド（`__DEV__`）は設定にかかわらず常に `TestIds.BANNER`
- 広告の内容の上限は `T`（対象年齢 13 歳以上）。子ども向けの扱いにはしない
- 読み込めない時は枠ごと出さない
- 同意画面（UMP）は入れていない（配信は日本のみの予定）。EEA・英国・スイスなど同意が必要な地域に配信する場合や、米国の州のプライバシー法への対応が必要になった場合は、UMP の同意フォームを入れる

## 関連動画

- `quotes.json` の `video_url`（任意）・`video_title`（任意）・`video_channel`（任意）
- `video_url` は `https://www.youtube.com/watch?v=…` / `https://youtu.be/…` / `https://www.youtube.com/shorts/…` に対応
- サムネイル（`https://img.youtube.com/vi/{動画ID}/hqdefault.jpg`）を押すと、アプリ内で YouTube 公式の埋め込みプレーヤー（`react-native-youtube-iframe`）で再生する
- 動画 ID を取り出せない・サムネイルを読み込めない・再生できない時は、「YouTubeで関連動画を探す」ボタン（検索結果を YouTube で開く）に切り替わる
- 動画を追加・変更したら `npm run check-videos` で、見られない動画がないか確かめる（oEmbed を使う。API キー不要。見られない動画があれば id と URL を一覧で出し、終了コード 1）
