# Build APK phát hành HydroFit (TWA) và ký bằng khoá của bạn.
# Chạy trong PowerShell, tại thư mục android:  .\build-release.ps1
# apksigner sẽ HỎI mật khẩu khoá — gõ trực tiếp, mật khẩu không được lưu ở đâu cả.
$ErrorActionPreference = "Stop"
$sdk   = "D:\Android\Sdk"
$tools = Join-Path $sdk "build-tools\35.0.0"
$ks    = "D:\Android\keys\hydrofit.keystore"
$env:ANDROID_HOME = $sdk

if (-not (Test-Path $ks)) { throw "Chưa có khoá ký: $ks. Tạo khoá trước (xem docs/ANDROID.md)." }

Push-Location $PSScriptRoot
try {
  & .\gradlew.bat assembleRelease --no-daemon -q
  if ($LASTEXITCODE -ne 0) { throw "Gradle build lỗi" }

  $unsigned = "app\build\outputs\apk\release\app-release-unsigned.apk"
  $aligned  = "app\build\outputs\apk\release\app-release-aligned.apk"
  $out      = "..\hydrofit.apk"

  & "$tools\zipalign.exe" -f -p 4 $unsigned $aligned
  if ($LASTEXITCODE -ne 0) { throw "zipalign lỗi" }

  & "$tools\apksigner.bat" sign --ks $ks --ks-key-alias hydrofit --out $out $aligned
  if ($LASTEXITCODE -ne 0) { throw "Ký APK lỗi (sai mật khẩu?)" }

  & "$tools\apksigner.bat" verify --print-certs $out | Select-String "SHA-256"
  Write-Host "`nXong: $(Resolve-Path $out)" -ForegroundColor Green
} finally { Pop-Location }
