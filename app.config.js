/**
 * app.json の設定に、AdMob のアプリ ID（src/constants/admob.json）を差し込む。
 * それ以外の設定は app.json に書く（eas init などのツールが app.json を書き換えるため）。
 */
const admob = require('./src/constants/admob.json');

module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: admob.androidAppId,
        // iOS は配信予定がないが、プラグインの警告を出さないためテスト用 ID を入れておく
        iosAppId: admob.iosAppId,
      },
    ],
  ],
});
