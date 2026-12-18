# Nguồn tham khảo

HydroFit được viết từ đầu bằng HTML, CSS và JavaScript thuần, không dùng thư viện khi chạy.
Các nguồn dưới đây chỉ dùng để học ý tưởng; không chép mã nguồn hay hình ảnh của ai.

## Ý tưởng hiệu ứng kính ("liquid glass")
| Nguồn | Giấy phép | Học được / áp dụng trong HydroFit |
|---|---|---|
| [dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill) | MIT (phần văn bản HIG thuộc Apple) | Kính mờ tăng độ rực màu 1,4× (`saturate(140%)`); chuyển động 0,35s `cubic-bezier(.32,.72,0,1)` cho thẻ và thông báo; tôn trọng chế độ giảm chuyển động |
| [Prismal — tài liệu kỹ thuật](https://github.com/styropyr0/Prismal) | — | Viền sáng theo hướng ánh sáng trên thẻ kính |
| [QmDeve/AndroidLiquidGlassView](https://github.com/QmDeve/AndroidLiquidGlassView) | MIT | Tách màu nhẹ ở mép kính (viên chọn tab) |
| [liquidglassdesign.com](https://liquidglassdesign.com/ui) | Ảnh chỉ để tham khảo | Cảm hứng chung |
| [Dribbble — glassmorphism](https://dribbble.com/tags/glassmorphism) | Ảnh của từng tác giả | Cảm hứng chung |

## Công cụ khi build và test (không có trong app)
- [jsdom](https://github.com/jsdom/jsdom), [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB) — MIT, chỉ để chạy test.
- [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) — Apache 2.0, tạo khung app Android (TWA).

Mọi tên sản phẩm và nhãn hiệu (Apple, Liquid Glass, Android) thuộc về chủ sở hữu tương ứng.
Dự án này không liên kết với các công ty đó.
