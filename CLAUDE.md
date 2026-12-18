# HydroFit — hướng dẫn cho Claude Code

Web app theo dõi nước uống, calo nạp vào, calo đốt cháy. Giao diện tiếng Việt, mobile-first, phong cách "liquid glass".

## Đọc trước khi làm
- `docs/PRD.md` — phạm vi MVP và yêu cầu chấp nhận. Không làm tính năng nằm ngoài PRD trừ khi được yêu cầu.
- `docs/ROADMAP.md` — lộ trình 9 bước, đang ở vòng nào. Cập nhật trạng thái khi xong một việc.

## Cấu trúc
- `index.html` — TOÀN BỘ app (HTML + CSS + JS) trong một file, không dùng framework, không cần build. Giữ nguyên dạng một file.
- `tests/app.test.js` — smoke test chạy bằng jsdom (`node:test`).
- `tests/sw.test.js` — chạy thật `sw.js` với bộ nhớ đệm + mạng giả (bật/tắt mạng). Sửa `sw.js` → thêm/sửa test ở đây.
- `privacy.html` — chính sách quyền riêng tư. Đổi cách xử lý dữ liệu → cập nhật trang này.
- `sw.js`, `manifest.webmanifest`, `icons/` — PWA. Phát hành bản mới → tăng `VERSION` trong `sw.js`.
- `site-files.txt` + `scripts/build.js` — danh sách tệp đưa lên web; thêm tệp web mới phải thêm vào đây (và vào `SHELL` trong sw.js).
- `docs/HOSTING.md`, `docs/PUSH.md` — hướng dẫn đăng web, thiết kế máy chủ nhắc nhở.
- `docs/CREDITS.md` — nguồn tham khảo ý tưởng (kính, chuyển động). Học ý tưởng thì ghi nguồn ở đây; không chép mã.
- `android/` — app Android dạng TWA bọc bản web (xem `docs/ANDROID.md`). Sửa web không cần build lại APK. Không đưa khoá ký `*.keystore` lên git.
- Dữ liệu: ghi kép localStorage + IndexedDB, khoá `hydrofit_v2`; khi mở app, bản có `savedAt` mới hơn thắng (`restore()`).

## Lệnh
- Cần Node ≥ 22.22.2 (jsdom 31 yêu cầu; ghi trong `engines` của package.json).
- `npm install` — cài jsdom (chỉ cho test).
- `npm run dev` — chạy tại http://localhost:5173
- `npm test` — chạy test. **Luôn chạy sau mỗi thay đổi trong index.html.**
- `npm run build` — tạo thư mục `site/` để đưa lên web.

