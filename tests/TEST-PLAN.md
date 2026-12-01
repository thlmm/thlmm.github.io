# Kế hoạch test giao diện (JS)

Mục tiêu: bấm thử mọi nút/link có JS trên cả hai trang (EN `/`, VI `/vi/`), ở cỡ máy tính (1280px) và
điện thoại (375px), để chắc chắn từng phần trong `script.js` và đoạn script theme trong `<head>` chạy đúng.

## Cách chạy

1. Bật server xem thử (cấu hình `cv-preview` trong `.claude/launch.json`, cổng 5500).
2. Mở `http://localhost:5500/tests/` và bấm **Chạy tất cả**. Hoặc mở `http://localhost:5500/tests/?auto=1`
   để tự chạy ngay khi tải trang.
3. Mỗi dòng hiện PASS / FAIL / SKIP kèm lý do. Kết quả cũng nằm ở `window.__results` (để đọc bằng công cụ).
4. Chạy riêng vài case: thêm `?only=` với ID hoặc tiền tố, ví dụ `http://localhost:5500/tests/?only=PH,PR-04`.
   PR-04 cần mở cửa sổ popup, nên phải bấm nút **Chạy tất cả** bằng tay (chế độ `?auto=1` bị chặn popup).
5. Cả bộ mất khoảng 7 phút, chủ yếu do các case cuộn mượt (SP). Giữ tab test hiển thị trên màn hình,
   vì tab bị ẩn sẽ chạy hiệu ứng cuộn rất chậm.

Trang test nạp CV trong `iframe` cùng origin, bấm nút bằng sự kiện chuột/bàn phím giả lập rồi kiểm tra DOM.
Hộp thoại in (`window.print`), `window.open` và clipboard được thay bằng hàm giả lập để không mở cửa sổ thật.
Theme đã lưu (`localStorage` `cv-theme-v2`) được lưu lại trước khi chạy và trả về như cũ sau khi chạy.

Giới hạn: trình duyệt không cho code giả lập phím Esc để đóng `<dialog>` và không cho mở hộp thoại in
thật trong test tự động, nên các case đánh dấu **Thủ công** phải bấm tay (hoặc kiểm tra bằng trình duyệt
có điều khiển thật).

## Danh sách nút/link có JS (mỗi trang)

| Vị trí | Nút/link | Phần JS |
|---|---|---|
| Thanh trên cùng (điện thoại) | Logo + tên, EN/VI, nút theme, nút menu | thanh trên cùng, đổi ngôn ngữ, theme, menu |
| Menu điện thoại | 6 link mục | menu, mục sáng |
| Sidebar | Avatar, Save PDF, Copy email, 6 link mục, EN/VI, nút theme | popup ảnh, in, chép, mục sáng, ngôn ngữ, theme |
| Popup ảnh | Nút ×, nền tối | popup ảnh |
| Mục Contact | Email, LinkedIn, Save CV as PDF | in |
| Footer | Back to top, năm | năm |
| Đầu trang | Skip to content | (link thường) |

## Test case

Cột **Kiểu**: Tự động = có trong `tests/index.html`; Thủ công = bấm tay.
Các case tự động chạy cho cả EN và VI trừ khi ghi khác.

### Theme (TH)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| TH-01 | Xoá theme đã lưu, mở trang | Theme theo hệ thống (`prefers-color-scheme`) | Tự động |
| TH-02 | Lưu `light`/`dark`, mở trang | Dùng đúng theme đã lưu | Tự động |
| TH-03 | Lưu `light`, mở `?theme=dark` | Trang tối, bộ nhớ thành `dark`, URL không còn `?theme=` | Tự động |
| TH-04 | Điện thoại: bấm nút theme ở thanh trên 2 lần | Đổi `data-theme`, `aria-label` (đúng ngôn ngữ), `meta theme-color`, lưu bộ nhớ; lần 2 quay lại | Tự động |
| TH-05 | Máy tính: bấm nút theme ở sidebar 2 lần | Như TH-04 | Tự động |

### Đổi ngôn ngữ (LG)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| LG-01 | Bấm EN/VI ở sidebar | Link thành `vi/?theme=<hiện tại>` (hoặc `../?theme=`), không có `#`; trang mới đúng ngôn ngữ, đúng theme, URL đã dọn | Tự động |
| LG-02 | Xoá bộ nhớ ngay trước khi bấm (giả lập bộ nhớ bị chặn) | Trang mới vẫn giữ theme | Tự động |
| LG-03 | Cuộn tới giữa mục Selected work rồi đổi ngôn ngữ | Trang mới vẫn ở giữa mục đó | Tự động |
| LG-04 | Ở đầu trang rồi đổi ngôn ngữ | Trang mới ở đầu trang | Tự động |
| LG-05 | Điện thoại: bấm EN/VI ở thanh trên | Như LG-01 | Tự động |

