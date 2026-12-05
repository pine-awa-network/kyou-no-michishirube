# 今日の道しるべ

偉人・経営者・科学者・政治家・スポーツ選手・芸術家の言葉を毎日1つ届ける Android アプリ（Expo SDK 58 / expo-router / TypeScript）。
サーバー・DB は持たず、コンテンツはアプリ同梱の JSON（`assets/data/`）。

## コマンド

```bash
npm install
npm start            # 開発サーバー（Expo Go で QR を読む）
npm run typecheck    # tsc --noEmit
npm test             # jest
npm run check        # typecheck + test
```

## 構成

| パス | 内容 |
| --- | --- |
| `src/app/` | 画面（expo-router）。`(tabs)/` に 今日・一覧・気分から・お気に入り、`settings.tsx` は今日の画面の歯車から開く |
| `src/components/` | 画面以外の部品（今日の画面の各区画は `today/`） |
| `src/lib/delivery.ts` | 配信ロジック（日本時間 0:00 切り替えの通し番号方式） |
| `src/lib/content.ts` | 同梱 JSON の読み込みと検証、配信対象の絞り込み |
| `src/lib/devDate.ts` | 開発ビルド専用の日付上書き |
| `src/theme.ts` | 色・フォント・角丸などのデザイン定数 |
| `src/types.ts` | Quote / Person の型 |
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

## 実機確認（Expo Go）

1. 端末に Play ストアから **Expo Go**（SDK 58 対応版）を入れる
2. PC と端末を同じ Wi-Fi につなぎ、`npm start`
3. Expo Go の「Scan QR code」でターミナルの QR を読む

同じ Wi-Fi が使えない場合は USB 接続で：

```bash
adb devices                 # 端末が device と表示されること
adb reverse tcp:8081 tcp:8081
npx expo start --localhost --android
```
