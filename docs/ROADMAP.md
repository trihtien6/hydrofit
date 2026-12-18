# HydroFit — Lộ trình 9 bước

Trạng thái: ✅ xong · 🔶 đang làm / làm một phần · ⬜ chưa làm · ❓ cần bạn quyết định
Cập nhật: 18/12/2026

| Bước | Nội dung | Trạng thái |
|---|---|---|
| 1 | Chốt bài toán & người dùng | ✅ mọi đối tượng (18/12) |
| 2 | Dạng app & MVP | ✅ PWA, đăng công khai trên GitHub cá nhân (GitHub Pages) |
| 3 | Luồng & khung màn hình | ✅ 5 tab + màn hình chào lần đầu |
| 4 | Giao diện & bản bấm thử | ✅ bản bấm thử (artifact HydroFit) |
| 5 | Kiến trúc & cách làm | ✅ PRD + CLAUDE.md + test + workflow GitHub Actions |
| 6 | Xây theo vòng | 🔶 vòng 1 xong trong code, chờ đẩy lên GitHub |
| 7 | Kiểm thử QA & UAT | 🔶 48 test tự động, chưa test máy thật / người thật |
| 8 | Phát hành | 🔶 sẵn sàng đăng GitHub Pages (xem README) |
| 9 | Vận hành & cập nhật | ⬜ |

---

## Quyết định đã chốt (18/12/2026)
- **Người dùng:** mọi đối tượng. Vì vậy app phải dễ hiểu với người không rành công nghệ, có lưu ý riêng cho người dưới 18 tuổi và từ 65 tuổi, và luôn ghi rõ "không thay thế tư vấn y tế".
- **Dạng app:** PWA, mã nguồn công khai trên GitHub cá nhân, chạy trên GitHub Pages. Chưa lên store.
- **Vòng 1:** màn hình chào lần đầu · PWA · nhắc uống nước · nhập món tự do và phân tích ✅
- **Mục đích (18/12, cập nhật):** app **quảng bá tên tuổi** của Trịnh Tiến (GitHub `trihtien6`), phi thương mại → GitHub Pages, giấy phép MIT, không công khai email. Thước đo thành công chuyển sang: số người dùng thử (`hoan-tat-man-hinh-chao`), nguồn truy cập (referrers), sao GitHub.

## Xử lý 4 điểm yếu của phương án (18/12/2026, v3.1)
| Điểm yếu | Đã làm | Còn lại |
|---|---|---|
| Mất dữ liệu | Ghi kép localStorage + IndexedDB, tự khôi phục; xin lưu bền; **tự sao lưu vào tệp** (Chrome/Edge, v3.3); **bản chụp hằng ngày 14 ngày** (v3.3); nhắc sao lưu mỗi 7 ngày nếu chưa tự sao lưu; chia sẻ lên Drive/Zalo; xoá toàn bộ dữ liệu | iPhone chưa tự ghi tệp được → cân nhắc Google Drive appDataFolder (không cần máy chủ) |
| Không đo được thành công | Thống kê ẩn danh không cookie (GoatCounter/Cloudflare), sự kiện giữ chân ngày 1/7/30, công tắc tắt, `privacy.html` | Bạn tạo tài khoản GoatCounter và điền `CONFIG` (docs/HOSTING.md) |
| Nhắc khi app đóng | Kiểm tra lại mỗi lần quay về app; file lịch .ics; thiết kế máy chủ Web Push (docs/PUSH.md) | Dựng Cloudflare Worker khi cần |
| Hạn chế thương mại của GitHub Pages | Không còn là vấn đề: app phi thương mại. Vẫn giữ `npm run build` để chuyển nơi đăng khi cần | — |

## Bước 1 — Bài toán & người dùng (bản đề xuất ban đầu)

**Vấn đề:** Người bận rộn quên uống nước và không biết mỗi ngày mình nạp/đốt bao nhiêu calo. App nước ngoài thiếu món Việt, nhập liệu lâu nên bỏ sau vài ngày.

**Người dùng chính (đề xuất):** Nhân viên văn phòng 20–40 tuổi, ngồi nhiều, muốn giữ cân hoặc giảm nhẹ; dùng điện thoại là chính.

