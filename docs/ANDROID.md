# App Android (TWA)

`android/` là app Android bọc bản web `https://trihtien6.github.io/hydrofit/` bằng Trusted Web Activity
(tạo bằng `@bubblewrap/core` 1.28.1). App chạy trong lõi Chrome nên nhắc uống nước, offline và tự cập nhật
giống hệt bản web; sửa `index.html` rồi đăng web là app tự có bản mới, **không cần build lại APK**.

Chỉ build lại APK khi đổi tên, biểu tượng, màu thanh điều hướng, quyền… (tăng `appVersionCode` trong
`android/twa-manifest.json` và `versionCode` trong `android/app/build.gradle`).

## Đặt báo thức (AlarmActivity)
`android/app/src/main/java/.../AlarmActivity.java` — code viết tay, **không phải** do Bubblewrap tạo:
đừng tạo lại thư mục `android/` bằng Bubblewrap (sẽ mất tệp này và các dòng thêm trong `AndroidManifest.xml`).

- Trang web (nút "Đặt báo thức trên điện thoại", chỉ hiện trên Android) mở
  `intent://alarm?t=0800,0900,...&l=...#Intent;scheme=hydrofit;package=io.github.trihtien6.hydrofit;S.browser_fallback_url=...;end`.
- App hỏi xác nhận, rồi gọi `AlarmClock.ACTION_SET_ALARM` (lặp hằng ngày, `SKIP_UI`) lần lượt cho từng giờ, xong mở danh sách báo thức.
- Máy chưa cài app hoặc app bản cũ (chưa có AlarmActivity) → Chrome mở trang tải bản mới (GitHub Releases).
- Tối đa 30 báo thức; đặt lại sẽ tạo thêm bản trùng → xoá bản cũ trong Đồng hồ trước (tên "HydroFit: uống nước 💧").

## Công cụ trên máy
- Android SDK: `D:\Android\Sdk` (platforms;android-36, build-tools;35.0.0). Đường dẫn ghi trong `android/local.properties` (không đưa lên git).
- Java: JDK 23 (Gradle 8.11.1 chạy được).
- Khoá ký: `D:\Android\keys\hydrofit.keystore`, alias `hydrofit`. **Không bao giờ đưa lên git** — mất khoá hoặc mật khẩu thì không phát hành được bản cập nhật cho app đã cài.

## Tạo khoá ký (làm 1 lần)
```powershell
& "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -v -keystore D:\Android\keys\hydrofit.keystore -alias hydrofit -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Trinh Tien, OU=HydroFit, C=VN"
```
keytool sẽ hỏi mật khẩu. Lưu mật khẩu vào trình quản lý mật khẩu.

## Build APK phát hành
```powershell
D:\Vibe\hydrofit\android\build-release.ps1
```
Kết quả: `hydrofit.apk` ở thư mục gốc dự án (không đưa lên git). Script in ra mã SHA-256 của khoá — dùng cho bước xác minh tên miền.

## Bản thử nhanh (không cần khoá riêng)
```powershell
cd D:\Vibe\hydrofit\android; $env:ANDROID_HOME="D:\Android\Sdk"; .\gradlew.bat assembleDebug
```
Kết quả: `android\app\build\outputs\apk\debug\app-debug.apk` (ký bằng khoá debug của máy này).

## Ẩn thanh địa chỉ (xác minh tên miền)
Android chỉ mở app toàn màn hình khi `https://trihtien6.github.io/.well-known/assetlinks.json` (ở **gốc tên miền**)
có tên gói `io.github.trihtien6.hydrofit` và mã SHA-256 của khoá đã ký APK. Tệp này nằm ở repo riêng
[`trihtien6/trihtien6.github.io`](https://github.com/trihtien6/trihtien6.github.io) (19/12/2026).

- Đã có: mã của **khoá debug** trên máy này (`F5:73:95:…:1A:98`).
- Tạo khoá phát hành xong → thêm mã SHA-256 mà `build-release.ps1` in ra vào mảng `sha256_cert_fingerprints`. Đưa lên Google Play → thêm cả mã của khoá ký ứng dụng Play.
- Kiểm tra: `https://digitalassetlinks.googleapis.com/v1/assetlinks:check?source.web.site=https://trihtien6.github.io&relation=delegate_permission/common.handle_all_urls&target.android_app.package_name=io.github.trihtien6.hydrofit&target.android_app.certificate.sha256_fingerprint=<MÃ>` phải trả `"linked": true`.
- Điện thoại lưu kết quả xác minh: sau khi sửa tệp, gỡ app rồi cài lại để kiểm tra.
