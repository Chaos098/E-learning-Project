# Kịch bản demo — buổi bảo vệ

Khoảng 15 phút, đi theo vòng đời một lớp học: mở bán → đăng ký → học và thi → chấm → lương và thống kê.

## 1. Chuẩn bị trước buổi demo

1. Mở Docker Desktop, chờ trạng thái chạy ổn định. Đóng bớt ứng dụng khác nếu máy chỉ có 8 GB RAM.
2. Nạp lại dữ liệu mẫu để mọi mốc thời gian tính theo ngày demo. **Lệnh này xoá toàn bộ CSDL đang có:**

   ```bash
   npm run db:reset
   ```

3. Chạy hệ thống bằng một trong hai cách, rồi mở http://localhost:3000:

   ```bash
   npm run docker:up
   ```

   ```bash
   npm run up
   ```

4. Mở sẵn ba cửa sổ trình duyệt riêng (hoặc ba hồ sơ) cho Admin, giảng viên, học viên để không phải đăng xuất giữa chừng.

Mọi tài khoản dùng mật khẩu `matkhau123`.

| Vai trò | Tài khoản | Dùng để |
|---|---|---|
| Admin | `admin@elearning.local` | Toàn bộ phần quản trị |
| Giảng viên | `gv.tranb@elearning.local` | Dạy lớp DB-02, chấm bài |
| Học viên | `hv01@elearning.local` | Đã trả đủ, chưa thi: làm bài thi, nộp quiz |
| Học viên | `hv04@elearning.local` | Mới đặt cọc: học được, chưa được thi |
| Học viên | `hv06@elearning.local` | Có voucher, đã có điểm thi lớp DB-00: đăng ký lớp mới |

## 2. Các bước

| # | Ai | Làm gì | Điểm cần nói |
|---|---|---|---|
| 1 | Khách | Trang chủ → môn Lập trình Python | Khuyến mãi 20%, giá gốc gạch ngang; số chỗ còn lại là số thật |
| 2 | hv06 | Thêm lớp WEB-02 vào giỏ, chọn Trả đủ, so sánh các voucher, thanh toán | Voucher và khuyến mãi không cộng dồn; giá luôn tính lại ở server; thanh toán giả lập |
| 3 | hv04 | Vào lớp DB-02 → Thi cuối kỳ | Mới cọc nên học được nhưng chưa được thi (BR-10) |
| 4 | hv01 | Lớp DB-02 → Quiz chương 2, nộp một file PDF | Chỉ nộp một lần, trước hạn; file kiểm tra dung lượng và định dạng |
| 5 | hv01 | Thi cuối kỳ → làm vài câu → **tải lại trang** → làm tiếp → nộp | Câu trả lời lưu ngay; đáp án đúng không gửi về trình duyệt |
| 6 | gv.tranb | Lớp DB-02 → Thi cuối kỳ → chấm câu tự luận của hv02 và hv01 | Câu trắc nghiệm đã chấm tự động; đề còn mở nên chưa công bố được |
| 7 | gv.tranb | Chấm file của hv01; mở bảng điểm → Xuất Excel | Điểm quá trình tự tính lại |
| 8 | hv06 | Lớp DB-00 → Thi cuối kỳ | Lớp đã công bố: xem điểm, đáp án, nhận xét |
| 9 | Admin | Lương → tính lương tháng trước | Lương = giờ dạy × mức lương giờ × hệ số; buổi quên ra ca phải xem lại |
| 10 | Admin | Thống kê → đổi kỳ → xuất PDF | Doanh thu nhiều tháng, khoản chi, lãi lỗ |
| 11 | Admin | Môn Cơ sở dữ liệu → Xuất câu hỏi → sửa một dòng → Nạp dữ liệu → Kiểm tra file → Áp dụng | Xem trước, cả file ghi cùng lúc hoặc không ghi gì |
| 12 | Bất kỳ | Học viên mở thẳng `/admin` | Trang 403; quyền được kiểm tra lại ở lớp nghiệp vụ |

## 3. Phương án dự phòng

| Sự cố | Xử lý |
|---|---|
| Docker không chạy được bản đóng gói | Chỉ cần CSDL: `npm run up` |
| Dữ liệu bị xáo trộn khi tập | `npm run db:reset` rồi demo lại từ đầu |
| Cổng 3000 đang bận | Đặt `APP_PORT` khác trong `.env` rồi chạy lại `npm run docker:up` |

## 4. Câu hỏi có thể gặp

- **Vì sao chưa thanh toán qua Stripe?** Chưa có khoá test (TD-02). Hàm kích hoạt đơn dùng chung nên chỉ cần thêm bước tạo phiên và webhook.
- **Kiến trúc 3 lớp được bảo đảm thế nào?** ESLint và `src/server/architecture.test.ts` báo lỗi khi import sai tầng; xem [architecture.md](architecture.md) mục 4.
- **Hai người cùng đăng ký chỗ cuối cùng?** Kiểm tra sĩ số và kích hoạt đơn chạy trong một transaction có khoá dòng lớp.
- **Chịu được bao nhiêu người?** Đã đo 100 học viên cùng làm một đề; xem [nfr-review.md](nfr-review.md).
