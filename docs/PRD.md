# PRD — HydroFit MVP (đã chốt 18/12/2026)

## Mục tiêu
Giúp người bận rộn uống đủ nước và nắm calo nạp/đốt mỗi ngày, với thao tác ghi nhanh nhất có thể và danh sách món Việt.

## Người dùng
Mọi đối tượng từ 10 tuổi, dùng điện thoại là chính. Chữ và thao tác phải đơn giản, có lưu ý riêng cho người dưới 18 tuổi và từ 65 tuổi. Không dành cho theo dõi bệnh lý.

## Nền tảng
Web app cài được (PWA), mã nguồn công khai trên GitHub cá nhân, chạy trên GitHub Pages, hoạt động offline, dữ liệu chỉ lưu trên máy. Giao diện tiếng Việt, ưu tiên màn hình điện thoại 360–430px.

## Tính năng MVP
| # | Tính năng | Yêu cầu chấp nhận |
|---|---|---|
| F1 | Ghi nước | Nút 150/250/350/500 + số tuỳ ý; xoá có hoàn tác; mục tiêu = 35 ml/kg + 12 ml/phút tập (tối đa +1500), làm tròn 50 |
| F2 | Ghi món | Gõ câu tự nhiên ("2 bát cơm, 1 quả trứng") → tách món, số lượng, đơn vị (bát, quả, lạng, g…); món lạ thì nhập calo một lần rồi app nhớ; chọn từ danh sách, tìm không dấu |
| F2b | Phân tích ngày | Tỉ lệ đạm/bột/béo so với khoảng 10–35 / 45–65 / 20–35% calo; đạm so với 0,8 g/kg; calo đồ ngọt; gợi ý ngắn |
| F3 | Ghi buổi tập | Chọn hoạt động + phút; kcal = MET × kg × giờ |
| F4 | Tổng quan | 3 vòng (nước, nạp, đốt), calo ròng, TDEE, biểu đồ nước 7 ngày |
| F5 | Nhắc uống nước | Bật/tắt, khung giờ, chu kỳ; không nhắc khi đã đạt mục tiêu hoặc vừa uống; có file lịch .ics để nhắc khi app đóng |
| F6 | Lần đầu mở app | Hỏi tên, cân nặng, chiều cao, tuổi, giới tính, mức vận động trước khi vào app |
| F7 | Sao lưu | Xuất/nhập JSON, dữ liệu nhập vào luôn được kiểm tra |

## Ngoài phạm vi MVP
Tài khoản, đồng bộ, nhận diện ảnh, mạng xã hội, đồng hồ thông minh, macro (đạm/béo/bột).

## Ràng buộc kỹ thuật
- Không thư viện runtime, không gọi mạng (trừ tải bản cập nhật PWA).
- Mọi thay đổi phải qua `npm test`; thêm test cho tính năng mới.
- Có dòng "Số liệu là ước tính, không thay thế tư vấn y tế".

## Câu lệnh mẫu cho Claude Code (vòng 2–4)
> Đọc docs/PRD.md và docs/ROADMAP.md. Tôi vừa thử trên điện thoại và gặp: <mô tả>. Hãy tìm nguyên nhân, sửa, thêm test, chạy npm test, tóm tắt thay đổi.

> Người dùng hay gõ các món sau mà app chưa nhận: <danh sách>. Thêm vào FOODS với kcal/đạm/bột/béo ước tính hợp lý và từ khoá không dấu, thêm test parseLine cho từng món.

> Thêm biểu đồ calo ròng 7 ngày dưới biểu đồ nước trên Tổng quan, cùng phong cách.

> Thêm chế độ chữ to trong Cài đặt (lưu trong profile), kiểm tra ở khung 360px không bị tràn.

> Tăng VERSION trong sw.js, commit với thông điệp rõ ràng, rồi git push để GitHub Actions đăng bản mới.
