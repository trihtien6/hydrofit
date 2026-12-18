# Nguyên tắc sức khoẻ trong HydroFit

App dành cho **mọi lứa tuổi**, nên mọi tính năng về cân nặng, ăn uống, tập luyện phải tuân theo các giới hạn dưới đây. **Claude Code không được nới lỏng các giới hạn này** trừ khi chủ dự án yêu cầu rõ ràng và có nguồn y khoa đi kèm. Mỗi giới hạn đều có test trong `tests/app.test.js`.

## 1. Lộ trình cân nặng (`renderGoal`, `calorieTarget`, `projectGoal`)

| Quy tắc | Giá trị trong code | Căn cứ |
|---|---|---|
| Dưới 18 tuổi | Không lập lộ trình giảm/tăng cân; calo mục tiêu = TDEE; BMI không đánh giá (trẻ em phải dùng biểu đồ tăng trưởng) | Trẻ đang phát triển; cân nặng trẻ em đánh giá theo bách phân vị, không theo BMI người lớn |
| Mục tiêu thấp nhất | BMI 18,5 theo chiều cao (`kgAtBmi(18.5)`) | WHO: BMI < 18,5 là thiếu cân |
| Đã thiếu cân | Không cho chọn "Giảm cân" khi BMI hiện tại < 18,5 | Như trên |
| Tốc độ giảm | 0,25 / 0,5 / 0,75 kg/tuần, tối đa 1% cân nặng/tuần | Khuyến nghị phổ biến: 0,5–1 kg/tuần |
| Tốc độ tăng | 0,25 kg/tuần | Tăng chậm để chủ yếu là cơ, không phải mỡ |
| Calo tối thiểu | `max(BMR, 1.200 nữ / 1.500 nam)` | Harvard Health: không dưới 1.200 (nữ) / 1.500 (nam) nếu không có bác sĩ theo dõi |
| Năng lượng/kg | 7.700 kcal ≈ 1 kg | Quy ước phổ biến (≈ 3.500 kcal/pound) |
| Dự kiến | Mô phỏng theo tuần, lượng ăn cố định, TDEE tính lại theo cân nặng mới → lộ trình chậm dần | Thực tế hơn phép chia tuyến tính |
| BMI hiển thị | Ngưỡng WHO cho người châu Á: < 18,5 thiếu cân · 18,5–22,9 khuyến nghị · 23–27,4 nguy cơ tăng · ≥ 27,5 nguy cơ cao | WHO expert consultation 2004 (Lancet) |
| Từ 65 tuổi | Ghi chú BMI kém chính xác, nên hỏi bác sĩ | Một số hướng dẫn dùng ngưỡng khác cho người cao tuổi |

Luôn hiện: dao động cân nặng do nước là bình thường; người mang thai, cho con bú, có bệnh mạn tính phải hỏi bác sĩ trước khi ăn kiêng.

**Không bao giờ thêm:** mục tiêu dưới BMI 18,5, chế độ nhịn ăn hay calo rất thấp, "thử thách giảm cân nhanh", so sánh cơ thể, ảnh "trước/sau", hay lời khen dựa trên việc ăn ít.

## 2. Kế hoạch tập luyện (`PLANS`, `renderPlan`)

Theo hướng dẫn WHO 2020 về hoạt động thể chất:

| Nhóm (`planGroup`) | Mục tiêu tuần trong app | Nội dung kế hoạch |
|---|---|---|
| 5–17 tuổi (`teen`) | 420 phút (60 phút/ngày) | Chơi thể thao đa dạng; ≥ 3 ngày có hoạt động mạnh, rèn cơ–xương |
| Người lớn mới tập (`beginner`, mức vận động ≤ "nhẹ") | 150 phút | Đi bộ nhanh, đạp xe; 2 buổi sức mạnh tại nhà; 1 ngày giãn cơ |
| Người lớn đã quen (`active`) | 150 phút (quy đổi) | Chạy, bơi, gym 2 buổi, yoga hồi phục |
| Từ 65 tuổi (`senior`) | 150 phút | Đi bộ; thăng bằng + sức mạnh ≥ 3 ngày |

- Phút quy đổi (`activeMinutes`): MET ≥ 6 tính ×2 (cường độ cao), 3–5,9 tính ×1, < 3 không tính.
- Đang giảm cân: nhắc giữ 2 buổi sức mạnh/tuần để không mất cơ.
- Luôn hiện cảnh báo dừng tập khi đau ngực, khó thở bất thường, chóng mặt.

## 3. Nguồn tham khảo
- WHO Guidelines on Physical Activity and Sedentary Behaviour (2020).
- WHO Expert Consultation, *Appropriate body-mass index for Asian populations*, The Lancet 2004.
- Harvard Health Publishing: mức calo tối thiểu và tốc độ giảm cân an toàn.
- Mifflin–St Jeor (BMR), hệ số hoạt động chuẩn (1,2–1,9).

> Các con số chỉ là ước tính cho người khoẻ mạnh, không thay thế tư vấn y tế. Dòng cảnh báo này phải luôn có trong app.
