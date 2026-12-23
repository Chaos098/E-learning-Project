# Rà soát yêu cầu phi chức năng (T-7.1)

Rà ngày 24/12/2026 trên nhánh `feature/sprint-7-handover`. Các phép đo chạy với bản đóng gói Docker (`npm run docker:up`) trên một CSDL thử tạo mới từ dữ liệu mẫu; máy MacBook 8 GB RAM, Docker được cấp 4 GB.

## 1. Kết quả

| Mã | Yêu cầu | Kết quả | Căn cứ |
|---|---|---|---|
| NFR-01 | Bảo mật | Đạt | Xem mục 2 |
| NFR-02 | Stripe | **Chưa làm** | Chưa có khoá test (TD-02); đang dùng thanh toán giả lập |
| NFR-03 | Transaction | Đạt | Test tích hợp của đăng ký, thi, lương |
| NFR-04 | Lưu bài ngay | Đạt | E2E AT-06: tải lại trang vẫn còn câu trả lời |
| NFR-05 | File tối đa 10 MB | Đạt **sau khi sửa** | Trước đó file từ 1 MB trở lên bị Next chặn; xem mục 4. Đã thử file 10 MB, 13 MB và tải khi chưa đăng nhập (403) |
| NFR-06 | Hiệu năng | Đạt | Xem mục 3 |
| NFR-07 | Tiếng Việt, điện thoại | Đạt | E2E chạy cả khổ máy tính và điện thoại |
| NFR-08 | Test, migration, dữ liệu mẫu | Đạt | Vitest, Playwright, CI, `npm run db:seed` |
| NFR-09 | Docker Compose | Đạt | `npm run docker:up` bật CSDL, migration, dữ liệu mẫu và ứng dụng |
| NFR-10 | Trình duyệt, từ 360 px | **Đạt một phần** | Đã duyệt mọi trang ở 360 px trên Chrome; **chưa thử Firefox, Safari, Edge** |
| NFR-11 | Múi giờ, ngày, tiền | Đạt | Test `format` và E2E |
| NFR-12 | Trợ năng | **Đạt một phần** | Mọi ô nhập có nhãn, mọi nút có tên (quét tự động); **chưa thử bằng bàn phím và trình đọc màn hình** |
| NFR-13 | Kiến trúc 3 lớp | Đạt | ESLint và `architecture.test.ts` |
| NFR-14 | Excel, PDF | Đạt | Test nạp, xuất; xuất câu hỏi rồi nạp lại không đổi gì |

## 2. Bảo mật (NFR-01)

| Nguy cơ | Cách chống |
|---|---|
| Lộ mật khẩu | Băm bcrypt; phiên trong cookie HttpOnly |
| Vượt quyền | Mọi service tự kiểm tra vai trò; `authorization.test.ts` bắt buộc khai báo quyền cho từng hàm |
| SQL injection | Truy vấn qua Prisma có tham số; ba lệnh SQL thô là `SAVEPOINT` cố định, không ghép dữ liệu người dùng |
| XSS | React tự thoát ký tự; mã nguồn không dùng `dangerouslySetInnerHTML`; có Content-Security-Policy |
| CSRF | Next so `Origin` với `Host` ở mỗi Server Action |
| Nhúng trang (clickjacking) | `frame-ancestors 'none'`, `X-Frame-Options: DENY` |
| File độc hại | Danh sách định dạng cho phép, tên do hệ thống sinh, tải về dạng đính kèm, có `nosniff` |
| Thư viện có lỗ hổng | `npm audit`: 0 lỗ hổng ngày 24/12/2026 |

Hạn chế còn lại:

- Chưa giới hạn số lần đăng nhập sai liên tiếp.
- CSP còn cho phép script nội tuyến (`'unsafe-inline'`), vì Next chèn script khởi động vào trang và dự án chưa dùng nonce.
- Định dạng file được kiểm tra theo phần mở rộng, chưa đọc nội dung file.
- HTTP thường, không có HTTPS: phù hợp khi chạy trên máy cá nhân, phải bổ sung nếu đưa lên mạng.

## 3. Hiệu năng (NFR-06)

**Thời gian tải trang.** Duyệt tự động mọi loại trang của khách, Admin, giảng viên, học viên: trung vị mỗi vai trò 43 – 102 ms, trang lâu nhất 1,8 giây.

**100 học viên cùng làm một đề** (`scripts/load-exam.ts`; gửi 100 yêu cầu cùng một lúc):

| Thao tác | Trung vị | p95 | Lớn nhất | Lỗi |
|---|---:|---:|---:|---:|
| Mở trang làm bài | 979 ms | 1.198 ms | 1.198 ms | 0 |
| Lưu câu trả lời, đợt 1 | 471 ms | 561 ms | 563 ms | 0 |
| Lưu câu trả lời, đợt 2 | 568 ms | 746 ms | 748 ms | 0 |
| Lưu câu trả lời, đợt 3 | 576 ms | 704 ms | 704 ms | 0 |

Sau mỗi đợt, CSDL có đủ 100 / 100 câu trả lời đúng với lựa chọn đã gửi. Ứng dụng dùng khoảng 375 MB RAM lúc cao nhất đo được. Đây là một lần đo, máy khách và máy chủ cùng một máy.

Đo lại (dùng CSDL riêng; script từ chối chạy trên CSDL `elearning`, vì nó tạo 100 tài khoản thử). Bật ứng dụng với `DATABASE_URL` trỏ vào CSDL thử, ví dụ ở cổng 3200, rồi chạy:

```bash
DATABASE_URL="postgresql://elearning:elearning@localhost:5440/elearning_try" LOAD_URL=http://localhost:3200 npx tsx scripts/load-exam.ts
```

## 4. Lỗi tìm thấy khi rà và đã sửa

| Lỗi | Sửa |
|---|---|
| File đính kèm lớn hơn 1 MB không tải lên được (giới hạn mặc định của Server Action) dù yêu cầu cho phép 10 MB | `next.config.ts` đặt giới hạn theo `UPLOAD_MAX_MB` |
| Chọn file quá lớn làm cả trang chuyển thành trang lỗi | Ô chọn file báo ngay, chặn gửi (`FileField`) |
| Trang chủ tràn ngang 113 px ở màn hình 360 px | Cột của lưới được phép co lại |
| Trang có hai form cùng tên ô thì nhãn gắn nhầm ô | Mỗi ô có mã riêng (`useId`) |
| Không có header bảo mật | Thêm CSP, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` |
| Nhãn "Khai giảng tháng 12/2026" viết cứng ở trang chủ | Lấy ngày khai giảng của lớp gần nhất |
