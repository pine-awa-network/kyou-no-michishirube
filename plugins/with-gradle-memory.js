/**
 * ローカルビルド（RAM 7.9GB の Windows ノート）向けに、Gradle / Kotlin のメモリ使用量を抑える。
 * android/gradle.properties を prebuild のたびに書き換えるため、`prebuild --clean` でも消えない。
 *
 * - 既定では Windows でのみ適用（EAS Build の Linux ではテンプレートの既定値のまま）
 * - 値は app.json の plugin オプション（properties）で上書きできる
 *
 * 参考プロジェクト（kyou-wa-nan-no-hi）の同名プラグインをもとに、このプロジェクトではさらに抑えている
 * （ビルド中にメモリ不足で止まったため。2026-12-05）。
 *   org.gradle.jvmargs        Gradle デーモンのヒープ。Kotlin のコンパイルもこの中で行うため 1792m
 *                             （参考プロジェクトは 1536m ＋ 別プロセスの Kotlin デーモン 768m）。
 *                             「Java heap space」/「OutOfMemoryError」が出たら 2048m に上げる。
 *   org.gradle.workers.max    同時に動くタスク数。既定は論理 CPU 数（8）。C++（CMake/ninja）のビルドは
 *                             1 タスクごとに clang を CPU 数ぶん起動するため、1 に絞ってピークを抑える（遅くなる）。
 *   org.gradle.parallel       モジュールの並列ビルドをやめる（テンプレートは true）。
 *   kotlin.compiler.execution.strategy  in-process: Kotlin のコンパイルデーモン（別の JVM）を起動しない。
 *   org.gradle.daemon.idletimeout  停止し忘れたデーモンを 15 分で自動終了（既定は 3 時間）。
 */
const { withGradleProperties } = require('expo/config-plugins');

const DEFAULTS = {
  'org.gradle.jvmargs': '-Xmx1792m -XX:MaxMetaspaceSize=512m -Dfile.encoding=UTF-8',
  'org.gradle.workers.max': '1',
  'org.gradle.parallel': 'false',
  'kotlin.compiler.execution.strategy': 'in-process',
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
