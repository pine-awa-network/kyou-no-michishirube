/**
 * Windows のローカルビルド専用: android/local.properties に cmake.dir を書き込み、
 * Android SDK の新しい CMake（同梱 ninja 1.12+ が長いパス対応）を全モジュールで使わせる。
 *
 * 背景: SDK 既定の CMake 3.22.1 に同梱の ninja 1.10.2 は 260 文字を超えるパスを扱えず、
 *       react-native-gesture-handler の codegen オブジェクト（約340文字）でビルドが失敗する。
 *       ninja 1.12+ は OS の LongPathsEnabled=1 と組み合わせて長いパスを扱える。
 *
 * - Windows 以外（EAS Build の Linux 等）では何もしない
 * - 事前に `sdkmanager "cmake;<version>"` で SDK に CMake を入れておくこと
 * - システム環境変数は変更しない。ANDROID_HOME は scripts/android-env.ps1 がプロセス内で設定する
 */
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const DEFAULT_CMAKE_VERSION = '3.31.6';

function toPropertiesPath(p) {
  // .properties では「:」と「\」をエスケープする
  return p.replace(/\\/g, '\\\\').replace(/:/g, '\\:');
}

module.exports = function withWindowsCmake(config, props = {}) {
  const version = props.version ?? DEFAULT_CMAKE_VERSION;

  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      if (process.platform !== 'win32') return cfg;

      const sdk =
        process.env.ANDROID_HOME ||
        process.env.ANDROID_SDK_ROOT ||
        path.join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk');
      const cmakeDir = path.join(sdk, 'cmake', version);

      if (!fs.existsSync(path.join(cmakeDir, 'bin', 'ninja.exe'))) {
        console.warn(
          `[with-windows-cmake] CMake ${version} が見つかりません: ${cmakeDir}\n` +
            `  sdkmanager "cmake;${version}" でインストールしてください。既定の CMake を使います。`,
        );
        return cfg;
      }

      const file = path.join(cfg.modRequest.platformProjectRoot, 'local.properties');
      const lines = fs.existsSync(file)
        ? fs
            .readFileSync(file, 'utf8')
            .split(/\r?\n/)
            .filter((l) => l && !l.startsWith('cmake.dir='))
        : [];
      lines.push(`cmake.dir=${toPropertiesPath(cmakeDir)}`);
      fs.writeFileSync(file, lines.join('\n') + '\n');
      return cfg;
    },
  ]);
};