**Không nhắm tới (để tránh nhồi tính năng):** VĐV chuyên nghiệp, người cần theo dõi bệnh lý (tiểu đường, thận…), người cần tính macro chi tiết.

**Thước đo thành công (sau 4 tuần thử với 10–20 người):**
- Ghi 1 lần uống nước ≤ 2 chạm; ghi 1 món ≤ 3 chạm.
- ≥ 40% người thử còn dùng sau 7 ngày.
- Người dùng ghi trung bình ≥ 4 lần/ngày.
- ≥ 50% số ngày đạt mục tiêu nước ở tuần thứ 2.

> Lưu ý: app hiện lưu dữ liệu trên máy, không gửi về đâu, nên giai đoạn đầu đo bằng cách hỏi người thử (bảng hỏi + ảnh chụp màn hình "Đạt mục tiêu x/7 ngày"), không cần hệ thống thống kê.

## Bước 2 — Dạng app & MVP

**Đề xuất: web app cài được lên màn hình chính (PWA)**, vì:
- Code hiện tại đã là web → không phải viết lại.
- Chi phí 0đ, không cần duyệt store, sửa lỗi là người dùng có ngay.
- Chạy offline; trên iPhone vẫn nhận thông báo nhắc nếu người dùng đã "Thêm vào MH chính".

Đường nâng cấp sau này nếu cần: bọc PWA bằng Capacitor để lên Google Play / App Store, hoặc làm Zalo Mini App nếu muốn tiếp cận qua Zalo.

**MVP = 5 tính năng cốt lõi:**
1. Ghi nước nhanh + mục tiêu theo cân nặng ✅
2. Ghi món ăn Việt + calo (có tìm kiếm, món tự tạo) 🔶
3. Ghi buổi tập, tính calo theo MET ✅
4. Tổng quan hôm nay + 7 ngày ✅
5. Nhắc uống nước ⬜

**Để sau MVP:** tài khoản/đồng bộ nhiều máy, nhận diện món qua ảnh, mạng xã hội/bảng xếp hạng, kết nối đồng hồ thông minh.

## Bước 3 — Luồng & khung màn hình

Luồng chính cần kiểm:
- **Lần đầu mở app** ⬜ hiện chưa có: app ngầm dùng 65 kg / 170 cm → mục tiêu sai với đa số người. Cần màn hình chào 3 bước: tên → cân nặng/chiều cao/tuổi/giới → mức vận động → vào Tổng quan.
- **Uống nước:** Tab Nước → chạm 250 (1–2 chạm) ✅
- **Ghi món:** Tab Calo → chọn chip → Thêm (2–3 chạm) ✅, nhưng danh sách chip sẽ dài → cần ô tìm kiếm + "món hay dùng" lên đầu.
- **Ghi buổi tập:** Tab Tập → chọn → nhập phút → Thêm ✅
- **Thêm nhanh từ Tổng quan** ⬜ cân nhắc nút "+250 ml" ngay trên Tổng quan.

## Bước 4 — Giao diện & bản bấm thử ✅

Bản bấm thử: artifact "HydroFit — Sức khoẻ" (Cài đặt → "Nạp dữ liệu mẫu" để xem đủ chức năng).
Việc cần làm: cho 3–5 người bấm thử 10 phút, ghi lại chỗ họ lúng túng **trước** khi code tiếp.

## Bước 5 — Kiến trúc & cách làm (làm nhanh với AI)

- **Stack:** HTML/CSS/JS thuần, 1 file, không framework (đủ cho MVP). Khi `index.html` > ~1.500 dòng → tách module + Vite.
- **Dữ liệu:** localStorage (khoá `hydrofit_v2`, có migrate). Khi lịch sử lớn → IndexedDB.
- **PWA:** `manifest.webmanifest` + service worker + icon.
- **Quy trình với Claude Code:** đọc `docs/PRD.md` → dùng Plan mode lên kế hoạch → làm từng việc nhỏ → `npm test` → rà diff → commit. Không nhận code chưa qua test.

## Bước 6 — Xây theo vòng (mỗi vòng ~1 tuần)

