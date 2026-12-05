# 今日の道しるべ

偉人・経営者・科学者・政治家・スポーツ選手・芸術家の言葉を毎日1つ届ける Android アプリ（Expo SDK 58 / expo-router / TypeScript）。
サーバー・DB は持たず、コンテンツはアプリ同梱の JSON（`assets/data/`）。

## コマンド

```bash
npm install
npm run android      # USB 接続の実機に開発用ビルドを入れて起動（scripts/run-android.ps1）
npm start            # Metro だけ起動（開発用ビルドがインストール済みで、ネイティブ側に変更がないとき）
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
| `src/lib/delivery.ts` | 配信ロジック（日本時間 0:00 切り替えの通し番号方式） |
| `src/lib/content.ts` | 同梱 JSON の読み込みと検証、配信対象の絞り込み |
| `src/lib/devDate.ts` | 開発ビルド専用の日付上書き |
| `src/theme.ts` | 色・フォント・角丸などのデザイン定数 |
| `src/types.ts` | Quote / Person の型 |
| `src/constants/admob.json` | AdMob の ID（アプリ ID・バナーの広告ユニット ID）。ここだけで管理する |
| `src/lib/ads.ts` / `src/components/AdBanner.tsx` | 広告 SDK の初期化とバナー |
| `src/lib/youtube.ts` | 動画 ID の取り出し・サムネイル・検索 URL |
| `scripts/` | 開発用ビルドのスクリプト（Windows）・動画のリンク切れチェック |
| `plugins/` | config plugin（Windows のローカルビルド用） |
| `assets/data/` | `quotes.json` / `persons.json` |

## 配信の仕組み

- `DELIVERY_START_DATE`（`src/lib/delivery.ts`、日本時間）を第1回とし、経過日数で今日の回を決める
- 端末のタイムゾーンに関係なく日本時間（UTC+9）で計算する
- 開始日より前は第1回。ストックを使い切ったら第1回に戻る
- 未来の回を取り出す関数は用意していない（`getTodayEntry` と、一覧用の `getDeliveredEntries` のみ）
- 配信対象の status：本番は「公開」のみ、開発中は「確認済み」も含む（「下書き」は常に除外）

## 開発中の日付切り替え

開発ビルド（`__DEV__`）では今日の画面の上部に黄色い「開発用」バーが出る。
「◀ 前日／翌日 ▶／今日」で日付をずらして各回の表示を確かめられる。保存はしないので再起動で元に戻る。
本番ビルドではバーも上書きも無効。

## 開発用ビルド（dev-client）

広告・動画プレーヤーなどネイティブのライブラリを使うため、**Expo Go では動かない**。開発用ビルド（expo-dev-client）を使う。
ビルドは手元の PC で行う（`npx expo run:android`）。`android/` は自動生成なので Git には入れない・手で編集しない。

### はじめに一度だけ

- JDK 17（Temurin 17。`C:\Program Files\Eclipse Adoptium\jdk-17*`）と Android SDK（`%LOCALAPPDATA%\Android\Sdk`）を入れる
- Android SDK に CMake 3.31.6 を入れる（`sdkmanager "cmake;3.31.6"`。Windows の長いパス対策。`plugins/with-windows-cmake.js`）
- システムの環境変数（`JAVA_HOME` など）は変えない。`scripts/android-env.ps1` がそのシェルの中だけで設定する
  （別の JDK・SDK を使うときは、読み込む前に `$KNN_JAVA_HOME` / `$KNN_ANDROID_HOME` を設定）

### 実機に入れて起動する

1. 端末の USB デバッグをオンにして USB でつなぐ（`adb devices` で `device` と出ること。`unauthorized` なら端末側で許可）
2. `npm run android`
   - ネイティブビルド → インストール → Gradle を停止（メモリ解放）→ Metro を起動して実機の開発用ビルドを開く
   - 終了は Ctrl+C
3. 2 回目以降、ネイティブ側（ライブラリ・`app.json`・`app.config.js`・`src/constants/admob.json` のアプリ ID）を変えていなければ `npm start` だけでよい
   （USB 接続なら `adb reverse tcp:8081 tcp:8081` をしてから、端末の開発用ビルドで `http://localhost:8081` を開く）

### EAS

- プロジェクト: `@pa-network/kyou-no-michishirube`（`app.json` の `extra.eas.projectId`）
- `eas.json` のプロファイル: `development`（開発用ビルドの APK）・`preview`（APK）・`production`（AAB、versionCode は EAS のリモート管理）
- EAS で開発用ビルドを作る場合: `npx eas-cli@latest build --profile development --platform android`

## 広告

- AdMob のバナーのみ（画面全体をふさぐ広告は使わない）。今日・一覧・気分から・お気に入り・詳細・過去の月・タグ別一覧の画面の下部（タブの上）に置く。設定・出典の説明の画面には出さない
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
