/**
 * app.json の設定に、AdMob のアプリ ID（src/constants/admob.json）を差し込む。
 * 広告オフ（adsEnabled: false）の間は、広告 SDK が自動で入れる広告 ID の権限を外す。
 * EAS の production ビルドでは、使わない SYSTEM_ALERT_WINDOW も外す（開発中のエラー表示などに使うので、ほかのビルドでは残す）。
 * それ以外の設定は app.json に書く（eas init などのツールが app.json を書き換えるため）。
 */
const admob = require('./src/constants/admob.json');

/** 広告 SDK のライブラリがマニフェストに入れる、広告 ID 関連の権限 */
const AD_PERMISSIONS = [
  'com.google.android.gms.permission.AD_ID',
  'android.permission.ACCESS_ADSERVICES_AD_ID',
  'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
  'android.permission.ACCESS_ADSERVICES_TOPICS',
];

/** 使わない権限を tools:node="remove" で外す（外すものがなければ元の設定のまま） */
function withBlockedPermissions(android) {
  const blocked = [
    ...(admob.adsEnabled ? [] : AD_PERMISSIONS),
    // Expo のひな形のマニフェストに入っている権限。EAS_BUILD_PROFILE は EAS のビルド時に設定される
    ...(process.env.EAS_BUILD_PROFILE === 'production'
      ? ['android.permission.SYSTEM_ALERT_WINDOW']
      : []),
  ];
  if (blocked.length === 0) return android;
  return {
    ...android,
    blockedPermissions: [...new Set([...(android?.blockedPermissions ?? []), ...blocked])],
  };
}

module.exports = ({ config }) => ({
  ...config,
  android: withBlockedPermissions(config.android),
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
