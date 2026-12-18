<div align="center">

<img src="icons/icon-192.png" width="96" alt="HydroFit">

# HydroFit 💧

**Uống đủ nước, hiểu bữa ăn của bạn.**
App web tiếng Việt theo dõi nước uống, calo nạp vào và calo đốt cháy. Cài được lên điện thoại, chạy offline.

### [👉 Dùng thử ngay](https://trihtien6.github.io/hydrofit/)

![PWA](https://img.shields.io/badge/PWA-offline-0ea5e9) ![JavaScript](https://img.shields.io/badge/JavaScript-thuần-f7df1e) ![Tests](https://img.shields.io/badge/tests-passing-34d399) ![License](https://img.shields.io/badge/license-MIT-a78bfa)

<img src="docs/screenshots/1-tong-quan.jpg" width="200" alt="Tổng quan"> <img src="docs/screenshots/3-go-mon.jpg" width="200" alt="Gõ món ăn tự nhiên"> <img src="docs/screenshots/5-lo-trinh.jpg" width="200" alt="Lộ trình cân nặng"> <img src="docs/screenshots/6-ke-hoach-tap.jpg" width="200" alt="Kế hoạch tập"> <img src="docs/screenshots/8-coc-nuoc.jpg" width="200" alt="Cốc nước toàn màn hình"> <img src="docs/screenshots/10-giao-dien-toi.jpg" width="200" alt="Giao diện tối">

</div>

## Điểm nổi bật

- **Ghi món ăn bằng câu tự nhiên.** Gõ "2 bát cơm, 1 quả trứng rán và 2 lạng thịt bò", app tự tách món, số lượng và đơn vị (bát, quả, lạng, g, "nửa", "rưỡi"…), rồi tra bảng khoảng 70 món Việt có đạm, bột đường, chất béo. Món lạ thì bạn nhập calo một lần, lần sau app tự nhận ra.
- **Phân tích dinh dưỡng trong ngày.** Tỉ lệ đạm/bột/béo so với khoảng khuyến nghị, lượng đạm so với 0,8 g/kg, calo từ đồ ngọt, kèm gợi ý ngắn.
- **Lộ trình cân nặng.** Đặt mục tiêu giảm, giữ hoặc tăng cân. App tính lượng calo nên ăn, mô phỏng lộ trình từng tuần (chậm dần như thực tế), vẽ biểu đồ dự kiến so với các lần cân thật, có ngày đạt dự kiến. Kèm giới hạn an toàn: không cho người dưới 18 tuổi, không xuống dưới BMI 18,5, calo không dưới mức tối thiểu (xem [`docs/HEALTH.md`](docs/HEALTH.md)).
- **Kế hoạch tập 7 ngày theo khuyến nghị WHO** cho 4 nhóm: 5–17 tuổi, người mới tập, người đã quen vận động, từ 65 tuổi. Ghi buổi tập hôm nay bằng 1 chạm, theo dõi số phút vận động trong tuần.
- **Mục tiêu nước cá nhân hoá** theo cân nặng, tự tăng khi bạn tập. Có biểu đồ 7 ngày và nhắc uống nước theo khung giờ (thông báo, hoặc file lịch .ics).
- **Tôn trọng quyền riêng tư.** Không có máy chủ, dữ liệu sức khoẻ chỉ nằm trên máy người dùng. Có sao lưu, khôi phục và xoá toàn bộ dữ liệu.
- **Dành cho mọi người.** Giao diện sáng dễ nhìn (có chế độ tối và "theo máy"), tuỳ chọn chữ cỡ lớn cho người lớn tuổi, màn hình chào 3 bước, có lưu ý riêng cho người dưới 18 tuổi và từ 65 tuổi.

## Điểm kỹ thuật

| | |
|---|---|
| Kiến trúc | Một file `index.html` bằng JavaScript thuần, không framework, không bước build khi phát triển |
| Offline & cài đặt | PWA: Service Worker (trang chính ưu tiên mạng, tệp tĩnh ưu tiên bộ nhớ đệm), Web App Manifest, icon maskable |
| Lưu trữ | Ghi kép localStorage + IndexedDB, tự khôi phục khi một nơi bị xoá, xin lưu bền (`navigator.storage.persist`), có migrate lược đồ dữ liệu qua các phiên bản |
| Sao lưu tự động | Bản chụp đầu mỗi ngày (14 ngày, khôi phục 1 chạm) + tự ghi ra tệp người dùng chọn bằng File System Access API (Chrome/Edge), tự tạm dừng và xin lại quyền khi cần |
| Xử lý ngôn ngữ | Bộ tách câu tiếng Việt: bỏ dấu, nhận số viết bằng chữ, đơn vị, khớp từ khoá dài nhất theo ranh giới từ |
| Kiểm thử | 48 test với `node:test` + jsdom + fake-indexeddb: migrate dữ liệu, chống XSS, khôi phục IndexedDB, tách câu… |
| CI/CD | GitHub Actions: chạy test, rồi build và đăng lên GitHub Pages ở mỗi lần push |
| Bảo mật & riêng tư | Escape mọi dữ liệu trước khi đưa vào HTML, kiểm tra dữ liệu nhập/sao lưu, `_headers` có CSP, thống kê ẩn danh không cookie (tắt được) |

## Chạy trên máy

```bash
git clone https://github.com/trihtien6/hydrofit.git
cd hydrofit
npm install
npm test         # chạy toàn bộ test
npm run dev      # http://localhost:5173
npm run build    # tạo thư mục site/ để đưa lên web
npm run screenshots  # chụp lại docs/screenshots/ và og-image.jpg (cần Chrome/Edge)
```

Trên Windows có sẵn các tệp bấm đúp: `setup.cmd` (cài lần đầu), `test.cmd`, `dev.cmd`, `claude.cmd` (mở Claude Code trong thư mục dự án).

## Cấu trúc

```
index.html               toàn bộ app (HTML + CSS + JS), khối CONFIG ở đầu script
privacy.html             chính sách quyền riêng tư
sw.js, manifest.webmanifest, icons/   PWA
og-image.jpg             ảnh xem trước khi chia sẻ link
tests/app.test.js        test tự động
scripts/build.js, site-files.txt      gom tệp web vào site/
_headers, netlify.toml   cấu hình nếu đăng lên Cloudflare Pages / Netlify
docs/                    PRD, ROADMAP, HEALTH (nguyên tắc sức khoẻ), HOSTING, PUSH, ảnh chụp màn hình
.github/workflows/       test + deploy GitHub Pages
```

## Đăng lên GitHub Pages

```bash
git init -b main && git add . && git commit -m "HydroFit"
gh repo create hydrofit --public --source=. --remote=origin --push
```

Sau đó vào **Settings → Pages → Source: GitHub Actions**. App sẽ chạy tại `https://trihtien6.github.io/hydrofit/`. Bật thống kê ẩn danh (GoatCounter) và các nơi đăng khác: xem [`docs/HOSTING.md`](docs/HOSTING.md).

> Số liệu calo và nước trong app là ước tính cho người trưởng thành khoẻ mạnh, không thay thế tư vấn y tế.

## Tác giả

**Trịnh Tiến** · [github.com/trihtien6](https://github.com/trihtien6)

Nguồn tham khảo ý tưởng: [docs/CREDITS.md](docs/CREDITS.md).

Góp ý và báo lỗi: mở [Issues](https://github.com/trihtien6/hydrofit/issues). Phát hành theo giấy phép [MIT](LICENSE).