## Quy tắc khi sửa code
- Mọi chuỗi hiển thị cho người dùng bằng tiếng Việt.
- Dữ liệu người dùng (tên món, tên, dữ liệu nhập từ file) đưa vào `innerHTML` PHẢI qua `esc()`. Ưu tiên `textContent`.
- Số nhập vào luôn qua `num(v, min, max, def)` để chặn NaN / giá trị ngoài khoảng.
- Đổi cấu trúc dữ liệu → cập nhật `normalize()` (nơi duy nhất validate + migrate), tăng `v`, thêm test migrate.
- Bản ghi xoá theo `id`, không dùng index mảng.
- Sau khi đổi state: gọi `commit(msg, undoFn)` (lưu + render + toast). Không gọi `localStorage` trực tiếp — dùng `save()`.
- Code chạy lúc khởi động mà phụ thuộc dữ liệu phải đặt sau `ready` (promise của `restore()`); test phải `await ready()`.
- Thống kê: chỉ gửi TÊN sự kiện qua `track(name)` (tối đa 1 lần/ngày), không bao giờ gửi số liệu, tên món, nội dung người dùng gõ. Thêm sự kiện mới → cập nhật bảng trong docs/HOSTING.md và privacy.html.
- `CONFIG` ở đầu script là nơi duy nhất chứa cấu hình triển khai; không đưa khoá bí mật vào code (repo công khai).
- App là portfolio của Trịnh Tiến (GitHub `trihtien6`), giấy phép MIT. Không bao giờ đưa email cá nhân vào code, README hay trang web.
- Đổi giao diện đáng kể → `npm run screenshots` để chụp lại `docs/screenshots/` (390×844) và `og-image.jpg` (1200×630), rồi xem lại ảnh. Khung og-image ở `scripts/og.html`.
- **Giao diện sáng là mặc định** (`html[data-theme="light"]`), có chế độ tối và chữ cỡ lớn (`data-text="large"`). Màu mới phải dùng biến CSS (`--text`, `--muted`, `--water`, `--ok`…), không viết màu cố định trong JS/SVG. Đổi giao diện → kiểm tra cả sáng, tối và chữ lớn ở khung 390px.
- Ẩn/hiện phần tử bằng thuộc tính `hidden` (đã có `[hidden]{display:none!important}`).
- **Sức khoẻ:** mọi thứ về cân nặng, calo, tập luyện phải theo `docs/HEALTH.md` (không lập lộ trình cho người dưới 18 tuổi, không mục tiêu dưới BMI 18,5, calo ≥ max(BMR, 1.200 nữ/1.500 nam), giảm ≤ 1%/tuần). Không nới lỏng các giới hạn này.
- Không thêm thư viện runtime / CDN — app phải chạy offline khi mở file trực tiếp.
- Công thức: BMR Mifflin–St Jeor; calo tập = MET × kg × giờ; nước = 35 ml/kg + 12 ml/phút tập (tối đa +1500), làm tròn 50 ml. Đây là ước tính, không phải lời khuyên y tế.

## Kiểm tra giao diện
Khi sửa CSS/bố cục: chạy `npm run dev`, mở ở khung 390×844 (điện thoại) và 1280×800, kiểm tra cả 5 tab.

## Sau mỗi lần làm việc: tự kiểm tra và gợi ý cải tiến
Người dùng muốn mọi lần làm xong một việc (sửa code, đăng web, viết tài liệu…) đều kết thúc bằng hai phần ngắn trong câu trả lời:
1. **Tự kiểm tra** — nói rõ đã kiểm gì và kết quả thật: `npm test` (số đạt/tổng), giao diện đã xem ở khung nào, chế độ sáng/tối/chữ lớn, link web còn chạy không. Chưa kiểm được gì thì nói thẳng.
2. **Gợi ý cải tiến** — 2–4 đề xuất cụ thể cho app (tính năng, trải nghiệm, hiệu năng, tiếp cận, bảo mật, SEO/PWA), xếp theo mức đáng làm, mỗi ý một dòng kèm lý do. Đề xuất phải nằm trong PRD/ROADMAP hoặc ghi rõ là ngoài phạm vi; không vi phạm `docs/HEALTH.md`.
3. **Tự làm và tự commit + push** (người dùng đồng ý từ 19/12/2026) — gợi ý nhỏ, an toàn, trong phạm vi (giao diện, hiệu ứng, tiếp cận, hiệu năng, sửa lỗi): tự làm luôn, chạy `npm test` + xem giao diện, tăng phiên bản (`CONFIG.version`, `VERSION` trong sw.js, package.json), rồi tự commit và push lên `main`, xem GitHub Actions xanh và web đã lên bản mới. Báo lại đã làm gì.
   - **Vẫn phải hỏi trước:** đổi cấu trúc dữ liệu người dùng có rủi ro mất dữ liệu, thêm sự kiện thống kê mới, đổi chính sách quyền riêng tư, tính năng ngoài PRD/ROADMAP lớn, thứ cần build lại APK hay tạo Release, xoá tính năng hiện có.
   - Test đỏ hoặc CI lỗi thì không push / sửa ngay, không bỏ qua test.
