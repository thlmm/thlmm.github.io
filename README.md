# CV online - Hoàng Thanh Lâm

Trang CV tĩnh (HTML/CSS/JS thuần, không cần build), host bằng GitHub Pages.

```
index.html          CV tiếng Anh (trang mặc định)
vi/index.html       CV tiếng Việt (dùng chung style.css, script.js, assets/ qua đường dẫn ../)
style.css           giao diện (theme tối/sáng, responsive, bản in A4)
script.js           menu mobile, đổi theme, copy email, in
assets/             ảnh đại diện, favicon, icons/*.svg (devicon 2.16.0, MIT)
.nojekyll           báo GitHub Pages phục vụ file nguyên trạng, không chạy Jekyll
backup/v1/          bản thiết kế cũ (trước 27/11/2026), không đưa lên GitHub
```

Bố cục (bản 2): cột hồ sơ cố định bên trái trên desktop (ảnh, liên hệ, Lưu PDF, menu mục, EN/VI, theme),
trên điện thoại cột này thành thẻ đầu trang và có thanh trên cùng. Nội dung: 01 Tóm tắt (câu định vị, terminal
`kubectl describe`, 4 con số) → 02 Kinh nghiệm → 03 Dự án (Mục tiêu / Đã làm / Kết quả) → 04 Kỹ năng → 05 Học vấn
→ 06 Liên hệ. Font: Be Vietnam Pro + JetBrains Mono.

## Hai ngôn ngữ

- Nút `VI` / `EN` ở header chuyển giữa hai trang và giữ nguyên vị trí màn hình: lúc bấm, `script.js` lưu
  "section đang ở đầu màn hình + đã cuộn bao nhiêu % section đó" vào `sessionStorage`, trang kia đọc ra và cuộn
  ngay (không animation) tới chỗ tương ứng. Link chuyển không mang `#hash` nên trình duyệt không tự nhảy.
- Mọi `id` của section phải giống nhau ở hai file để việc giữ vị trí hoạt động.
- **Sửa nội dung thì sửa cả hai file** `index.html` và `vi/index.html`.
- Chữ trong script (thông báo copy email, nhãn nút) nằm ở object `strings` đầu `script.js`, chọn theo `<html lang>`.

## Việc cần điền trước khi đưa lên mạng

Tìm trong `index.html` và `vi/index.html` các chỗ sau và thay bằng thông tin thật:

- [x] Email, LinkedIn, công ty và thời gian ở Gtinx ICT, Samsung SRV, học vấn HUST (đã điền 27/11/2026)
- [ ] `[YYYY] - [YYYY]`: thời gian thực tập/web developer ở Tapita, SSI (và kiểm tra nội dung mục này có đúng không)
- [x] Ảnh đại diện `assets/avatar.jpg` (600x600, cắt vuông từ ảnh gốc 1273x1236, thu nhỏ Lanczos3, hạ tông sáng
      bằng đường cong gamma 1.3 vì ảnh gốc hơi cháy sáng, làm nét nhẹ kênh sáng, JPEG q90, không có EXIF).
      Bấm vào avatar mở popup `assets/avatar-large.jpg` (1000x971, cả khung ảnh, cùng cách xử lý). Đổi ảnh khác thì giữ ảnh vuông khoảng 600x600, dưới 200 KB.
- [ ] Chứng chỉ: có thì thêm vào mục Education
- [ ] Không ghi IP, tên máy chủ, tên hệ thống nội bộ hay thông tin khách hàng chưa được phép công khai

## Xem thử trên máy

**Cách 1 - mở trực tiếp (nhanh nhất):** nhấp đúp `index.html`, trang mở trong trình duyệt.
Sửa file xong thì bấm `F5` để tải lại.

**Cách 2 - VS Code + Live Server (tự tải lại khi lưu):** cài extension *Live Server* (Ritwick Dey),
mở thư mục này trong VS Code, chuột phải `index.html` → *Open with Live Server*.

**Cách 3 - server tĩnh bằng PowerShell (giống khi chạy trên GitHub Pages nhất, không cần cài gì):**

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".claude\serve.ps1" -Root . -Port 5500
```

Mở `http://localhost:5500`, dừng bằng `Ctrl+C`. Thư mục `.claude/` nằm trong `.gitignore`, không bị đưa lên GitHub.

Khi xem thử nên kiểm tra:

- **Điện thoại/tablet:** `F12` → `Ctrl+Shift+M` (device toolbar) → chọn iPhone/iPad.
- **Theme sáng/tối:** nút tròn ở góc phải header.
- **Bản in/PDF:** `Ctrl+P` hoặc nút *Print / save as PDF* → chọn *Save as PDF*, khổ A4.

## Test tự động các nút (JS)

Chạy server ở Cách 3 rồi mở `http://localhost:5500/tests/` và bấm **Chạy tất cả** (khoảng 7 phút, giữ tab hiển thị).
Trang test bấm từng nút trên cả bản EN và VI, ở cỡ máy tính và điện thoại, rồi báo PASS/FAIL cho từng case.
Danh sách case và các case phải bấm tay nằm trong `tests/TEST-PLAN.md`. Chạy riêng một nhóm: `/tests/?only=SP`.
Sửa `script.js` xong thì chạy lại bộ test trước khi đưa lên mạng.

## Đưa lên GitHub Pages

1. Tạo repo **public** trên GitHub tên đúng là `USERNAME.github.io` (USERNAME là tên tài khoản GitHub),
   không tick tạo README.
2. Trong thư mục này (PowerShell):

   ```powershell
   git init -b main
   git add .
   git commit -m "CV online: first version"
   git remote add origin https://github.com/USERNAME/USERNAME.github.io.git
   git push -u origin main
   ```

   Nếu không muốn lộ email cá nhân trong commit, đặt trước:
   `git config user.email "<id>+USERNAME@users.noreply.github.com"` (lấy ở GitHub → Settings → Emails).
3. Trên GitHub: repo → **Settings → Pages** → *Source: Deploy from a branch* → `main` / `/ (root)` → Save.
4. Sau 1-2 phút trang có ở `https://USERNAME.github.io`. Tab **Actions** hiện tiến trình deploy.
5. Cập nhật về sau: sửa file → `git add .` → `git commit -m "..."` → `git push`.

### Sau khi có địa chỉ chính thức

- Thêm `<link rel="canonical">` và `og:url` trỏ tới địa chỉ trang, và
  `<link rel="alternate" hreflang="en|vi|x-default" href="...">` (URL đầy đủ) ở cả hai trang.
- Tạo ảnh xem trước 1200x630 (`assets/og-image.png`) và thêm `og:image` để link đẹp khi chia sẻ qua LinkedIn/Zalo.
- (Tuỳ chọn) gắn tên miền riêng: Settings → Pages → *Custom domain*, thêm bản ghi DNS theo hướng dẫn của GitHub,
  bật *Enforce HTTPS*.
