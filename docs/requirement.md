# Tài liệu yêu cầu người dùng (URD) — Ứng dụng web học trực tuyến E-Learning

| Mục | Nội dung |
|---|---|
| Loại tài liệu | Tài liệu yêu cầu người dùng (User Requirements Document) |
| Phiên bản | **v1.3** — thêm yêu cầu ngày 30/11 (khuyến mãi, voucher, thống kê, Excel / PDF, kiến trúc 3 lớp) theo câu trả lời Q-39 → Q-90; phần chờ Q-91 → Q-98 được đánh dấu **[Chờ PO]**. **05/12:** PO duyệt ERD v1.2 (Q-91); Q-92 → Q-98 quá hạn nên các mục [Chờ PO] làm theo đề xuất của BA, trừ bảng lịch học / chấm công của Q-95; US-57 ra khỏi phạm vi (chỉ làm Must của yêu cầu mới) |
| Ngày | 02/12/2026 |
| Chủ sở hữu | Product Owner (trưởng nhóm) |
| Sơ đồ CSDL | [`So_do_CSDL.drawio`](../So_do_CSDL.drawio) — ERD v1.1, 27 bảng; ERD v1.2 (thêm 8 bảng) PO duyệt ngày 05/12 ở [Q-91](QA.md#q-91--giải-thích-các-bảng-mới-của-erd-v12-trả-lời-câu-hỏi-của-po-ở-q-40) |
| Tài liệu liên quan | [PLAN.md](../PLAN.md) · [Tổng hợp câu hỏi](QA.md) · [Cấu trúc hệ thống](architecture.md) · [Từ điển dữ liệu](database/data-dictionary.md) · [Giao diện demo](ui/E-Learning_Demo.html) |

## Mục lục

1. [Giới thiệu](#1-giới-thiệu)
2. [Nội dung yêu cầu](#2-nội-dung-yêu-cầu)
3. [Thuật ngữ](#3-thuật-ngữ)
4. [Yêu cầu người dùng](#4-yêu-cầu-người-dùng)
5. [Mô hình nghiệp vụ](#5-mô-hình-nghiệp-vụ)
6. [User story](#6-user-story)
7. [Chức năng hệ thống](#7-chức-năng-hệ-thống)
8. [Quy tắc nghiệp vụ](#8-quy-tắc-nghiệp-vụ)
9. [Yêu cầu phi chức năng](#9-yêu-cầu-phi-chức-năng)
10. [Yêu cầu dữ liệu](#10-yêu-cầu-dữ-liệu)
11. [Yêu cầu giao diện và tích hợp](#11-yêu-cầu-giao-diện-và-tích-hợp)
12. [Tiêu chí nghiệm thu](#12-tiêu-chí-nghiệm-thu)
13. [Ma trận truy vết](#13-ma-trận-truy-vết)

Phụ lục: [A. Câu hỏi đã chốt và giả định](#phụ-lục-a-câu-hỏi-đã-chốt-và-giả-định) · [B. Lịch sử thay đổi sơ đồ CSDL](#phụ-lục-b-lịch-sử-thay-đổi-sơ-đồ-csdl) · [C. Lịch sử thay đổi tài liệu](#phụ-lục-c-lịch-sử-thay-đổi-tài-liệu)

---

## 1. Giới thiệu

### 1.1 Mục đích tài liệu

Tài liệu này mô tả **người dùng cần gì** ở ứng dụng học trực tuyến E-Learning và **hệ thống phải làm được gì** để đáp ứng. Đây là căn cứ để lập kế hoạch, thiết kế, viết code, kiểm thử và nghiệm thu sản phẩm. Mọi chức năng được làm ra phải truy được về một yêu cầu trong tài liệu này.

### 1.2 Phạm vi tài liệu

Tài liệu gồm: bối cảnh và mục tiêu, yêu cầu của từng nhóm người dùng, user story kèm tiêu chí chấp nhận, danh sách chức năng hệ thống, quy tắc nghiệp vụ, yêu cầu phi chức năng, yêu cầu dữ liệu, giao diện, tích hợp và tiêu chí nghiệm thu. Thiết kế chi tiết của CSDL nằm ở [từ điển dữ liệu](database/data-dictionary.md); bố cục màn hình nằm ở [wireframe](ui/wireframes.md); lịch thực hiện nằm ở [PLAN.md](../PLAN.md).

### 1.3 Đối tượng đọc

| Người đọc | Dùng tài liệu để |
|---|---|
| Product Owner | Duyệt yêu cầu, sắp ưu tiên, nghiệm thu |
| Thành viên nhóm | Review sản phẩm, viết báo cáo đồ án, chuẩn bị demo |
| Claude Code (Planner, Coder, Tester, E2E) | Chia việc, viết code, viết test theo tiêu chí chấp nhận |
| Giảng viên hướng dẫn, hội đồng chấm | Đối chiếu sản phẩm với yêu cầu |

### 1.4 Quy ước mã số

| Mã | Ý nghĩa | Nằm ở |
|---|---|---|
| `UR-xx` | Yêu cầu người dùng: nhu cầu cấp cao của một tác nhân | [Mục 4](#4-yêu-cầu-người-dùng) |
| `E1` → `E13` | Epic: nhóm chức năng lớn | [Mục 6](#6-user-story) |
| `US-xx` | User story kèm tiêu chí chấp nhận | [Mục 6](#6-user-story) |
| `FR-m.n` | Chức năng hệ thống thứ *n* của phân hệ *m* | [Mục 7](#7-chức-năng-hệ-thống) |
| `BR-xx` | Quy tắc nghiệp vụ | [Mục 8](#8-quy-tắc-nghiệp-vụ) |
| `NFR-xx` | Yêu cầu phi chức năng | [Mục 9](#9-yêu-cầu-phi-chức-năng) |
| `AT-xx` | Kịch bản nghiệm thu mức hệ thống | [Mục 12](#12-tiêu-chí-nghiệm-thu) |
| `Q-xx`, `G-x`, `D-xx` | Câu hỏi đã chốt, giả định đã xác nhận, điểm chỉnh sơ đồ | Phụ lục A, B |

Mức ưu tiên theo **MoSCoW**: **Must** (bắt buộc), **Should** (nên có), **Could** (có thì tốt). Nội dung đánh dấu **[Đề xuất]** là phần Claude Code bổ sung để hệ thống chạy được, chưa do PO nêu ra.

---

## 2. Nội dung yêu cầu

### 2.1 Bối cảnh và vấn đề

Đồ án mô phỏng một **trung tâm đào tạo** dạy nhiều môn học, mỗi môn được mở thành nhiều lớp do các giảng viên khác nhau đứng lớp. Khi các công việc sau được làm thủ công hoặc rải rác trên nhiều công cụ, trung tâm gặp các vấn đề:

| Vấn đề | Hệ quả |
|---|---|
| Đăng ký lớp và thu học phí theo dõi bằng tay | Khó biết ai đã cọc, ai đã trả đủ, lớp nào đủ sĩ số để mở |
| Tài liệu học, bài tập và bài thi nằm ở nhiều nơi | Học viên không biết mình đã học tới đâu; giảng viên khó theo dõi lớp |
| Ra đề, chấm bài và công bố điểm làm thủ công | Tốn thời gian, dễ sai, học viên chờ lâu mới biết kết quả |
| Lương giảng viên tính tay theo số lớp, số học viên | Dễ nhầm, giảng viên không thấy được cách tính |

### 2.2 Mục tiêu

| Mã | Mục tiêu | Đo bằng |
|---|---|---|
| O-1 | Một ứng dụng web duy nhất cho ba nhóm người dùng: quản trị viên, giảng viên, học viên | Mỗi vai trò đăng nhập và làm trọn việc của mình trong hệ thống (AT-01) |
| O-2 | Tự động hoá chuỗi đăng ký → thanh toán → mở quyền vào lớp | Học viên thanh toán xong là vào được lớp, không cần ai thao tác thêm (AT-03) |
| O-3 | Học tập và đánh giá trực tuyến: bài học, quiz theo chương, thi cuối kỳ | Câu trắc nghiệm được chấm ngay khi nộp; điểm và đáp án hiện sau khi công bố (AT-05 → AT-07) |
| O-4 | Tính lương giảng viên minh bạch theo công thức | Bảng lương hiện đủ các số đã dùng để tính (AT-08) |
| O-6 *(v1.3)* | Thu hút học viên bằng khuyến mãi và voucher; giúp Admin ra quyết định bằng số liệu | Học viên thấy và dùng được ưu đãi (AT-09); Admin xem thống kê, xuất báo cáo, nạp dữ liệu hàng loạt (AT-10, AT-11) |
| O-5 | Hoàn thành trong khuôn khổ đồ án | Toàn bộ story **Must** đạt nghiệm thu trước ngày 07/12/2026 (dời từ 06/12 theo Q-39) |

### 2.3 Ý tưởng cốt lõi

1. Một **môn học** (COURSE) có nhiều **chương**, mỗi chương có nhiều **bài học**; một môn học được mở thành nhiều **lớp**.
2. **Admin** tạo môn học, mở lớp và phân lớp cho giảng viên; giảng viên được quyền đề xuất không dạy một lớp, Admin duyệt hoặc từ chối.
3. Học viên **đăng ký theo lớp**; một lần đăng ký (đơn đăng ký) có thể gồm nhiều lớp. Đã cọc hoặc trả đủ thì được mở quyền vào lớp; phải trả đủ mới được thi cuối kỳ.
4. Mỗi chương có **1 quiz** trong mỗi lớp (bài tập về nhà dạng trắc nghiệm hoặc nộp file, do giảng viên đứng lớp soạn); mỗi lớp có **1 đề thi cuối kỳ**.
5. Câu trắc nghiệm hệ thống tự chấm; câu tự luận giảng viên chấm; học viên xem đáp án và điểm sau khi giảng viên công bố.
6. Admin tính lương giảng viên theo hệ số lương, số giờ dạy thực tế và lương theo giờ (v1.3, Q-50).
7. Môn học có thể được **khuyến mãi** trong một khoảng thời gian; học viên có **voucher** trong ví; hai loại ưu đãi **không cộng dồn** và chỉ dùng cho đơn trả đủ (v1.3).
8. Admin xem **thống kê** thu chi và theo môn, xuất **Excel / PDF**, nạp Excel để sửa dữ liệu hàng loạt (v1.3).

### 2.4 Các bên liên quan và tác nhân

| Bên liên quan | Vai trò với dự án |
|---|---|
| Product Owner (trưởng nhóm) | Đưa ra và duyệt yêu cầu, quyết định ưu tiên, nghiệm thu |
| Nhóm phát triển (3 thành viên + Claude Code) | Xây dựng, review, kiểm thử, viết báo cáo |
| Giảng viên hướng dẫn, hội đồng chấm | Đánh giá đồ án |
| Người dùng cuối | Bốn tác nhân dưới đây |

Tác nhân là những người trực tiếp dùng hệ thống:

| Tác nhân | Việc chính |
|---|---|
| Khách | Xem danh mục môn học, lớp đang mở; đăng ký tài khoản học viên |
| Học viên | Đăng ký lớp, thanh toán, học bài, làm quiz, thi cuối kỳ, xem điểm và đáp án |
| Giảng viên | Xem lớp được phân, đề xuất không dạy, soạn câu hỏi cho môn, tạo quiz cho chương, chấm tự luận và bài nộp file, công bố đáp án và điểm, báo sai sót quiz cho Admin, xem bảng lương của mình |
| Quản trị viên | Quản lý tài khoản (kể cả tạo Admin khác), tạo môn học và soạn chương, bài học, mở lớp và phân công giảng viên, duyệt đề xuất không dạy, lên lịch và random đề thi, theo dõi thanh toán, kết thúc / huỷ lớp, xử lý báo sai sót quiz, tính lương, xem thống kê |

Ngoài ra, **hệ thống** tự thực hiện một số việc không cần người thao tác: kích hoạt đơn sau khi thanh toán, tạo đề thi khi mở lớp, chốt sĩ số tại ngày khai giảng, tự nộp bài khi hết giờ, tự chấm câu trắc nghiệm, ghi điểm vào hồ sơ. **Stripe** (chế độ test) là hệ thống ngoài duy nhất được tích hợp.

### 2.5 Phạm vi

**Trong phạm vi** — 13 nhóm chức năng (epic); E11 → E13 thêm ở v1.3:

| Epic | Nhóm chức năng | Nội dung chính |
|---|---|---|
| E1 | Tài khoản & phân quyền | Đăng ký, đăng nhập, ba vai trò, quản lý tài khoản |
| E2 | Môn học & nội dung | Môn học, chương, bài học (video, văn bản, file), danh mục |
| E3 | Lớp học & phân công | Mở lớp, phân công giảng viên, đề xuất không dạy, sĩ số tối thiểu / tối đa |
| E4 | Đăng ký & thanh toán | Đơn đăng ký nhiều lớp, cọc hoặc trả đủ qua Stripe test, hoàn tiền |
| E5 | Học tập & tiến độ | Học bài, đánh dấu hoàn thành, tiến độ |
| E6 | Ngân hàng câu hỏi | Câu trắc nghiệm 1 đáp án và tự luận theo môn học |
| E7 | Đề thi cuối kỳ | Mỗi lớp một đề, lên lịch, random câu hỏi |
| E8 | Làm bài & chấm điểm | Thi trực tuyến, tự chấm trắc nghiệm, giảng viên chấm tự luận, công bố điểm |
| E9 | Quiz theo chương | Quiz trắc nghiệm hoặc nộp file cho từng chương của từng lớp |
| E10 | Lương & thống kê | Tính lương giảng viên theo tháng, bảng tổng quan |
| E11 | Khuyến mãi & voucher | Chương trình khuyến mãi theo môn, voucher cá nhân (môn / hoá đơn), ví voucher, mã giới thiệu |
| E12 | Thống kê & báo cáo | Thu, chi, lợi nhuận theo tháng, quý, năm; số liệu theo môn; khoản chi khác; bảng và biểu đồ |
| E13 | Nhập xuất dữ liệu | Xuất Excel và PDF; nạp Excel để thêm / sửa dữ liệu gốc; lịch sử nạp file |

**Ngoài phạm vi giai đoạn này:**

- Random đề riêng cho từng học viên, snapshot câu hỏi (nội dung trang 2 cũ) — Q-02
- Thanh toán thật (Stripe chế độ live, VNPay, MoMo); hoá đơn điện tử
- Câu trắc nghiệm nhiều đáp án, câu đúng / sai — Q-37
- Thi giữa kỳ — Q-20
- Triển khai bản demo online — chỉ chạy trên máy cá nhân
- Tách riêng vai trò "nhân viên học liệu" khỏi Admin (mọi tài khoản Admin có toàn quyền)
- Học viên gửi báo sai sót quiz ngay trong hệ thống — G-1
- Chat, thông báo realtime, diễn đàn thảo luận
- Đánh giá / xếp hạng môn học, cấp chứng chỉ
- Tự lưu trữ và phát video (bài học dùng link YouTube / Google Drive)
- Ứng dụng di động, học trực tiếp (livestream)
- Hợp đồng, thuế thu nhập của giảng viên. **Chấm công** giảng viên được đưa vào phạm vi theo Q-50; cách làm PO đã trả lời ở Q-95 (07/12): giảng viên tự chấm công, tính theo phút thực tế
- Thẻ thành viên tích điểm, hạng thành viên — Q-55 (Admin tặng voucher thủ công thay thế)
- Mã giảm giá công khai (ai biết mã cũng dùng được) — Q-51
- Ghi đè trực tiếp con số thống kê — Q-70, **[Chờ PO]** ở Q-96
- Vai trò mới "nhân viên", "quản lý trung tâm": người nhận báo cáo ở ngoài hệ thống — Q-41

### 2.6 Giả định và ràng buộc

**Ràng buộc:**

| Mã | Ràng buộc |
|---|---|
| C-1 | Hạn nộp đồ án là **07/12/2026** (Q-39, PO dời từ 06/12 ngày 02/12/2026); làm đủ yêu cầu cũ và mới, ưu tiên yêu cầu mới |
| C-2 | Nhóm 4 thành viên; Claude Code viết toàn bộ code, nhóm review và chạy thử (Q-25) |
| C-3 | Công nghệ theo PLAN.md mục 4: Next.js, TypeScript, PostgreSQL, Prisma, Tailwind CSS (Q-24) |
| C-4 | Sản phẩm chạy trên máy cá nhân bằng Docker Compose; chưa triển khai online |
| C-5 | Thanh toán chỉ dùng Stripe **chế độ test** hoặc giả lập; không có tiền thật (Q-13) |
| C-6 | Giao diện và nội dung bằng tiếng Việt; tiền tệ là VND |
| C-7 | Cấu trúc CSDL theo sơ đồ do PO chốt (ERD v1.1); đổi sơ đồ phải được PO đồng ý (ERD v1.2 chờ Q-91) |
| C-8 | Mã nguồn theo **kiến trúc 3 lớp** (trình bày → nghiệp vụ → truy cập dữ liệu), có kiểm tra tự động việc gọi sai tầng (Q-78 → Q-80, NFR-13) |

**Giả định:**

| Mã | Giả định |
|---|---|
| A-1 | Hệ thống phục vụ **một** trung tâm đào tạo; không có nhiều chi nhánh hay nhiều tổ chức dùng chung |
| A-2 | Người dùng có trình duyệt hiện đại và kết nối Internet ổn định |
| A-3 | Tài khoản Admin đầu tiên có sẵn trong dữ liệu khởi tạo; Admin là một vai trò có thể gồm nhiều người (Q-35) |
| A-4 | Video bài học được lưu ở YouTube hoặc Google Drive, hệ thống chỉ giữ đường dẫn |
| A-5 | Quy mô đồ án: khoảng 100 học viên cùng làm một đề thi |
| A-6 | Năm giả định nghiệp vụ G-1 → G-5 đã được PO xác nhận; G-6, G-7 chờ xác nhận ([Phụ lục A.3](#a3-giả-định)) |

---

## 3. Thuật ngữ

| Thuật ngữ | Bảng | Giải thích |
|---|---|---|
| Người dùng | `USER` | Bảng cha chứa thông tin chung: email, mật khẩu đã băm, tên, vai trò, trạng thái, ngày tạo |
| Vai trò | `ROLE` | Quan hệ chia người dùng thành Admin, Giảng viên, Học viên |
| Quản trị viên | `ADMIN` | Bảng con của `USER` |
| Giảng viên | `TEACHER` | Bảng con của `USER`, có thêm hệ số lương |
| Học viên | `STUDENT` | Bảng con của `USER` |
| Môn học (học phần) | `COURSE` | Nội dung giảng dạy do Admin tạo, ví dụ "Lập trình Python cơ bản" |
| Chương | `SECTION` | Một phần của môn học, chứa nhiều bài học; mỗi chương có 1 quiz trong mỗi lớp |
| Bài học | `LESSON` | Đơn vị nội dung: link video, văn bản, file đính kèm |
| Lớp học | `CLASSES` | Một đợt mở của môn học: giảng viên, học phí, tiền cọc, sĩ số, thời gian học |
| Đơn đăng ký | `ENROLLMENT` | Một lần đăng ký của một học viên, có thể gồm nhiều lớp; chứa tổng học phí, tiền cọc |
| Chi tiết môn học của học viên | `STUDENT COURSES DETAIL` | Mỗi lớp trong một đơn đăng ký: học phí, tiến độ, điểm quá trình, điểm cuối kỳ, trạng thái |
| Tham gia lớp | `STUDY` | Quan hệ học viên ↔ lớp, tạo khi học viên được mở quyền vào lớp |
| Thanh toán | `PAYMENT` | Một giao dịch trả tiền cho một đơn đăng ký (qua Stripe test hoặc giả lập) |
| Tiến độ bài học | `LESSON_PROGRESS` | Bài học mà học viên đã đánh dấu hoàn thành |
| Đề xuất không dạy | `CLASS_DECLINE_REQUEST` | Giảng viên xin không dạy một lớp được phân, kèm lý do; Admin duyệt |
| Bảng lương | `SALARY` | Lương một tháng của một giảng viên |
| Câu hỏi | `QUESTIONS` | Ngân hàng câu hỏi của môn học, do giảng viên soạn |
| Phương án | `QUESTION_OPTION` | Một lựa chọn của câu trắc nghiệm, có đánh dấu đúng/sai; mỗi câu có đúng 1 phương án đúng |
| Đề thi cuối kỳ | `EXAM` | Đề thi duy nhất của một lớp |
| Câu hỏi trong đề | `EXAM_QUESTION` | Câu hỏi được Admin random vào đề |
| Bài làm | `ANSWER` | Một lần học viên làm đề thi cuối kỳ |
| Trả lời một câu | `ANSWER_DETAIL` | Câu trả lời của học viên ở một câu (phương án đã chọn hoặc bài tự luận) và điểm |
| Quiz | `QUIZ`, `QUIZ_QUESTION`, `QUIZ_OPTION` | Bài tập về nhà của một chương trong một lớp, do giảng viên đứng lớp soạn; dạng **trắc nghiệm** (có câu hỏi và đáp án riêng) hoặc dạng **nộp file** |
| Bài làm quiz | `QUIZ_RESULT`, `QUIZ_RESULT_DETAIL` | Một lần làm quiz: chọn đáp án (quiz trắc nghiệm) hoặc nộp file (quiz nộp file) |
| Báo sai sót quiz | `QUIZ_FEEDBACK` | Giảng viên báo cho Admin một quiz đã khoá có sai sót; Admin điều chỉnh điểm |
| Điểm quá trình | `middle_exam_point` | Trung bình điểm quiz các chương của lớp |
| Điểm cuối kỳ | `last_exam_point` | Điểm bài thi cuối kỳ |
| Chương trình khuyến mãi | `PROMOTION`, `PROMOTION_COURSE` | Giảm giá trực tiếp cho mọi lớp của các môn được chọn, trong một khoảng thời gian; chỉ áp dụng cho đơn trả đủ |
| Voucher | `VOUCHER`, `VOUCHER_COURSE` | Mẫu ưu đãi do Admin tạo: **voucher môn** (giảm cho các môn được chọn) hoặc **voucher hoá đơn** (giảm trên tổng đơn) |
| Ví voucher | `STUDENT_VOUCHER` | Các voucher đã tặng cho một học viên; mỗi voucher dùng một lần |
| Mã giới thiệu | `REFERRAL`, `STUDENT.referral_code` | Mã riêng của mỗi học viên; người mới nhập mã thì cả hai bên được tặng voucher |
| Khoản chi khác | `EXPENSE` | Khoản chi ngoài lương (mặt bằng, quảng cáo…) do Admin nhập |
| Thu thuần | — | Tiền thanh toán thành công trừ tiền hoàn trong kỳ |
| Lịch sử nạp file | `IMPORT_LOG` | Mỗi lần Admin nạp file Excel: ai, lúc nào, dữ liệu gì, thêm / sửa bao nhiêu dòng, giá trị trước và sau |
| Kiến trúc 3 lớp | — | Lớp trình bày (trang, Server Action) → lớp nghiệp vụ (service) → lớp truy cập dữ liệu (repository); chỉ gọi xuống lớp ngay dưới |

---

## 4. Yêu cầu người dùng

Mỗi yêu cầu người dùng (UR) là một nhu cầu cấp cao của một tác nhân. Cách hệ thống đáp ứng từng UR được chi tiết hoá bằng user story ([mục 6](#6-user-story)) và chức năng hệ thống ([mục 7](#7-chức-năng-hệ-thống)); bảng đối chiếu đầy đủ ở [mục 13](#13-ma-trận-truy-vết).

| Mã | Tác nhân | Yêu cầu người dùng | Ưu tiên |
|---|---|---|---|
| UR-01 | Khách | Xem được danh mục môn học và các lớp đang nhận đăng ký mà không cần tài khoản | Must |
| UR-02 | Khách | Tự tạo được tài khoản học viên | Must |
| UR-03 | Mọi người dùng | Đăng nhập, đăng xuất, quản lý hồ sơ và mật khẩu của mình | Must |
| UR-04 | Mọi người dùng | Chỉ thấy và làm được những việc thuộc vai trò của mình; dữ liệu của mình không bị người không có quyền xem | Must |
| UR-05 | Học viên | Đăng ký một hoặc nhiều lớp trong một lần và thanh toán trực tuyến, bằng cọc hoặc trả đủ; thanh toán xong là vào được lớp | Must |
| UR-06 | Học viên | Theo dõi được các đơn đăng ký, số tiền đã trả và còn thiếu | Should |
| UR-07 | Học viên | Học bài theo từng chương và biết mình đã học tới đâu | Must |
| UR-08 | Học viên | Làm bài tập (quiz) của từng chương và biết điểm của mình | Must |
| UR-09 | Học viên | Thi cuối kỳ trực tuyến, không mất bài khi gặp sự cố; xem điểm và đáp án sau khi được công bố | Must |
| UR-10 | Giảng viên | Biết mình được phân công lớp nào, học viên là ai; xin không dạy một lớp khi có lý do | Must |
| UR-11 | Giảng viên | Xây dựng ngân hàng câu hỏi cho môn mình dạy | Must |
| UR-12 | Giảng viên | Giao quiz cho từng chương của lớp mình, chấm bài nộp và báo lại khi quiz có sai sót | Must |
| UR-13 | Giảng viên | Chấm phần tự luận của bài thi, công bố điểm, theo dõi điểm và tiến độ của lớp | Must |
| UR-14 | Giảng viên | Xem bảng lương của mình và cách tính | Should |
| UR-15 | Admin | Quản lý tài khoản của mọi vai trò | Must |
| UR-16 | Admin | Xây dựng môn học và nội dung giảng dạy dùng chung cho mọi lớp của môn | Must |
| UR-17 | Admin | Mở lớp, phân công giảng viên, xử lý đề xuất không dạy; lớp chỉ được mở khi đủ sĩ số | Must |
| UR-18 | Admin | Tổ chức thi cuối kỳ cho từng lớp: lên lịch và tạo đề ngẫu nhiên từ ngân hàng câu hỏi | Must |
| UR-19 | Admin | Theo dõi việc thu học phí và hoàn tiền | Should |
| UR-20 | Admin | Tính lương giảng viên theo tháng bằng một công thức thống nhất, duyệt và ghi nhận đã trả | Must |
| UR-21 | Admin | Nắm được tình hình chung của trung tâm qua một bảng tổng quan | Should |
| UR-22 | Admin | Sửa được điểm khi quiz có sai sót mà không làm thay đổi nội dung quiz đã giao | Should |
| UR-23 | Khách, Học viên | Thấy rõ môn nào đang khuyến mãi, giá sau giảm và thời gian còn lại của ưu đãi | Must |
| UR-24 | Học viên | Dùng voucher của mình khi đăng ký, tự chọn giữa voucher và khuyến mãi; xem được ví voucher | Must |
| UR-25 | Học viên | Giới thiệu bạn bè đăng ký học để nhận voucher | Should |
| UR-26 | Admin | Tạo và quản lý chương trình khuyến mãi, voucher; tặng voucher cho học viên | Must |
| UR-27 | Admin | Xem thu, chi, lợi nhuận theo tháng, quý, năm và số liệu theo từng môn, dạng bảng và biểu đồ, để quyết định giữ hay ngừng môn | Must |
| UR-28 | Admin | Xuất dữ liệu ra Excel, PDF để báo cáo; nạp Excel để thêm, sửa dữ liệu hàng loạt và tra lại lịch sử nạp | Must |

---

## 5. Mô hình nghiệp vụ

### 5.1 Sơ đồ use case tổng quát

```mermaid
flowchart LR
    K(["Khách"])
    HV(["Học viên"])
    GV(["Giảng viên"])
    AD(["Quản trị viên"])
    ST(["Stripe (test)"])

    subgraph HT["Hệ thống E-Learning"]
        direction TB
        U1(["Xem danh mục môn học, lớp đang mở"])
        U2(["Đăng ký tài khoản, đăng nhập"])
        U3(["Đăng ký lớp và thanh toán"])
        U4(["Học bài, theo dõi tiến độ"])
        U5(["Làm quiz theo chương"])
        U6(["Thi cuối kỳ, xem điểm và đáp án"])
        U7(["Xem lớp được phân, đề xuất không dạy"])
        U8(["Soạn ngân hàng câu hỏi"])
        U9(["Soạn và chấm quiz, báo sai sót"])
        U10(["Chấm tự luận, công bố điểm"])
        U11(["Xem bảng lương"])
        U12(["Quản lý tài khoản"])
        U13(["Quản lý môn học, chương, bài học"])
        U14(["Mở lớp, phân công, duyệt đề xuất"])
        U15(["Lên lịch thi, random đề"])
        U16(["Theo dõi thanh toán, hoàn tiền"])
        U17(["Tính và duyệt lương"])
        U18(["Xử lý báo sai sót quiz"])
        U19(["Xem giá khuyến mãi, dùng voucher"])
        U20(["Quản lý khuyến mãi, voucher"])
        U21(["Xem thống kê, xuất Excel / PDF, nạp Excel"])
    end

    K --- U1
    K --- U2
    HV --- U1
    HV --- U2
    HV --- U3
    HV --- U4
    HV --- U5
    HV --- U6
    U3 --- ST
    GV --- U2
    GV --- U7
    GV --- U8
    GV --- U9
    GV --- U10
    GV --- U11
    AD --- U2
    AD --- U12
    AD --- U13
    AD --- U14
    AD --- U15
    AD --- U16
    AD --- U17
    AD --- U18
    K --- U19
    HV --- U19
    AD --- U20
    AD --- U21
```

### 5.2 Luồng nghiệp vụ chính

```mermaid
flowchart LR
    subgraph AD["Quản trị viên"]
        A1["Tạo môn học,<br/>chương, bài học"] --> A2["Mở lớp,<br/>phân công giảng viên"]
        A2 --> A3["Đề thi cuối kỳ<br/>tự tạo (chưa mở)"]
        A3 --> A4["Lên lịch thi,<br/>random câu hỏi"]
        A6["Tính lương<br/>giảng viên"]
    end
    subgraph GV["Giảng viên"]
        G1["Nhận lớp hoặc<br/>đề xuất không dạy"]
        G2["Soạn câu hỏi<br/>cho môn học"]
        G3["Tạo quiz<br/>cho từng chương"]
        G4["Chấm tự luận,<br/>công bố đáp án"]
    end
    subgraph HV["Học viên"]
        H1["Chọn lớp,<br/>tạo đơn đăng ký"] --> H2["Thanh toán<br/>(Stripe test)"]
        H2 --> H3["Được mở quyền"]
        H3 --> H4["Học bài"]
        H3 --> H5["Làm quiz"]
        H3 --> H6["Thi cuối kỳ"]
        H6 --> H7["Xem điểm<br/>và đáp án"]
    end
    A2 -.-> G1
    A2 -.-> H1
    G2 -.-> A4
    A4 -.-> H6
    G3 -.-> H5
    H6 -.-> G4
    G4 -.-> H7
    G1 -.-> A6
```

Luồng thi cuối kỳ:

```mermaid
sequenceDiagram
    actor AD as Admin
    actor HV as Học viên
    actor GV as Giảng viên
    participant HT as Hệ thống
    AD->>HT: Mở lớp
    HT->>HT: Tự tạo đề thi cuối kỳ (DISABLED)
    AD->>HT: Đặt giờ mở / đóng, thời lượng, số câu
    AD->>HT: Random câu hỏi từ ngân hàng của môn
    HT->>HT: Lưu EXAM_QUESTION, đề chuyển SCHEDULED
    HV->>HT: Làm bài khi đề mở
    HT->>HT: Lưu từng câu trả lời ngay khi chọn / nhập
    HV->>HT: Nộp bài (hoặc hết giờ, hệ thống tự nộp)
    HT->>HT: Tự chấm câu trắc nghiệm
    GV->>HT: Chấm câu tự luận, nhận xét
    GV->>HT: Công bố đáp án và điểm
    HT->>HT: Ghi last_exam_point
    HV->>HT: Xem điểm và đáp án đúng
```

---

## 6. User story

Mỗi user story mô tả một nhu cầu theo góc nhìn của tác nhân, kèm tiêu chí chấp nhận dùng để nghiệm thu. Mức ưu tiên theo **MoSCoW**: **Must** (bắt buộc), **Should** (nên có), **Could** (có thì tốt). Các user story được nhóm thành 13 epic E1 → E13. Chữ **[v1.3]** đánh dấu tiêu chí thêm hoặc sửa theo câu trả lời ngày 02/12; **[Chờ PO]** là phần còn chờ câu hỏi đợt 4 (Q-91 → Q-98).

### E1 — Tài khoản & phân quyền
*Bảng: `USER`, `ADMIN`, `TEACHER`, `STUDENT`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-01 | Là **khách**, tôi muốn đăng ký tài khoản học viên bằng email và mật khẩu | Must | Email không trùng; mật khẩu chỉ lưu dạng băm; tạo 1 dòng `USER` (`role = STUDENT`, `status = ACTIVE`) và 1 dòng `STUDENT` cùng `user_id` |
| US-02 | Là **người dùng**, tôi muốn đăng nhập / đăng xuất | Must | Sai thông tin thì báo lỗi chung; tài khoản `LOCKED` không đăng nhập được; đăng nhập xong chuyển về trang chủ theo vai trò |
| US-03 | Là **hệ thống**, tôi muốn mỗi trang và API chỉ cho đúng vai trò truy cập | Must | Ba vai trò Admin / Giảng viên / Học viên; truy cập trái phép bị chặn (403); kiểm tra quyền ở server |
| US-04 | Là **người dùng**, tôi muốn xem và sửa hồ sơ, đổi mật khẩu | Should | Sửa được tên; đổi mật khẩu phải nhập mật khẩu cũ; giảng viên xem được hệ số lương của mình nhưng không tự sửa |
| US-05 | Là **Admin**, tôi muốn quản lý tài khoản | Must | Danh sách, lọc theo vai trò; tạo tài khoản giảng viên (`USER` + `TEACHER` có `salary_coefficient`); tạo tài khoản Admin khác (`USER` + `ADMIN`); sửa hệ số lương; khoá / mở khoá; tài khoản Admin đầu tiên có sẵn trong dữ liệu khởi tạo |
| US-06 | Là **người dùng**, tôi muốn đặt lại mật khẩu khi quên | Could | Gửi link đặt lại qua email; link hết hạn sau một khoảng thời gian |

### E2 — Môn học & nội dung
*Bảng: `COURSE`, `SECTION`, `LESSON`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-07 | Là **Admin**, tôi muốn tạo / sửa / ẩn môn học | Must | Có `course_name`, `description`, `course_status` (`DRAFT` / `PUBLISHED` / `ARCHIVED`), `course_date_created` tự ghi, `course_date_end` (ngày ngừng mở lớp mới); ghi `admin_id` người tạo. **[v1.3]** Môn `ARCHIVED` (Ngừng) không hiện ở bất kỳ trang công khai nào và không mở được lớp mới; lịch sử vẫn giữ (Q-66) |
| US-08 | Là **Admin**, tôi muốn chia môn học thành các chương | Must | Mỗi chương có `section_name`, `description`, `order_no` |
| US-09 | Là **Admin**, tôi muốn thêm bài học vào chương | Must | Bài học có `title`, `description`, `video_url` (YouTube / Drive), `content` (văn bản), `attachment_url` (file đính kèm), `order_no`; có thể kết hợp nhiều loại nội dung |
| US-10 | Là **khách / học viên**, tôi muốn xem danh mục môn học và tìm theo tên | Must | Chỉ hiện môn `PUBLISHED`; tìm theo tên; phân trang |
| US-11 | Là **khách / học viên**, tôi muốn xem chi tiết môn học | Must | Hiện mô tả, danh sách chương và tên bài học, các lớp đang nhận đăng ký (giảng viên, học phí, tiền cọc, ngày khai giảng, số chỗ còn lại); chưa được mở quyền thì không xem được nội dung bài học |

### E3 — Lớp học & phân công
*Bảng: `CLASSES`, `CLASS_DECLINE_REQUEST`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-12 | Là **Admin**, tôi muốn mở lớp cho một môn học và phân công giảng viên | Must | Lớp có môn học, giảng viên, `class_name`, `tuition_fee`, `deposit_amount`, `min_students`, `max_students`, `start_date`, `end_date`; trạng thái ban đầu `UPCOMING`; mỗi lớp có đúng 1 giảng viên; hệ thống tự tạo đề thi cuối kỳ ở trạng thái `DISABLED` (US-29). **[v1.3]** Ngày khai giảng phải cách ngày mở lớp **ít nhất 7 ngày** (Q-84); được mở lớp cho môn đang Nháp, lớp đó không hiện công khai tới khi môn được mở (Q-85) |
| US-13 | Là **giảng viên**, tôi muốn xem các lớp được phân công và học viên trong lớp | Must | Danh sách lớp kèm môn học, thời gian, sĩ số; danh sách học viên kèm trạng thái đăng ký và thanh toán |
| US-14 | Là **giảng viên**, tôi muốn đề xuất không dạy một lớp được phân | Should | Nhập lý do (bắt buộc); tạo `CLASS_DECLINE_REQUEST` trạng thái `PENDING`; chỉ gửi được khi lớp chưa kết thúc; mỗi lớp chỉ có 1 đề xuất đang chờ |
| US-15 | Là **Admin**, tôi muốn duyệt hoặc từ chối đề xuất không dạy | Should | Ghi `admin_id`, `reviewed_at`, trạng thái `APPROVED` / `REJECTED`; nếu duyệt thì Admin phải chọn giảng viên khác cho lớp; nếu từ chối thì giảng viên tiếp tục dạy; giảng viên thấy kết quả |
| US-16 | Là **Admin**, tôi muốn lớp được mở khi đủ sĩ số tối thiểu, bị huỷ và hoàn tiền khi không đủ, và kết thúc lớp | Must | Tới `start_date`, lớp có đủ `min_students` học viên đã cọc hoặc trả đủ thì chuyển `ONGOING`; chưa đủ thì lớp chuyển `CANCELLED` và mỗi học viên được hoàn đúng số tiền đã trả cho lớp đó (cọc hoặc đủ) bằng giao dịch `REFUND`; hết `end_date` thì chuyển `FINISHED`, học viên chỉ xem lại. **[v1.3]** Số tiền hoàn là số học viên **thực trả cho lớp đó sau giảm giá** (G-6); voucher đã dùng cho đơn được trả về ví nếu còn hạn (Q-58) |

### E4 — Đăng ký & thanh toán
*Bảng: `ENROLLMENT`, `STUDENT COURSES DETAIL`, `STUDY`, `PAYMENT`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-17 | Là **học viên**, tôi muốn chọn một hoặc nhiều lớp và tạo một đơn đăng ký | Must | Tạo 1 `ENROLLMENT` (`tuition` = tổng học phí, `deposit` = tổng tiền cọc, `status = PENDING_PAYMENT`, `date_course_enroll`); mỗi lớp tạo 1 dòng `STUDENT COURSES DETAIL` (lưu `tuition_fee` của lớp lúc đăng ký, `status = PENDING`); không đăng ký trùng lớp đã đăng ký; chỉ đăng ký lớp `UPCOMING` còn chỗ; học viên còn đơn chưa trả đủ (`DEPOSITED`) thì không tạo được đơn mới, hệ thống thông báo yêu cầu trả phần còn lại trước. **[v1.3]** Khi tạo đơn học viên chọn **trả đủ** hoặc **đặt cọc**; chỉ đơn trả đủ được khuyến mãi và voucher (US-53, US-56); thông báo nợ tính theo từng lớp (Q-90) |
| US-18 | Là **học viên**, tôi muốn thanh toán đơn đăng ký | Must | Thanh toán qua Stripe chế độ test; khi chạy không có Stripe thì dùng nút "Thanh toán giả lập"; mỗi giao dịch tạo 1 `PAYMENT` (`amount`, `payment_type`, `method`, `transaction_code`, `status`, `paid_at`); chọn trả cọc hoặc trả đủ; đơn đã cọc thì trả tiếp phần còn lại (`REMAINDER`). **[v1.3]** Nút "Thanh toán giả lập" chỉ hiện khi máy chưa cấu hình khoá Stripe test (Q-89); lúc thanh toán, giá khuyến mãi được tính lại theo giờ server (US-53) |
| US-19 | Là **hệ thống**, tôi muốn kích hoạt đơn sau khi thanh toán thành công | Must | `ENROLLMENT` chuyển `DEPOSITED` hoặc `PAID`; các dòng `STUDENT COURSES DETAIL` chuyển `STUDYING`; thêm `STUDY` (học viên, lớp); từ đó học viên được vào bài học và quiz của lớp; đề thi cuối kỳ chỉ mở cho đơn đã `PAID` |
| US-20 | Là **học viên**, tôi muốn huỷ đơn khi chưa thanh toán | Should | Chỉ huỷ khi chưa có `PAYMENT` thành công; đơn và các dòng chi tiết chuyển `CANCELLED`. **[v1.3]** Có hộp xác nhận; đơn đã huỷ không còn giữ chỗ đăng ký, học viên đăng ký lại được chính lớp đó (BR-21) |
| US-21 | Là **học viên**, tôi muốn xem lịch sử đơn đăng ký và thanh toán | Should | Liệt kê đơn, các lớp trong đơn, số tiền đã trả, còn thiếu, trạng thái |
| US-22 | Là **Admin**, tôi muốn theo dõi thanh toán | Should | Danh sách giao dịch, lọc theo trạng thái; xác nhận thủ công giao dịch giả lập; hoàn tiền khi huỷ lớp |

### E5 — Học tập & tiến độ
*Bảng: `STUDENT COURSES DETAIL`, `LESSON_PROGRESS`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-23 | Là **học viên**, tôi muốn xem "Môn học của tôi" | Must | Đọc từ `STUDENT COURSES DETAIL`: các môn đã học và đang học, lớp, giảng viên, trạng thái, tiến độ (`course_process`), điểm quá trình, điểm cuối kỳ |
| US-24 | Là **học viên**, tôi muốn học bài và đánh dấu đã hoàn thành | Must | Mở bài học theo thứ tự chương; nút "Hoàn thành" tạo `LESSON_PROGRESS`; `course_process` = số bài đã hoàn thành / tổng số bài của môn (%) |
| US-25 | Là **giảng viên**, tôi muốn xem tiến độ học của học viên trong lớp | Should | Bảng học viên × tiến độ, sắp xếp được |

### E6 — Ngân hàng câu hỏi
*Bảng: `QUESTIONS`, `QUESTION_OPTION`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-26 | Là **giảng viên**, tôi muốn soạn câu hỏi cho môn học mình dạy | Must | Câu hỏi thuộc một môn học (`course_id`), ghi người soạn (`teacher_id`); `question_type` = trắc nghiệm 1 đáp án / tự luận; `description` là nội dung; ẩn được (`status`); chỉ soạn cho môn có lớp mình được phân |
| US-27 | Là **giảng viên**, tôi muốn nhập phương án và đáp án đúng cho câu trắc nghiệm | Must | Câu trắc nghiệm có tối thiểu 2 phương án và **đúng 1** phương án đúng; câu tự luận không có phương án |
| US-28 | Là **giảng viên**, tôi muốn nhập hàng loạt câu hỏi từ file Excel/CSV | Could | **[v1.3] Gộp vào US-63** (Q-71): nạp ngân hàng câu hỏi bằng Excel theo cùng quy trình với các dữ liệu khác |

### E7 — Đề thi cuối kỳ
*Bảng: `EXAM`, `EXAM_QUESTION`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-29 | Là **hệ thống**, tôi muốn tự tạo đề thi cuối kỳ khi mở lớp | Must | Mỗi lớp có đúng 1 `EXAM` (`class_id` không trùng), trạng thái `DISABLED`, học viên chưa thấy |
| US-30 | Là **Admin**, tôi muốn lên lịch thi | Must | Nhập `exam_name`, `description`, `open_at`, `close_at`, `duration_minutes`, `max_attempts` (mặc định 1); giờ mở trước giờ đóng và nằm trong thời gian học của lớp; đề chuyển `SCHEDULED` |
| US-31 | Là **Admin**, tôi muốn random câu hỏi từ ngân hàng của môn để tạo đề | Must | Chọn số câu trắc nghiệm và số câu tự luận; hệ thống lấy ngẫu nhiên câu `ACTIVE` của môn, không trùng; lưu `EXAM_QUESTION`; điểm chia đều cho các câu; random lại được trước giờ mở đề, sau đó khoá |
| US-32 | Là **Admin / giảng viên**, tôi muốn xem trước đề thi | Should | Xem đề kèm đáp án đúng; học viên không xem được |

### E8 — Làm bài & chấm điểm
*Bảng: `ANSWER`, `ANSWER_DETAIL`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-33 | Là **học viên**, tôi muốn xem đề thi cuối kỳ của lớp | Must | Chỉ hiện khi đã được mở quyền; hiện trạng thái: Chưa mở / Đang mở / Đã đóng / Đã làm / Đã có điểm |
| US-34 | Là **học viên**, tôi muốn làm bài và nộp bài | Must | Tạo `ANSWER` (`attempt_no` ≤ `max_attempts`); câu trắc nghiệm dùng radio, tự luận dùng ô nhập; lưu ngay vào `ANSWER_DETAIL`; tải lại trang vẫn giữ bài; hết giờ thì tự nộp; phải đóng đủ học phí (đơn `PAID`) mới được thi, mới cọc thì không được thi |
| US-35 | Là **hệ thống**, tôi muốn tự chấm câu trắc nghiệm khi nộp bài | Must | Câu trắc nghiệm đúng khi phương án đã chọn (`chosen_option_id`) là phương án đúng; ghi `is_correct`, `point_earned`; còn câu tự luận thì bài ở `SUBMITTED` (chờ chấm), không còn thì `GRADED` |
| US-36 | Là **giảng viên**, tôi muốn chấm câu tự luận | Must | Nhập `point_earned` (≤ điểm của câu) và `teacher_comment`; ghi `graded_by`, `graded_at`; chấm xong mọi câu thì bài chuyển `GRADED`, `score` = tổng `point_earned` |
| US-37 | Là **giảng viên**, tôi muốn công bố đáp án và điểm | Must | Chỉ công bố khi mọi bài đã `GRADED`; ghi `answers_published_at`; trước đó học viên không xem được điểm và đáp án |
| US-38 | Là **hệ thống**, tôi muốn ghi điểm cuối kỳ vào hồ sơ học viên | Must | Khi công bố, ghi `last_exam_point` vào `STUDENT COURSES DETAIL` (lấy lần làm có điểm cao nhất nếu làm nhiều lần) |
| US-39 | Là **giảng viên**, tôi muốn xem bảng điểm của lớp | Should | Điểm quá trình, điểm cuối kỳ; mở được chi tiết bài làm từng học viên |
| US-40 | Là **giảng viên**, tôi muốn xuất bảng điểm ra Excel | Could | **[v1.3] Gộp vào US-62** (Q-71): bảng điểm là một trong các bảng xuất Excel |

### E9 — Quiz theo chương
*Bảng: `QUIZ`, `QUIZ_QUESTION`, `QUIZ_OPTION`, `QUIZ_RESULT`, `QUIZ_RESULT_DETAIL`, `QUIZ_FEEDBACK`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-41 | Là **giảng viên**, tôi muốn tạo quiz cho từng chương của lớp tôi dạy | Must | Mỗi chương có đúng 1 quiz trong mỗi lớp (`UQ(class_id, section_id)`); khi soạn **bắt buộc chọn dạng**: *trắc nghiệm* (các câu `QUIZ_QUESTION` có `point`, mỗi câu có các `QUIZ_OPTION` với đúng 1 đáp án đúng; có `time_limit`) hoặc *nộp file* (mô tả đề, file đề `attachment_url`, hạn nộp `due_at`); đổi dạng được khi quiz còn `DRAFT`, đã publish (`PUBLISHED`) thì không đổi dạng; quiz đã publish vẫn sửa được khi chưa có học viên nào vào làm; có bài làm đầu tiên thì **khoá hẳn**: không sửa, không nhân bản |
| US-42 | Là **học viên**, tôi muốn làm quiz | Must | Chỉ khi đã được mở quyền vào lớp và quiz đã publish; quiz trắc nghiệm làm tối đa **2 lần** (`attempt_no` ≤ `max_attempts`), mỗi lần trong `time_limit`; quiz nộp file nộp **1 lần**, trước `due_at`, file theo NFR-05 |
| US-43 | Là **hệ thống / giảng viên**, tôi muốn chấm quiz | Must | Quiz trắc nghiệm: hệ thống tự chấm khi nộp, `score` = tổng `point_earned`; quiz nộp file: giảng viên của lớp nhập `score` và `teacher_comment`, bài chuyển `GRADED` |
| US-44 | Là **học viên**, tôi muốn xem điểm quiz | Must | Điểm quiz trắc nghiệm hiện ngay sau khi nộp, điểm của quiz là điểm **lần làm sau cùng**; điểm quiz nộp file hiện sau khi giảng viên chấm; điểm quá trình (`middle_exam_point`) = trung bình điểm quiz các chương của lớp |
| US-50 | Là **giảng viên / Admin**, tôi muốn xử lý sai sót của quiz đã khoá | Should | Khi học viên báo câu hỏi hoặc đáp án của quiz có sai sót, giảng viên gửi báo sai sót cho Admin (`QUIZ_FEEDBACK`, trạng thái `PENDING`); Admin điều chỉnh điểm các bài làm bị ảnh hưởng (ghi `adjust_note`), **không sửa nội dung quiz**; báo sai sót chuyển `RESOLVED` hoặc `REJECTED`, giảng viên thấy kết quả; điểm quá trình được tính lại |

### E10 — Lương & thống kê
*Bảng: `SALARY`, `TEACHER`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-45 | Là **Admin**, tôi muốn tính lương tháng cho giảng viên | Must | **[v1.3] Đổi công thức (Q-50, Q-95):** lương = `salary_coefficient` × số giờ dạy trong tháng × lương theo giờ, làm tròn xuống tới đồng; khuyến mãi không ảnh hưởng lương. Lương theo giờ **một mức chung**, lưu ở `SALARY_CONFIG` có ngày hiệu lực (Q-83); giảng viên khác nhau qua hệ số (thâm niên). Admin đặt **lịch học** theo tuần cho lớp → hệ thống sinh buổi học (`CLASS_SESSION`); Admin cho nghỉ buổi, sửa chấm công (bắt buộc lý do). **Giảng viên tự chấm công**: "Vào ca" từ 15 phút trước giờ bắt đầu tới hết giờ, "Ra ca" khi dạy xong (giờ server). Số phút dạy = phần giao nhau giữa [vào, ra] và [giờ bắt đầu, giờ kết thúc] theo lịch: đi muộn, về sớm bị trừ; vào sớm, về muộn không cộng. Quên "Ra ca": tạm tính tới giờ kết thúc và đánh dấu để Admin xem lại (G-13). Lưu `SALARY` (hệ số, tổng phút, lương theo giờ đã dùng) trạng thái `DRAFT` |
| US-46 | Là **Admin**, tôi muốn duyệt bảng lương và đánh dấu đã trả | Should | `DRAFT` → `APPROVED` → `PAID`; đã duyệt thì không tính lại |
| US-47 | Là **giảng viên**, tôi muốn xem bảng lương của mình | Should | Chỉ thấy bảng lương đã duyệt của chính mình, có chi tiết cách tính |
| US-48 | Là **Admin**, tôi muốn xem bảng tổng quan hệ thống | Should | Số người dùng theo vai trò, số môn học, lớp đang mở, số đơn đăng ký, tổng tiền đã thu, tổng lương tháng |
| US-49 | Là **giảng viên**, tôi muốn xem bảng tổng quan của mình | Could | Lớp đang dạy, số học viên, bài chờ chấm, quiz và đề thi sắp tới |

### E11 — Khuyến mãi & voucher *(v1.3)*
*Bảng (ERD v1.2, chờ Q-91): `PROMOTION`, `PROMOTION_COURSE`, `VOUCHER`, `VOUCHER_COURSE`, `STUDENT_VOUCHER`, `REFERRAL`*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-51 | Là **Admin**, tôi muốn tạo và quản lý chương trình khuyến mãi theo môn học | Must | Có tên, mô tả, ngày giờ bắt đầu và kết thúc; giảm theo % (có mức tối đa) hoặc số tiền cố định (Q-43); chọn nhiều môn, áp cho mọi lớp đang nhận đăng ký của môn, kể cả lớp mở sau (Q-42); một môn không thuộc hai chương trình trùng thời gian, trùng thì báo tên chương trình đang trùng (Q-44); không giới hạn số suất (Q-47); trạng thái Nháp / Sắp diễn ra / Đang diễn ra / Đã kết thúc / Đã huỷ, ba trạng thái giữa tính theo giờ server; đã bắt đầu thì không sửa mức giảm, chỉ kết thúc sớm hoặc thêm môn. **[Chờ PO]** xoá hay chỉ huỷ khi đã có đơn dùng (Q-92) |
| US-52 | Là **khách / học viên**, tôi muốn thấy môn đang khuyến mãi theo kiểu Udemy | Must | Ở thẻ môn (trang chủ, danh mục), trang chi tiết môn và giỏ đăng ký: giá gốc gạch ngang, giá sau giảm, nhãn "−20%" (giảm số tiền thì quy ra % làm tròn tới hàng đơn vị, Q-43), dòng đếm ngược "Còn 2 ngày 04:12:09 với giá này"; còn dưới 24 giờ thì đổi màu cảnh báo và có chữ "Sắp hết hạn" (NFR-12); khách chưa đăng nhập cũng thấy; thời gian lấy theo giờ server (Q-48) |
| US-53 | Là **hệ thống**, tôi muốn áp giá khuyến mãi cho đơn trả đủ | Must | Chỉ đơn chọn **trả đủ** được giảm; chọn đặt cọc thì mọi lớp tính giá gốc (Q-46); tiền giảm làm tròn xuống tới đồng, giá sau giảm không âm; mỗi dòng `STUDENT COURSES DETAIL` lưu giá gốc, số giảm, chương trình đã dùng, số phải trả; đơn chưa thanh toán thì giá chỉ là tạm tính: lúc thanh toán còn trong thời gian khuyến mãi thì giữ giá giảm, đã hết thì về giá gốc và báo số tiền mới trước khi trả (Q-45) |
| US-54 | Là **Admin**, tôi muốn tạo voucher và tặng cho học viên | Must | Voucher **môn** (chọn danh sách môn) hoặc **hoá đơn** (có giá trị đơn tối thiểu); giảm % (có mức tối đa) hoặc số tiền; ngày bắt đầu và hết hạn (Q-57); tặng cho một học viên hoặc nhiều học viên một lúc (chọn trong danh sách hoặc nạp Excel, US-63) (Q-55, Q-60); huỷ được mẫu voucher chưa ai dùng |
| US-55 | Là **học viên**, tôi muốn xem ví voucher | Must | Mục "Ví voucher" trong menu học viên, chia ba nhóm: còn dùng được, đã dùng, hết hạn; mỗi voucher hiện mức giảm, điều kiện, hạn dùng, các môn áp dụng (Q-59) |
| US-56 | Là **học viên**, tôi muốn dùng voucher khi đăng ký | Must | Chỉ đơn trả đủ dùng được voucher (Q-57); mỗi đơn tối đa 1 voucher; kiểm tra hạn dùng, đơn tối thiểu, môn áp dụng; **không cộng dồn** với khuyến mãi (Q-52, Q-53, BR-28); giỏ hiện hai tổng tiền để học viên so sánh và tự chọn; voucher hoá đơn được chia cho từng lớp theo tỉ lệ giá gốc (G-7); hoá đơn ghi rõ từng dòng giảm; voucher được giữ cho đơn khi tạo đơn và trả về ví khi đơn chưa thanh toán bị huỷ (Q-58). **[G-8, theo đề xuất Q-97]** voucher môn chỉ bỏ khuyến mãi của các lớp thuộc môn áp dụng; voucher hoá đơn bỏ mọi khuyến mãi trong đơn |
| US-57 | Là **học viên**, tôi muốn giới thiệu bạn bè bằng mã giới thiệu | ~~Should~~ **Ngoài phạm vi (05/12)** | Mỗi học viên có một mã riêng; người mới nhập mã khi đăng ký tài khoản và nhận ngay voucher hoá đơn giảm 100.000 ₫; người giới thiệu nhận voucher hoá đơn giảm 100.000 ₫ khi người kia trả đủ đơn đầu tiên, tối đa 10 lượt; không tự giới thiệu mình; mỗi email chỉ được giới thiệu một lần (Q-56) |
| US-58 | Là **hệ thống**, tôi muốn xử lý ưu đãi khi huỷ đơn hoặc huỷ lớp | Must | Đơn chưa thanh toán bị huỷ: voucher trả về ví nếu còn hạn; lớp bị huỷ vì không đủ sĩ số: hoàn đúng số đã trả cho lớp sau giảm (G-6) và trả voucher về ví nếu còn hạn (Q-58); ưu đãi không làm thay đổi quy tắc chặn đơn mới khi còn nợ (Q-61, BR-22) |

### E12 — Thống kê & báo cáo *(v1.3)*
*Bảng: `PAYMENT`, `SALARY`, `ENROLLMENT`, `STUDENT COURSES DETAIL`, `CLASSES`; mới: `EXPENSE` (chờ Q-91)*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-59 | Là **Admin**, tôi muốn ghi các khoản chi khác ngoài lương | Must | Nhập ngày, loại chi, số tiền, ghi chú; ghi người nhập; nhập sai thì huỷ (không xoá, BR-19); nhập được từ Excel (US-63) (Q-62) |
| US-60 | Là **Admin**, tôi muốn xem thu, chi, lợi nhuận theo tháng, quý và năm | Must | Thu tính theo ngày thanh toán thành công; hoàn tiền trừ vào thu ra **thu thuần** (Q-62, Q-63); tách thu đơn mới, thu phần còn lại của đơn cũ, hoàn tiền (**[G-9, theo đề xuất Q-98]**: thu từ đơn mới · thu phần còn lại của đơn tháng trước · hoàn tiền · tổng thu thuần); chi = lương đã trả tính theo tháng của bảng lương + khoản chi khác còn hiệu lực; năm dương lịch, chọn năm; màn theo quý (mở ra 3 tháng) và theo năm; cột lợi nhuận và "% so với kỳ trước" (Q-64); biểu đồ cột nhóm thu – chi kèm đường lợi nhuận, thu theo tháng dạng đường (Q-68); nút Biểu đồ / Bảng / Cả hai, mặc định cả hai; mọi Admin xem được (Q-69) |
| US-61 | Là **Admin**, tôi muốn xem số liệu theo từng môn học để quyết định giữ hay ngừng môn | Must | Số học viên khác nhau đã cọc hoặc trả đủ (không tính đơn huỷ, đã hoàn), kèm cột lượt đăng ký và số đã hoàn thành (Q-65); doanh thu thuần, số lớp đã mở / bị huỷ vì không đủ sĩ số, tỉ lệ lấp đầy chỗ (Q-67); lọc theo ngày khai giảng trong năm hoặc quý; Admin nhập ngưỡng (mặc định dưới 10 học viên trong 12 tháng), môn dưới ngưỡng có nhãn "Cân nhắc ngừng"; Admin chuyển môn sang Ngừng ngay từ màn này, không xoá (Q-66); biểu đồ cột ngang có vạch ngưỡng và cột chồng 100% cho cơ cấu doanh thu (Q-68) |

### E13 — Nhập xuất dữ liệu *(v1.3)*
*Bảng mới: `IMPORT_LOG` (chờ Q-91)*

| Mã | User story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-62 | Là **Admin**, tôi muốn xuất dữ liệu ra Excel | Must | Xuất được các bảng ở Q-71: tài khoản, môn học + chương + bài học, lớp, ngân hàng câu hỏi, khuyến mãi, voucher, khoản chi khác, tham số lương, giao dịch, điểm, bảng lương, các bảng thống kê; file xuất đúng bộ lọc đang chọn; dòng tiêu đề tiếng Việt, cố định dòng đầu, định dạng sẵn cột tiền và ngày (Q-73); thống kê mỗi loại một sheet, **không** kèm biểu đồ (Q-77). Thay cho US-40 |
| US-63 | Là **Admin**, tôi muốn nạp file Excel để thêm hoặc sửa dữ liệu gốc | Must | Chỉ các dữ liệu được phép nạp ở Q-71 (tài khoản giảng viên / học viên, môn học + chương + bài học, lớp, câu hỏi, khuyến mãi, voucher và danh sách tặng, khoản chi khác, tham số lương); tải được file mẫu, mỗi dòng có cột mã để nhận ra dòng cũ / mới; nhận `.xlsx`, `.csv` UTF-8, tối đa 5 MB hoặc 5.000 dòng (Q-73); nạp xong hiện **xem trước**: số dòng thêm, sửa, lỗi theo từng dòng; chỉ khi không còn lỗi mới "Áp dụng", mọi thay đổi trong **một transaction**, không áp dụng một phần (Q-72); dòng biến mất khỏi file không bị xoá (BR-19); mọi quy tắc nghiệp vụ áp dụng như khi nhập trên giao diện. Dữ liệu chỉ xuất (giao dịch, điểm, bảng lương đã duyệt, thống kê) không nạp lại được (Q-71). Thay cho US-28. **[G-10, theo đề xuất Q-96]** thống kê chỉ xuất, không nạp lại |
| US-64 | Là **Admin**, tôi muốn xem lịch sử nạp dữ liệu | Must | Mỗi lần nạp (kể cả thất bại) lưu: người nạp, thời điểm, loại dữ liệu, tên file, số dòng thêm / sửa, kết quả, lỗi, và giá trị **trước / sau** của từng ô bị sửa (Q-70, Q-74); màn "Lịch sử nạp dữ liệu" lọc theo loại và ngày, mở được chi tiết thay đổi |
| US-65 | Là **Admin**, tôi muốn xuất báo cáo ra PDF | Must | Mọi màn thống kê và bảng danh sách ở trang Admin có nút "Xuất PDF" theo đúng bộ lọc (Q-75); báo cáo thống kê do **server tạo** và kèm cả biểu đồ lẫn bảng; bảng danh sách thường được phép dùng trang in của trình duyệt (Q-76); khổ A4, bảng nhiều cột thì để ngang; đầu trang: tên trung tâm, tên báo cáo, bộ lọc, thời gian xuất, người xuất; cuối trang: số trang; font hiển thị đúng tiếng Việt; cuối báo cáo thống kê có ô ký "Người lập / Người duyệt" |

**Tổng cộng: 65 user story** (Must: 47 · Should: 14 · Could: 4; v1.3 thêm US-51 → US-65). Hai story Could US-28 và US-40 được gộp vào US-63 và US-62 nên **còn 63 story phải làm** (Could còn 2). Việc tái cấu trúc mã theo kiến trúc 3 lớp là yêu cầu phi chức năng NFR-13, không phải user story.

---

## 7. Chức năng hệ thống

Danh sách dưới đây liệt kê **mọi chức năng hệ thống phải cung cấp**, chia theo 13 phân hệ tương ứng 13 epic. Mỗi chức năng có mã `FR-m.n`, tác nhân sử dụng, mức ưu tiên và user story chứa tiêu chí chấp nhận. Tổng cộng **93 chức năng** (v1.3 thêm phân hệ 11 → 13 với 21 chức năng; FR-6.4 và FR-8.10 được gộp vào phân hệ 13).

### 7.1 Phân hệ 1 — Tài khoản & phân quyền

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-1.1 | Đăng ký tài khoản học viên bằng email và mật khẩu | Khách | Must | US-01 |
| FR-1.2 | Đăng nhập, đăng xuất, duy trì phiên đăng nhập | Mọi người dùng | Must | US-02 |
| FR-1.3 | Từ chối đăng nhập với tài khoản bị khoá | Hệ thống | Must | US-02 |
| FR-1.4 | Kiểm tra quyền theo ba vai trò trên mọi trang và API; hiện trang 403 khi truy cập trái phép | Hệ thống | Must | US-03 |
| FR-1.5 | Hiện menu và trang chủ riêng cho từng vai trò | Hệ thống | Must | US-02, US-03 |
| FR-1.6 | Xem và sửa hồ sơ cá nhân | Mọi người dùng | Should | US-04 |
| FR-1.7 | Đổi mật khẩu (phải nhập mật khẩu cũ) | Mọi người dùng | Should | US-04 |
| FR-1.8 | Xem danh sách tài khoản, lọc theo vai trò | Admin | Must | US-05 |
| FR-1.9 | Tạo tài khoản giảng viên và tài khoản Admin | Admin | Must | US-05 |
| FR-1.10 | Sửa hệ số lương của giảng viên | Admin | Must | US-05 |
| FR-1.11 | Khoá và mở khoá tài khoản | Admin | Must | US-05 |
| FR-1.12 | Đặt lại mật khẩu qua liên kết gửi tới email | Mọi người dùng | Could | US-06 |

### 7.2 Phân hệ 2 — Môn học & nội dung

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-2.1 | Tạo, sửa môn học; đổi trạng thái nháp / đang mở / ngừng | Admin | Must | US-07 |
| FR-2.2 | Thêm, sửa, xoá và sắp xếp thứ tự chương của môn học | Admin | Must | US-08 |
| FR-2.3 | Thêm, sửa, xoá và sắp xếp bài học (link video, văn bản, file đính kèm) | Admin | Must | US-09 |
| FR-2.4 | Tải lên và tải về file đính kèm, có kiểm tra quyền, dung lượng và định dạng | Admin, Học viên | Must | US-09 |
| FR-2.5 | Danh mục môn học đang mở: tìm theo tên, phân trang | Khách, Học viên | Must | US-10 |
| FR-2.6 | Trang chi tiết môn học: mô tả, chương, tên bài học, các lớp đang nhận đăng ký | Khách, Học viên | Must | US-11 |

### 7.3 Phân hệ 3 — Lớp học & phân công

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-3.1 | Mở lớp cho một môn học: học phí, tiền cọc, sĩ số tối thiểu / tối đa, thời gian học | Admin | Must | US-12 |
| FR-3.2 | Phân công và đổi giảng viên của lớp | Admin | Must | US-12, US-15 |
| FR-3.3 | Xem các lớp được phân công và danh sách học viên của lớp | Giảng viên | Must | US-13 |
| FR-3.4 | Gửi đề xuất không dạy một lớp, kèm lý do | Giảng viên | Should | US-14 |
| FR-3.5 | Duyệt hoặc từ chối đề xuất không dạy | Admin | Should | US-15 |
| FR-3.6 | Chốt sĩ số tại ngày khai giảng: đủ thì mở lớp, thiếu thì huỷ lớp | Hệ thống | Must | US-16 |
| FR-3.7 | Hoàn tiền cho học viên khi lớp bị huỷ | Hệ thống | Must | US-16 |
| FR-3.8 | Kết thúc lớp khi hết thời gian học; học viên chỉ còn quyền xem lại | Hệ thống | Must | US-16 |

### 7.4 Phân hệ 4 — Đăng ký & thanh toán

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-4.1 | Chọn một hoặc nhiều lớp và tạo đơn đăng ký | Học viên | Must | US-17 |
| FR-4.2 | Kiểm tra điều kiện đăng ký: lớp còn nhận, còn chỗ, chưa đăng ký lớp đó, không còn nợ đơn trước | Hệ thống | Must | US-17 |
| FR-4.3 | Thanh toán qua Stripe (chế độ test): trả cọc, trả đủ, trả phần còn lại | Học viên | Must | US-18 |
| FR-4.4 | Thanh toán giả lập khi không dùng Stripe | Học viên | Must | US-18 |
| FR-4.5 | Xác nhận thanh toán, kích hoạt đơn và mở quyền vào lớp | Hệ thống | Must | US-19 |
| FR-4.6 | Huỷ đơn chưa thanh toán | Học viên | Should | US-20 |
| FR-4.7 | Xem lịch sử đơn đăng ký và thanh toán | Học viên | Should | US-21 |
| FR-4.8 | Xem danh sách giao dịch, lọc theo trạng thái, xác nhận thủ công giao dịch giả lập | Admin | Should | US-22 |

### 7.5 Phân hệ 5 — Học tập & tiến độ

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-5.1 | Trang "Môn học của tôi": lớp, giảng viên, trạng thái, tiến độ, điểm | Học viên | Must | US-23 |
| FR-5.2 | Xem nội dung bài học của lớp đã được mở quyền | Học viên | Must | US-24 |
| FR-5.3 | Đánh dấu bài học đã hoàn thành và tính tiến độ | Học viên | Must | US-24 |
| FR-5.4 | Bảng tiến độ học của học viên trong lớp | Giảng viên | Should | US-25 |

### 7.6 Phân hệ 6 — Ngân hàng câu hỏi

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-6.1 | Thêm, sửa, ẩn câu hỏi trắc nghiệm và tự luận của môn mình dạy | Giảng viên | Must | US-26 |
| FR-6.2 | Nhập phương án và đáp án đúng cho câu trắc nghiệm, có kiểm tra hợp lệ | Giảng viên | Must | US-27 |
| FR-6.3 | Khoá sửa câu hỏi đã nằm trong bài làm | Hệ thống | Must | US-26 (BR-23) |
| FR-6.4 | Nhập hàng loạt câu hỏi từ file Excel / CSV | Giảng viên | Could | US-28 |

### 7.7 Phân hệ 7 — Đề thi cuối kỳ

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-7.1 | Tự tạo đề thi cuối kỳ ở trạng thái chưa mở khi lớp được mở | Hệ thống | Must | US-29 |
| FR-7.2 | Lên lịch thi: giờ mở, giờ đóng, thời lượng, số lần làm | Admin | Must | US-30 |
| FR-7.3 | Random câu hỏi từ ngân hàng của môn để tạo đề; random lại được trước giờ mở đề | Admin | Must | US-31 |
| FR-7.4 | Xem trước đề thi kèm đáp án đúng | Admin, Giảng viên | Should | US-32 |
| FR-7.5 | Tự mở và đóng đề theo lịch | Hệ thống | Must | US-30, US-33 |

### 7.8 Phân hệ 8 — Làm bài & chấm điểm

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-8.1 | Xem đề thi của lớp và trạng thái của đề | Học viên | Must | US-33 |
| FR-8.2 | Làm bài có đồng hồ đếm ngược; lưu từng câu ngay; làm tiếp được sau khi tải lại trang | Học viên | Must | US-34 |
| FR-8.3 | Nộp bài; tự nộp khi hết giờ; giới hạn số lần làm; chặn khi chưa đóng đủ học phí | Học viên, Hệ thống | Must | US-34 |
| FR-8.4 | Tự chấm câu trắc nghiệm khi nộp bài | Hệ thống | Must | US-35 |
| FR-8.5 | Chấm câu tự luận: nhập điểm và nhận xét | Giảng viên | Must | US-36 |
| FR-8.6 | Công bố đáp án và điểm của đề thi | Giảng viên | Must | US-37 |
| FR-8.7 | Ghi điểm cuối kỳ vào hồ sơ học viên | Hệ thống | Must | US-38 |
| FR-8.8 | Xem điểm, bài làm và đáp án đúng sau khi công bố | Học viên | Must | US-37 |
| FR-8.9 | Bảng điểm của lớp, mở được chi tiết từng bài làm | Giảng viên | Should | US-39 |
| FR-8.10 | Xuất bảng điểm ra file Excel | Giảng viên | Could | US-40 |

### 7.9 Phân hệ 9 — Quiz theo chương

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-9.1 | Soạn quiz cho một chương của lớp: chọn dạng, soạn câu trắc nghiệm hoặc đề nộp file | Giảng viên | Must | US-41 |
| FR-9.2 | Publish quiz; khoá hẳn quiz khi đã có học viên vào làm | Giảng viên, Hệ thống | Must | US-41 |
| FR-9.3 | Làm quiz trắc nghiệm: tối đa 2 lần, có giới hạn thời gian | Học viên | Must | US-42 |
| FR-9.4 | Nộp file cho quiz nộp file: 1 lần, trước hạn nộp | Học viên | Must | US-42 |
| FR-9.5 | Tự chấm quiz trắc nghiệm khi nộp | Hệ thống | Must | US-43 |
| FR-9.6 | Chấm bài nộp file: nhập điểm và nhận xét | Giảng viên | Must | US-43 |
| FR-9.7 | Xem điểm quiz; tính điểm quá trình từ điểm các quiz | Học viên, Hệ thống | Must | US-44 |
| FR-9.8 | Gửi báo sai sót của quiz cho Admin | Giảng viên | Should | US-50 |
| FR-9.9 | Xử lý báo sai sót: điều chỉnh điểm các bài làm bị ảnh hưởng | Admin | Should | US-50 |

### 7.10 Phân hệ 10 — Lương & thống kê

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-10.1 | Cấu hình tham số lương có ngày hiệu lực (`SALARY_CONFIG`, Q-83). **[v1.3]** Tham số mới: lương theo giờ, một mức chung (Q-95 (a)) | Admin | Must | US-45 |
| FR-10.2 | Tính lương tháng = hệ số × số giờ dạy × lương theo giờ; giờ dạy theo lịch và chấm công (**[v1.3]** Q-50, Q-95: lịch học sinh buổi, giảng viên tự chấm công, tính phút trong khung giờ) | Admin | Must | US-45 |
| FR-10.3 | Duyệt bảng lương và đánh dấu đã trả | Admin | Should | US-46 |
| FR-10.4 | Xem bảng lương của mình kèm chi tiết cách tính | Giảng viên | Should | US-47 |
| FR-10.5 | Bảng tổng quan của Admin: người dùng, môn học, lớp, đơn đăng ký, tiền đã thu, tổng lương | Admin | Should | US-48 |
| FR-10.6 | Bảng tổng quan của giảng viên: lớp đang dạy, bài chờ chấm, quiz và đề thi sắp tới | Giảng viên | Could | US-49 |

### 7.11 Phân hệ 11 — Khuyến mãi & voucher *(v1.3)*

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-11.1 | Tạo, sửa, kết thúc sớm, huỷ chương trình khuyến mãi; chọn môn áp dụng; chặn trùng thời gian | Admin | Must | US-51 |
| FR-11.2 | Hiện giá gốc, giá sau giảm, % giảm, đếm ngược ở thẻ môn, chi tiết môn, giỏ | Khách, Học viên | Must | US-52 |
| FR-11.3 | Tính giá khuyến mãi khi tạo đơn trả đủ và tính lại lúc thanh toán | Hệ thống | Must | US-53 |
| FR-11.4 | Tạo, huỷ mẫu voucher môn và voucher hoá đơn | Admin | Must | US-54 |
| FR-11.5 | Tặng voucher cho một hoặc nhiều học viên | Admin | Must | US-54 |
| FR-11.6 | Xem ví voucher theo ba nhóm | Học viên | Must | US-55 |
| FR-11.7 | Chọn voucher ở giỏ, so sánh với khuyến mãi, chia voucher hoá đơn cho từng lớp | Học viên, Hệ thống | Must | US-56 |
| FR-11.8 | Trả voucher về ví khi huỷ đơn chưa thanh toán hoặc huỷ lớp | Hệ thống | Must | US-58 |
| FR-11.9 | Hoàn tiền theo số đã trả sau giảm khi huỷ lớp | Hệ thống | Must | US-58 |
| FR-11.10 | Mã giới thiệu: nhập khi đăng ký tài khoản, tự tặng voucher cho hai bên | Học viên, Hệ thống | Should | US-57 |

### 7.12 Phân hệ 12 — Thống kê & báo cáo *(v1.3)*

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-12.1 | Ghi, huỷ khoản chi khác | Admin | Must | US-59 |
| FR-12.2 | Thống kê thu, chi, lợi nhuận theo tháng trong quý và theo quý | Admin | Must | US-60 |
| FR-12.3 | Thống kê thu, chi, lợi nhuận theo năm, so với kỳ trước | Admin | Must | US-60 |
| FR-12.4 | Thống kê theo môn: học viên, doanh thu thuần, lớp mở / huỷ, tỉ lệ lấp đầy, nhãn "Cân nhắc ngừng" | Admin | Must | US-61 |
| FR-12.5 | Chuyển đổi Biểu đồ / Bảng / Cả hai cho mọi thống kê | Admin | Must | US-60, US-61 |

### 7.13 Phân hệ 13 — Nhập xuất dữ liệu *(v1.3)*

| Mã | Chức năng | Tác nhân | Ưu tiên | User story |
|---|---|---|---|---|
| FR-13.1 | Xuất Excel các bảng dữ liệu Admin theo bộ lọc đang chọn | Admin | Must | US-62 |
| FR-13.2 | Xuất Excel các bảng thống kê, mỗi thống kê một sheet | Admin | Must | US-62 |
| FR-13.3 | Tải file mẫu và nạp file Excel / CSV, xem trước kết quả và lỗi theo dòng | Admin | Must | US-63 |
| FR-13.4 | Áp dụng file đã kiểm tra trong một transaction | Admin | Must | US-63 |
| FR-13.5 | Ghi và xem lịch sử nạp dữ liệu kèm giá trị trước / sau | Admin | Must | US-64 |
| FR-13.6 | Xuất PDF báo cáo thống kê (server tạo, kèm biểu đồ) và bảng danh sách | Admin | Must | US-65 |

---

## 8. Quy tắc nghiệp vụ

Quy tắc nghiệp vụ là những điều hệ thống luôn phải tuân theo, bất kể chức năng nào đang chạy.

### 8.1 Từ sơ đồ và câu trả lời của PO

| Mã | Quy tắc | Nguồn |
|---|---|---|
| BR-01 | Một môn học có nhiều chương, mỗi chương có nhiều bài học; một môn học được mở thành nhiều lớp | Sơ đồ |
| BR-02 | `USER` là bảng cha; mỗi người dùng thuộc đúng một trong ba bảng con `ADMIN`, `TEACHER`, `STUDENT` (cùng `user_id`); bảng con dùng chung các cột của `USER` và có thể có cột riêng | Q-04, Q-06 |
| BR-03 | Email của mỗi tài khoản là duy nhất | Sơ đồ |
| BR-04 | Học viên tự đăng ký tài khoản; Admin tạo tài khoản giảng viên và tài khoản Admin khác; Admin đầu tiên có sẵn khi khởi tạo | Q-05, Q-35 |
| BR-05 | Admin tạo môn học, soạn chương và bài học, mở lớp và phân công giảng viên | Q-01, Q-08, Q-09, Q-35 |
| BR-06 | Mỗi lớp có đúng một giảng viên; giảng viên có thể đề xuất không dạy lớp được phân (có lý do), Admin duyệt hoặc từ chối | Q-10 |
| BR-07 | Học phí và tiền cọc đặt ở lớp; đơn đăng ký lưu lại số tiền thực tế | Q-11 |
| BR-08 | Lớp có sĩ số tối đa (hết chỗ thì không nhận đăng ký) và sĩ số tối thiểu tính theo số học viên đã cọc hoặc trả đủ; tới ngày khai giảng chưa đủ thì huỷ lớp và hoàn tiền | Q-11, Q-27, Q-32 |
| BR-09 | `ENROLLMENT` là một lần đăng ký của một học viên, có thể gồm nhiều lớp; `STUDENT COURSES DETAIL` lưu từng lớp trong đơn; `STUDY` là quan hệ học viên ↔ lớp | Q-12 |
| BR-10 | Đã cọc hoặc trả đủ thì học viên được mở quyền vào lớp (bài học, quiz); phải trả đủ học phí mới được thi cuối kỳ | Sơ đồ, Q-13, Q-27 |
| BR-11 | Câu hỏi thuộc môn học, do giảng viên soạn; có 2 loại: trắc nghiệm 1 đáp án và tự luận | Q-16, Q-17, Q-37 |
| BR-12 | Mỗi lớp có đúng 1 đề thi cuối kỳ, được tạo sẵn khi mở lớp ở trạng thái chưa mở; Admin định ngày thi trước | Q-19, Q-20 |
| BR-13 | Admin random câu hỏi từ ngân hàng của môn để tạo đề; mọi học viên trong lớp làm cùng một đề | Q-02, Q-18 |
| BR-14 | Điểm của đề chia đều cho các câu | Q-19 |
| BR-15 | Câu trắc nghiệm hệ thống tự chấm; câu tự luận giảng viên chấm | Q-21 |
| BR-16 | Học viên chỉ xem được đáp án đúng và điểm sau khi giảng viên chấm xong và công bố | Q-22 |
| BR-17 | Mỗi chương có 1 quiz trong mỗi lớp, do giảng viên đứng lớp soạn; quiz là dạng trắc nghiệm (làm tối đa 2 lần, lấy điểm lần sau cùng) hoặc dạng nộp file (1 lần, có hạn nộp); câu hỏi và đáp án quiz thuộc riêng quiz đó | Yêu cầu ngày 23/10, Q-29, Q-38 |
| BR-18 | Admin tính lương giảng viên = hệ số lương × số giờ dạy × lương theo giờ; giờ dạy theo lịch dạy và chấm công thực tế (tính phút trong khung giờ của lịch, vào sớm / về muộn không cộng); khuyến mãi không ảnh hưởng lương **[v1.3, Q-95]** | Q-07, Q-31, Q-50, Q-95 |

### 8.2 Bổ sung để hệ thống chạy được

| Mã | Quy tắc | Lý do |
|---|---|---|
| BR-19 | Không xoá hẳn dữ liệu đã có lịch sử (môn học đã có lớp, lớp đã có học viên, câu hỏi đã có bài làm); dùng trạng thái để ẩn | Giữ toàn vẹn bài làm và báo cáo |
| BR-20 | Giảng viên chỉ thao tác trên lớp mình được phân công và câu hỏi của môn mình dạy | Bảo mật |
| BR-21 | Mỗi học viên chỉ có một đăng ký còn hiệu lực cho mỗi lớp (`UQ(student_id, class_id)`) | Tránh đăng ký, thanh toán trùng |
| BR-22 | Học viên còn đơn đăng ký chưa trả đủ học phí thì không được tạo đơn đăng ký mới | Theo Q-27 |
| BR-23 | Quiz đã có học viên vào làm thì khoá hẳn: không sửa, không nhân bản; sai sót được xử lý bằng cách Admin điều chỉnh điểm (US-50). Câu hỏi của ngân hàng đề thi đã nằm trong bài làm cũng không sửa được nội dung và đáp án, chỉ ẩn được | Theo Q-29; bài làm cũ không bị đổi nghĩa |
| BR-24 | Đáp án đúng không được gửi về trình duyệt khi học viên đang làm bài | Chống xem đáp án bằng công cụ trình duyệt |
| BR-25 | Mọi mốc thời gian (mở đề, nộp bài, hết giờ, thanh toán) lấy theo giờ server | Chống chỉnh giờ máy |

### 8.3 Bổ sung ở v1.3 (yêu cầu ngày 30/11, câu trả lời ngày 02/12)

| Mã | Quy tắc | Nguồn |
|---|---|---|
| BR-26 | Tại một thời điểm, một môn học thuộc tối đa một chương trình khuyến mãi chưa huỷ; khuyến mãi áp cho mọi lớp đang nhận đăng ký của môn | Q-42, Q-44 |
| BR-27 | Khuyến mãi và voucher chỉ áp dụng cho đơn **trả đủ**; đơn đặt cọc tính giá gốc | Q-46, Q-57 |
| BR-28 | **Không cộng dồn** ưu đãi: mỗi lớp trong đơn được giảm bởi tối đa một nguồn (khuyến mãi hoặc voucher); mỗi đơn dùng tối đa một voucher; dùng voucher hoá đơn thì bỏ mọi khuyến mãi trong đơn; học viên tự chọn | Q-51 → Q-53; chi tiết voucher môn chờ Q-97 |
| BR-29 | Giá khuyến mãi của đơn chưa thanh toán được tính lại lúc thanh toán: còn trong thời gian khuyến mãi thì giữ, hết thì về giá gốc | Q-45 |
| BR-30 | Voucher cá nhân dùng một lần; được trả về ví nếu còn hạn khi đơn chưa thanh toán bị huỷ hoặc lớp bị huỷ | Q-51, Q-58 |
| BR-31 | Tiền là số nguyên VND; số giảm làm tròn xuống tới đồng; giá sau giảm không âm; giảm theo số tiền được quy ra % làm tròn tới hàng đơn vị **khi hiển thị** | Q-43, Q-82 |
| BR-32 | Thu tính theo ngày thanh toán thành công; hoàn tiền trừ vào thu; chi gồm lương đã trả (theo tháng của bảng lương) và khoản chi khác; năm dương lịch | Q-62 → Q-64 |
| BR-33 | Nạp Excel: chỉ áp dụng khi cả file hợp lệ, trong một transaction; không xoá dữ liệu khi dòng biến mất khỏi file; mọi quy tắc nghiệp vụ áp dụng như khi nhập trên giao diện; mỗi lần nạp đều được ghi lịch sử | Q-72, Q-74 |
| BR-34 | Môn học Ngừng (`ARCHIVED`) không hiện trên trang công khai và không mở lớp mới; Admin quyết định ngừng, không xoá môn | Q-66 |
| BR-35 | Ngày khai giảng phải cách ngày mở lớp ít nhất 7 ngày | Q-84 |
| BR-36 | Bài học đã có học viên hoàn thành thì không xoá được; muốn đổi thì sửa nội dung. Thêm hoặc xoá bài thì tiến độ của học viên đang học được tính lại | Q-94 (phương án a, làm theo đề xuất vì quá hạn), nhóm 1 ngày 06/12 |
| BR-37 | Sĩ số tối đa của lớp không được nhỏ hơn số học viên đã cọc hoặc trả đủ | Nhóm 1 ngày 06/12 |
| BR-38 | Không khoá tài khoản giảng viên đang dạy lớp chưa kết thúc, chưa huỷ; phải đổi giảng viên cho các lớp đó trước | Nhóm 1 ngày 06/12 |
| BR-39 | Email không phân biệt hoa / thường: lưu chữ thường, CSDL có chỉ mục duy nhất trên `lower(email)` | Nhóm 1 ngày 06/12 |

---

## 9. Yêu cầu phi chức năng

| Mã | Nhóm | Yêu cầu |
|---|---|---|
| NFR-01 | Bảo mật | Mật khẩu băm bằng bcrypt; phiên đăng nhập trong cookie HttpOnly; mọi API kiểm tra quyền ở server; chống SQL injection, XSS, CSRF ở mức cơ bản |
| NFR-02 | Thanh toán | Chỉ dùng khoá Stripe chế độ test, lưu trong biến môi trường, không đưa vào mã nguồn; xác nhận thanh toán qua webhook có kiểm tra chữ ký |
| NFR-03 | Toàn vẹn dữ liệu | Kích hoạt đơn đăng ký, nộp bài, chấm điểm, tính lương chạy trong transaction |
| NFR-04 | Tin cậy | Câu trả lời được lưu ngay; mất mạng hoặc tải lại trang vẫn làm tiếp được bài đang làm |
| NFR-05 | File tải lên | File đính kèm bài học và file nộp quiz tối đa 10 MB, chỉ nhận định dạng cho phép (pdf, docx, pptx, zip, png, jpg); chỉ người có quyền mới tải về được |
| NFR-06 | Hiệu năng | Trang thông thường tải dưới 2 giây; chịu được khoảng 100 học viên cùng làm một đề **[giả định quy mô đồ án]** |
| NFR-07 | Dễ dùng | Giao diện tiếng Việt; hiển thị tốt trên máy tính và điện thoại; thông báo lỗi dễ hiểu |
| NFR-08 | Bảo trì | Có test tự động cho phân quyền, đăng ký – thanh toán, random đề, chấm điểm, tính lương; thay đổi CSDL qua migration; có dữ liệu mẫu để demo |
| NFR-09 | Triển khai | Chạy ở máy cá nhân bằng Docker Compose; giai đoạn này chưa cần bản demo online |
| NFR-10 | Tương thích | Chạy đúng trên hai phiên bản mới nhất của Chrome, Edge, Firefox và Safari; màn hình từ 360 px trở lên **[Đề xuất v1.2]** |
| NFR-11 | Bản địa hoá | Múi giờ hiển thị `Asia/Ho_Chi_Minh`; ngày theo dạng `dd/MM/yyyy`; tiền theo VND, ví dụ `1.500.000 ₫` **[Đề xuất v1.2]** |
| NFR-12 | Trợ năng | Mọi ô nhập có nhãn; thao tác chính dùng được bằng bàn phím; trạng thái không chỉ thể hiện bằng màu **[Đề xuất v1.2]** |
| NFR-13 | Kiến trúc | **Kiến trúc 3 lớp** (Q-78 → Q-80): lớp trình bày (trang, component, Server Action, Route Handler) chỉ gọi lớp nghiệp vụ; lớp nghiệp vụ (service) chỉ gọi lớp truy cập dữ liệu (repository) và trả về DTO; chỉ repository được dùng Prisma. Chỉ gọi xuống, không gọi ngược, không vượt tầng. Luật ESLint chặn import sai tầng, `npm run check` báo lỗi khi vi phạm. `architecture.md` có sơ đồ gói, sơ đồ tuần tự và bảng đối chiếu 3 lớp ↔ MVC **[v1.3]** |
| NFR-14 | Nhập xuất file | Excel nhận `.xlsx` và `.csv` UTF-8, tối đa 5 MB hoặc 5.000 dòng; ngày `dd/MM/yyyy`, tiền số nguyên VND; PDF khổ A4, font tiếng Việt, có số trang **[v1.3]** |

---

## 10. Yêu cầu dữ liệu

Hệ thống lưu dữ liệu trong 27 bảng theo sơ đồ [`So_do_CSDL.drawio`](../So_do_CSDL.drawio) (ERD v1.1). Kiểu dữ liệu, ràng buộc và chỉ mục của từng cột nằm ở [từ điển dữ liệu](database/data-dictionary.md).

### 10.1 Danh sách bảng

| Nhóm | Bảng | Cột chính |
|---|---|---|
| Người dùng | `USER` | `user_id` PK, `email` UQ, `hashed_pwd`, `name`, `role`, `status`, `date_created` |
| | `ADMIN` | `user_id` PK, FK → `USER` |
| | `TEACHER` | `user_id` PK, FK → `USER`; `salary_coefficient` |
| | `STUDENT` | `user_id` PK, FK → `USER` |
| Môn học | `COURSE` | `course_id`; `admin_id` FK; `course_name`, `description`, `course_status`, `course_date_created`, `course_date_end` |
| | `SECTION` | `section_id`; `course_id` FK; `section_name`, `description`, `order_no` |
| | `LESSON` | `lesson_id`; `section_id` FK; `title`, `description`, `video_url`, `content`, `attachment_url`, `order_no` |
| Lớp & phân công | `CLASSES` | `class_id`; `course_id`, `teacher_id`, `admin_id` FK; `class_name`, `status`, `tuition_fee`, `deposit_amount`, `min_students`, `max_students`, `start_date`, `end_date`, `date_class_created` |
| | `CLASS_DECLINE_REQUEST` | `request_id`; `class_id`, `teacher_id`, `admin_id` (người duyệt) FK; `reason`, `status`, `created_at`, `reviewed_at` |
| | `SALARY` | `salary_id`; `teacher_id`, `admin_id` FK; `month`, `salary_coefficient`, `class_count`, `student_count`, `total_amount`, `status`, `date_created` |
| Đăng ký & học tập | `ENROLLMENT` | `enrollment_id`; `student_id` FK; `tuition`, `deposit`, `status`, `date_course_enroll` |
| | `STUDENT COURSES DETAIL` | `st_course_id`; `enrollment_id`, `student_id`, `class_id` FK; `tuition_fee`, `course_process`, `middle_exam_point`, `last_exam_point`, `status`; `UQ(student_id, class_id)` |
| | `STUDY` | `student_id` + `class_id` (khoá chính kép, đều là FK) |
| | `PAYMENT` | `payment_id`; `enrollment_id` FK; `amount`, `payment_type`, `method`, `transaction_code`, `status`, `paid_at`, `description` |
| | `LESSON_PROGRESS` | `progress_id`; `st_course_id`, `lesson_id` FK; `completed_at`; `UQ(st_course_id, lesson_id)` |
| Câu hỏi & thi | `QUESTIONS` | `question_id`; `course_id`, `teacher_id` FK; `question_type`, `description`, `status`, `date_question_created` |
| | `QUESTION_OPTION` | `option_id`; `question_id` FK; `content`, `is_correct`, `order_no` |
| | `EXAM` | `exam_id`; `class_id` FK (UQ), `admin_id` FK; `exam_name`, `description`, `question_count`, `duration_minutes`, `open_at`, `close_at`, `max_attempts`, `status`, `answers_published_at`, `date_created` |
| | `EXAM_QUESTION` | `exam_question_id`; `exam_id`, `question_id` FK; `order_no`; `UQ(exam_id, question_id)` |
| | `ANSWER` | `answer_id`; `exam_id`, `student_id`, `graded_by` (giảng viên) FK; `attempt_no`, `score`, `status`, `started_at`, `submitted_at`, `graded_at` |
| | `ANSWER_DETAIL` | `answer_detail_id`; `answer_id`, `question_id`, `chosen_option_id` (phương án đã chọn) FK; `answer_text`, `is_correct`, `point_earned`, `teacher_comment` |
| Quiz | `QUIZ` | `quiz_id`; `class_id`, `section_id` FK; `title`, `quiz_type`, `description`, `attachment_url` (đề dạng file), `time_limit`, `due_at`, `max_attempts`, `status`, `date_created`, `published_at`; `UQ(class_id, section_id)` |
| | `QUIZ_QUESTION` | `quiz_question_id`; `quiz_id` FK; `content`, `order_no`, `point` |
| | `QUIZ_OPTION` | `option_id`; `quiz_question_id` FK; `content`, `is_correct`, `order_no` |
| | `QUIZ_RESULT` | `result_id`; `quiz_id`, `student_id` FK; `attempt_no`, `file_url` (bài nộp), `score`, `teacher_comment`, `adjust_note`, `status`, `started_at`, `submitted_at`, `graded_at`; `UQ(quiz_id, student_id, attempt_no)` |
| | `QUIZ_RESULT_DETAIL` | `detail_id`; `result_id`, `quiz_question_id`, `chosen_option_id` FK; `is_correct`, `point_earned` |
| | `QUIZ_FEEDBACK` | `feedback_id`; `quiz_id`, `teacher_id` (người gửi), `admin_id` (người xử lý) FK; `content`, `status`, `admin_note`, `created_at`, `resolved_at` |

### 10.1a Bảng và cột thêm ở ERD v1.2 *(PO duyệt ngày 05/12 ở Q-91)*

Giải thích quan hệ và ràng buộc của từng bảng ở [Q-91](QA.md#q-91--giải-thích-các-bảng-mới-của-erd-v12-trả-lời-câu-hỏi-của-po-ở-q-40). Kiểu dữ liệu chi tiết sẽ vào từ điển dữ liệu sau khi PO duyệt.

| Nhóm | Bảng | Cột chính |
|---|---|---|
| Khuyến mãi | `PROMOTION` | `promotion_id`; `admin_id` FK; `name`, `description`, `discount_type`, `discount_value`, `max_discount`, `start_at`, `end_at`, `status`, `created_at` |
| | `PROMOTION_COURSE` | `promotion_id` + `course_id` (khoá chính kép, đều là FK) |
| Voucher | `VOUCHER` | `voucher_id`; `admin_id` FK (có thể trống); `code` UQ, `name`, `scope`, `discount_type`, `discount_value`, `max_discount`, `min_order_value`, `valid_from`, `valid_to`, `source`, `status`, `created_at` |
| | `VOUCHER_COURSE` | `voucher_id` + `course_id` (khoá chính kép, đều là FK) |
| | `STUDENT_VOUCHER` | `student_voucher_id`; `voucher_id`, `student_id`, `granted_by`, `used_enrollment_id` (UQ) FK; `granted_at`, `status`, `used_at` |
| Thống kê | `EXPENSE` | `expense_id`; `admin_id` FK; `expense_date`, `category`, `amount`, `note`, `status`, `created_at` |
| Nhập xuất | `IMPORT_LOG` | `import_id`; `admin_id` FK; `data_type`, `file_name`, `row_count`, `rows_added`, `rows_updated`, `status`, `errors`, `changes`, `created_at` |
| Lương | `SALARY_CONFIG` | `config_id`; `admin_id` FK; `effective_from`, các tham số lương (chờ Q-95), `created_at` |
| Cột thêm | `ENROLLMENT` | `payment_plan`, `original_total`, `discount_total` |
| | `STUDENT COURSES DETAIL` | `deposit_fee`, `discount_amount`, `discount_source`, `promotion_id` FK, `final_fee` |

Chưa có trong danh sách: bảng lịch học và chấm công giảng viên (chờ Q-95).

### 10.2 Giá trị trạng thái

| Bảng.cột | Giá trị |
|---|---|
| `USER.role` | `ADMIN`, `TEACHER`, `STUDENT` |
| `USER.status` | `ACTIVE`, `LOCKED` |
| `COURSE.course_status` | `DRAFT` (nháp), `PUBLISHED` (đang mở), `ARCHIVED` (ngừng) |
| `CLASSES.status` | `UPCOMING` (nhận đăng ký), `ONGOING` (đang học), `FINISHED`, `CANCELLED` |
| `CLASS_DECLINE_REQUEST.status` | `PENDING`, `APPROVED`, `REJECTED` |
| `ENROLLMENT.status` | `PENDING_PAYMENT`, `DEPOSITED` (đã cọc), `PAID` (đã đủ), `CANCELLED` |
| `STUDENT COURSES DETAIL.status` | `PENDING`, `STUDYING`, `COMPLETED`, `CANCELLED` |
| `PAYMENT.payment_type` | `DEPOSIT` (cọc), `REMAINDER` (phần còn lại), `FULL` (trả đủ), `REFUND` (hoàn tiền) |
| `PAYMENT.method` / `status` | `STRIPE`, `SIMULATED` / `PENDING`, `SUCCEEDED`, `FAILED` |
| `QUESTIONS.question_type` | `SINGLE` (trắc nghiệm 1 đáp án), `ESSAY` (tự luận) |
| `QUESTIONS.status` | `ACTIVE`, `HIDDEN` |
| `EXAM.status` | `DISABLED` (vừa tạo), `SCHEDULED` (đã lên lịch), `OPEN`, `CLOSED` |
| `ANSWER.status`, `QUIZ_RESULT.status` | `IN_PROGRESS`, `SUBMITTED` (chờ chấm tự luận), `GRADED` |
| `QUIZ.quiz_type` | `MCQ` (trắc nghiệm), `FILE` (nộp file) |
| `QUIZ.status` | `DRAFT` (đang soạn), `PUBLISHED` (đã giao), `CLOSED` |
| `QUIZ_FEEDBACK.status` | `PENDING`, `RESOLVED`, `REJECTED` |
| `SALARY.status` | `DRAFT`, `APPROVED`, `PAID` |
| `PROMOTION.status` *(v1.3)* | `DRAFT`, `PUBLISHED`, `CANCELLED`; "Sắp diễn ra / Đang diễn ra / Đã kết thúc" tính từ thời gian |
| `PROMOTION.discount_type`, `VOUCHER.discount_type` *(v1.3)* | `PERCENT`, `AMOUNT` |
| `VOUCHER.scope` / `source` / `status` *(v1.3)* | `COURSE`, `ORDER` / `MANUAL`, `REFERRAL` / `ACTIVE`, `CANCELLED` |
| `STUDENT_VOUCHER.status` *(v1.3)* | `AVAILABLE`, `USED`; "Hết hạn" tính từ `VOUCHER.valid_to` |
| `ENROLLMENT.payment_plan` *(v1.3)* | `FULL` (trả đủ), `DEPOSIT` (đặt cọc) |
| `STUDENT COURSES DETAIL.discount_source` *(v1.3)* | `NONE`, `PROMOTION`, `VOUCHER` |
| `EXPENSE.status` *(v1.3)* | `ACTIVE`, `VOID` |
| `IMPORT_LOG.status` *(v1.3)* | `SUCCEEDED`, `FAILED` |

### 10.3 Yêu cầu về lưu giữ dữ liệu

- Dữ liệu đã có lịch sử không bị xoá hẳn; dùng trạng thái để ẩn (BR-19).
- Bài làm, điểm và giao dịch thanh toán được giữ nguyên sau khi lớp kết thúc để học viên xem lại và để đối chiếu.
- Bảng lương lưu lại các con số đã dùng để tính tại thời điểm tính (US-45).
- File tải lên được lưu ngoài CSDL, CSDL chỉ giữ đường dẫn (NFR-05).

---

## 11. Yêu cầu giao diện và tích hợp

### 11.1 Giao diện người dùng

- Ứng dụng web, dùng qua trình duyệt, không cần cài đặt. Bố cục và sơ đồ màn hình theo [wireframe](ui/wireframes.md).
- Mỗi vai trò có khu vực và menu riêng; sau khi đăng nhập, người dùng được đưa về trang chủ của vai trò mình.
- Giao diện tiếng Việt, dùng được trên máy tính và điện thoại (NFR-07, NFR-10).
- Thao tác không hoàn tác được (huỷ đơn, publish quiz, công bố điểm, duyệt lương) phải có bước xác nhận.
- Thông báo lỗi nói rõ điều gì sai và người dùng cần làm gì.

### 11.2 Tích hợp với hệ thống ngoài

| Hệ thống | Mục đích | Yêu cầu |
|---|---|---|
| Stripe (chế độ test) | Thu học phí trực tuyến | Dùng Stripe Checkout; xác nhận kết quả qua webhook có kiểm tra chữ ký; khoá để trong biến môi trường (NFR-02); khi không có Stripe thì dùng thanh toán giả lập |
| YouTube / Google Drive | Phát video bài học | Hệ thống chỉ lưu đường dẫn và nhúng video; không tự lưu trữ video |
| Email | Gửi liên kết đặt lại mật khẩu | Chỉ cần cho US-06 (Could); nếu không làm US-06 thì không tích hợp |

### 11.3 Môi trường vận hành

| Thành phần | Yêu cầu |
|---|---|
| Máy chạy | Máy cá nhân có Docker Desktop và Node.js 22 trở lên |
| Cơ sở dữ liệu | PostgreSQL 17 chạy bằng Docker Compose |
| Ứng dụng | Next.js; khởi động toàn bộ bằng một lệnh (NFR-09) |
| Trình duyệt | Theo NFR-10 |

---

## 12. Tiêu chí nghiệm thu

### 12.1 Nghiệm thu từng user story

Một user story được coi là xong khi:

1. Mọi tiêu chí chấp nhận của story trong [mục 6](#6-user-story) đều đạt.
2. Các quy tắc nghiệp vụ liên quan ([mục 8](#8-quy-tắc-nghiệp-vụ)) không bị vi phạm.
3. Đạt **Definition of Done** trong PLAN.md mục 3.2: test tự động pass, phân quyền kiểm tra ở server, giao diện tiếng Việt dùng được trên điện thoại, có thành viên nhóm review.

### 12.2 Kịch bản nghiệm thu mức hệ thống

Các kịch bản dưới đây chạy trên dữ liệu mẫu, đi xuyên qua nhiều chức năng, và là nội dung của buổi demo.

| Mã | Kịch bản | Kết quả mong đợi | User story |
|---|---|---|---|
| AT-01 | Đăng nhập lần lượt bằng ba vai trò; học viên thử mở trang của Admin | Mỗi vai trò thấy menu riêng; truy cập trái phép bị chặn (403) | US-01, US-02, US-03, US-05 |
| AT-02 | Admin tạo môn học có chương và bài học, mở lớp, giao cho giảng viên | Khách thấy lớp đang nhận đăng ký; giảng viên thấy lớp của mình; lớp có sẵn đề thi chưa mở | US-07 → US-13, US-29 |
| AT-03 | Học viên chọn 2 lớp, tạo một đơn, trả cọc bằng thẻ test của Stripe; sau đó thử đăng ký thêm lớp | Vào được cả 2 lớp; đơn mới bị chặn cho tới khi trả đủ đơn cũ | US-17, US-18, US-19 |
| AT-04 | Tới ngày khai giảng: một lớp đủ sĩ số, một lớp thiếu | Lớp đủ chuyển sang đang học; lớp thiếu bị huỷ và học viên được hoàn đúng số tiền đã trả | US-16 |
| AT-05 | Học viên học và đánh dấu hoàn thành 3 bài | Tiến độ tăng đúng tỉ lệ; "Môn học của tôi" hiện tiến độ mới | US-23, US-24 |
| AT-06 | Giảng viên soạn 30 câu hỏi; Admin lên lịch và random đề 20 câu; học viên đã trả đủ làm bài và nộp; giảng viên chấm tự luận, công bố | Câu trắc nghiệm được chấm ngay; học viên chỉ thấy điểm và đáp án sau khi công bố; học viên mới cọc không vào thi được | US-26, US-27, US-30, US-31, US-33 → US-38 |
| AT-07 | Giảng viên soạn một quiz trắc nghiệm và một quiz nộp file; học viên làm quiz trắc nghiệm 2 lần và nộp file; giảng viên chấm bài nộp | Điểm quiz trắc nghiệm là điểm lần sau cùng; quiz khoá sau khi có bài làm; điểm quá trình được tính | US-41 → US-44 |
| AT-08 | Admin tính lương tháng cho 3 giảng viên rồi duyệt; giảng viên xem bảng lương | Tổng lương đúng theo công thức; giảng viên chỉ thấy bảng lương của mình | US-45, US-46, US-47 |
| AT-09 *(v1.3)* | Admin tạo chương trình giảm 20% cho môn Python và tặng voucher hoá đơn cho học viên; học viên (chưa đăng nhập rồi đăng nhập) xem môn, cho 2 lớp vào giỏ, thử đặt cọc rồi chuyển sang trả đủ, so sánh khuyến mãi với voucher, thanh toán | Khách thấy giá gạch, % giảm và đếm ngược; đặt cọc thì giá gốc; không cộng dồn; hoá đơn ghi từng dòng giảm; voucher chuyển "đã dùng" | US-51 → US-56 |
| AT-10 *(v1.3)* | Sau AT-03 → AT-09, Admin nhập 2 khoản chi, mở thống kê quý IV và thống kê theo môn, xuất Excel và PDF | Thu thuần, chi, lợi nhuận khớp với giao dịch mẫu; môn dưới ngưỡng có nhãn "Cân nhắc ngừng"; file Excel và PDF đúng bộ lọc, PDF hiện đúng tiếng Việt | US-59 → US-62, US-65 |
| AT-11 *(v1.3)* | Admin tải file mẫu lớp học, thêm 2 dòng, sửa 1 dòng, cố ý làm sai 1 dòng rồi nạp; sửa lỗi và nạp lại | Lần đầu không ghi gì, báo lỗi đúng dòng; lần sau thêm 2, sửa 1; lịch sử nạp có cả hai lần với giá trị trước / sau | US-63, US-64 |

### 12.3 Điều kiện nghiệm thu sản phẩm

- Toàn bộ 47 user story **Must** đạt nghiệm thu; các kịch bản AT-01 → AT-11 chạy trọn vẹn.
- Các yêu cầu phi chức năng NFR-01 → NFR-05, NFR-07 → NFR-09, NFR-13 và NFR-14 được kiểm tra và đạt.
- `npm run check` và bộ kiểm thử trên trình duyệt đều pass.
- Hệ thống khởi động được trên một máy mới theo hướng dẫn trong README, có dữ liệu mẫu để demo.
- Tài liệu đầy đủ: tài liệu này, từ điển dữ liệu, sơ đồ CSDL, hướng dẫn chạy.

---

## 13. Ma trận truy vết

Bảng dưới nối mỗi yêu cầu người dùng với chức năng hệ thống, user story và quy tắc liên quan. Mọi user story và mọi chức năng đều thuộc ít nhất một yêu cầu người dùng.

| Yêu cầu người dùng | Chức năng hệ thống | User story | Quy tắc, phi chức năng | Nghiệm thu |
|---|---|---|---|---|
| UR-01 | FR-2.5, FR-2.6 | US-10, US-11 | BR-01 | AT-02 |
| UR-02 | FR-1.1 | US-01 | BR-03, BR-04 | AT-01 |
| UR-03 | FR-1.2, FR-1.3, FR-1.6, FR-1.7, FR-1.12 | US-02, US-04, US-06 | NFR-01 | AT-01 |
| UR-04 | FR-1.4, FR-1.5 | US-03 | BR-02, BR-20, NFR-01 | AT-01 |
| UR-05 | FR-4.1 → FR-4.6 | US-17, US-18, US-19, US-20 | BR-07, BR-09, BR-10, BR-21, BR-22, NFR-02, NFR-03 | AT-03 |
| UR-06 | FR-4.7 | US-21 | — | — |
| UR-07 | FR-2.4, FR-5.1, FR-5.2, FR-5.3 | US-23, US-24 | BR-10 | AT-05 |
| UR-08 | FR-9.3, FR-9.4, FR-9.5, FR-9.7 | US-42, US-43, US-44 | BR-17, NFR-05 | AT-07 |
| UR-09 | FR-7.5, FR-8.1 → FR-8.4, FR-8.7, FR-8.8 | US-33, US-34, US-35, US-37, US-38 | BR-10, BR-14, BR-15, BR-16, BR-24, BR-25, NFR-04 | AT-06 |
| UR-10 | FR-3.3, FR-3.4 | US-13, US-14 | BR-06, BR-20 | AT-02 |
| UR-11 | FR-6.1 → FR-6.4 | US-26, US-27, US-28 (gộp vào US-63) | BR-11, BR-23 | AT-06 |
| UR-12 | FR-9.1, FR-9.2, FR-9.6, FR-9.8 | US-41, US-43, US-50 | BR-17, BR-23 | AT-07 |
| UR-13 | FR-5.4, FR-8.5, FR-8.6, FR-8.9, FR-8.10 | US-25, US-36, US-37, US-39, US-40 (gộp vào US-62) | BR-15, BR-16 | AT-06 |
| UR-14 | FR-10.4, FR-10.6 | US-47, US-49 | BR-18 | AT-08 |
| UR-15 | FR-1.8 → FR-1.11 | US-05 | BR-04 | AT-01 |
| UR-16 | FR-2.1 → FR-2.4 | US-07, US-08, US-09 | BR-01, BR-05, BR-19, BR-34, NFR-05 | AT-02 |
| UR-17 | FR-3.1, FR-3.2, FR-3.5 → FR-3.8 | US-12, US-15, US-16 | BR-05, BR-06, BR-08, BR-35 | AT-02, AT-04 |
| UR-18 | FR-7.1 → FR-7.4 | US-29, US-30, US-31, US-32 | BR-12, BR-13, BR-14 | AT-06 |
| UR-19 | FR-3.7, FR-4.8 | US-22 | NFR-02 | AT-04 |
| UR-20 | FR-10.1, FR-10.2, FR-10.3 | US-45, US-46 | BR-18, NFR-03 | AT-08 |
| UR-21 | FR-10.5 | US-48 | — | — |
| UR-22 | FR-9.9 | US-50 | BR-23 | — |
| UR-23 | FR-11.2, FR-11.3 | US-52, US-53 | BR-25, BR-26, BR-29, BR-31 | AT-09 |
| UR-24 | FR-11.6, FR-11.7, FR-11.8 | US-55, US-56, US-58 | BR-27, BR-28, BR-30 | AT-09 |
| UR-25 | FR-11.10 | US-57 | BR-30 | — |
| UR-26 | FR-11.1, FR-11.4, FR-11.5, FR-11.9 | US-51, US-54, US-58 | BR-19, BR-26 | AT-09 |
| UR-27 | FR-12.1 → FR-12.5 | US-59, US-60, US-61 | BR-19, BR-32, BR-34 | AT-10 |
| UR-28 | FR-13.1 → FR-13.6 | US-62 → US-65 | BR-19, BR-33, NFR-03, NFR-14 | AT-10, AT-11 |

---

## Phụ lục A. Câu hỏi đã chốt và giả định

Phụ lục này ghi lại nguyên văn câu trả lời của PO. Khi một nội dung ở các mục trên mâu thuẫn với câu trả lời tại đây thì câu trả lời của PO có giá trị cao hơn.

### A.1 Đã chốt ngày 02/11 (Q-01 → Q-26)

| Mã | Câu hỏi | Câu trả lời của PO | Áp dụng trong v1.0 |
|---|---|---|---|
| Q-01 | Có vai trò Quản trị viên không? | Có vai trò **Quản trị viên**, cần **Quản trị viên** để phân lớp dạy cho giáo viên | Thêm `ADMIN`; BR-05 |
| Q-02 | Bỏ ngân hàng câu hỏi, random đề cho từng học viên, snapshot của trang 2? | Theo đề xuất, chỉ làm theo trang 1 | Đề cố định cho cả lớp; BR-13 |
| Q-03 | "Học phần" có phải `SECTION`? | Không, học phần là dịch từ từ ngữ "COURSE" trong 2 bảng STUDENT COURSE DETAIL & TEACHER COURSE DETAIL và phần ghi chú đó bạn không cần quan tâm đâu vì mình đã xoá đi rồi | `COURSE` = môn học (học phần); `SECTION` = chương |
| Q-04 | Một bảng người dùng hay bốn bảng? | 4 bảng này riêng biệt để phân chia rõ ràng và chi tiết, USER sẽ như bảng cha kết nối với 3 bảng còn lại qua quan hệ ROLE | BR-02 |
| Q-05 | Tài khoản được tạo thế nào? | Theo đề xuất của bạn | BR-04, US-01, US-05 |
| Q-06 | Giảng viên / học viên có thông tin riêng không? | Bảng STUDENT và TEACHER sẽ dùng chung những thuộc tính chung trên USER, tuy nhiên vẫn sẽ có những thuộc tính riêng mà sau này có thể thêm vào (vd: `salary`,...) | Bảng con chỉ chứa khoá và cột riêng; `TEACHER.salary_coefficient` |
| Q-07 | Admin còn làm gì ngoài phân lớp? | Theo đề xuất của bạn và bổ sung chi tiết sau "Admin có thể tính lương của giáo viên theo công thức dựa trên hệ số lương, số lượng lớp dạy, số học sinh mỗi lớp mà giáo viên đó dạy, ..." | E10; công thức chi tiết ở Q-31 |
| Q-08 | Ai tạo môn học? | Admin sẽ là người tạo khoá học | US-07; `COURSE.admin_id` |
| Q-09 | Ai tạo lớp? | Theo đề xuất của bạn | Admin tạo lớp và chọn giảng viên; US-12 |
| Q-10 | Giảng viên được phân dạy lớp của môn khác? | Admin sẽ phân lớp, giáo viên chỉ dạy, nhưng giáo viên có thể đề xuất không dạy những lớp do admin lựa chọn (có lý do) và admin sẽ duyệt hoặc không duyệt | US-14, US-15; `CLASS_DECLINE_REQUEST` |
| Q-11 | Học phí, tiền cọc, sĩ số đặt ở đâu? | Theo đề xuất của bạn và bổ sung chi tiết sau "Lớp có sỉ số tối thiểu đề mở lớp " | BR-07, BR-08; `min_students`, `max_students` |
| Q-12 | `ENROLLMENT`, `STUDY`, `STUDENT COURSES DETAIL` khác nhau thế nào? | Không được gộp vì bảng `ENROLLMENT` để lưu thông tin đăng ký của các khoá học và 1 học sinh đăng ký trong 1 lần, còn `STUDY` là 1 bảng chỉ quan hệ giữa bảng `STUDENT` với bảng `CLASSES`, bảng `STUDENT COURSES DETAIL` sẽ là nơi để lưu thông tin về tất cả các khoá học mà học sinh đã học qua cũng như đang học trong từng lần đăng ký | BR-09; xem Q-36 |
| Q-13 | Thanh toán làm thế nào? | Có thể sẽ giả lập hoặc dùng API stripe để giả lập đăng ký | Stripe chế độ test, có nút giả lập dự phòng; phần còn lại ở Q-27 |
| Q-14 | Bài học có những loại nội dung nào? | Theo đề xuất của bạn | US-09 |
| Q-15 | Tiến độ tính thế nào? | *(chưa trả lời)* | Chuyển sang Q-28 |
| Q-16 | Có những loại câu hỏi nào? | Những loại câu hỏi: Trắc nghiệm chọn 1 & chọn nhiều đáp án, tự luận trả lời câu hỏi (Học viên điền câu trả lời) | BR-11; `QUESTION_OPTION`, `ANSWER_CHOICE`; cách chấm câu nhiều đáp án ở Q-37 |
| Q-17 | Câu hỏi thuộc môn học hay chương? | Dựa trên sơ đồ cơ sở dữ liệu hiện tại thì câu hỏi sẽ dựa trên theo course (tạm dịch là "môn học" bỏ dịch theo khoá học), 1 môn học sẽ được giáo viên tạo ra nhiều câu hỏi | BR-11; US-26 |
| Q-18 | Đề thi gắn với lớp nào? | Theo đề xuất của bạn, giáo viên tạo câu hỏi, admin sẽ random câu hỏi để tạo ra đề | BR-13; US-31 |
| Q-19 | Đề thi cần thông tin gì? | Đề thi sẽ được tạo sẵn ngay khi **Classes** được tạo nhưng sẽ để ở chế độ disabled và sẽ được định ngày thi trước do admin định. Thông tin đề thì theo như đề xuất | BR-12, BR-14; US-29, US-30 |
| Q-20 | Mỗi lớp có những bài thi nào? | Mỗi lớp chỉ có 1 bài kiểm tra cuối kì | BR-12; `middle_exam_point` xem Q-33 |
| Q-21 | Chấm tự động hay giảng viên chấm? | Chấm tự động cho các câu hỏi trắc nghiệm, giáo viên vẫn chấm điểm cho các câu hỏi tự luận | BR-15; US-35, US-36 |
| Q-22 | Học viên xem đáp án đúng khi nào? | Xem **đáp án đúng** sau khi giáo viên chấm bài xong, giáo viên mở đáp án thì học viên sẽ xem dược đáp án lẫn điểm số | BR-16; US-37 |
| Q-23 | Sửa câu hỏi đã có bài làm thì sao? | Chưa hiểu câu hỏi này mang ý nghĩa gì ? Hãy giải thích rõ ràng hơn trong thực tiễn | Giải thích lại ở Q-29 |
| Q-24 | Công nghệ bắt buộc? | Hãy sử dụng các công nghệ dựa theo PLAN.md | Next.js + PostgreSQL + Prisma (PLAN.md mục 4) |
| Q-25 | Hạn nộp, số thành viên? | Nhóm có 4 thành viên nhưng tôi muốn Claude code thực hiện toàn bộ phần code với nhiều vai trò khác nhau (e.g: Planner, Coder, Tester, E2E ) | Vai trò ở PLAN.md mục 2.3; hạn nộp ở Q-30 |
| Q-26 | Đồng ý cách xử lý D-01 → D-19? | Đồng ý tất cả | Mục 8.4 (D-01, D-03 theo Q-04, Q-12) |

### A.2 Đã chốt ngày 13/11 (Q-27 → Q-38)

| Mã | Câu hỏi | Phương án mặc định (đề xuất ở v1.0) | Câu trả lời của PO | Áp dụng trong v1.1 |
|---|---|---|---|---|
| Q-27 | Học viên trả **một lần** hay **cọc trước rồi trả phần còn lại**? Được vào lớp khi nào? (phần còn lại của Q-13) | Học viên chọn trả cọc hoặc trả đủ; đã cọc là được vào lớp học bài, làm quiz; phải trả đủ mới được thi cuối kỳ | Về cơ chế học phí thì học viên có thể trả trước cọc hoặc trả đủ, nếu học phí ở đợt đăng ký trước học viên chưa trả đủ thì sẽ có thông báo yêu cầu học viên trả trước rồi mới cho phép học viên đăng ký các khoá học tiếp theo, còn để mở lớp học thì sẽ có mức điều kiện là đủ bao nhiêu học viên đã cọc học phí thì sẽ mở lớp dạy và thi | Cọc hoặc trả đủ; còn nợ đơn trước thì chặn đơn mới; sĩ số tối thiểu tính theo học viên đã cọc. **Làm rõ 13/11:** mới cọc thì không được thi, phải đóng đủ. → US-16, US-17, US-18, US-34; BR-08, BR-10, BR-22 |
| Q-28 | Tiến độ `course_process` tính thế nào? (Q-15 chưa trả lời) | % số bài học viên đã bấm "Hoàn thành" trên tổng số bài của môn (bảng `LESSON_PROGRESS`) | Theo mặc định | US-24 |
| Q-29 | **Giải thích lại Q-23.** Ví dụ: câu 5 "Thủ đô của Úc?", đáp án đúng B. Canberra. Lớp A thi xong, 30 học viên chọn B được điểm. Tuần sau giảng viên sửa câu 5 thành "Thành phố lớn nhất nước Úc?", đáp án đúng A. Sydney, để Admin random cho lớp B. Vì đề lớp A trỏ tới **cùng câu hỏi đó**, học viên lớp A xem lại bài sẽ thấy câu hỏi mới và bị tính là sai. Chọn cách nào? (a) Không cho sửa câu đã có người làm, muốn sửa thì nhân bản thành câu mới; (b) Cho sửa và hệ thống chấm lại mọi bài cũ; (c) Cho sửa tự do, chấp nhận bài cũ hiển thị sai | (a) | Mỗi lớp sẽ được random bộ đề với những câu hỏi khác nhau được soạn trong bộ QUESTIONS. Về quiz thì hiện tại mình thấy trong diagram bạn đã tạo thêm các bảng cho phần QUIZ thì mình có đề xuất, phần QUIZ sẽ được giảng viên được phân công dạy lớp sẽ tạo ra QUIZ cho từng chương (theo dạng bài tập về nhà) cho từng lớp mà giảng viên đó đứng lớp. Còn về phần thi thì như đã nói sẽ là bộ QUESTION soạn sẵn cho cả môn học đó và được ADMIN bóc random để tạo thành bộ đề thi riêng cho từng lớp mỗi khi tới thời gian mở **Đề thi** | **Làm rõ 13/11:** giảng viên chọn dạng quiz (nộp file hoặc trắc nghiệm) khi soạn, không đổi sau khi soạn xong; quiz đã có học viên vào làm thì khoá, không sửa, không nhân bản; có sai sót thì giảng viên báo Admin, Admin sửa điểm, không sửa nội dung. → US-41, US-50; BR-17, BR-23; bảng `QUIZ_FEEDBACK` |
| Q-30 | **Hạn nộp / bảo vệ** đồ án là ngày nào? | Lịch tạm trong PLAN.md: kết thúc ngày 10/01/2027 | Hạn ngày 01/12/2026. **Cập nhật 23/11/2026:** dời hạn sang 06/12/2026, giữ nguyên phạm vi | PLAN.md xếp lại lịch, kết thúc ngày 06/12/2026; bỏ triển khai online |
| Q-31 | **Công thức lương** cụ thể? Tính theo tháng hay theo lớp? | Theo tháng: lương = lương cơ bản × `salary_coefficient` + Σ (phụ cấp mỗi lớp + đơn giá mỗi học viên × số học viên) của các lớp đang dạy trong tháng; lương cơ bản, phụ cấp lớp, đơn giá học viên do Admin cấu hình | Theo mặc định | US-45 |
| Q-32 | Đến ngày khai giảng mà lớp **chưa đủ sĩ số tối thiểu** thì sao? | Admin chọn hoãn (dời ngày khai giảng) hoặc huỷ lớp; huỷ thì hoàn tiền cho học viên đã trả | Nếu tới ngày mở lớp mà **chưa đủ sĩ số tối thiểu** thì hoàn tiền cọc / tiền đóng đủ cho đúng với học viên đã trả | Bỏ lựa chọn hoãn lớp → US-16; BR-08 |
| Q-33 | Chỉ có 1 bài cuối kỳ thì `middle_exam_point` dùng để làm gì? | Dùng làm **điểm quá trình** = trung bình điểm quiz các chương của lớp | Theo mặc định | US-44 |
| Q-34 | Admin **random đề** thế nào? | Admin nhập số câu mỗi loại (1 đáp án, nhiều đáp án, tự luận); hệ thống lấy ngẫu nhiên từ câu hỏi đang dùng của môn; random lại được trước giờ mở đề | Theo mặc định | US-31 |
| Q-35 | Ai soạn **chương và bài học** của môn học: Admin (người tạo môn) hay giảng viên dạy môn đó? | Admin | Admin sẽ là người soạn nội dung giảng dạy cho từng môn và thêm quyền “Admin tạo tài khoản Admin” vào US-05 | US-05, US-08, US-09; BR-04, BR-05 |
| Q-36 | Xác nhận cách hiểu Q-12: một đơn đăng ký (`ENROLLMENT`) có thể gồm **nhiều lớp** cùng lúc (giống giỏ hàng)? | Đúng: chọn nhiều lớp, thanh toán một lần cho cả đơn | Theo mặc định | US-17 |
| Q-37 | Câu trắc nghiệm **nhiều đáp án** chấm thế nào? | Phải chọn đủ mọi đáp án đúng và không chọn sai mới được điểm của câu | Bỏ đi câu trắc nghiệm **nhiều đáp án** chỉ câu trắc nghiệm 1 đáp án đúng, thêm những câu hỏi đánh giá các câu trả lời đúng / sai (Ví dụ Thủ đô của Việt Nam là ? (a) Thanh Hoá -> sai (b) Hà Nội -> đúng (c) Đà Nẵng -> sai) giống như lựa chọn True / False trong bài thi IELTS | **Làm rõ 13/11:** bỏ cả câu nhiều đáp án lẫn câu đúng / sai; chỉ còn trắc nghiệm 1 đáp án và tự luận. → US-26, US-27, US-31, US-34, US-35; BR-11; bỏ `ANSWER_CHOICE` |
| Q-38 | Mỗi **quiz** được làm mấy lần? Học viên xem điểm quiz khi nào? | Làm 1 lần; điểm trắc nghiệm hiện ngay, điểm tự luận / file hiện sau khi giảng viên chấm | Có thể có nhiều dạng QUIZ, dạng sinh viên trả lời trắc nghiệm (với mục đích hệ thống lại lý thuyết cho học viên) thì có thể làm tối đa 2 lần, dạng học viên nộp file làm theo đề giảng viên đưa ra thì chỉ nộp được 1 lần và sẽ có thời hạn nộp cho học viên | Quiz trắc nghiệm làm tối đa 2 lần, quiz nộp file 1 lần có hạn nộp. **Làm rõ 13/11:** lấy điểm lần làm sau cùng. → US-41 → US-44; BR-17 |

### A.3 Giả định

Các điểm dưới đây do Claude Code suy ra từ câu trả lời của PO để hệ thống chạy được. PO đã xác nhận G-1 → G-5 ngày 13/11; G-6, G-7 ghi ngày 02/12 vì PO để trống Q-49, Q-54.

| Mã | Giả định | Dùng ở | Trạng thái |
|---|---|---|---|
| G-1 | Học viên báo sai sót quiz cho giảng viên **ngoài hệ thống** (trên lớp hoặc kênh liên lạc riêng); chỉ bước giảng viên báo cho Admin nằm trong hệ thống | US-50 | ✅ Đã xác nhận: việc học viên báo cho giảng viên không nhất thiết là một hành động trên hệ thống |
| G-2 | Nguyên tắc "đã có người làm thì khoá" của quiz cũng áp dụng cho **ngân hàng câu hỏi đề thi**: câu đã nằm trong bài làm thì không sửa được, chỉ ẩn được | BR-23 | ✅ Đã xác nhận |
| G-3 | Quiz **không còn câu tự luận nhập chữ**: hoặc là bộ câu trắc nghiệm, hoặc là nộp file | US-41, US-42 | ✅ Đã xác nhận |
| G-4 | Đơn đăng ký gồm nhiều lớp mà chỉ một lớp bị huỷ thì **chỉ hoàn phần tiền của lớp bị huỷ**, các lớp khác giữ nguyên | US-16 | ✅ Đã xác nhận |
| G-5 | Sĩ số tối thiểu được **chốt một lần tại ngày khai giảng**; hệ thống tự kiểm tra và tự huỷ lớp, Admin không cần bấm | US-16 | ✅ Đã xác nhận |
| G-6 | Lớp bị huỷ trong đơn có giảm giá thì hoàn **đúng số đã trả cho lớp đó sau giảm** | US-16, US-58 | ⏳ Chờ PO xác nhận |
| G-7 | Voucher hoá đơn chia cho từng lớp theo tỉ lệ giá gốc, làm tròn xuống tới đồng, phần lẻ dồn vào lớp cuối | US-56 | ⏳ Chờ PO xác nhận |
| G-8 | (Q-97, quá hạn) Mỗi đơn trả đủ dùng tối đa 1 voucher. Voucher hoá đơn bỏ **mọi** khuyến mãi trong đơn; voucher môn chỉ bỏ khuyến mãi của các lớp thuộc môn áp dụng, các lớp khác giữ khuyến mãi. Giỏ hiện hai tổng để học viên tự chọn | US-56 | ⏳ Làm theo đề xuất từ 06/12, PO có thể sửa |
| G-9 | (Q-98, quá hạn) Thu theo tháng chia 4 cột: thu từ đơn mới (đơn tạo trong tháng) · thu phần còn lại của đơn tạo các tháng trước · hoàn tiền (số âm) · tổng thu thuần | US-60 | ⏳ Làm theo đề xuất từ 06/12, PO có thể sửa |
| G-10 | (Q-96, quá hạn) Thống kê chỉ xuất Excel / PDF, không nạp lại; "người quản lý trung tâm" là một tài khoản Admin | US-63 | ⏳ Làm theo đề xuất từ 06/12, PO có thể sửa |
| G-11 | (Sprint 5, không cần hỏi PO) Hệ thống không có tiến trình chạy nền: trạng thái đề thi tính theo giờ server lúc đọc; bài thi / quiz quá giờ được tự nộp khi có người mở trang và bằng đồng hồ đếm ngược ở trình duyệt | US-33, US-34, US-42 | ✅ Làm từ 07/12 |
| G-12 | (Sprint 5) Đề thi thang 10, mỗi câu 10 / số câu làm tròn 2 chữ số; câu tự luận bỏ trống tự được 0 điểm. Điểm quá trình = trung bình điểm quiz các chương đã có điểm, quy về thang 10 (quiz trắc nghiệm theo tổng điểm câu, quiz nộp file chấm thang 10) | US-35, US-38, US-44 | ✅ Làm từ 07/12 |
| G-13 | (Q-95, phần PO chưa nói) Giảng viên quên bấm "Ra ca": tạm tính tới giờ kết thúc theo lịch và đánh dấu để Admin xem lại, sửa chấm công (ghi lý do) | US-45 | ✅ Làm từ 07/12 |

### A.4 Đã chốt ngày 02/12 (Q-39 → Q-90)

Câu hỏi, đề xuất và câu trả lời đầy đủ nằm ở [QA.md](QA.md) mục 4 → 11. Bảng dưới tóm tắt chỗ áp dụng trong tài liệu này.

| Nhóm | Câu | Áp dụng trong v1.3 |
|---|---|---|
| Lịch, phạm vi | Q-39, Q-41 | C-1 hạn **07/12/2026**, làm đủ cũ và mới, ưu tiên mới; không thêm vai trò mới |
| Khuyến mãi | Q-42 → Q-48 | US-51 → US-53; BR-26, BR-27, BR-29, BR-31 |
| Hoàn tiền, lương | Q-49, Q-50 | G-6; US-45, BR-18 đổi công thức (chi tiết chờ Q-95) |
| Voucher | Q-51 → Q-61 | US-54 → US-58; BR-27, BR-28, BR-30; G-7 |
| Thống kê | Q-62 → Q-69 | US-59 → US-61; BR-32, BR-34 |
| Excel, PDF | Q-70 → Q-77 | US-62 → US-65 (US-28, US-40 được gộp vào); BR-33; NFR-14 (nạp lại thống kê chờ Q-96) |
| Kiến trúc | Q-78 → Q-81 | C-8, NFR-13 |
| Từ Sprint 1, giao diện | Q-82 → Q-90 | BR-31, BR-35; US-07, US-12, US-17, US-18; `SALARY_CONFIG`; bản HTML demo là giao diện chuẩn |
| **Chờ PO (đợt 4)** | Q-91 → Q-98 | ERD v1.2, huỷ khuyến mãi, tên MVC, xoá chương / bài, lương theo giờ, nạp lại thống kê, không cộng dồn, chia cột thu |

---

## Phụ lục B. Lịch sử thay đổi sơ đồ CSDL

### B.1 ERD v1.0 so với sơ đồ đề xuất ngày 23/10 (file đề xuất đã xoá ngày 13/11)

| Thay đổi | Lý do |
|---|---|
| `ADMIN`, `TEACHER`, `STUDENT` giữ là bảng riêng nhưng chỉ còn `user_id` (PK, FK) và cột riêng; bỏ các cột chép lại của `USER` | Q-04, Q-06 |
| `TEACHER` thêm `salary_coefficient` | Q-07 |
| `STUDENT COURSES DETAIL` được khôi phục, nối với `ENROLLMENT`, `STUDENT`, `CLASSES`; các thuộc tính tiến độ và điểm chuyển từ quan hệ `PARTICIPATE` về bảng này | Q-12 |
| `PARTICIPATE` đổi lại thành `STUDY`, vẽ thành bảng chỉ có `student_id`, `class_id` | Q-12 |
| `ENROLLMENT` bỏ `class_id`, `course_id`, `date_class_end` vì một đơn có thể gồm nhiều lớp | Q-12, D-05 |
| `CLASSES` thêm `admin_id`, học phí, tiền cọc, sĩ số tối thiểu / tối đa, ngày khai giảng, ngày kết thúc | Q-09, Q-11, D-05 |
| `EXAM` gắn với lớp (`class_id` không trùng) và Admin (`admin_id`), bỏ `teacher_id`; thêm thông tin lịch thi và công bố đáp án | Q-18 → Q-20, Q-22 |
| `TEACHER` — `ANSWER` là quan hệ giảng viên chấm bài (`graded_by`) | Q-21, D-13 |
| Bảng mới: `CLASS_DECLINE_REQUEST`, `SALARY`, `LESSON_PROGRESS`, `QUESTION_OPTION`, `ANSWER_CHOICE` | Q-10, Q-07, Q-15, Q-16 |
| Toàn bộ quan hệ vẽ bằng ký hiệu chân gà, bỏ các nhãn `1...n` | D-18 |
| Cụm QUIZ giữ nguyên như bản ngày 23/10 | — |

### B.2 ERD v1.1 so với v1.0

| Thay đổi | Lý do |
|---|---|
| `QUESTIONS.question_type` chỉ còn 1 đáp án / tự luận | Q-37 |
| Bỏ bảng `ANSWER_CHOICE`; `ANSWER_DETAIL` thêm `chosen_option_id` trỏ tới `QUESTION_OPTION` | Q-37: mỗi câu trắc nghiệm chỉ chọn 1 phương án |
| `QUIZ` thêm `quiz_type`, `description`, `attachment_url`, `due_at`, `max_attempts`, `published_at` | Q-29, Q-38: quiz trắc nghiệm hoặc nộp file |
| `QUIZ_QUESTION` bỏ `question_type` (câu hỏi quiz luôn là trắc nghiệm 1 đáp án) | Q-29, Q-37 |
| `QUIZ_RESULT` thêm `attempt_no`, `file_url`, `teacher_comment`, `adjust_note`, `UQ(quiz_id, student_id, attempt_no)` | Q-38: làm 2 lần; nộp file; Admin sửa điểm |
| `QUIZ_RESULT_DETAIL` bỏ `answer_text`, `file_url`, `teacher_comment` (chỉ dùng cho quiz trắc nghiệm) | Q-38 |
| Bảng mới `QUIZ_FEEDBACK` nối với `QUIZ`, `TEACHER`, `ADMIN` | Q-29: giảng viên báo sai sót, Admin sửa điểm |

Số bảng vẫn là 27 (bỏ 1, thêm 1).

### B.3 Cách xử lý các điểm D-01 → D-19 (ở ERD v1.0)

| Mã | Kết quả |
|---|---|
| D-01 | **Không áp dụng** theo đề xuất ban đầu (gộp một bảng); làm theo Q-04: giữ 4 bảng, bảng con chỉ chứa khoá và cột riêng |
| D-02 | Áp dụng: `COURSE` là bảng môn học; `course_date_end` = ngày ngừng mở lớp mới |
| D-03 | **Không gộp** theo Q-12; chỉ bỏ các cột chép lại thông tin môn học khỏi `STUDENT COURSES DETAIL` |
| D-04 | Áp dụng: bỏ `CLASSES.student_id` |
| D-05 | Áp dụng: `CLASSES` có `start_date`, `end_date`, `date_class_created`; bỏ `ngay_ket_thuc`; bỏ cột lặp ở `ENROLLMENT` |
| D-06 | Áp dụng: nhãn "dạy" (giảng viên) và "tạo, phân công" (Admin) |
| D-07 | Bỏ qua: ghi chú đã xoá; "học phần" là `COURSE` (Q-03) |
| D-08 | Áp dụng: `EXAM.class_id`; môn học của đề suy ra từ lớp |
| D-09 | Áp dụng: thêm thông tin đề thi |
| D-10 | Áp dụng: `question_type` và bảng `QUESTION_OPTION` |
| D-11 | Áp dụng: `ANSWER_DETAIL` có `answer_id`, `question_id`, câu trả lời, đúng/sai, điểm, nhận xét; thêm `ANSWER_CHOICE` cho câu nhiều đáp án (đã bỏ ở v1.1) |
| D-12 | Áp dụng: `ANSWER` có `attempt_no`, `score`, `status`, các mốc thời gian |
| D-13 | Áp dụng: giảng viên chấm bài (Q-21) |
| D-14 | Áp dụng: `PAYMENT` có số tiền, loại, phương thức, mã giao dịch, trạng thái, thời điểm; một đơn có nhiều lần thanh toán |
| D-15 | Áp dụng: `LESSON` có tiêu đề, nội dung, thứ tự; `SECTION` có thứ tự |
| D-16 | Áp dụng: bảng `LESSON_PROGRESS` |
| D-17 | Áp dụng: mọi khoá ngoại đều có đường nối |
| D-18 | Áp dụng: ký hiệu chân gà |
| D-19 | Áp dụng một phần: đổi `exam_question` thành `exam_question_id`, bỏ `ngay_ket_thuc`; giữ `course_process`, `st_course_id` như bạn đặt để dễ đối chiếu |

---

## Phụ lục C. Lịch sử thay đổi tài liệu

| Phiên bản | Ngày | Người viết | Nội dung |
|---|---|---|---|
| v0.1 | 16/10/2026 | Claude Code | Bản demo đầu tiên, viết từ `So_do_CSDL_doan.drawio` (2 trang) |
| v0.1 | 16/10/2026 | Chủ dự án | Trả lời Q-01 |
| v0.2 | 19/10/2026 | Claude Code | Theo sơ đồ mới (xoá trang 2, thêm `ADMIN`); 38 user story; câu hỏi Q-02 → Q-26 |
| — | 23/10/2026 | Chủ dự án + Claude Code | Sơ đồ đề xuất: gộp `COURSE`, Admin tạo môn học, thêm cụm QUIZ |
| — | 23/10 – 02/11/2026 | Chủ dự án | Trả lời Q-02 → Q-26 |
| v1.0 | 02/11/2026 | Claude Code | Chốt theo câu trả lời: ERD v1.0 (`So_do_CSDL.drawio`, 27 bảng), 49 user story, 25 quy tắc nghiệp vụ, 9 yêu cầu phi chức năng; 12 câu hỏi còn mở Q-27 → Q-38 với phương án mặc định |
| — | 13/11/2026 | Chủ dự án | Trả lời Q-27 → Q-38 và làm rõ Q-27, Q-29, Q-37, Q-38 |
| v1.1 | 13/11/2026 | Claude Code | Chốt toàn bộ câu hỏi: ERD v1.1 (bỏ `ANSWER_CHOICE`, thêm `QUIZ_FEEDBACK`, mở rộng cụm QUIZ), 50 user story, quiz 2 dạng, học phí cọc / đủ, huỷ lớp hoàn tiền, hạn nộp 01/12/2026; 5 giả định G-1 → G-5 |
| — | 13/11/2026 | Chủ dự án | Xác nhận cả năm giả định G-1 → G-5 |
| v1.2 | 16/11/2026 | Claude Code | Sắp xếp lại thành tài liệu yêu cầu người dùng (URD) hoàn chỉnh: thêm nội dung yêu cầu (bối cảnh, mục tiêu, bên liên quan, giả định, ràng buộc), 22 yêu cầu người dùng UR-01 → UR-22, sơ đồ use case, 72 chức năng hệ thống FR, yêu cầu giao diện và tích hợp, tiêu chí nghiệm thu AT-01 → AT-08, ma trận truy vết; thêm NFR-10 → NFR-12. Không đổi nội dung user story, quy tắc nghiệp vụ và mô hình dữ liệu |
| — | 23/11/2026 | Chủ dự án | Dời hạn nộp từ 01/12/2026 sang 06/12/2026, giữ nguyên toàn bộ 50 user story (Q-30, C-1, O-5) |
| — | 30/11 – 02/12/2026 | Chủ dự án | Đưa yêu cầu mới R-1 → R-5 (khuyến mãi, voucher, thống kê, Excel / PDF, kiến trúc); trả lời Q-39 → Q-90; dời hạn nộp sang 07/12/2026 |
| v1.3 | 02/12/2026 | Claude Code | Thêm epic E11 → E13 và US-51 → US-65 (65 user story); UR-23 → UR-28; FR-11 → FR-13; BR-26 → BR-35; NFR-13, NFR-14; AT-09 → AT-11; C-1 hạn 07/12, C-8 kiến trúc 3 lớp; đổi công thức lương US-45; sửa US-07, US-12, US-16 → US-18; gộp US-28, US-40; bảng dự kiến ERD v1.2 (mục 10.1a); giả định G-6, G-7; phụ lục A.4. Phần chờ Q-91 → Q-98 đánh dấu **[Chờ PO]** |

**Thay đổi chính của v1.0 so với v0.2**

- **Admin** tạo môn học, mở lớp, phân công giảng viên, lên lịch và random đề thi, tính lương giảng viên.
- **COURSE** được hiểu là **môn học** (học phần), không phải "khóa học".
- Giữ **USER** là bảng cha, **ADMIN / TEACHER / STUDENT** là 3 bảng con riêng (Q-04).
- Giữ riêng **ENROLLMENT**, **STUDY**, **STUDENT COURSES DETAIL** (Q-12); một lần đăng ký có thể gồm nhiều lớp.
- Mỗi lớp có **1 đề thi cuối kỳ**, tự tạo khi mở lớp, Admin random câu hỏi từ ngân hàng của môn (Q-18 → Q-20).
- Câu hỏi có 3 loại: trắc nghiệm 1 đáp án, nhiều đáp án, tự luận (v1.1 bỏ loại nhiều đáp án); trắc nghiệm tự chấm, tự luận giảng viên chấm (Q-16, Q-21).
- Thêm **quiz theo chương**, **đề xuất không dạy lớp** (Q-10), **bảng lương** (Q-07), thanh toán qua **Stripe chế độ test** (Q-13).

**Thay đổi của v1.1 so với v1.0** (theo câu trả lời Q-27 → Q-38)

- Chỉ còn 2 loại câu hỏi: **trắc nghiệm 1 đáp án** và **tự luận**; bỏ câu nhiều đáp án, bỏ bảng `ANSWER_CHOICE` (Q-37).
- **Quiz** có 2 dạng do giảng viên chọn khi soạn: trắc nghiệm (làm tối đa 2 lần, lấy điểm lần sau cùng) hoặc nộp file (1 lần, có hạn nộp); quiz đã có học viên làm thì khoá hẳn (Q-29, Q-38).
- Thêm **báo sai sót quiz**: giảng viên báo cho Admin, Admin điều chỉnh điểm, không sửa nội dung quiz (bảng `QUIZ_FEEDBACK`, US-50).
- Học phí: cọc hoặc trả đủ; còn nợ đơn trước thì không được đăng ký tiếp; mới cọc thì không được thi cuối kỳ (Q-27).
- Tới ngày khai giảng chưa đủ sĩ số tối thiểu thì **huỷ lớp và hoàn tiền**, không còn lựa chọn hoãn (Q-32).
- **Admin** soạn chương và bài học; Admin tạo được tài khoản Admin khác (Q-35).
- Hạn nộp đồ án **01/12/2026**; bản demo chỉ cần chạy trên máy cá nhân (Q-30).
