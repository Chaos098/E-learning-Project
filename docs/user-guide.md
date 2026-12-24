# Hướng dẫn sử dụng — E-Learning

Tài liệu cho người dùng cuối, chia theo vai trò. Cách cài đặt và chạy nằm ở [README](../README.md); kịch bản trình diễn nằm ở [demo-script.md](demo-script.md).

Hệ thống mở bằng trình duyệt ở http://localhost:3000. Trên điện thoại, menu nằm trong nút ☰ ở góc trên.

## 1. Khách và mọi người dùng

| Muốn | Làm |
|---|---|
| Xem môn học và lớp | Trang chủ hoặc **Danh mục môn học**; mở một môn để xem chương trình, lớp đang nhận đăng ký, học phí, số chỗ còn lại |
| Tạo tài khoản | **Đăng ký**; tài khoản tự đăng ký luôn là học viên. Tài khoản giảng viên do Admin tạo |
| Sửa họ tên, đổi mật khẩu | Bấm tên ở góc trên → **Hồ sơ cá nhân**; đổi mật khẩu phải nhập mật khẩu cũ |
| Quên mật khẩu | Hệ thống chưa gửi email đặt lại mật khẩu; liên hệ quản trị viên |

Phiên đăng nhập kéo dài 8 giờ, sau đó phải đăng nhập lại.

## 2. Học viên

### Đăng ký và thanh toán

1. Mở trang môn học, bấm thêm lớp vào **Giỏ đăng ký** (chọn được nhiều lớp).
2. Trong giỏ, chọn cách trả:
   - **Trả đủ**: được khuyến mãi hoặc voucher, được thi cuối kỳ.
   - **Đặt cọc**: trả trước một phần theo giá gốc, vào học được ngay nhưng chưa được thi cho tới khi trả nốt.
3. Có voucher thì giỏ hiện hai tổng để so sánh (dùng khuyến mãi và dùng voucher); hai loại không cộng dồn.
4. Bấm tạo đơn rồi thanh toán. Bản này dùng **thanh toán giả lập**, không trừ tiền thật.
5. Xem lại và trả phần còn thiếu ở **Đơn đăng ký**.

Lớp không đủ sĩ số tối thiểu tới ngày khai giảng sẽ tự huỷ và hoàn tiền.

### Học, làm quiz và thi

| Muốn | Làm |
|---|---|
| Học bài | **Môn học của tôi** → chọn lớp → mở bài học; xem video, đọc nội dung, tải file, bấm đánh dấu hoàn thành |
| Làm quiz trắc nghiệm | Trang lớp → Quiz; làm tối đa 2 lần, có giới hạn thời gian |
| Nộp quiz dạng file | Trang quiz → chọn file (tối đa 10 MB: pdf, docx, pptx, zip, png, jpg) → **Nộp bài**; chỉ nộp một lần, trước hạn |
| Thi cuối kỳ | Trang lớp → Thi cuối kỳ khi đề đang mở. Mỗi câu trả lời được lưu ngay; mất mạng hoặc tải lại trang thì làm tiếp. Hết giờ bài tự nộp |
| Xem điểm thi và đáp án | Cùng trang đó, sau khi giảng viên công bố |

## 3. Giảng viên

| Muốn | Làm |
|---|---|
| Xem lớp, học viên | **Lớp của tôi** → chọn lớp |
| Xin không dạy một lớp | Trang lớp → gửi đề xuất kèm lý do; chờ Admin duyệt |
| Soạn câu hỏi thi | **Ngân hàng câu hỏi**: câu trắc nghiệm hoặc tự luận. Câu đã có trong bài làm thì không sửa được, chỉ ẩn |
| Tạo quiz | Trang lớp → Quiz theo chương; mỗi chương một quiz. Tạo xong phải **publish** thì học viên mới thấy |
| Chấm bài | Trang lớp → Thi cuối kỳ (câu tự luận) hoặc Quiz (bài nộp file). Câu trắc nghiệm được chấm tự động |
| Công bố điểm thi | Trang thi, khi đề đã đóng và đã chấm hết bài |
| Xem và xuất bảng điểm | Trang lớp → Tiến độ và bảng điểm → **Xuất Excel** |
| Báo quiz có sai sót | Trang quiz đã publish → gửi báo cáo; Admin điều chỉnh điểm |
| Chấm công | **Chấm công**: bấm vào ca, ra ca cho từng buổi |
| Xem lương | **Bảng lương** |