| Vòng | Việc | Xong khi |
|---|---|---|
| 1 ✅ | Màn hình chào · PWA (manifest, service worker, icon) · nhắc uống nước (thông báo + lịch .ics) · nhập món tự do + phân tích đạm/bột/béo · tìm món + món tự tạo | 19 test đạt; còn bước đẩy lên GitHub và cài thử trên máy thật |
| 2 | Thử trên máy thật iPhone + Android · cho 5–10 người dùng thử 1 tuần · sửa theo góp ý | Cài được, nhắc hoạt động, người thử ghi được món trong ≤ 3 chạm |
| 3 | Biểu đồ calo ròng 7 ngày · nút thêm nhanh trên Tổng quan · mở rộng bảng món theo món người thử hay gõ mà app chưa nhận | Ghi nước ≤ 2 chạm từ mọi màn hình |
| 3.4 ✅ | Lộ trình cân nặng (giảm/giữ/tăng, mô phỏng theo tuần, biểu đồ, ghi cân) + kế hoạch tập 7 ngày theo WHO cho 4 nhóm tuổi — giới hạn an toàn trong docs/HEALTH.md | 44 test |
| 3.5 ✅ | Giao diện sáng thân thiện làm mặc định, chuyển Sáng/Tối/Theo máy, chữ cỡ lớn (cài trong Cài đặt hoặc ngay màn hình chào) | 48 test |
| Sau | Chụp ảnh món ăn → AI gợi ý → người dùng sửa → tính calo (đã phân tích, để sau theo quyết định 18/12) | — |
| 4 | ~~Chế độ chữ to~~ (xong ở 3.5) / tương phản cao (vì app cho mọi đối tượng) · Playwright e2e · Lighthouse ≥ 90 | Không còn lỗi mức cao |

**Giới hạn đã biết của nhắc nhở:** web app tĩnh trên GitHub Pages không có máy chủ gửi thông báo, nên thông báo chỉ hiện khi app đang mở hoặc chạy nền. Để được nhắc cả khi đã đóng app, người dùng thêm file lịch .ics vào ứng dụng Lịch. Muốn nhắc "thật" khi app đóng thì cần máy chủ Web Push (ngoài phạm vi MVP).

Câu lệnh mẫu cho Claude Code ở cuối file `docs/PRD.md`.

## Bước 7 — Kiểm thử

- **Tự động:** `npm test` (jsdom, 9 test) → thêm Playwright e2e ở khung 390×844 và 1280×800.
- **Máy thật:** iPhone Safari (cả khi đã cài PWA), Android Chrome, 1 máy cũ/yếu; thử chế độ máy bay.
- **Lighthouse:** Performance, Accessibility ≥ 90; PWA cài được.
- **Bảo mật:** dữ liệu nhập luôn qua `esc()`; file sao lưu nhập vào luôn qua `normalize()`.
- **UAT:** 5–10 người dùng 1 tuần → bảng hỏi 5 câu (dễ dùng? quên ghi lúc nào? thiếu món gì? nhắc có phiền? có dùng tiếp?).

## Bước 8 — Phát hành

**Giai đoạn 1 (PWA):** đưa lên GitHub Pages / Netlify / Vercel (miễn phí, có HTTPS — bắt buộc cho service worker). Chia sẻ đường link + hướng dẫn "Thêm vào màn hình chính".

**Giai đoạn 2 (nếu lên store):**
- Google Play: phí đăng ký 25 USD một lần; tài khoản cá nhân phải qua yêu cầu thử nghiệm trước khi phát hành; app sức khoẻ/thể dục phải khai báo Health apps declaration và có chính sách quyền riêng tư.
- App Store: Apple Developer Program 99 USD/năm.
- Chuẩn bị: icon, ảnh chụp màn hình, mô tả, chính sách quyền riêng tư, dòng "không thay thế tư vấn y tế"; chừa 1–2 tuần cho việc bị từ chối và nộp lại.

## Bước 9 — Vận hành & cập nhật

- Kênh góp ý trong app (link form) + ghi lỗi JS vào console để người thử gửi ảnh.
- Mỗi lần đổi dữ liệu: tăng `v` + thêm test migrate (đã có quy tắc trong `CLAUDE.md`).
- Đổi version service worker mỗi lần phát hành để người dùng nhận bản mới.
- Kiểm tra lại trên iOS/Android bản mới mỗi khi có cập nhật hệ điều hành lớn.