### Menu điện thoại (MN)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| MN-01 | Bấm nút menu | Menu mở, `aria-expanded=true`, nhãn "Close menu"/"Đóng menu" | Tự động |
| MN-02 | Bấm nút menu lần nữa | Menu đóng, `aria-expanded=false` | Tự động |
| MN-03 | Mở menu, bấm một link mục | Menu đóng, trang cuộn tới mục, mục đó sáng | Tự động |
| MN-04 | Mở menu, nhấn Esc | Menu đóng, con trỏ bàn phím về nút menu | Tự động |
| MN-05 | Mở menu, bấm ra ngoài / bấm vào khoảng trống trong menu | Ra ngoài: đóng. Trong menu: vẫn mở | Tự động |

### Mục sáng trong menu (SP)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| SP-01 | Máy tính: bấm 6 mục theo thứ tự xuôi | Mục vừa bấm sáng, chỉ một mục sáng | Tự động |
| SP-02 | Bấm 6 mục theo thứ tự ngược | Như SP-01 | Tự động |
| SP-03 | Bấm nhảy cóc (Contact, Summary, Education, …) | Như SP-01 | Tự động |
| SP-04 | Cuộn tay tới đầu từng mục, tới đáy, về đầu | Mục ở đầu màn hình sáng; đáy trang: Contact; đầu trang: Summary | Tự động |
| SP-05 | Bấm Education rồi cuộn tay tới Selected work | Bỏ khoá, Selected work sáng | Tự động |
| SP-06 | Điện thoại: bấm 6 mục trong menu | Mục vừa bấm sáng | Tự động |

### Thanh trên cùng điện thoại (TB)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| TB-01 | Cuộn qua thẻ hồ sơ rồi cuộn về đầu | Hiện ảnh nhỏ + tên khi đã qua thẻ; ẩn khi về đầu | Tự động |
| TB-02 | Đầu trang / giữa / cuối trang | Vạch tiến độ ≈ 0 / 0,5 / 1 | Tự động |
| TB-03 | Rộng 480 / 375 / 320px | Tên đầy đủ / tên ngắn / chỉ ảnh, không bị cắt chữ | Tự động |
| TB-04 | Logo + tên trỏ về đâu | `#summary` | Tự động |

### Popup ảnh (PH)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| PH-01 | Bấm avatar | Popup mở dạng modal, ảnh lớn tải được, trang không cuộn được | Tự động |
| PH-02 | Bấm nút × | Popup đóng, con trỏ về avatar, trang cuộn lại được | Tự động |
| PH-03 | Bấm nền tối | Popup đóng | Tự động |
| PH-04 | Bấm vào ảnh | Popup vẫn mở | Tự động |
| PH-05 | Nhấn Esc (phím thật) | Popup đóng | Thủ công |

### Lưu PDF (PR)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| PR-01 | Hộp thoại in mở được (có `beforeprint`) | Gọi in 1 lần, không mở tab, không thông báo | Tự động |
| PR-02 | Trong khung bị chặn in, cho mở tab | Mở tab `?theme=<hiện tại>&print=1`, không `#` | Tự động |
| PR-03 | Chặn cả in lẫn mở tab | Hiện thông báo hướng dẫn đúng ngôn ngữ | Tự động |
| PR-04 | Trang không nằm trong khung (như GitHub Pages) | Gọi in, không mở tab, không thông báo | Tự động (cần cho phép popup) |
| PR-05 | Mở trang với `?print=1` mà in vẫn bị chặn | Tự gọi in sau khi tải, hiện thông báo, URL đã dọn | Tự động |
| PR-06 | Nút "Save CV as PDF" ở mục Contact | Chạy như nút ở sidebar | Tự động |
| PR-07 | Bấm Save PDF trên trình duyệt thật | Hộp thoại in mở, bản xem trước A4 nền trắng | Thủ công |

### Chép email (CP)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| CP-01 | Bấm Copy email (clipboard cho phép) | Clipboard nhận đúng email, thông báo "đã chép" đúng ngôn ngữ | Tự động |
| CP-02 | Clipboard bị chặn | Thông báo bị chặn kèm email | Tự động |
| CP-03 | Chờ sau thông báo | Thông báo tự ẩn sau khoảng 3,2 giây | Tự động |

### Khác (OT)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| OT-01 | Xem footer | Năm hiện tại; chứng tỏ `script.js` chạy tới cuối, không lỗi giữa chừng | Tự động |
| OT-02 | Link email | `mailto:` đúng địa chỉ ở cả 2 chỗ | Tự động |
| OT-03 | Link LinkedIn | Mở tab mới, có `rel="noopener noreferrer"` | Tự động |
| OT-04 | Mọi link `#…` (skip link, menu, footer) | Trỏ tới phần tử có thật | Tự động |
| OT-05 | So sánh EN và VI | Cùng số lượng nút/link có JS | Tự động (1 lần) |

### Trên artifact claude.ai (AR)
| ID | Bước | Kết quả mong đợi | Kiểu |
|---|---|---|---|
| AR-01 | Chọn sáng, đổi EN ↔ VI | Vẫn sáng | Thủ công |
| AR-02 | Bấm Save PDF | Mở tab riêng có hộp thoại in, hoặc hiện thông báo hướng dẫn | Thủ công |