## 4. Quản trị viên

### Mở một lớp mới

1. **Môn học** → Tạo môn học → thêm chương và bài học (video YouTube / Google Drive, nội dung, file).
2. **Lớp học** → Mở lớp: chọn môn, giảng viên, học phí, tiền cọc, sĩ số tối thiểu và tối đa, ngày học.
3. Trang chi tiết lớp → lịch học: chọn các thứ trong tuần và giờ học để sinh buổi học.
4. Trang chi tiết lớp → lịch thi: chọn giờ mở, giờ đóng, thời lượng, số câu; đề được lấy ngẫu nhiên từ ngân hàng câu hỏi.

### Công việc khác

| Menu | Dùng để |
|---|---|
| Tổng quan | Số liệu chung và việc đang chờ xử lý |
| Tài khoản | Tạo giảng viên, đặt hệ số lương, khoá hoặc mở khoá tài khoản |
| Đề xuất | Duyệt đề xuất không dạy (phải chọn giảng viên thay) hoặc từ chối |
| Báo sai sót quiz | Điều chỉnh điểm từng bài hoặc từ chối |
| Khuyến mãi | Tạo chương trình giảm giá theo môn, công bố, kết thúc |
| Voucher | Tạo voucher theo hoá đơn hoặc theo môn, tặng học viên |
| Giao dịch | Xem khoản đã thu, đã hoàn |
| Khoản chi | Ghi chi phí để tính lãi, lỗ |
| Thống kê | Thu chi theo tháng, quý, năm và theo môn; xuất Excel, PDF |
| Lương | Đặt mức lương theo giờ, tính lương tháng, duyệt, đánh dấu đã trả, xuất Excel |

### Nạp dữ liệu từ Excel

1. **Nạp dữ liệu** → chọn loại dữ liệu → **Tải file mẫu**. Hoặc xuất dữ liệu hiện có ra Excel, sửa rồi nạp lại: hai file cùng tên cột.
2. Chọn file rồi bấm **Kiểm tra file** để xem trước dòng thêm, dòng sửa, dòng lỗi. Bước này chưa ghi gì.
3. Không còn dòng lỗi thì bấm **Áp dụng**. Cả file được ghi cùng lúc; chỉ cần một dòng lỗi là không ghi dòng nào.

Nạp được 10 loại: tài khoản, môn học, chương và bài học, lớp học, câu hỏi, khuyến mãi, mẫu voucher, danh sách tặng voucher, khoản chi, mức lương theo giờ. Cột mã để trống là thêm mới, có mã là sửa dòng đã có. Dòng không có trong file được giữ nguyên.

## 5. Khi gặp lỗi

| Hiện tượng | Cách xử lý |
|---|---|
| Trang báo "Bạn không có quyền" | Đang đăng nhập sai vai trò; đăng xuất rồi đăng nhập tài khoản đúng |
| Học viên không vào thi được | Đơn mới đặt cọc: trả nốt học phí ở **Đơn đăng ký**; hoặc đề chưa mở |
| Không công bố được điểm | Đề chưa tới giờ đóng, hoặc còn bài tự luận chưa chấm |
| Không lên lịch thi được | Ngân hàng của môn chưa đủ câu hỏi, hoặc giờ thi nằm ngoài thời gian học của lớp |
| Không tải file lên được | Kiểm tra dung lượng (tối đa 10 MB) và định dạng |
