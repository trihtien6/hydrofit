# Nhắc uống nước khi app đã đóng: thiết kế máy chủ Web Push

## Vì sao cần máy chủ
Khi app đóng hẳn, trình duyệt chỉ hiện thông báo nếu có **máy chủ gửi tin Web Push** tới nó. GitHub Pages hay Cloudflare Pages chỉ phát file tĩnh, không tự gửi gì được.

Hiện tại app đã có 3 lớp nhắc **không cần máy chủ**:
1. Thông báo khi app đang mở hoặc chạy nền (kiểm tra mỗi phút và mỗi lần quay lại app).
2. File lịch `.ics`: ứng dụng Lịch của điện thoại tự nhắc theo giờ, kể cả khi app đóng.
3. Dòng nhắc trong app khi mở lại.

## Thiết kế đề xuất (chi phí 0đ ở quy mô nhỏ)

```
Điện thoại (PWA)                     Cloudflare Worker (+ Cron mỗi 15 phút)          Dịch vụ push của trình duyệt
───────────────                      ──────────────────────────────────────          ───────────────────────────
Bật nhắc → đăng ký push ────────────► POST /subscribe  {subscription, start, end,     (Google FCM / Apple / Mozilla)
                                       every, timezone}  → lưu vào D1 (SQLite)
Ghi nước / đủ mục tiêu ─────────────► POST /quiet {id, until}  (chỉ một mốc thời gian)
                                      Cron: tìm ai đến giờ nhắc và chưa "quiet" ──────► gửi push (mã hoá VAPID)
◄─────────────────────────────────────────────────────────────────────────────────── hiện thông báo
Tắt nhắc ───────────────────────────► DELETE /subscribe → xoá dòng
```

**Bảng D1 `subscriptions`** (không có dữ liệu sức khoẻ nào):
| cột | kiểu | ghi chú |
|---|---|---|
| id | TEXT PK | ngẫu nhiên, tạo trên máy |
| endpoint, p256dh, auth | TEXT | thông tin push do trình duyệt cấp |
| start_min, end_min, every_min | INTEGER | khung giờ, chu kỳ |
| tz | TEXT | múi giờ, ví dụ `Asia/Saigon` |
| quiet_until | INTEGER | app gửi lên khi người dùng vừa uống hoặc đã đủ nước |
| last_sent | INTEGER | lần gửi gần nhất |

**Nguyên tắc giữ quyền riêng tư:** máy chủ không biết người dùng uống bao nhiêu ml, chỉ biết "đừng nhắc trước giờ X". Xoá dòng ngay khi tắt nhắc, và xoá dòng khi dịch vụ push trả lỗi 404/410 (trình duyệt đã huỷ đăng ký).

**Chống quá tải:** Cron gom tối đa vài trăm push mỗi lượt và gửi song song có giới hạn. Đánh chỉ mục trên `(quiet_until, last_sent)`. Mỗi `id` chỉ được gọi API một số lần nhất định mỗi phút.

## Hạn chế cần biết
- iPhone/iPad chỉ nhận Web Push khi app **đã được thêm vào màn hình chính** (iOS 16.4 trở lên).
- Cần tạo cặp khoá VAPID và giữ khoá bí mật trong *secret* của Worker, tuyệt đối không đưa lên GitHub.
- Khi có máy chủ: cập nhật `privacy.html` (mục 3) để ghi rõ máy chủ lưu gì và xoá khi nào.

## Câu lệnh cho Claude Code khi muốn làm
> Đọc docs/PUSH.md. Tạo thư mục `server/push-worker` (Cloudflare Worker + D1 + Cron) theo đúng thiết kế, kèm test cho logic chọn người cần nhắc. Ở phía app: khi bật nhắc và có `CONFIG.pushServer` thì đăng ký push, khi ghi nước thì gọi /quiet. Không gửi bất kỳ số liệu sức khoẻ nào lên máy chủ.

Việc này cần bạn có tài khoản Cloudflare (miễn phí) và cài `wrangler` (`npm i -g wrangler`).
