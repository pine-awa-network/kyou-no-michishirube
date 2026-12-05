/**
 * ローカルビルド（RAM 7.9GB の Windows ノート）向けに、Gradle / Kotlin のメモリ使用量を抑える。
 * android/gradle.properties を prebuild のたびに書き換えるため、`prebuild --clean` でも消えない。
 *
 * - 既定では Windows でのみ適用（EAS Build の Linux ではテンプレートの既定値のまま）
 * - 値は app.config.ts の plugin オプションで上書きできる
 *
 * 根拠（README / M2 報告参照）:
 *   org.gradle.jvmargs        Gradle デーモンのヒープ。既定 2048m → 1536m。debug ビルドはこれで足りる想定。
 *                             「Java heap space」/「OutOfMemoryError」が出たら 2048m に戻す。
 *   org.gradle.workers.max    同時に動くタスク数。既定は論理 CPU 数（8）。C++（CMake/ninja）のビルドは
 *                             1 タスクごとに clang を CPU 数ぶん起動するため、2 に絞ってピークを抑える。
 *   kotlin.daemon.jvmargs     Kotlin コンパイルデーモンのヒープ。未指定だと Gradle と同じ値になるため 768m に制限。
 *   org.gradle.daemon.idletimeout  停止し忘れたデーモンを 15 分で自動終了（既定は 3 時間）。
 */
const { withGradleProperties } = require('expo/config-plugins');

const DEFAULTS = {
  'org.gradle.jvmargs': '-Xmx1536m -XX:MaxMetaspaceSize=512m -Dfile.encoding=UTF-8',
  'org.gradle.workers.max': '2',
  'kotlin.daemon.jvmargs': '-Xmx768m',
  'org.gradle.daemon.idletimeout': '900000',
};

module.exports = function withGradleMemory(config, props = {}) {
  const { windowsOnly = true, properties = {} } = props;

  return withGradleProperties(config, (cfg) => {
    if (windowsOnly && process.platform !== 'win32') return cfg;

    const values = { ...DEFAULTS, ...properties };
    for (const [key, value] of Object.entries(values)) {
      const existing = cfg.modResults.find((p) => p.type === 'property' && p.key === key);
      if (existing) {
        existing.value = value;
      } else {
        cfg.modResults.push({ type: 'property', key, value });
      }
    }
    return cfg;
  });
};
