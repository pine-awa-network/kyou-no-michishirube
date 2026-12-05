# Android ネイティブビルド用の環境変数を「このシェルの中だけ」で設定する。
# システム / ユーザーの環境変数は一切変更しない（$env: はプロセススコープ）。
#
# 使い方（ドットソースで読み込む）:
#   . .\scripts\android-env.ps1
#
# 上書きしたい場合は、読み込む前に同名の変数をこのシェルで設定しておく:
#   $KNN_JAVA_HOME = 'C:\path\to\jdk-17'

$ErrorActionPreference = 'Stop'

# --- JDK 17（React Native / Gradle 用）。Android Studio 同梱の JBR (25) は使わない ---
$javaHome = if ($KNN_JAVA_HOME) { $KNN_JAVA_HOME } else { $null }
if (-not $javaHome) {
  $candidates = Get-ChildItem 'C:\Program Files\Eclipse Adoptium' -Directory -Filter 'jdk-17*' -ErrorAction SilentlyContinue |
    Sort-Object Name -Descending
  if ($candidates) { $javaHome = $candidates[0].FullName }
}
if (-not $javaHome -or -not (Test-Path (Join-Path $javaHome 'bin\java.exe'))) {
  throw "JDK 17 が見つかりません。Temurin 17 をインストールするか、`$KNN_JAVA_HOME を設定してください。"
}

# --- Android SDK ---
$androidHome = if ($KNN_ANDROID_HOME) { $KNN_ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
if (-not (Test-Path (Join-Path $androidHome 'platform-tools\adb.exe'))) {
  throw "Android SDK が見つかりません: $androidHome"
}

# --- Gradle キャッシュは D ドライブへ（C の容量対策） ---
$gradleHome = if ($KNN_GRADLE_USER_HOME) { $KNN_GRADLE_USER_HOME } else { 'D:\dev\.gradle' }
New-Item -ItemType Directory -Force $gradleHome | Out-Null

$env:JAVA_HOME = $javaHome.TrimEnd('\')
$env:ANDROID_HOME = $androidHome
$env:ANDROID_SDK_ROOT = $androidHome
$env:GRADLE_USER_HOME = $gradleHome
$env:npm_config_cache = 'D:\dev\.npm-cache'
$env:PATH = "$env:JAVA_HOME\bin;$androidHome\platform-tools;$env:PATH"

Write-Host "[android-env] JAVA_HOME        = $env:JAVA_HOME"
Write-Host "[android-env] ANDROID_HOME     = $env:ANDROID_HOME"
Write-Host "[android-env] GRADLE_USER_HOME = $env:GRADLE_USER_HOME"
