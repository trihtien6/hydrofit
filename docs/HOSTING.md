# Đưa HydroFit lên web và bật thống kê

App là file tĩnh, nên đưa lên dịch vụ nào cũng được và **không phải sửa code**. Lệnh build dùng chung cho mọi nơi:

```
npm test && npm run build      # tạo thư mục site/ theo danh sách trong site-files.txt
```

## Chọn nơi đăng

| | GitHub Pages | Cloudflare Pages | Netlify |
|---|---|---|---|
| Giá | Miễn phí | Miễn phí | Miễn phí (có giới hạn) |
| Được kinh doanh (quảng cáo, gói trả phí) | **Không**, điều khoản GitHub không cho dùng cho trang thương mại | Được | Được |
| Băng thông | Giới hạn mềm 100 GB/tháng | Không giới hạn (gói miễn phí) | Có hạn mức theo gói |
| Đọc tệp `_headers` (cache, bảo mật) | Không — CSP đặt bằng thẻ `<meta>` trong các trang; workflow build với `--github-pages` nên không đưa `_headers` lên | Có | Có |
| Cấu hình sẵn trong dự án | `.github/workflows/deploy.yml` | Không cần tệp, chỉ cần nhập 2 ô | `netlify.toml` |

**Quyết định (18/12/2026):** HydroFit là app quảng bá tên tuổi, phi thương mại → dùng **GitHub Pages** tại `https://trihtien6.github.io/hydrofit/`. Địa chỉ `github.io` đi cùng tài khoản GitHub cũng là một phần thương hiệu cá nhân. Cloudflare Pages / Netlify chỉ cần khi sau này có yếu tố thương mại hoặc vượt giới hạn băng thông.

### Nếu muốn tên miền riêng (tuỳ chọn)
Mua tên miền (ví dụ `trinhtien.dev`), tạo bản ghi CNAME `hydrofit` → `trihtien6.github.io`, rồi điền `hydrofit.trinhtien.dev` vào Settings → Pages → Custom domain. Nhớ sửa các link `og:url`, `og:image`, `canonical` trong `index.html` theo tên miền mới.

### Cloudflare Pages
1. Đẩy code lên GitHub (xem README).
2. Vào dash.cloudflare.com → Workers & Pages → Create → Pages → **Connect to Git** → chọn repo `hydrofit`.
3. Build command: `npm test && npm run build` · Build output directory: `site`.
4. Save and Deploy. Địa chỉ app có dạng `https://hydrofit.pages.dev`. Mỗi lần `git push`, app tự cập nhật.

### GitHub Pages
Chép `chep-thu-cong/deploy.yml` vào `.github/workflows/`, đẩy lên GitHub, rồi vào Settings → Pages → Source: **GitHub Actions**.

### Netlify
Add new site → Import from Git → chọn repo. Netlify tự đọc `netlify.toml`.

> Đã đăng ở nhiều nơi thì nên chọn một địa chỉ chính để giới thiệu cho mọi người. Dữ liệu người dùng gắn với địa chỉ web: mở bằng địa chỉ khác sẽ thấy app trống, khi đó phải dùng Xuất/Nhập sao lưu để chuyển dữ liệu.

## Bật thống kê ẩn danh (để đo chỉ tiêu ở bước 1 của lộ trình)

Mở `index.html`, tìm khối `CONFIG` ở đầu phần `<script>`:

```js
analytics: { provider: "", code: "" }
```

**Cách 1: GoatCounter (khuyên dùng, đếm được sự kiện giữ chân người dùng)**
1. Đăng ký tại goatcounter.com, chọn mã site, ví dụ `hydrofit` (thành `hydrofit.goatcounter.com`).
2. Sửa thành `analytics: { provider: "goatcounter", code: "hydrofit" }`, chạy test, đẩy code lên.

**Cách 2: Cloudflare Web Analytics** (chỉ đếm lượt xem, không có sự kiện)
1. dash.cloudflare.com → Analytics & Logs → Web Analytics → Add a site → lấy *token*.
2. Sửa thành `analytics: { provider: "cloudflare", code: "<token>" }`.

Thống kê chỉ chạy trên `https` (không chạy ở localhost hay khi mở file trực tiếp) và tắt được trong Cài đặt → Quyền riêng tư.

### Đọc số liệu trên GoatCounter
| Sự kiện | Ý nghĩa |
|---|---|
| `hoan-tat-man-hinh-chao` | Người dùng mới (1 lần/người/thiết bị) |
| `mo-app` | Người dùng hoạt động trong ngày |
| `quay-lai-ngay-1` | Quay lại vào ngày thứ 2 |
| `quay-lai-sau-7-ngay` | Vẫn dùng sau 7 ngày, dùng để tính tỉ lệ giữ chân |
| `quay-lai-sau-30-ngay` | Vẫn dùng sau 30 ngày |
| `ghi-nuoc`, `ghi-mon-go-tu-do`, `ghi-mon-danh-sach`, `ghi-buoi-tap`, `dat-bao-thuc` | Tính năng được dùng (tối đa 1 lần/người/ngày) |
| `cai-app`, `mo-tu-app-da-cai` | Cài lên màn hình chính |

**Tỉ lệ giữ chân 7 ngày ≈ `quay-lai-sau-7-ngay` ÷ `hoan-tat-man-hinh-chao`** (so cùng nhóm người đăng ký từ 7 ngày trước trở lên).

### Số liệu quan trọng cho mục tiêu quảng bá
- **Referrers (nguồn truy cập)** trong GoatCounter: biết người xem đến từ LinkedIn, Facebook, CV hay GitHub, để biết kênh nào hiệu quả.
- Gắn nguồn vào link khi chia sẻ, ví dụ `https://trihtien6.github.io/hydrofit/?ref=linkedin` hoặc `?ref=cv`. GoatCounter tự ghi nhận `ref`.
- `hoan-tat-man-hinh-chao` = số người thật sự dùng thử, không chỉ lướt qua.

Trang `privacy.html` đã ghi tên tác giả và kênh liên hệ qua GitHub Issues (không công khai email).
