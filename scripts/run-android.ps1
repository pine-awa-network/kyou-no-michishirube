# USB 接続の Android 実機に開発ビルドをインストールして起動する。
# 環境変数はこのプロセス内だけで設定する（android-env.ps1）。
#
# 流れ:
#   1. ネイティブビルド＋インストール（Metro はまだ起動しない: --no-bundler）
#   2. Gradle デーモンを停止してメモリを解放する（ビルドが失敗しても必ず実行）
#   3. Metro を起動し、実機の開発ビルドを開く（Ctrl+C で終了）
#
# 使い方:
#   npm run android
#   または  powershell -ExecutionPolicy Bypass -File .\scripts\run-android.ps1 [追加の引数]
#   例: .\scripts\run-android.ps1 --variant release
#
# Metro だけ起動したいとき（ネイティブ側に変更がないとき）は npm start で十分。

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

. (Join-Path $PSScriptRoot 'android-env.ps1')

Write-Host '[run-android] 接続中の端末:'
& adb devices
$devices = & adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\tdevice$' }
if (-not $devices) {
  Write-Warning '使用可能な端末がありません。USB デバッグの許可（unauthorized の場合はスマホ側で「許可」）を確認してください。'
  exit 1
}

$buildExit = 1
try {
  npx expo run:android --no-bundler @args
  $buildExit = $LASTEXITCODE
}
finally {
  $gradlew = Join-Path $root 'android\gradlew.bat'
  if (Test-Path $gradlew) {
    Write-Host '[run-android] Gradle デーモンを停止します（メモリ解放）'
    Push-Location (Join-Path $root 'android')
    try { & $gradlew --stop --quiet } catch { Write-Warning "Gradle デーモンの停止に失敗しました: $_" }
    Pop-Location
  }
}

if ($buildExit -ne 0) {
  Write-Warning "ビルドに失敗しました（終了コード $buildExit）。"
  exit $buildExit
}

Write-Host '[run-android] Metro を起動します（終了は Ctrl+C）'
npx expo start --dev-client --android
exit $LASTEXITCODE
