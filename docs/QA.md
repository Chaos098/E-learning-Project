# Tổng hợp câu hỏi làm rõ yêu cầu — E-Learning

| Mục | Nội dung |
|---|---|
| Phiên bản | v0.4 — 05/12: PO duyệt Q-91 (ERD v1.2) và chọn chỉ làm phần Must của yêu cầu mới; Q-92 → Q-98 quá hạn nên làm theo đề xuất của BA (trừ phần đổi CSDL của Q-95) ([mục 12](#12-đợt-4--giải-thích-và-câu-hỏi-tiếp-theo-q-91--q-98)) |
| Ngày | 02/12/2026 |
| Người soạn | Claude Code (vai trò BA) |
| Người trả lời | Product Owner |
| Tài liệu liên quan | [Yêu cầu người dùng v1.2](requirement.md) · [Cấu trúc hệ thống](architecture.md) · [Báo cáo sprint](sprint-reports.md) · [Từ điển dữ liệu](database/data-dictionary.md) · [PLAN.md](../PLAN.md) |

File này gom **mọi câu hỏi BA đã đặt ra cho PO từ đầu dự án**: các câu đã chốt (chép nguyên văn từ Phụ lục A và B của [tài liệu yêu cầu](requirement.md)) và các câu còn chờ trả lời. Câu trả lời của PO có giá trị cao nhất. Với các câu đã chốt, Phụ lục A của `requirement.md` vẫn là bản gốc; file này là bản tổng hợp để tra cứu một chỗ.

**Cách trả lời:** điền vào dòng **Trả lời của PO** dưới mỗi câu, hoặc điền cột cuối của bảng ở [mục 11](#11-bảng-tổng-hợp-để-trả-lời-nhanh-q-39--q-90). Đồng ý với đề xuất thì chỉ cần ghi "Theo đề xuất". Câu nào để trống, Claude Code sẽ làm theo đề xuất của BA và ghi là giả định cần PO xác nhận. Sau khi PO trả lời, BA:

1. cập nhật `requirement.md` lên v1.3 (thêm epic, user story, quy tắc nghiệp vụ, phụ lục A.4);
2. chuyển các câu đã chốt trong file này sang mục 2;
3. chia việc vào `PLAN.md`.

## Mục lục

1. [Tình trạng các câu hỏi](#1-tình-trạng-các-câu-hỏi)
2. [Câu hỏi đã chốt](#2-câu-hỏi-đã-chốt) — Q-01 → Q-38, G-1 → G-7, D-01 → D-19
3. [Yêu cầu mới ngày 30/11 — tóm tắt và ảnh hưởng](#3-yêu-cầu-mới-ngày-3011--tóm-tắt-và-ảnh-hưởng)
4. [Câu hỏi chung: phạm vi, lịch và CSDL](#4-câu-hỏi-chung-phạm-vi-lịch-và-csdl-q-39--q-41) — Q-39 → Q-41
5. [Khuyến mãi theo môn học](#5-khuyến-mãi-theo-môn-học-q-42--q-50) — Q-42 → Q-50
6. [Voucher, mã giảm giá, mã giới thiệu](#6-voucher-mã-giảm-giá-mã-giới-thiệu-q-51--q-61) — Q-51 → Q-61
7. [Thống kê cho Admin](#7-thống-kê-cho-admin-q-62--q-69) — Q-62 → Q-69
8. [Đọc, ghi file Excel và xuất PDF](#8-đọc-ghi-file-excel-và-xuất-pdf-q-70--q-77) — Q-70 → Q-77
9. [Kiến trúc MVC hay 3 lớp](#9-kiến-trúc-mvc-hay-3-lớp-q-78--q-81) — Q-78 → Q-81
10. [Câu hỏi còn mở từ quá trình làm](#10-câu-hỏi-còn-mở-từ-quá-trình-làm-q-82--q-90) — Q-82 → Q-90
11. [Bảng tổng hợp để trả lời nhanh](#11-bảng-tổng-hợp-để-trả-lời-nhanh-q-39--q-90)
12. [Đợt 4 — giải thích và câu hỏi tiếp theo](#12-đợt-4--giải-thích-và-câu-hỏi-tiếp-theo-q-91--q-98) — Q-91 → Q-98

---

## 1. Tình trạng các câu hỏi

| Nhóm | Mã | Số câu | Hỏi ngày | Tình trạng | Ở đâu |
|---|---|---|---|---|---|
| Đợt 1: vai trò, môn học, lớp, thanh toán, câu hỏi, thi | Q-01 → Q-26 | 26 | 16/10 (Q-01), 19/10/2026 (Q-02 → Q-26) | ✅ Đã chốt 16/10 – 02/11 (Q-15, Q-23 được hỏi lại ở Q-28, Q-29) | [Mục 2.1](#21-đợt-1--chốt-ngày-02112026-q-01--q-26) |
| Đợt 2: học phí, tiến độ, quiz, lịch, lương | Q-27 → Q-38 | 12 | 02/11/2026 | ✅ Đã chốt 13/11 (Q-30 cập nhật 23/11) | [Mục 2.2](#22-đợt-2--chốt-ngày-13112026-q-27--q-38) |
| Giả định nghiệp vụ | G-1 → G-7 | 7 | 13/11/2026 (G-6, G-7: 02/12) | ✅ G-1 → G-5 PO xác nhận 13/11 · ⏳ G-6, G-7 chờ xác nhận | [Mục 2.3](#23-giả-định-g-1--g-7-g-1--g-5-po-xác-nhận-ngày-13112026) |
| Điểm sửa sơ đồ CSDL | D-01 → D-19 | 19 | Trước 02/11/2026 (cùng đợt Q-26) | ✅ PO đồng ý tất cả (Q-26) | [Mục 2.4](#24-các-điểm-sửa-sơ-đồ-csdl-d-01--d-19-po-đồng-ý-tất-cả-ở-q-26) |
| Yêu cầu mới: khuyến mãi, voucher, thống kê, Excel / PDF, kiến trúc | Q-39 → Q-81 | 43 | 30/11/2026 | ✅ PO trả lời 01 – 02/12. Q-49, Q-54 để trống → làm theo đề xuất, ghi thành giả định G-6, G-7. Q-40, Q-47, Q-50, Q-51 → Q-53, Q-70, Q-81 cần làm rõ thêm → hỏi tiếp ở Q-91 → Q-98 | Mục 3 → 9 |
| Câu còn mở từ Sprint 1 và giao diện demo | Q-82 → Q-90 | 9 | 30/11/2026 | ✅ PO trả lời 01 – 02/12. Q-86 PO hỏi lại → Q-94 | [Mục 10](#10-câu-hỏi-còn-mở-từ-quá-trình-làm-q-82--q-90) |
| Đợt 4: giải thích lại và câu hỏi phát sinh từ câu trả lời của PO | Q-91 → Q-98 | 8 | 02/12/2026 | ✅ Q-91 PO duyệt 05/12 · ⏳ Q-92 → Q-98 quá hạn 03/12: làm theo đề xuất của BA, ghi là giả định; riêng bảng lịch học, chấm công của Q-95 vẫn cần PO duyệt | [Mục 12](#12-đợt-4--giải-thích-và-câu-hỏi-tiếp-theo-q-91--q-98) |

**Tổng:** 124 mục; 116 mục đã có câu trả lời hoặc đã ghi thành giả định (G-6, G-7 chờ PO xác nhận); 8 câu của đợt 4 (Q-91 → Q-98) chờ trả lời.

**Cách dùng câu trả lời đợt 3 (02/12):** BA đã đưa mọi câu trả lời đã rõ vào [tài liệu yêu cầu v1.3](requirement.md) và [PLAN.md](../PLAN.md). Những phần phụ thuộc vào Q-91 → Q-98 được đánh dấu ⛔ trong PLAN.md và chưa code cho tới khi PO trả lời.

---

## 2. Câu hỏi đã chốt

Bảng dưới đây chép nguyên văn từ Phụ lục A và B.3 của [tài liệu yêu cầu](requirement.md). Cột "Áp dụng" cho biết câu trả lời đã được đưa vào phần nào của tài liệu yêu cầu.

### 2.1 Đợt 1 — chốt ngày 02/11/2026 (Q-01 → Q-26)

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

### 2.2 Đợt 2 — chốt ngày 13/11/2026 (Q-27 → Q-38)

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

### 2.3 Giả định G-1 → G-7 (G-1 → G-5 PO xác nhận ngày 13/11/2026)

Các điểm dưới đây do Claude Code suy ra từ câu trả lời của PO để hệ thống chạy được. PO đã xác nhận cả năm giả định ngày 13/11.

| Mã | Giả định | Dùng ở | Trạng thái |
|---|---|---|---|
| G-1 | Học viên báo sai sót quiz cho giảng viên **ngoài hệ thống** (trên lớp hoặc kênh liên lạc riêng); chỉ bước giảng viên báo cho Admin nằm trong hệ thống | US-50 | ✅ Đã xác nhận: việc học viên báo cho giảng viên không nhất thiết là một hành động trên hệ thống |
| G-2 | Nguyên tắc "đã có người làm thì khoá" của quiz cũng áp dụng cho **ngân hàng câu hỏi đề thi**: câu đã nằm trong bài làm thì không sửa được, chỉ ẩn được | BR-23 | ✅ Đã xác nhận |
| G-3 | Quiz **không còn câu tự luận nhập chữ**: hoặc là bộ câu trắc nghiệm, hoặc là nộp file | US-41, US-42 | ✅ Đã xác nhận |
| G-4 | Đơn đăng ký gồm nhiều lớp mà chỉ một lớp bị huỷ thì **chỉ hoàn phần tiền của lớp bị huỷ**, các lớp khác giữ nguyên | US-16 | ✅ Đã xác nhận |
| G-5 | Sĩ số tối thiểu được **chốt một lần tại ngày khai giảng**; hệ thống tự kiểm tra và tự huỷ lớp, Admin không cần bấm | US-16 | ✅ Đã xác nhận |
| G-6 | Lớp bị huỷ trong đơn có giảm giá thì hoàn **đúng số tiền đã trả cho lớp đó sau giảm** (Q-49, PO để trống) | US-16 | ⏳ Ghi ngày 02/12, chờ PO xác nhận |
| G-7 | Voucher hoá đơn được chia cho từng lớp **theo tỉ lệ giá gốc**, làm tròn xuống tới đồng, phần lẻ dồn vào lớp cuối; lưu vào từng dòng `STUDENT COURSES DETAIL` (Q-54, PO để trống) | US-56 | ⏳ Ghi ngày 02/12, chờ PO xác nhận |

### 2.4 Các điểm sửa sơ đồ CSDL D-01 → D-19 (PO đồng ý tất cả ở Q-26)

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

## 3. Yêu cầu mới ngày 30/11 — tóm tắt và ảnh hưởng

| Mã tạm | Yêu cầu của PO (tóm tắt) | Epic dự kiến | Ảnh hưởng chính |
|---|---|---|---|
| R-1 | Chương trình khuyến mãi theo môn học: có ngày bắt đầu, ngày kết thúc, thời gian còn lại; một chương trình áp dụng cho nhiều môn, mỗi môn chỉ thuộc một chương trình | E11 Khuyến mãi & voucher | Bảng mới; đổi cách tính tiền của đơn đăng ký (E4) |
| R-2 | Voucher tích luỹ (thẻ thành viên, mã giới thiệu…); hai loại: áp dụng cho môn học, áp dụng cho cả hoá đơn | E11 | Bảng mới; ví voucher của học viên; đổi giỏ đăng ký và hoá đơn |
| R-3 | Thống kê cho Admin: tổng thu, tổng chi theo quý và theo năm; số học viên theo từng môn; xem dạng bảng và biểu đồ | E12 Thống kê & báo cáo | Mở rộng US-48; cần định nghĩa "chi" |
| R-4 | Đọc và ghi dữ liệu Admin bằng file Excel; xuất bảng dữ liệu ra PDF để báo cáo | E13 Nhập xuất dữ liệu | Thư viện đọc ghi Excel, tạo PDF; quy tắc nhập dữ liệu |
| R-5 | Hệ thống xây theo MVC **hoặc** 3 lớp, rõ ràng và chặt chẽ | Yêu cầu phi chức năng mới | Có thể phải tái cấu trúc mã của Sprint 1 |

**Đối chiếu với hiện trạng:**

- **Lịch:** hạn nộp 06/12/2026 và sau ngày 04/12 không thêm tính năng (ràng buộc C-1). Hiện đã code xong 43 / 195 SP (Sprint 1, chờ review); còn 152 SP của 4 sprint. Ước lượng thô của BA cho phần mới: R-1 + R-2 khoảng 30–40 SP, R-3 khoảng 13–20 SP, R-4 khoảng 15–20 SP, R-5 khoảng 8–13 SP. **Tổng khoảng 70–90 SP**, gần bằng một nửa phần việc còn lại.
- **Phạm vi:** mục 2.5 của tài liệu yêu cầu đang ghi "Tách riêng vai trò nhân viên học liệu khỏi Admin" là **ngoài phạm vi**. Yêu cầu R-4 nhắc tới "nhân viên báo cáo cho quản lý", có thể đụng tới điều này (xem Q-41).
- **CSDL:** ERD v1.1 (27 bảng) chưa có bảng nào cho khuyến mãi, voucher, chi phí hay lịch sử nhập file. Theo ràng buộc C-7, đổi sơ đồ phải được PO đồng ý (xem Q-40).
- **Kiến trúc:** hệ thống đang theo **3 tầng** (giao diện → nghiệp vụ → dữ liệu, mục 4 của `architecture.md`). Tuy vậy tầng nghiệp vụ còn gọi thẳng Prisma, nên chưa tách hẳn một tầng truy cập dữ liệu riêng (xem Q-78, Q-79).

---

## 4. Câu hỏi chung: phạm vi, lịch và CSDL (Q-39 → Q-41)

### Q-39 · Mức ưu tiên và lịch cho phần yêu cầu mới

- **Vì sao hỏi:** khoảng 70–90 SP mới không thể thêm vào trước ngày 04/12 mà vẫn giữ đủ 195 SP cũ.
- **Lựa chọn:**
  - (a) Giữ hạn 06/12. Phần mới xếp sau các story **Must** cũ; bớt một số story **Should / Could** cũ (ví dụ US-06 quên mật khẩu, US-28 nhập câu hỏi từ Excel sẽ gộp vào R-4, US-40 xuất bảng điểm).
  - (b) Dời hạn nộp để làm đủ cả cũ lẫn mới.
  - (c) Chỉ làm một phần yêu cầu mới. PO chọn phần nào là **Must** (ví dụ: khuyến mãi + thống kê là Must; voucher, Excel, PDF là Should).
- **Đề xuất của BA:** (c).
  - **Must:** R-5 (kiến trúc), khuyến mãi theo môn (R-1), mã giảm giá đơn giản (một phần R-2), thống kê (R-3), xuất Excel và PDF.
  - **Should:** nhập Excel, mã giới thiệu.
  - **Could:** thẻ thành viên tích điểm.
- **Trả lời của PO:**
  - (b) dời hạn nộp thành 07/12, làm đủ cả cũ lẫn mới, và tập trung quan trọng nhất là các yêu cầu mới 

### Q-40 · Cho phép đổi sơ đồ CSDL (ERD v1.1 → v1.2)

- **Vì sao hỏi:** theo ràng buộc C-7, đổi sơ đồ phải được PO đồng ý. Dự kiến thêm các bảng sau (tên tạm, chốt sau khi PO trả lời các câu dưới):
  - `PROMOTION`: chương trình khuyến mãi.
  - `PROMOTION_COURSE`: môn học thuộc chương trình. Ràng buộc "một môn chỉ ở một chương trình" đặt ở bảng này.
  - `VOUCHER`: mã giảm giá hoặc mẫu voucher.
  - `STUDENT_VOUCHER`: voucher trong ví của từng học viên.
  - `VOUCHER_USAGE` hoặc thêm cột vào `ENROLLMENT`: ghi lần dùng mã.
  - `REFERRAL`: quan hệ giới thiệu.
  - `MEMBERSHIP_TIER`: hạng thẻ thành viên. Chỉ cần nếu làm tích điểm (Q-55).
  - `EXPENSE`: khoản chi khác (Q-62).
  - `IMPORT_LOG`: lịch sử nhập file (Q-74).
- **Thêm cột:**
  - `ENROLLMENT`: giá gốc, tổng giảm, mã voucher đã dùng.
  - `STUDENT COURSES DETAIL`: giá gốc, giảm của khuyến mãi, giảm của voucher, giá sau giảm.
- **Đề xuất của BA:** đồng ý. Claude Code sửa cùng lúc file `.drawio`, từ điển dữ liệu, `schema.prisma` và migration. PO đóng file draw.io trước khi sửa và mở lại sau khi sửa.
- **Trả lời của PO:**
  - Cần giải thích rõ hơn về quan hệ, ràng buộc, chức năng của từng bảng mới 

### Q-41 · "Nhân viên" và "quản lý" trong yêu cầu R-4 là ai?

- **Vì sao hỏi:** hệ thống hiện có ba vai trò (Admin, Giảng viên, Học viên), và mọi Admin đều có toàn quyền. Câu "để nhân viên báo cáo cho quản lý" có thể hiểu theo hai cách:
  - (a) **"Nhân viên" = tài khoản Admin.** Họ xuất PDF rồi gửi cho quản lý **ngoài hệ thống** (email, in giấy). Không thêm vai trò mới.
  - (b) Cần vai trò mới, ví dụ **Kế toán / Quản lý**, chỉ xem thống kê và tải báo cáo, không sửa dữ liệu. Phương án này đổi phạm vi đã chốt ở mục 2.5 và thêm một bảng con của `USER`.
- **Đề xuất của BA:** (a).
- **Trả lời của PO:**
  - Theo đề xuất của BA, "Nhân viên" và "quản lý" ở đây là ngoài hệ thống không phải quan hệ mới
---

## 5. Khuyến mãi theo môn học (Q-42 → Q-50)

> **Lưu ý thuật ngữ:** trong hệ thống, "khoá học" = **môn học** (`COURSE`). Học phí và tiền cọc lại đặt ở **lớp** (`CLASSES`, BR-07), vì một môn học có nhiều lớp với học phí có thể khác nhau.

### Q-42 · Khuyến mãi áp dụng cho môn học hay cho từng lớp?

- **Vì sao hỏi:** giá nằm ở lớp, nhưng PO nói khuyến mãi "áp dụng cho môn học".
- **Lựa chọn:**
  - (a) Gắn với **môn học**: mọi lớp của môn đó đang nhận đăng ký đều được giảm.
  - (b) Gắn với **từng lớp**.
- **Đề xuất của BA:** (a), đúng với lời PO. Lớp mở mới trong lúc chương trình còn hiệu lực cũng được giảm.
- **Trả lời của PO:**
  - Đúng theo đề xuất của BA

### Q-43 · Hình thức giảm của chương trình khuyến mãi

- **Lựa chọn:**
  - (a) Giảm theo **phần trăm**, có thể kèm mức giảm tối đa (ví dụ giảm 20%, tối đa 500.000 ₫).
  - (b) Giảm **số tiền cố định** (ví dụ giảm 300.000 ₫ mỗi lớp).
  - (c) Cả hai; Admin chọn khi tạo chương trình.
- **Đề xuất của BA:** (c). Giá sau giảm không được nhỏ hơn 0 ₫ và được làm tròn xuống tới đơn vị đồng (tiền lưu bằng số nguyên VND).
- **Trả lời của PO:**
  - Theo đề xuất của BA, tuy nhiên sau khi giảm theo số tiền cố định thì cần phải tính lại thành % và làm tròn đến hàng đơn vị

### Q-44 · "Một môn học chỉ được áp dụng một chương trình" — tính theo thời điểm hay mãi mãi?

- **Vì sao hỏi:** môn Python có thể tham gia "Khuyến mãi khai giảng tháng 12", rồi sang tháng 3 tham gia "Ưu đãi hè".
- **Lựa chọn:**
  - (a) **Tại một thời điểm**, một môn chỉ thuộc một chương trình đang hiệu lực. Các chương trình của cùng một môn không được trùng thời gian.
  - (b) Mỗi môn chỉ được tham gia **một chương trình trong suốt vòng đời**.
- **Đề xuất của BA:** (a). Khi Admin thêm một môn vào chương trình mới mà thời gian bị trùng, hệ thống báo lỗi và nêu tên chương trình đang trùng.
- **Trả lời của PO:**
  -  (a) Khuyến mãi tại một thời điểm nhất định, có thời gian bắt đầu, thời gian kết thúc và thời gian còn lại của chương trình khuyến mãi

### Q-45 · Giá khuyến mãi được chốt lúc nào?

- **Ví dụ:** học viên tạo đơn lúc 23:50 ngày cuối của chương trình. Trường hợp 1: 00:10 hôm sau mới bấm thanh toán. Trường hợp 2: đã đặt cọc, một tuần sau mới trả phần còn lại.
- **Lựa chọn:**
  - (a) Chốt giá lúc **tạo đơn**: đơn lưu lại số tiền thực tế (đúng tinh thần BR-07); phần còn lại vẫn tính theo giá đã giảm.
  - (b) Chốt lúc **thanh toán**: hết hạn trước khi trả thì mất giảm giá.
- **Đề xuất của BA:** (a), kèm điều kiện: đơn **chưa thanh toán** (`PENDING_PAYMENT`) giữ giá khuyến mãi tối đa **24 giờ**; quá hạn thì hệ thống tự huỷ đơn và học viên phải tạo đơn mới. Không có điều kiện này, học viên có thể tạo đơn sẵn để "giữ giá" vô thời hạn. PO cho biết có cần mốc 24 giờ không, và nếu cần thì bao nhiêu giờ.
- **Trả lời của PO:**
  - Giá khuyến mãi được chốt cho đến khi hết thời gian khuyến mãi, khách hàng có thêm vào hoá đơn chưa thanh toán thì và còn thời gian khuyến mãi thì sẽ để giá khuyến mãi, còn nếu chưa thanh toán mà hết thời gian khuyến mãi thì sẽ về lại giá khi chưa khuyến mãi

### Q-46 · Giảm giá ảnh hưởng tiền cọc thế nào?

- **Ví dụ:** lớp PY-01 học phí 2.000.000 ₫, cọc 500.000 ₫, được khuyến mãi giảm 30%.
- **Lựa chọn:**
  - (a) Cọc **giữ nguyên** 500.000 ₫. Phần còn lại = 1.400.000 − 500.000 = 900.000 ₫.
  - (b) Cọc **giảm theo cùng tỉ lệ**: 350.000 ₫. Phần còn lại 1.050.000 ₫.
- **Đề xuất của BA:** (a), đơn giản và dễ giải thích. Nếu giá sau giảm nhỏ hơn tiền cọc thì học viên trả một lần, không có lựa chọn đặt cọc.
- **Trả lời của PO:**
  - Nếu khách hàng chọn hình thức đặt cọc thì sẽ không áp dụng chương trình khuyến mãi, chương trình khuyến mãi chỉ áp dụng cho các sản phẩm hoặc hoá đơn mà khách hàng đồng ý trả toàn bộ số tiền hoá đơn hoặc toàn bộ học phí của môn học

### Q-47 · Ai quản lý chương trình khuyến mãi và vòng đời của chương trình

- **Đề xuất của BA:**
  - **Admin** tạo, sửa và kết thúc chương trình.
  - Trạng thái gồm: **Nháp** → **Sắp diễn ra** → **Đang diễn ra** → **Đã kết thúc**, cùng trạng thái **Đã huỷ**.
  - Khi chương trình **đã bắt đầu**: không sửa mức giảm, chỉ được kết thúc sớm hoặc thêm môn.
  - Khi chương trình **đã có đơn dùng**: không xoá, chỉ huỷ (BR-19).
- **Câu hỏi thêm:** chương trình có giới hạn **số suất** không (ví dụ "50 suất đầu tiên")?
- **Trả lời của PO:**
  - Vì đã có thời gian giới hạn cho khuyến mãi cho nên sẽ không áp dụng giới hạn số lượng vào giảm giá
  - Admin sẽ quản lý chương trình khuyến mãi, mình chưa hiểu đoạn "Khi chương trình đã có đơn dùng: không xoá, chỉ huỷ" là có ý nghĩa gì ?
### Q-48 · Hiển thị "thời gian còn lại" ở đâu và theo dạng nào?

- **Đề xuất của BA:**
  - **Chỗ hiển thị:** thẻ môn học ở trang chủ và danh mục, trang chi tiết môn học, giỏ đăng ký. Hiện giá gốc gạch ngang, giá sau giảm và nhãn "−20%".
  - **Đếm ngược:** dạng "Còn 3 ngày 04:12:09"; khi còn dưới 24 giờ thì chuyển sang màu cảnh báo. Thời gian lấy theo giờ server (BR-25).
- **Câu hỏi:** khách chưa đăng nhập có thấy giá khuyến mãi không? Đề xuất: **có**.
- **Trả lời của PO:**
  - Có nhiều hình thức thể hiện khuyến mãi, hãy thực hiển giống như cách mà trang https://www.udemy.com/ này.

### Q-49 · Hoàn tiền khi lớp bị huỷ trong đơn có giảm giá

- **Vì sao hỏi:** theo G-4, lớp bị huỷ thì chỉ hoàn tiền của lớp đó.
- **Đề xuất của BA:** hoàn **đúng số tiền học viên đã trả cho lớp đó sau giảm giá**, không hoàn theo giá gốc.
- **Trả lời của PO:** *(để trống)*
- **BA ghi nhận (02/12):** làm theo đề xuất, ghi thành giả định **G-6**, chờ PO xác nhận. Theo Q-46 và Q-57, đơn đặt cọc không được giảm giá nên trường hợp này chỉ xảy ra với đơn trả đủ.

### Q-50 · Giảm giá có ảnh hưởng lương giảng viên không?

- **Vì sao hỏi:** theo Q-31, lương tính theo số lớp và **số học viên**, không theo doanh thu.
- **Đề xuất của BA:** **không** ảnh hưởng; công thức lương giữ nguyên.
- **Trả lời của PO:**
  - Thay đổi lại cách tính lương của giáo viên = hệ số lương * số giờ dạy * lương theo giờ, số giờ dạy ở đây sẽ tính theo lịch giảng dạy theo lớp được phân công cho từng giảng viên và dựa trên thời điểm chấm công (điểm danh) thực tế của từng giảng viên
  - Vì thế nên lương giảng viên sẽ không bị ảnh hưởng bởi các chương trình khuyến mãi

---

## 6. Voucher, mã giảm giá, mã giới thiệu (Q-51 → Q-61)

### Q-51 · Phân biệt "mã giảm giá", "voucher" và "mã giới thiệu"

BA đề xuất phân loại như sau. PO xác nhận hoặc sửa:

| Loại | Ai có | Cách dùng | Ví dụ |
|---|---|---|---|
| **Mã giảm giá công khai** | Ai biết mã cũng dùng được | Gõ mã ở giỏ đăng ký; có tổng số lượt và số lượt cho mỗi học viên | `KHAIGIANG12` |
| **Voucher cá nhân** | Thuộc về một học viên, nằm trong "Ví voucher" | Chọn từ ví ở giỏ đăng ký; dùng một lần | Thưởng hạng thẻ thành viên, thưởng giới thiệu bạn |
| **Mã giới thiệu** | Mỗi học viên có một mã riêng | Người mới nhập khi đăng ký tài khoản hoặc khi tạo đơn đầu tiên; hệ thống tặng voucher cá nhân cho một hoặc cả hai bên | `HV001-HUY` |

- **Trả lời của PO:**
  - Chỉnh sửa: mã giảm giá công khai sẽ được thay đổi thành kiểu giảm giá trực tiếp trên môn học được chỉ định; còn về voucher cá nhân thì sử dụng 1 lần, có thể giảm giá cho hoá đơn và cả giảm giá cho từng môn, trường hợp nếu đã giảm giá cho hoá đơn thì chương trình giảm giá trực tiếp trên môn học sẽ không được áp dụng, lúc này khách hàng sẽ có quyền lựa chọn sử dụng voucher hoặc sử dụng giảm giá trực tiếp trên môn.

### Q-52 · Loại 1 "áp dụng cho môn học" nghĩa là gì?

- **Vì sao hỏi:** câu "môn nào đang có ưu đãi sẽ được giảm giá, môn nào không có thì không giảm" có thể hiểu theo hai cách, và hai cách cho kết quả khác nhau:
  - (a) Voucher loại 1 có **danh sách môn được áp dụng** do Admin chọn khi tạo voucher. Môn trong danh sách được giảm, môn ngoài danh sách thì không. **Không liên quan** tới chương trình khuyến mãi.
  - (b) Voucher loại 1 chỉ giảm thêm cho **những môn đang có chương trình khuyến mãi** (R-1); môn không có khuyến mãi thì không được giảm.
- **Đề xuất của BA:** (a), vì đây là cách các trang bán khoá học thường làm và Admin kiểm soát được. Nếu PO chọn (b), voucher loại 1 thực chất là "giảm thêm cho hàng đang khuyến mãi".
- **Trả lời của PO:**
  - Chọn (a) vì sẽ không áp dụng cách giảm giá chồng, tức là có voucher thì bỏ không chọn khuyến mãi, chọn khuyến mãi sẽ không áp dụng voucher của khách hàng

### Q-53 · Cộng dồn ưu đãi và thứ tự trừ tiền

- **Đề xuất của BA:**
  1. Giá gốc của lớp.
  2. Trừ **khuyến mãi của môn** (nếu có).
  3. Trừ **voucher loại 1** cho các lớp đủ điều kiện, tính trên giá sau bước 2.
  4. Cộng tổng các lớp, rồi trừ **voucher loại 2** (cả hoá đơn).
  5. Tổng phải trả không nhỏ hơn 0 ₫.
- **Giới hạn mỗi đơn:** tối đa **1 voucher loại 1** và **1 voucher loại 2**; mã giảm giá công khai tính là một voucher theo loại của nó.
- **Câu hỏi:** PO có muốn chặn việc dùng voucher cho môn **đang khuyến mãi** (không cộng dồn) không? Đề xuất: **cho cộng dồn**.
- **Ví dụ minh hoạ theo đề xuất** (cách (a) ở Q-52). Giỏ gồm PY-01 (2.000.000 ₫, môn đang giảm 20%) và DB-B03 (1.500.000 ₫, không khuyến mãi); voucher loại 1 giảm 10% chỉ cho môn Python; voucher loại 2 giảm 200.000 ₫:

| Lớp | Giá gốc | Sau khuyến mãi | Sau voucher loại 1 | Phần voucher loại 2 phân bổ (Q-54) | Phải trả |
|---|---|---|---|---|---|
| PY-01 | 2.000.000 | 1.600.000 | 1.440.000 | 97.959 | 1.342.041 |
| DB-B03 | 1.500.000 | 1.500.000 | 1.500.000 | 102.041 | 1.397.959 |
| **Tổng** | 3.500.000 | | 2.940.000 | 200.000 | **2.740.000** |

- **Trả lời của PO:**
  - Không cộng dồn giảm giá

### Q-54 · Chia phần giảm của voucher loại 2 cho từng lớp

- **Vì sao hỏi:** cần biết mỗi lớp thực trả bao nhiêu để làm ba việc: hoàn tiền khi chỉ một lớp bị huỷ (G-4), tính doanh thu theo môn (R-3), và tính tiền cọc.
- **Đề xuất của BA:**
  - Chia **theo tỉ lệ giá** của từng lớp (sau bước 3 ở Q-53).
  - Làm tròn xuống tới đồng; phần lẻ còn dư dồn vào lớp cuối cùng.
  - Lưu số đã chia vào từng dòng `STUDENT COURSES DETAIL`.
- **Trả lời của PO:** *(để trống)*
- **BA ghi nhận (02/12):** làm theo đề xuất, ghi thành giả định **G-7**, chờ PO xác nhận. Vì PO chọn **không cộng dồn** (Q-53), phần chia theo tỉ lệ được tính trên **giá gốc** của từng lớp (không còn bước khuyến mãi trước đó).

### Q-55 · "Thẻ thành viên" có cần làm thật không?

- **Vì sao hỏi:** tích điểm và xếp hạng thành viên là cả một phân hệ (cách tính điểm, hạng, quyền lợi theo hạng, hết hạn điểm…).
- **Lựa chọn:**
  - (a) **Không làm tích điểm.** Admin **tặng voucher thủ công** cho học viên (một người hoặc theo danh sách, kể cả từ file Excel) để mô phỏng quyền lợi thành viên.
  - (b) Làm **hạng thành viên đơn giản** theo tổng tiền đã trả (ví dụ Bạc từ 5 triệu, Vàng từ 15 triệu); mỗi lần lên hạng tự tặng một voucher.
  - (c) Làm đầy đủ tích điểm, đổi điểm lấy voucher.
- **Đề xuất của BA:** (a) cho giai đoạn này; (b) nếu còn thời gian.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-56 · Quy tắc của mã giới thiệu

- **Câu hỏi:**
  - Ai được thưởng: người giới thiệu, người được giới thiệu, hay cả hai?
  - Thưởng khi nào: khi tạo tài khoản, hay khi người được giới thiệu **trả đủ** đơn đầu tiên?
  - Mỗi người giới thiệu được tối đa bao nhiêu lượt thưởng?
  - Thưởng là voucher loại nào, giá trị bao nhiêu?
- **Đề xuất của BA:**
  - Người được giới thiệu nhận ngay một voucher **loại 2 giảm 100.000 ₫** cho đơn đầu tiên.
  - Người giới thiệu nhận voucher **loại 2 giảm 100.000 ₫** khi người kia **trả đủ** đơn đầu tiên, tối đa 10 lượt mỗi người.
  - Không tự giới thiệu chính mình; một email chỉ được giới thiệu một lần.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-57 · Điều kiện của voucher

- **Đề xuất các thuộc tính của một voucher:**
  - Loại 1 hoặc 2; giảm theo % (có mức tối đa) hoặc số tiền cố định.
  - Ngày bắt đầu, ngày hết hạn.
  - Giá trị đơn tối thiểu (chỉ áp dụng cho loại 2).
  - Danh sách môn (chỉ áp dụng cho loại 1).
  - Tổng số lượt và số lượt mỗi học viên (chỉ áp dụng cho mã công khai).
- **Câu hỏi:** voucher có dùng được khi học viên chỉ **đặt cọc** không? Đề xuất: **có**. Phần giảm trừ vào tổng học phí của đơn; tiền cọc giữ nguyên như Q-46.
- **Trả lời của PO:**
  - Voucher không áp dụng cho hoá đơn đặt cọc

### Q-58 · Huỷ đơn thì voucher có được trả lại không?

- **Đề xuất của BA:**
  - **Đơn chưa thanh toán bị huỷ** (học viên tự huỷ, hoặc hết hạn giữ giá ở Q-45): trả voucher về ví nếu voucher **còn hạn**; lượt dùng mã công khai cũng được trả lại.
  - **Lớp bị huỷ vì không đủ sĩ số**: hoàn tiền theo Q-49 và **trả lại voucher** về ví nếu còn hạn, vì lỗi không phải ở học viên.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-59 · Ví voucher của học viên

- **Đề xuất của BA:** thêm mục **"Ví voucher"** vào menu học viên, chia ba nhóm: còn dùng được, đã dùng, hết hạn. Ở giỏ đăng ký có ô **"Nhập mã giảm giá"** và nút **"Chọn voucher"**. Hoá đơn ghi rõ từng dòng giảm.
- **Trả lời của PO:**
  - Theo đề xuất  của BA

### Q-60 · Ai tạo mã và voucher?

- **Đề xuất của BA:**
  - **Admin** tạo mã công khai và mẫu voucher, đồng thời tặng voucher cho học viên.
  - **Hệ thống** tự sinh voucher thưởng giới thiệu (Q-56).
  - Giảng viên không tham gia.
- **Trả lời của PO:**
  - THeo đề xuất của BA

### Q-61 · Ưu đãi có làm thay đổi quy tắc chặn đơn mới khi còn nợ (BR-22) không?

- **Đề xuất của BA:** **không**. Học viên còn đơn mới đặt cọc vẫn bị chặn tạo đơn mới như hiện tại; voucher không dùng để trả phần còn lại của đơn cũ.
- **Trả lời của PO:**
  - Theo đề xuất của BA

---

## 7. Thống kê cho Admin (Q-62 → Q-69)

### Q-62 · "Tổng chi" gồm những khoản nào?

- **Vì sao hỏi:** hệ thống hiện chỉ ghi nhận hai dòng tiền ra là **lương giảng viên** và **hoàn tiền**. Các chi phí khác (mặt bằng, quảng cáo, phần mềm…) chưa có chỗ nhập.
- **Lựa chọn:**
  - (a) Chi = lương giảng viên **đã trả** (`SALARY.status = PAID`).
  - (b) Như (a), cộng thêm **khoản chi khác** do Admin nhập tay hoặc nhập từ Excel (bảng mới `EXPENSE`: ngày, loại chi, số tiền, ghi chú, người nhập).
- **Câu hỏi thêm:** **hoàn tiền** tính là một khoản chi, hay được trừ thẳng vào thu?
- **Đề xuất của BA:** (b). Hoàn tiền **trừ vào thu** để ra "thu thuần", không tính vào chi.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-63 · "Tổng thu" tính theo ngày nào?

- **Lựa chọn:**
  - (a) Theo **ngày thanh toán thành công** (tiền thực vào). Đơn cọc tháng 11, trả nốt tháng 1 thì tiền chia vào hai quý.
  - (b) Theo **ngày tạo đơn** hoặc **ngày khai giảng của lớp**.
- **Đề xuất của BA:**
  - **Thu:** (a), vì đối chiếu được với lịch sử giao dịch.
  - **Chi lương:** tính theo **tháng của bảng lương** (lương tháng 11 thuộc quý IV dù trả vào tháng 12).
- **Trả lời của PO:**
  - Theo đề xuất của BA, tuy nhiên, để đối chiếu dễ dàng hơn thì nên tách ra phần thu thực tế trong tháng, phần thanh toán cọc của những tháng trước và tổng thu trong tháng

### Q-64 · Quý và năm tính thế nào?

- **Đề xuất của BA:**
  - Theo **năm dương lịch**: quý I là tháng 1–3, quý II là tháng 4–6, quý III là tháng 7–9, quý IV là tháng 10–12.
  - Admin chọn năm.
  - **Màn "Theo quý":** 4 quý của năm đó, mỗi quý mở được ra 3 tháng.
  - **Màn "Theo năm":** các năm có dữ liệu.
  - Có cột "Lợi nhuận = Thu thuần − Chi" và cột "% so với kỳ trước".
- **Câu hỏi:** trung tâm có dùng **năm học** (ví dụ 09/2026 – 08/2027) thay cho năm dương lịch không?
- **Trả lời của PO:**
  - Theo đề xuất của BA
  - Trung tâm khong dùng **năm học**

### Q-65 · "Tổng số học viên đã theo học" của một môn đếm thế nào?

- **Lựa chọn:**
  - (a) Số **học viên khác nhau** đã cọc hoặc trả đủ ở bất kỳ lớp nào của môn. Không tính đơn đã huỷ hoặc đã hoàn tiền.
  - (b) Số **lượt đăng ký** (một học viên học lại hai lớp thì tính hai).
  - (c) Chỉ tính học viên **đã hoàn thành** (lớp kết thúc).
- **Bộ lọc thời gian:** đề xuất lọc theo **ngày khai giảng của lớp** trong năm hoặc quý đã chọn.
- **Đề xuất của BA:** (a); có thêm cột phụ cho (b) và (c).
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-66 · Tiêu chí "nên giữ / nên ngừng" một môn học

- **Vì sao hỏi:** hệ thống chỉ đưa ra số liệu hay tự **đánh dấu gợi ý**? Ngoài ra, "xoá môn" mâu thuẫn với BR-19 (không xoá hẳn dữ liệu đã có lịch sử).
- **Đề xuất của BA:**
  - Admin cấu hình một **ngưỡng**, ví dụ "dưới 10 học viên trong 12 tháng gần nhất".
  - Môn dưới ngưỡng được gắn nhãn **"Cân nhắc ngừng"**.
  - Admin quyết định chuyển môn sang trạng thái **Ngừng** (`ARCHIVED`), **không xoá**: môn bị ẩn khỏi danh mục và không mở lớp mới, còn lịch sử vẫn được giữ.
- **Trả lời của PO:**
  - Theo đề xuất của BA
  - Môn bị chuyển sang trạng tháng **Ngừng** sẽ không được hiển thị trên web nữa 

### Q-67 · Các chỉ số khác cho từng môn

- **Gợi ý thêm** (PO chọn những chỉ số cần):
  - Doanh thu thuần của môn.
  - Số lớp đã mở / bị huỷ vì không đủ sĩ số.
  - Tỉ lệ lấp đầy chỗ.
  - Tỉ lệ hoàn thành bài học.
  - Điểm cuối kỳ trung bình.
  - Số học viên dùng khuyến mãi.
- **Trả lời của PO:**
  - Doanh thu thuần của môn.
  - Số lớp đã mở / bị huỷ vì không đủ sĩ số.
  - Tỉ lệ lấp đầy chỗ.

### Q-68 · Dạng biểu đồ và cách chuyển bảng ⇄ biểu đồ

- **Đề xuất của BA:**

| Thống kê | Biểu đồ đề xuất | Lý do |
|---|---|---|
| Thu, chi theo quý | Cột nhóm (thu và chi cạnh nhau cho mỗi quý) + đường lợi nhuận | So sánh thu với chi trong cùng kỳ và xu hướng lợi nhuận |
| Thu, chi theo năm | Cột nhóm theo năm + đường lợi nhuận | Như trên, ở mức năm |
| Thu theo tháng trong một quý | Đường | Thấy xu hướng theo thời gian |
| Số học viên theo môn | Cột ngang, xếp từ cao xuống thấp, có vạch ngưỡng ở Q-66 | Tên môn dài; dễ thấy môn dưới ngưỡng |
| Cơ cấu doanh thu theo môn | Cột chồng 100% (không dùng biểu đồ tròn) | Dễ so sánh hơn khi có nhiều môn |

- **Cách hiển thị:** mỗi thống kê có nút chuyển **Biểu đồ / Bảng / Cả hai**. Mặc định hiện **cả hai**: biểu đồ ở trên, bảng ở dưới.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-69 · Ai được xem thống kê tài chính?

- **Đề xuất của BA:** **mọi Admin**, đúng phạm vi hiện tại. Giảng viên chỉ thấy lương của mình như hiện có. Nếu PO chọn (b) ở Q-41 thì vai trò mới chỉ được xem, không được sửa.
- **Trả lời của PO:**
  - Theo đề xuất của BA
---

## 8. Đọc, ghi file Excel và xuất PDF (Q-70 → Q-77)

### Q-70 · "Sửa số liệu thống kê bằng Excel" nghĩa là gì?

- **Vì sao hỏi:** số liệu thống kê (tổng thu, số học viên…) là con số **tính ra** từ dữ liệu gốc (giao dịch, đơn đăng ký, bảng lương). Nếu cho sửa thẳng con số tổng trong file Excel rồi nạp lại, thống kê sẽ **không còn khớp** với lịch sử giao dịch, và sửa xong không còn biết con số đúng là gì.
- **Lựa chọn:**
  - (a) **Thống kê chỉ xuất ra** Excel và PDF (chỉ đọc). Phần "đọc và ghi bằng Excel" áp dụng cho **dữ liệu gốc** mà Admin quản lý (danh sách ở Q-71): tải file về, sửa, nạp lại.
  - (b) Cho phép nạp lại file thống kê đã sửa để **ghi đè** con số thống kê.
- **Đề xuất của BA:** (a). Muốn điều chỉnh thống kê thì sửa dữ liệu gốc, ví dụ nhập thêm **khoản chi khác** từ Excel (Q-62).
- **Trả lời của PO:**
  - Tức là Admin có thể, hay người quản lý trung tâm (khác với người quản lý hệ thống) có thể tải dữ liệu thống kê về bằng file Excel và chỉnh sửa, sau đó có thể upload lên hệ thống và hệ thống phải ghi nhận (tạo log mỗi khi có lần chỉnh sửa), tự động cập nhật, dữ liệu gốc trên hệ thống dựa trên file Excel

### Q-71 · Những dữ liệu nào được nhập và xuất bằng Excel?

BA đề xuất bảng sau; PO đánh dấu những dòng cần:

| Dữ liệu | Xuất Excel | Nhập Excel (thêm / sửa) | Ghi chú |
|---|---|---|---|
| Tài khoản giảng viên, học viên | ✅ | ✅ | Không nhập mật khẩu; hệ thống tạo mật khẩu tạm |
| Môn học, chương, bài học | ✅ | ✅ | Một file nhiều sheet |
| Lớp học | ✅ | ✅ | Kiểm tra giảng viên, ngày, sĩ số như khi tạo trên giao diện |
| Ngân hàng câu hỏi | ✅ | ✅ | Thay cho US-28 hiện tại |
| Khuyến mãi, mã giảm giá, voucher, danh sách tặng voucher | ✅ | ✅ | |
| Khoản chi khác | ✅ | ✅ | Q-62 |
| Tham số lương | ✅ | ✅ | |
| Giao dịch thanh toán, hoàn tiền | ✅ | ❌ | Dữ liệu đối soát, không cho sửa |
| Bài làm, điểm thi, điểm quiz | ✅ | ❌ | Sửa điểm phải qua chức năng chấm |
| Bảng lương đã duyệt | ✅ | ❌ | Đã duyệt thì không tính lại (US-46) |
| Các bảng thống kê | ✅ | ❌ | Theo Q-70 |

- **Trả lời của PO:**
  - Theo đề xuất của BA, tuy nhiên các dữ liệu mà có thể "Xuất Excel" thì được cấp quyền chỉnh sửa trên file Excel chỉ là không được upload chỉnh sửa dữ liệu gốc trên hệ thống thôi 

### Q-72 · Cách nạp file Excel

- **Đề xuất của BA:**
  1. Admin tải **file mẫu** của từng loại dữ liệu. Mỗi dòng có cột **mã** (mã lớp, mã môn, email…) để nhận ra dòng cũ hay dòng mới.
  2. Nạp file, hệ thống hiện **xem trước**: số dòng thêm, số dòng sửa, danh sách lỗi theo từng dòng.
  3. Chỉ khi **không còn lỗi**, Admin mới bấm "Áp dụng". Mọi thay đổi chạy trong **một transaction**: lỗi một dòng thì không ghi gì (NFR-03).
  4. **Không xoá** dữ liệu khi một dòng biến mất khỏi file (BR-19). Muốn ngừng thì sửa cột trạng thái.
  5. Mọi quy tắc nghiệp vụ vẫn áp dụng như khi nhập trên giao diện. Ví dụ: không sửa câu hỏi đã có bài làm (BR-23).
- **Câu hỏi:** PO có muốn cho **áp dụng một phần** (bỏ qua dòng lỗi, ghi dòng đúng) không? Đề xuất: **không**.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-73 · Định dạng và giới hạn file Excel

- **Đề xuất của BA:**
  - Nhận `.xlsx` và `.csv` (UTF-8); tối đa **5 MB** hoặc **5.000 dòng** mỗi lần.
  - Ngày theo `dd/MM/yyyy`; tiền là số nguyên VND.
  - File xuất có dòng tiêu đề tiếng Việt, cố định dòng đầu, định dạng sẵn cột tiền và ngày.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-74 · Lưu lịch sử nhập file

- **Đề xuất của BA:** lưu vào bảng `IMPORT_LOG` các thông tin: ai nạp, lúc nào, loại dữ liệu, tên file, số dòng thêm / sửa, kết quả. Có màn hình "Lịch sử nhập dữ liệu" để Admin đối chiếu khi có sai sót.
- **Trả lời của PO:**
  - Theo đề xuất của BA
### Q-75 · Những bảng nào xuất được PDF, và PDF trông thế nào?

- **Đề xuất của BA:**
  - **Bảng nào:** mọi bảng danh sách ở trang Admin và mọi màn thống kê đều có nút **"Xuất PDF"**; file xuất **đúng bộ lọc đang chọn**.
  - **Bố cục:**
    - Khổ A4 (bảng nhiều cột thì để ngang).
    - Đầu trang: tên trung tâm, tên báo cáo, bộ lọc, thời gian xuất, người xuất.
    - Cuối trang: số trang.
    - Font hỗ trợ tiếng Việt.
  - **Biểu đồ:** báo cáo thống kê **kèm cả biểu đồ** lẫn bảng số liệu.
- **Câu hỏi:** có cần ô **chữ ký** (Người lập / Người duyệt) ở cuối báo cáo không?
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-76 · Tạo PDF ở server hay dùng chức năng in của trình duyệt?

- **Lựa chọn:**
  - (a) **Server tạo file PDF**: bố cục giống nhau trên mọi máy, file tải về luôn đúng mẫu.
  - (b) Dùng **"In → Lưu thành PDF"** của trình duyệt với một trang in riêng: làm nhanh hơn, nhưng kết quả phụ thuộc trình duyệt.
- **Đề xuất của BA:** (a) cho báo cáo thống kê; (b) chấp nhận được cho các bảng danh sách thông thường nếu thiếu thời gian.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-77 · File Excel xuất ra có cần kèm biểu đồ không?

- **Đề xuất của BA:** **không**. File Excel chỉ chứa dữ liệu (mỗi thống kê một sheet) để người nhận tự lọc và vẽ lại; biểu đồ có trong bản PDF.
- **Trả lời của PO:**
  - Theo đề xuất của BA, chỉ là dạng sheet bảng biểu, không biểu đồ
---

## 9. Kiến trúc MVC hay 3 lớp (Q-78 → Q-81)

### Q-78 · Chọn MVC hay kiến trúc 3 lớp?

- **So sánh:**

| | Kiến trúc 3 lớp | MVC |
|---|---|---|
| Các phần | Trình bày (Presentation) → Nghiệp vụ (Business Logic) → Truy cập dữ liệu (Data Access), cộng đối tượng dữ liệu dùng chung (DTO) | Model (dữ liệu + quy tắc) · View (giao diện) · Controller (nhận yêu cầu, gọi Model, chọn View) |
| Khớp Next.js | Tốt: trang và Server Action là lớp trình bày; `src/server` là lớp nghiệp vụ; Prisma là lớp dữ liệu | Không tự nhiên: Next.js không có khái niệm Controller; phải tự quy ước "Server Action = Controller" |
| Mã hiện có | **Đang theo** (mục 4 của `architecture.md`), chỉ cần làm chặt thêm | Phải đổi tên, chuyển thư mục toàn bộ mã Sprint 1 |
| Kiểm thử | Test lớp nghiệp vụ bằng Vitest không cần trình duyệt (đã làm) | Tương tự, nếu tách Model khỏi View |

- **Đề xuất của BA:** **kiến trúc 3 lớp**, vì khớp mã hiện có và cách Next.js tổ chức.
- **Trả lời của PO:**
  - Theo kiến trúc 3 lớp, tuy nhiên phải của 1 tester để kiểm tra và sửa đổi 1 cách chặt chẽ, thể hiện rõ kiến trúc hệ thống để không phạm sai lầm

### Q-79 · "Chặt chẽ" cụ thể là những ràng buộc nào?

- **Hiện trạng:** lớp nghiệp vụ (`src/server/*/service.ts`) **gọi thẳng Prisma**, nghĩa là lớp nghiệp vụ và lớp dữ liệu chưa tách hẳn.
- **Đề xuất của BA (nếu chọn 3 lớp):**
  1. Thêm **lớp truy cập dữ liệu** riêng (`repository`) cho từng phân hệ. **Chỉ** lớp này được import Prisma.
  2. Lớp nghiệp vụ chỉ gọi repository, nhận và trả về **DTO**; không trả thẳng đối tượng Prisma lên giao diện.
  3. Lớp trình bày (trang, component, Server Action, Route Handler) chỉ gọi lớp nghiệp vụ; Server Action chỉ đọc form, gọi service, trả kết quả.
  4. **Chỉ gọi xuống**, không gọi ngược lên, không gọi vượt tầng (giao diện không gọi thẳng repository).
  5. **Kiểm tra tự động:** thêm luật ESLint chặn import sai tầng (ví dụ cấm import `@/generated/prisma` và `src/lib/db.ts` ngoài thư mục repository). `npm run check` sẽ báo lỗi nếu vi phạm.
  6. `architecture.md` có sơ đồ gói (package diagram) và một sơ đồ tuần tự mẫu đi qua đủ 3 lớp.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-80 · Có tái cấu trúc mã Sprint 1 theo quy ước mới không?

- **Vì sao hỏi:** mã Sprint 1 (tài khoản, môn học, lớp, file) đang ở trạng thái chờ review.
- **Lựa chọn:**
  - (a) Tái cấu trúc **ngay**, trước khi làm Sprint 2, để mọi phân hệ theo cùng một quy ước.
  - (b) Chỉ áp dụng cho mã mới; mã cũ để sau.
- **Đề xuất của BA:** (a). Ước khoảng 8–13 SP; các test Vitest hiện có giữ vai trò lưới an toàn khi chuyển mã.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-81 · Giảng viên hướng dẫn có yêu cầu tài liệu kiến trúc nào riêng không?

- **Ví dụ:** sơ đồ lớp theo từng tầng, sơ đồ gói, sơ đồ tuần tự cho các luồng chính, hoặc đặt tên thư mục theo đúng "Model / View / Controller" để chấm điểm.
- **Trả lời của PO:**
  - Có quan trọng hay bị ảnh hưởng đến quá trình phát triển hệ thống không ? Có thể đổi quy cách đặt tên vào lúc hoàn thành hệ thống rồi hay không ?

---

## 10. Câu hỏi còn mở từ quá trình làm (Q-82 → Q-90)

Các câu dưới đây phát sinh trong lúc code Sprint 1 (ghi trong [báo cáo sprint](sprint-reports.md) và mục 14 của [cấu trúc hệ thống](architecture.md)) và trong lúc làm giao diện demo trên Figma và HTML. Claude Code đã tạm làm theo phương án ghi ở dòng **Đang làm**.

### Q-82 · Tiền lưu bằng số nguyên VND

- **Nguồn:** quyết định kiến trúc số 7 trong `architecture.md`, đang ghi "chưa được PO xác nhận".
- **Đang làm:** mọi số tiền lưu bằng số nguyên đồng, không có phần lẻ; hiển thị dạng `1.500.000 ₫`. Khoản giảm theo % (Q-43) được làm tròn xuống tới đồng.
- **Đề xuất của BA:** xác nhận cách đang làm.
- **Trả lời của PO:** cứ theo cách đang làm

### Q-83 · Lưu ba tham số lương ở đâu?

- **Nguồn:** việc tồn TD-04. ERD chưa có chỗ lưu lương cơ bản, phụ cấp mỗi lớp và đơn giá mỗi học viên (Q-31).
- **Lựa chọn:**
  - (a) Bảng cấu hình dạng khoá – giá trị (`SYSTEM_SETTING`).
  - (b) Bảng `SALARY_CONFIG` có **ngày hiệu lực**: sửa tham số không làm đổi bảng lương các tháng trước.
- **Đề xuất của BA:** (b). Bảng `SALARY` vẫn lưu lại các con số đã dùng khi tính (mục 10.3 của tài liệu yêu cầu).
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-84 · Khoảng cách tối thiểu từ lúc mở lớp tới ngày khai giảng

- **Nguồn:** báo cáo Sprint 1, mục Thiếu sót.
- **Đang làm:** chỉ chặn ngày khai giảng nằm trong quá khứ; có thể mở lớp khai giảng ngay ngày mai.
- **Đề xuất của BA:** ngày khai giảng phải cách ngày mở lớp **ít nhất 7 ngày**, để học viên có thời gian đăng ký trước khi hệ thống chốt sĩ số (G-5).
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-85 · Có cho mở lớp khi môn học còn ở trạng thái Nháp không?

- **Nguồn:** báo cáo Sprint 1. Tài liệu yêu cầu không nói rõ, Claude Code đã tự quyết.
- **Đang làm:** cho phép (chỉ chặn môn Ngừng); lớp của môn nháp không hiện ở trang công khai.
- **Đề xuất của BA:** giữ như đang làm, để Admin chuẩn bị lớp trước khi công bố môn.
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-86 · Xoá chương, bài học đã có học viên học

- **Nguồn:** báo cáo Sprint 1.
- **Đang làm:** xoá chương và bài học là xoá hẳn (FR-2.2, FR-2.3). Từ Sprint 2, khi đã có `LESSON_PROGRESS`, xoá hẳn sẽ trái với BR-19.
- **Lựa chọn:**
  - (a) Chặn xoá bài học hoặc chương đã có người học; muốn bỏ thì phải làm ở môn khác.
  - (b) Thêm cột trạng thái cho `SECTION` và `LESSON` để **ẩn** thay cho xoá (đổi ERD).
- **Đề xuất của BA:** (b) nếu PO đồng ý đổi ERD ở Q-40; nếu không thì (a).
- **Trả lời của PO:**
  - Giải thích rõ hơn, tại sao lại xoá chương, bài học ?

### Q-87 · Bản giao diện nào là chuẩn?

- **Nguồn:** báo cáo Sprint 0 ghi "wireframe chưa được PO hay nhóm duyệt". Hiện có ba bản giao diện:
  - [wireframe bằng ký tự](ui/wireframes.md);
  - file Figma "E-Learning — Giao diện demo", gói Starter chỉ cho rất ít lượt chỉnh qua Claude Code;
  - bản demo bấm được [docs/ui/E-Learning_Demo.html](ui/E-Learning_Demo.html), là bản mới nhất.
- **Đề xuất của BA:**
  - Lấy **bản HTML demo** làm chuẩn giao diện khi code.
  - Ghi trong `wireframes.md` rằng bản HTML demo thay thế wireframe ký tự.
  - Figma chỉ cập nhật khi còn lượt.
- **Câu hỏi thêm:** nhóm có cần Figma khớp hoàn toàn với bản HTML để nộp kèm báo cáo không?
- **Trả lời của PO:**
  - Theo đề xuất của BA

### Q-88 · Các mục trên thanh điều hướng trang chủ (theo mẫu Udemy)

- **Nguồn:** yêu cầu sửa giao diện ngày 30/11. Claude Code đã tự gán chức năng như sau:

| Mục | Đang làm |
|---|---|
| Khám phá | Mở danh sách môn đang nhận đăng ký, có lối tới trang tất cả môn học |
| Đăng ký (bên trái) | Cuộn tới mục "Đăng ký học trong 4 bước" trên trang chủ |
| E-Learning Business | Mở hộp thông tin đào tạo cho doanh nghiệp, kèm lối tới phần Liên hệ |
| Giảng dạy trên E-Learning | Mở hộp thông tin cách trở thành giảng viên (gửi hồ sơ qua email) |
| Nút quả địa cầu | Chọn ngôn ngữ; hiện chỉ có tiếng Việt, tiếng Anh ghi "sắp ra mắt" |

- **Lưu ý:** hai mục E-Learning Business và Giảng dạy chỉ là trang thông tin. Tính năng cho doanh nghiệp và tuyển giảng viên trực tuyến đang **ngoài phạm vi** (mục 2.5 của tài liệu yêu cầu).
- **Đề xuất của BA:** giữ như đang làm.
- **Trả lời của PO:** giữ như đang làm

### Q-89 · Nút "Dùng thanh toán giả lập" trong khung Đơn hàng

- **Nguồn:** yêu cầu gộp khung Đơn hàng ngày 30/11 nói chỉ có nút **Thanh toán**. Claude Code vẫn giữ thêm một nút phụ "Dùng thanh toán giả lập" vì FR-4.4 (Must) bắt buộc có thanh toán giả lập khi không dùng Stripe.
- **Lựa chọn:**
  - (a) Luôn hiện nút phụ.
  - (b) Chỉ hiện khi máy chưa cấu hình khoá Stripe test (TD-02).
- **Đề xuất của BA:** (b).
- **Trả lời của PO:** theo đề xuất của BA

### Q-90 · Cột Thao tác và số tiền trong thông báo nợ

- **Nguồn:** yêu cầu sửa trang Đơn đăng ký và thông báo nợ dạng drop-down ngày 30/11.
- **Đang làm:**
  - **Cột Thao tác:** chỉ hiện nút ở **những đơn còn thiếu học phí** (chờ thanh toán hoặc mới đặt cọc); đơn đã trả đủ, đã huỷ, đã hoàn tiền để trống.
  - **Thông báo nợ:** tính **theo từng lớp** (học phí của lớp − tiền cọc của lớp). Ví dụ của PO (đặt cọc 900.000 ₫, còn thiếu 2.600.000 ₫) là số của **cả đơn**, nên bản demo hiện số khác: "Môn Lập trình Python cơ bản mới đặt cọc 500.000 ₫, còn thiếu 1.500.000 ₫ … (3)".
- **Đề xuất của BA:** giữ như đang làm cho cả hai điểm.
- **Trả lời của PO:** theo đề xuất của BA

### Việc đang chờ PO (không phải câu hỏi)

| Mã | Việc | Cần trước |
|---|---|---|
| TD-02 | Điền khoá Stripe test vào `.env` (`STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`) | Sprint 2 (US-18) |
| TD-05, TD-08 | Nhóm review Sprint 0 và Sprint 1; PO nghiệm thu Sprint 1 và cho merge vào `main` | Trước khi bắt đầu Sprint 2 |

---

## 11. Bảng tổng hợp để trả lời nhanh (Q-39 → Q-90)

Cột cuối ghi tóm tắt câu trả lời của PO (02/12). Câu trả lời đầy đủ nằm ở dòng **Trả lời của PO** của từng câu.

| Mã | Chủ đề | Đề xuất của BA | Trả lời của PO |
|---|---|---|---|
| Q-39 | Ưu tiên và lịch | (c) chỉ làm phần Must của yêu cầu mới, giữ hạn 06/12 | (b) Dời hạn sang **07/12**, làm đủ cũ và mới, ưu tiên yêu cầu mới |
| Q-40 | Đổi ERD | Đồng ý thêm bảng khuyến mãi, voucher, chi phí, lịch sử nhập | Cần giải thích thêm từng bảng → Q-91 |
| Q-41 | "Nhân viên / quản lý" | Nhân viên = Admin, gửi PDF ngoài hệ thống | Theo đề xuất: ở ngoài hệ thống, không thêm vai trò |
| Q-42 | Khuyến mãi theo môn hay lớp | Theo môn, áp cho mọi lớp của môn | Theo đề xuất |
| Q-43 | Hình thức giảm | % (có mức tối đa) hoặc số tiền | Theo đề xuất; giảm số tiền thì quy ra % làm tròn tới hàng đơn vị để hiển thị |
| Q-44 | Một môn một chương trình | Tại một thời điểm, không trùng thời gian | (a) tại một thời điểm, có bắt đầu, kết thúc, thời gian còn lại |
| Q-45 | Chốt giá | Lúc tạo đơn; đơn chưa trả giữ giá 24 giờ | Giữ giá khuyến mãi tới khi chương trình hết hạn; chưa trả mà hết hạn thì về giá gốc (không cần mốc 24 giờ) |
| Q-46 | Tiền cọc khi giảm giá | Giữ nguyên cọc | Chọn đặt cọc thì **không** được khuyến mãi; khuyến mãi chỉ cho đơn trả đủ |
| Q-47 | Vòng đời chương trình | Admin quản lý; đã bắt đầu thì không đổi mức giảm | Admin quản lý; không giới hạn số suất; PO hỏi "không xoá, chỉ huỷ" → Q-92 |
| Q-48 | Đếm ngược | Ở thẻ môn, chi tiết môn, giỏ; khách cũng thấy | Hiển thị giống Udemy |
| Q-49 | Hoàn tiền | Hoàn theo số tiền đã trả sau giảm | *(trống)* → giả định G-6 |
| Q-50 | Lương giảng viên | Không ảnh hưởng | Đổi công thức lương: hệ số × số giờ dạy × lương theo giờ, giờ dạy theo lịch và chấm công thực tế → Q-95 |
| Q-51 | Ba loại ưu đãi | Mã công khai · voucher cá nhân · mã giới thiệu | Bỏ mã công khai, thay bằng giảm giá trực tiếp trên môn; voucher cá nhân dùng 1 lần, cho môn hoặc hoá đơn; học viên chọn voucher **hoặc** khuyến mãi → Q-97 |
| Q-52 | Ý nghĩa loại 1 | (a) voucher có danh sách môn được áp dụng | (a), không giảm chồng |
| Q-53 | Cộng dồn và thứ tự | Khuyến mãi → loại 1 → loại 2; tối đa mỗi loại một mã | Không cộng dồn → Q-97 |
| Q-54 | Chia voucher loại 2 | Theo tỉ lệ giá, phần lẻ dồn vào lớp cuối | *(trống)* → giả định G-7 |
| Q-55 | Thẻ thành viên | Admin tặng voucher thủ công; hạng đơn giản nếu còn thời gian | Theo đề xuất: (a), (b) nếu còn thời gian |
| Q-56 | Mã giới thiệu | Mỗi bên 100.000 ₫, người giới thiệu nhận khi bạn trả đủ | Theo đề xuất |
| Q-57 | Điều kiện voucher | Hạn dùng, đơn tối thiểu, mức tối đa; dùng được khi đặt cọc | Voucher **không** dùng cho đơn đặt cọc |
| Q-58 | Trả lại voucher | Trả lại khi huỷ đơn chưa trả hoặc lớp bị huỷ | Theo đề xuất |
| Q-59 | Ví voucher | Có mục "Ví voucher" cho học viên | Theo đề xuất |
| Q-60 | Ai tạo voucher | Admin; voucher giới thiệu do hệ thống tự sinh | Theo đề xuất |
| Q-61 | BR-22 | Giữ nguyên | Theo đề xuất |
| Q-62 | Tổng chi | Lương đã trả + khoản chi khác; hoàn tiền trừ vào thu | Theo đề xuất |
| Q-63 | Ngày tính thu | Ngày thanh toán thành công; lương theo tháng của bảng lương | Theo đề xuất; tách thu đơn mới trong tháng, thu phần còn lại của đơn cọc tháng trước, tổng thu |
| Q-64 | Quý, năm | Năm dương lịch | Theo đề xuất; không dùng năm học |
| Q-65 | Đếm học viên theo môn | Học viên khác nhau đã cọc hoặc trả đủ | Theo đề xuất |
| Q-66 | Giữ / ngừng môn | Ngưỡng cấu hình được; ngừng = chuyển trạng thái Ngừng, không xoá | Theo đề xuất; môn Ngừng không hiện trên web |
| Q-67 | Chỉ số thêm | PO chọn từ danh sách gợi ý | Doanh thu thuần, số lớp mở / huỷ, tỉ lệ lấp đầy |
| Q-68 | Biểu đồ | Cột nhóm + đường; cột ngang cho số học viên; xem cả bảng và biểu đồ | Theo đề xuất |
| Q-69 | Quyền xem | Mọi Admin | Theo đề xuất |
| Q-70 | Sửa thống kê bằng Excel | Thống kê chỉ xuất; nhập Excel cho dữ liệu gốc | Muốn tải thống kê về sửa rồi nạp lại, có log → mâu thuẫn với Q-71 → Q-96 |
| Q-71 | Dữ liệu nhập / xuất | Theo bảng ở Q-71 | Theo đề xuất; dữ liệu chỉ xuất thì được sửa trong file nhưng không nạp lại |
| Q-72 | Cách nạp file | Xem trước, áp dụng cả file hoặc không gì cả, không xoá | Theo đề xuất |
| Q-73 | Định dạng file | `.xlsx`, `.csv`; tối đa 5 MB / 5.000 dòng | Theo đề xuất |
| Q-74 | Lịch sử nhập | Có bảng `IMPORT_LOG` | Theo đề xuất |
| Q-75 | PDF | Mọi bảng Admin và thống kê; A4; kèm biểu đồ | Theo đề xuất |
| Q-76 | Cách tạo PDF | Server tạo cho thống kê | Theo đề xuất |
| Q-77 | Excel kèm biểu đồ | Không | Theo đề xuất, chỉ bảng, không biểu đồ |
| Q-78 | MVC hay 3 lớp | 3 lớp | 3 lớp, có Tester kiểm tra chặt chẽ |
| Q-79 | Mức chặt chẽ | Thêm lớp repository, DTO, luật ESLint chặn import sai tầng | Theo đề xuất |
| Q-80 | Tái cấu trúc Sprint 1 | Làm ngay trước Sprint 2 | Theo đề xuất: tái cấu trúc ngay |
| Q-81 | Tài liệu kiến trúc riêng | PO hỏi giảng viên | PO hỏi có ảnh hưởng không, đổi tên lúc cuối được không → Q-93 |
| Q-82 | Tiền lưu số nguyên VND | Xác nhận cách đang làm | Giữ cách đang làm |
| Q-83 | Lưu tham số lương | Bảng `SALARY_CONFIG` có ngày hiệu lực | Theo đề xuất (công thức lương đổi → Q-95) |
| Q-84 | Khoảng cách tới ngày khai giảng | Ít nhất 7 ngày | Theo đề xuất: ít nhất 7 ngày |
| Q-85 | Mở lớp cho môn Nháp | Cho phép, lớp không hiện công khai | Theo đề xuất |
| Q-86 | Xoá chương, bài đã có người học | Thêm trạng thái ẩn (nếu đổi ERD), nếu không thì chặn xoá | PO hỏi vì sao lại xoá chương, bài → Q-94 |
| Q-87 | Bản giao diện chuẩn | Bản HTML demo | Theo đề xuất |
| Q-88 | Các mục thanh điều hướng | Giữ như bản demo | Giữ như đang làm |
| Q-89 | Nút thanh toán giả lập | Chỉ hiện khi chưa có khoá Stripe | Theo đề xuất |
| Q-90 | Cột Thao tác, số tiền thông báo nợ | Giữ như bản demo | Theo đề xuất |

---

## 12. Đợt 4 — giải thích và câu hỏi tiếp theo (Q-91 → Q-98)

Các câu dưới đây phát sinh từ câu trả lời ngày 01 – 02/12: PO hỏi lại (Q-91 → Q-94), hoặc câu trả lời mở ra yêu cầu mới cần làm rõ (Q-95 → Q-98). Trong lúc chờ, team làm các phần **không phụ thuộc** vào những câu này: Sprint 2 (kiến trúc 3 lớp, Q-78 → Q-80) và phần đăng ký, thanh toán của Sprint 3 (giá gốc).

**Hạn trả lời đề xuất: hết ngày 03/12.** Hạn nộp là 07/12 nên câu nào còn trống sau 03/12, team làm theo đề xuất của BA và ghi thành giả định — **trừ Q-91 (đổi ERD)**, vì theo ràng buộc C-7 đổi sơ đồ CSDL phải được PO đồng ý rõ ràng.

### Q-91 · Giải thích các bảng mới của ERD v1.2 (trả lời câu hỏi của PO ở Q-40)

Danh sách đã sửa theo câu trả lời của PO: bỏ `MEMBERSHIP_TIER` (Q-55 chọn không làm tích điểm), bỏ phần "mã công khai" (Q-51). Các bảng mới và quan hệ với bảng cũ:

```mermaid
erDiagram
    ADMIN ||--o{ PROMOTION : "tạo"
    PROMOTION ||--|{ PROMOTION_COURSE : "gồm"
    COURSE ||--o{ PROMOTION_COURSE : "tham gia"
    ADMIN ||--o{ VOUCHER : "tạo"
    VOUCHER ||--o{ VOUCHER_COURSE : "áp dụng cho"
    COURSE ||--o{ VOUCHER_COURSE : "được giảm bởi"
    VOUCHER ||--o{ STUDENT_VOUCHER : "được tặng thành"
    STUDENT ||--o{ STUDENT_VOUCHER : "có trong ví"
    ENROLLMENT |o--o| STUDENT_VOUCHER : "dùng"
    PROMOTION |o--o{ STUDENT_COURSES_DETAIL : "giảm giá cho"
    STUDENT ||--o{ REFERRAL : "giới thiệu"
    STUDENT ||--o| REFERRAL : "được giới thiệu"
    ADMIN ||--o{ EXPENSE : "nhập"
    ADMIN ||--o{ IMPORT_LOG : "nạp file"
```

| Bảng | Dùng để làm gì | Cột chính | Quan hệ | Ràng buộc |
|---|---|---|---|---|
| `PROMOTION` | Một **chương trình khuyến mãi**, ví dụ "Khai giảng tháng 12 — giảm 20%" | `promotion_id`; `admin_id` (người tạo); `name`, `description`; `discount_type` (`PERCENT` / `AMOUNT`), `discount_value`, `max_discount` (chỉ cho %); `start_at`, `end_at`; `status` (`DRAFT` / `PUBLISHED` / `CANCELLED`); `created_at` | Một Admin tạo nhiều chương trình; một chương trình gồm nhiều môn (qua `PROMOTION_COURSE`) | `start_at < end_at`; % từ 1 tới 100; số tiền > 0. "Sắp diễn ra / Đang diễn ra / Đã kết thúc" **không lưu** mà tính từ `start_at`, `end_at` so với giờ server, nên không bao giờ lệch |
| `PROMOTION_COURSE` | Ghi **môn nào thuộc chương trình nào** | `promotion_id` + `course_id` (khoá chính kép) | Nối `PROMOTION` với `COURSE` (quan hệ nhiều – nhiều): một chương trình có nhiều môn; một môn tham gia nhiều chương trình ở **các thời điểm khác nhau** | Cùng một môn, hai chương trình chưa huỷ **không được trùng thời gian** (Q-44). Hệ thống kiểm tra khi Admin thêm môn và báo tên chương trình đang trùng |
| `VOUCHER` | **Mẫu voucher**: mức giảm, hạn dùng, điều kiện. Admin tạo; hệ thống tự tạo cho thưởng giới thiệu | `voucher_id`; `admin_id` (trống nếu hệ thống tạo); `code` (mã dễ đọc, duy nhất); `name`; `scope` (`COURSE` = voucher môn / `ORDER` = voucher hoá đơn); `discount_type`, `discount_value`, `max_discount`; `min_order_value` (chỉ voucher hoá đơn); `valid_from`, `valid_to`; `source` (`MANUAL` / `REFERRAL`); `status` (`ACTIVE` / `CANCELLED`) | Một mẫu được tặng cho nhiều học viên (qua `STUDENT_VOUCHER`) | `valid_from < valid_to`; voucher môn phải có ít nhất 1 môn trong `VOUCHER_COURSE` |
| `VOUCHER_COURSE` | **Danh sách môn** được giảm của voucher môn (Q-52 chọn (a)) | `voucher_id` + `course_id` (khoá chính kép) | Nối `VOUCHER` với `COURSE` (nhiều – nhiều) | Chỉ có dòng khi `scope = COURSE` |
| `STUDENT_VOUCHER` | **Ví voucher** của học viên: mỗi dòng là một voucher đã tặng cho một học viên, dùng một lần (Q-51, Q-59) | `student_voucher_id`; `voucher_id`; `student_id`; `granted_by` (Admin tặng, trống nếu hệ thống tặng); `granted_at`; `status` (`AVAILABLE` / `USED`); `used_enrollment_id`, `used_at` | Một học viên có nhiều voucher; một đơn đăng ký dùng **tối đa một** voucher | Đã dùng (`USED`) thì phải có `used_enrollment_id`; `used_enrollment_id` không trùng (mỗi đơn một voucher). "Hết hạn" tính từ `VOUCHER.valid_to`. Huỷ đơn chưa trả hoặc lớp bị huỷ thì trả về `AVAILABLE` nếu còn hạn (Q-58) |
| `REFERRAL` | Ghi **ai giới thiệu ai** để tặng voucher thưởng (Q-56) | `referral_id`; `referrer_id` (người giới thiệu); `referred_id` (người được giới thiệu); `created_at`; `rewarded_at` (lúc người giới thiệu nhận thưởng) | Hai khoá ngoại cùng trỏ tới `STUDENT`. Thêm cột `STUDENT.referral_code` (mã giới thiệu riêng của mỗi học viên) | `referred_id` không trùng (một người chỉ được giới thiệu một lần); người giới thiệu khác người được giới thiệu; tối đa 10 lượt thưởng mỗi người giới thiệu |
| `EXPENSE` | **Khoản chi khác** ngoài lương: mặt bằng, quảng cáo, phần mềm… (Q-62) | `expense_id`; `admin_id` (người nhập); `expense_date`; `category`; `amount`; `note`; `status` (`ACTIVE` / `VOID`); `created_at` | Một Admin nhập nhiều khoản chi | `amount > 0`. Nhập sai thì chuyển `VOID` (huỷ), không xoá (BR-19) |
| `IMPORT_LOG` | **Lịch sử nạp file Excel** (Q-74) và nhật ký từng thay đổi do file gây ra (ý của PO ở Q-70) | `import_id`; `admin_id`; `data_type`; `file_name`; `row_count`, `rows_added`, `rows_updated`; `status` (`SUCCEEDED` / `FAILED`); `errors` (lỗi theo dòng); `changes` (giá trị **trước / sau** của từng ô bị sửa); `created_at` | Một Admin có nhiều lần nạp | Nạp thất bại vẫn lưu log để biết lỗi |
| `SALARY_CONFIG` | **Tham số lương có ngày hiệu lực** (Q-83): sửa tham số không làm đổi bảng lương các tháng trước | `config_id`; `effective_from`; các tham số; `admin_id`; `created_at` | Độc lập; bảng lương lấy cấu hình có `effective_from` gần nhất trước tháng tính | Cột cụ thể **chờ Q-95** |

**Cột thêm vào bảng cũ:**

| Bảng | Cột thêm | Vì sao |
|---|---|---|
| `ENROLLMENT` | `payment_plan` (`DEPOSIT` / `FULL`, chọn khi tạo đơn); `original_total` (tổng giá gốc); `discount_total` (tổng giảm). Cột `tuition` có sẵn = số phải trả sau giảm | Q-46, Q-57: chỉ đơn trả đủ mới được giảm, nên phải biết đơn chọn cách trả nào |
| `STUDENT COURSES DETAIL` | `discount_amount`; `discount_source` (`NONE` / `PROMOTION` / `VOUCHER`); `promotion_id` (chương trình đã dùng, có thể trống); `final_fee` (phải trả cho lớp). Cột `tuition_fee` có sẵn giữ nguyên nghĩa: giá gốc của lớp lúc đăng ký | Hoàn đúng số đã trả khi chỉ một lớp bị huỷ (G-4, G-6); tính doanh thu thuần theo môn (Q-67); hiện từng dòng giảm trên hoá đơn (Q-59) |
| `STUDENT` | `referral_code` (duy nhất) | Q-56 |

**Giá tại lúc thanh toán (Q-45):** đơn chưa thanh toán thì các cột giảm giá ở trên chỉ là **tạm tính**. Lúc học viên bấm thanh toán, hệ thống tính lại trong cùng transaction: khuyến mãi còn hiệu lực thì giữ giá giảm, hết hạn hoặc đã huỷ thì về giá gốc và báo cho học viên số tiền mới trước khi trả.

**Chưa nằm trong danh sách trên:** bảng lịch học và chấm công (chờ Q-95); cột trạng thái ẩn của `SECTION`, `LESSON` (chờ Q-94).

- **Câu hỏi:** PO đồng ý thêm 9 bảng và các cột trên vào ERD v1.2 không? Claude Code sẽ sửa cùng lúc `So_do_CSDL.drawio`, từ điển dữ liệu, `schema.prisma` và migration; **PO đóng file draw.io trước khi sửa** và mở lại sau.
- **Đề xuất của BA:** đồng ý.
- **Trả lời của PO (05/12):** Duyệt ERD v1.2.
- **BA ghi nhận (05/12):**
  - Vì PO chỉ làm phần Must của yêu cầu mới, bảng `REFERRAL` và cột `STUDENT.referral_code` (US-57, Should) không đưa vào; ERD v1.2 có **8 bảng mới**.
  - Thêm một cột kỹ thuật `STUDENT COURSES DETAIL.deposit_fee` (tiền cọc của lớp lúc đăng ký) để hoàn đúng số tiền khi lớp bị huỷ mà đơn mới đặt cọc, kể cả khi Admin sửa tiền cọc của lớp sau đó.

### Q-92 · "Khi chương trình đã có đơn dùng: không xoá, chỉ huỷ" nghĩa là gì? (PO hỏi ở Q-47)

- **Xoá** là mất hẳn dòng dữ liệu khỏi CSDL. **Huỷ** là giữ dòng đó lại và đổi trạng thái thành "Đã huỷ": chương trình không còn áp dụng nữa nhưng vẫn xem được trong lịch sử.
- **Ví dụ:** chương trình "Khai giảng tháng 12" giảm 20% môn Python. Học viên A đã trả đủ 1.600.000 ₫ thay vì 2.000.000 ₫. Nếu Admin **xoá** chương trình:
  - hoá đơn của A vẫn ghi "giảm 400.000 ₫" nhưng không còn biết giảm từ chương trình nào;
  - thống kê doanh thu theo môn và đối chiếu giao dịch không giải thích được khoản giảm;
  - nếu lớp của A sau đó bị huỷ vì không đủ sĩ số, hệ thống cần biết A đã thực trả bao nhiêu để hoàn (G-6).
- Nếu Admin **huỷ**: đơn mới không còn được giảm ngay lập tức; đơn chưa thanh toán trở về giá gốc khi thanh toán (Q-45); đơn đã trả vẫn giữ nguyên dòng giảm và tên chương trình.
- **Đề xuất của BA:**
  - Chương trình **chưa có đơn nào dùng** (kể cả bản nháp): được xoá hẳn.
  - Chương trình **đã có đơn dùng**: không có nút xoá, chỉ có nút "Huỷ chương trình" (khi chưa bắt đầu) hoặc "Kết thúc sớm" (khi đang diễn ra).
  - Đây cũng là cách đang áp dụng cho môn học, lớp và câu hỏi (BR-19).
- **Trả lời của PO:**

### Q-93 · Đặt tên theo MVC có ảnh hưởng không, đổi lúc cuối được không? (PO hỏi ở Q-81)

- **Có ảnh hưởng tới chức năng không:** không. Tên thư mục chỉ là cách sắp xếp mã nguồn; hệ thống chạy như nhau.
- **Đổi tên lúc cuối được không:** làm được về kỹ thuật nhưng BA **không khuyên** vì:
  1. phải sửa hàng trăm dòng `import` cùng lúc ngay trước hạn nộp, không còn thời gian chạy lại đủ test;
  2. Next.js bắt buộc thư mục trang là `src/app/`, không đổi thành `views/` được, nên đổi tên cũng không thành MVC "đúng nghĩa";
  3. PO đã chọn kiến trúc 3 lớp (Q-78); đặt tên MVC sẽ mâu thuẫn với tài liệu kiến trúc.
- **Cách làm đề xuất:** giữ tên theo 3 lớp. `architecture.md` có sơ đồ gói, sơ đồ tuần tự đi qua 3 lớp và **bảng đối chiếu 3 lớp ↔ MVC** (lớp trình bày ≈ View + Controller; lớp nghiệp vụ và lớp dữ liệu ≈ Model). Nếu giảng viên hướng dẫn hỏi theo MVC, nhóm trình bày bằng bảng đối chiếu, không phải đổi mã.
- **Câu hỏi còn lại:** PO hỏi giảng viên hướng dẫn xem có yêu cầu tài liệu riêng không (sơ đồ lớp, tên thư mục…). Chưa hỏi được thì team làm theo cách trên.
- **Trả lời của PO:**

### Q-94 · Vì sao lại cần xoá chương, bài học? (PO hỏi ở Q-86)

- **Chức năng xoá có từ đâu:** FR-2.2 và FR-2.3 trong tài liệu yêu cầu cho Admin xoá chương và bài học, để sửa sai khi đang **soạn** môn học: tạo nhầm chương, bài bị trùng, gộp hai bài thành một. Sprint 1 đã làm chức năng này.
- **Vấn đề chỉ xảy ra khi** môn đã có lớp và **học viên đã học** bài đó:
  - xoá bài thì mất dòng "đã hoàn thành" (`LESSON_PROGRESS`) của học viên; tiến độ % bị tính lại, bài đã học biến mất khỏi lịch sử;
  - xoá chương thì quiz của chương trong các lớp cũng mất theo, điểm quá trình (trung bình điểm quiz) bị đổi.
- **Lựa chọn:**
  - (a) **Chặn xoá** chương / bài đã có học viên học hoặc chương đã có quiz; hệ thống báo lý do. Chương / bài chưa ai học vẫn xoá được. Không đổi ERD.
  - (b) Thêm trạng thái **ẩn** cho chương và bài học (đổi ERD): học viên mới không thấy, học viên cũ vẫn thấy trong lịch sử.
  - (c) Bỏ hẳn chức năng xoá, chỉ cho sửa.
- **Đề xuất của BA:** (a). Đơn giản, không đổi ERD, vẫn sửa sai được khi đang soạn.
- **Trả lời của PO:**

### Q-95 · Công thức lương mới theo giờ dạy và chấm công (phát sinh từ Q-50)

- **PO trả lời ở Q-50:** lương = hệ số lương × số giờ dạy × lương theo giờ; số giờ dạy tính theo lịch dạy của lớp được phân công và thời điểm chấm công (điểm danh) thực tế của giảng viên.
- **Ảnh hưởng:**
  - Thay công thức Q-31 đã chốt ngày 13/11 (lương cơ bản + phụ cấp lớp + đơn giá học viên).
  - Mục 2.5 của tài liệu yêu cầu đang ghi "**chấm công**, hợp đồng, thuế thu nhập của giảng viên" là **ngoài phạm vi**; nay chấm công được đưa vào phạm vi.
  - ERD chưa có **lịch học** (lớp chỉ có ngày khai giảng và ngày kết thúc) và chưa có **chấm công** → cần thêm bảng (khoảng 13 – 18 SP, thay cho 5 SP của US-45 cũ).
- **Đề xuất của BA:**
  1. **Lịch học của lớp:** khi mở lớp, Admin nhập các buổi trong tuần, ví dụ "Thứ 2 và Thứ 4, 18:00 – 20:00". Hệ thống sinh danh sách **buổi học** (bảng `CLASS_SESSION`: ngày, giờ bắt đầu, giờ kết thúc) từ ngày khai giảng tới ngày kết thúc. Admin sửa được từng buổi (dời buổi, nghỉ lễ).
  2. **Chấm công:** giảng viên bấm "Vào ca" từ 15 phút trước giờ bắt đầu tới hết giờ học, và "Ra ca" khi dạy xong. Giờ lấy theo server (BR-25). Lưu ở `CLASS_SESSION` (cột `check_in_at`, `check_out_at`).
  3. **Số phút dạy của một buổi** = phần giao nhau giữa [giờ vào, giờ ra] và [giờ bắt đầu, giờ kết thúc] theo lịch. Ví dụ: lịch 18:00 – 20:00, vào 18:10, ra 20:05 → 110 phút. Không chấm công → 0 phút.
  4. **Lương theo giờ:** một mức chung cho trung tâm, lưu ở `SALARY_CONFIG` có ngày hiệu lực (Q-83). Khác biệt giữa các giảng viên thể hiện qua **hệ số lương** đã có.
  5. **Lương tháng** = hệ số × (tổng phút dạy trong tháng ÷ 60) × lương theo giờ, làm tròn xuống tới đồng. `SALARY` lưu lại hệ số, tổng giờ dạy và lương theo giờ đã dùng; bỏ hai cột `class_count`, `student_count`.
  6. **Admin sửa chấm công** khi giảng viên quên bấm: bắt buộc ghi lý do; lưu người sửa và thời điểm sửa.
- **Câu hỏi cho PO:**
  - (a) Lương theo giờ là **một mức chung** cho cả trung tâm (đề xuất), hay **mỗi giảng viên một mức**?
  - (b) Ai chấm công: **giảng viên tự bấm** trên hệ thống (đề xuất), hay Admin nhập?
  - (c) Đi muộn, về sớm: tính **theo phút thực tế** trong khung giờ của lịch (đề xuất), hay có chấm công là tính đủ buổi? Quên bấm "Ra ca" thì sao? Đề xuất: tạm tính tới giờ kết thúc theo lịch và đánh dấu để Admin xem lại.
  - (d) Dạy quá giờ kết thúc theo lịch có được tính thêm không? Đề xuất: **không**.
  - (e) Có cần chức năng **dạy thay** một buổi (giảng viên khác dạy, người đó được tính giờ) không? Đề xuất: **không** trong giai đoạn này.
  - (f) Có cần **điểm danh học viên** không? Đề xuất: **không**, chỉ chấm công giảng viên.
- **Trả lời của PO:**
  - (a) Lương đầu vào cho mỗi giảng viên là như nhau, có thể sẽ chêch nhau ở mức hệ số lương (tăng dựa vào thâm niên làm việc e.g: 1.0 (mức ban đầu), 1.5, 1.8, 2.0, ...)
  - (b) Giảng viên tự chấm công
  - (c) Đi muộn về sớm sẽ tính theo phút rồi trừ theo hệ số thời gian (ví dụ: ngày 06/12/2026 ca lớp dạy 2 tiếng mà chấm công trễ 5 phút thì lương ngày hôm đó sẽ = lương cơ bản * hệ số lương * hệ số thời gian (= thời gian làm việc thực tế / thời gian được phân công) ), tuy nhiên chấm công sớm hay về muộn sẽ không được tính
  - (e) Theo đề xuất
  - (f) Theo đề xuất
- **Áp dụng (07/12/2026):** PO duyệt thêm bảng `CLASS_SESSION` và sửa `SALARY` (ERD v1.3). Lương tháng = hệ số × (tổng phút dạy ÷ 60) × lương theo giờ, làm tròn xuống — tương đương công thức của PO "lương cơ bản × hệ số lương × hệ số thời gian" cộng dồn từng buổi. (d) theo ý PO ở (c): vào sớm / về muộn không được tính. Quên "Ra ca" (PO chưa nói): làm theo đề xuất — tạm tính tới giờ kết thúc và đánh dấu để Admin xem lại (giả định G-13).

### Q-96 · Sửa số liệu thống kê bằng Excel rồi nạp lại (Q-70 và Q-71 đang mâu thuẫn)

- **Ở Q-70**, PO muốn người quản lý tải thống kê về Excel, sửa, nạp lại; hệ thống ghi log và **tự cập nhật dữ liệu gốc** theo file.
- **Ở Q-71**, PO đồng ý bảng đề xuất, trong đó "Các bảng thống kê" chỉ **xuất**; dữ liệu chỉ xuất thì được sửa trong file nhưng **không nạp lại** lên hệ thống.
- **Vì sao không làm được đúng như Q-70:** một con số thống kê là **tổng của nhiều dòng gốc**. Ví dụ "Thu quý IV = 120.000.000 ₫" là tổng của 85 giao dịch thanh toán. Nếu người dùng sửa thành 125.000.000 ₫ rồi nạp lại, hệ thống không biết 5.000.000 ₫ chênh lệch là của giao dịch nào, học viên nào, nên **không thể suy ngược ra dữ liệu gốc**. Còn nếu chỉ ghi đè con số tổng, thống kê sẽ lệch với lịch sử thanh toán và mất khả năng đối chiếu.
- **Lựa chọn:**
  - (a) Làm theo Q-71: thống kê chỉ xuất (Excel, PDF). Muốn số liệu thay đổi thì nạp Excel cho **dữ liệu gốc được phép** (khoản chi khác, môn học, lớp, voucher…); mỗi lần nạp lưu log chi tiết giá trị trước / sau (`IMPORT_LOG`); thống kê tự tính lại.
  - (b) Cho nạp lại file thống kê nhưng chỉ ghi nhận thành **khoản điều chỉnh**: lưu chênh lệch, lý do, người sửa; màn thống kê hiện song song "số hệ thống tính" và "số sau điều chỉnh"; dữ liệu gốc không đổi. Cần thêm bảng `STAT_ADJUSTMENT` (khoảng 5 SP).
- **Đề xuất của BA:** (a).
- **Câu hỏi thêm:** "người quản lý trung tâm (khác người quản lý hệ thống)" ở Q-70 có phải cũng là **một tài khoản Admin** như đã chốt ở Q-41 không? Đề xuất: **đúng**, không thêm vai trò mới.
- **Trả lời của PO:**

### Q-97 · Không cộng dồn giảm giá — xác nhận cách tính (Q-51 → Q-53)

BA hiểu câu trả lời của PO như sau. PO xác nhận hoặc sửa từng ý:

1. **Bỏ mã giảm giá công khai** (loại gõ mã). "Giảm giá trực tiếp trên môn học được chỉ định" chính là **chương trình khuyến mãi theo môn** (Q-42 → Q-48). Vậy chỉ còn hai loại ưu đãi: **khuyến mãi theo môn** (tự áp dụng) và **voucher cá nhân** trong ví (Admin tặng hoặc thưởng giới thiệu).
2. Voucher cá nhân có hai loại: **voucher môn** (giảm cho các môn Admin chọn) và **voucher hoá đơn** (giảm trên tổng đơn). Mỗi voucher dùng **một lần**.
3. Mỗi đơn dùng **tối đa một voucher**.
4. **Không cộng dồn:**
   - Dùng voucher hoá đơn → **mọi** khuyến mãi theo môn trong đơn bị bỏ; đơn tính theo giá gốc rồi trừ voucher.
   - Dùng voucher môn → các lớp thuộc môn trong voucher được giảm theo voucher và **bỏ khuyến mãi của chính các lớp đó**; các lớp **khác** trong đơn vẫn giữ khuyến mãi của mình.
   - Không dùng voucher → lớp nào có khuyến mãi thì được giảm theo khuyến mãi.
5. Khi học viên chọn voucher, giỏ đăng ký hiện **hai tổng tiền để so sánh** (dùng khuyến mãi / dùng voucher); học viên tự chọn, hệ thống không chọn hộ.
6. Chỉ đơn **trả đủ** mới được giảm (Q-46, Q-57). Học viên chuyển sang đặt cọc thì giỏ về giá gốc và voucher được bỏ chọn.

- **Ví dụ:** giỏ có PY-01 (2.000.000 ₫, môn Python đang giảm 20%) và DB-B03 (1.500.000 ₫, môn CSDL đang giảm 10%). Học viên có voucher môn giảm 25% cho môn Python.

| Cách | PY-01 | DB-B03 | Tổng |
|---|---|---|---|
| Không dùng voucher | 1.600.000 (khuyến mãi 20%) | 1.350.000 (khuyến mãi 10%) | **2.950.000 ₫** |
| Dùng voucher môn Python | 1.500.000 (voucher 25%, bỏ khuyến mãi) | 1.350.000 (giữ khuyến mãi) | **2.850.000 ₫** |
| Dùng voucher hoá đơn giảm 300.000 ₫ | 2.000.000 | 1.500.000 | 3.500.000 − 300.000 = **3.200.000 ₫** |

- **Câu hỏi:** ý 4 có đúng ý PO không, hay dùng **bất kỳ voucher nào** thì bỏ **toàn bộ** khuyến mãi trong đơn? Đề xuất: như ý 4.
- **Trả lời của PO:**

### Q-98 · Tách thu theo tháng (Q-63) — xác nhận cách chia cột

- **PO trả lời ở Q-63:** tách ra phần thu thực tế trong tháng, phần thanh toán cọc của những tháng trước và tổng thu trong tháng.
- **BA hiểu và đề xuất bảng thu theo tháng như sau:**

| Cột | Gồm những khoản | Ví dụ tháng 12 |
|---|---|---|
| Thu từ đơn mới | Tiền cọc và tiền trả đủ của các đơn **tạo trong tháng** (kể cả trả nốt trong cùng tháng) | 40.000.000 ₫ |
| Thu phần còn lại của đơn cũ | Tiền trả nốt (`REMAINDER`) của các đơn đã cọc ở **các tháng trước** | 12.500.000 ₫ |
| Hoàn tiền | Tiền hoàn trong tháng (ghi số âm) | −3.000.000 ₫ |
| **Tổng thu thuần** | Ba cột trên cộng lại | **49.500.000 ₫** |

- Màn theo quý và theo năm cộng dồn các tháng, giữ nguyên các cột trên.
- **Câu hỏi:** cách chia cột này đúng ý PO chưa? Đề xuất: như trên.
- **Trả lời của PO:**

### Bảng trả lời nhanh đợt 4

| Mã | Chủ đề | Đề xuất của BA | Trả lời của PO |
|---|---|---|---|
| Q-91 | Duyệt ERD v1.2 (9 bảng mới, cột thêm) | Đồng ý | ✅ Duyệt 05/12 (8 bảng vì bỏ `REFERRAL`) |
| Q-92 | Xoá / huỷ chương trình khuyến mãi | Chưa có đơn dùng thì xoá được; có rồi thì chỉ huỷ hoặc kết thúc sớm | ⏳ Quá hạn: làm theo đề xuất (giả định) |
| Q-93 | Đặt tên MVC | Giữ tên 3 lớp, thêm bảng đối chiếu; PO hỏi giảng viên | ⏳ Quá hạn: làm theo đề xuất (giả định) |
| Q-94 | Xoá chương, bài đã có người học | (a) Chặn xoá, không đổi ERD | ⏳ Quá hạn: làm theo đề xuất (giả định) — đã làm ngày 06/12 (BR-36) |
| Q-95 | Lương theo giờ dạy và chấm công | Lịch học sinh buổi; giảng viên tự chấm công; tính theo phút thực tế; lương giờ chung | ✅ PO trả lời 07/12: (a) lương theo giờ chung, khác nhau qua hệ số (thâm niên); (b) giảng viên tự chấm công; (c), (d) tính theo phút thực tế trong khung giờ, vào sớm / về muộn không cộng; (e), (f) theo đề xuất. PO duyệt ERD v1.3 (`CLASS_SESSION`, sửa `SALARY`). Quên "Ra ca" làm theo đề xuất (G-13). Code US-45 → US-47 ngày 07/12 |
| Q-96 | Nạp lại file thống kê | (a) Thống kê chỉ xuất; người quản lý = Admin | ⏳ Quá hạn: làm theo đề xuất (giả định G-10), code ở Sprint 4 từ 06/12 |
| Q-97 | Không cộng dồn | Tối đa 1 voucher / đơn; voucher môn chỉ bỏ khuyến mãi của môn đó | ⏳ Quá hạn: làm theo đề xuất (giả định G-8), code ở Sprint 4 từ 06/12 |
| Q-98 | Chia cột thu theo tháng | Thu đơn mới · thu phần còn lại đơn cũ · hoàn tiền · tổng | ⏳ Quá hạn: làm theo đề xuất (giả định G-9), code ở Sprint 4 từ 06/12 |

### Quyết định ngày 05/12/2026

| Quyết định | Áp dụng |
|---|---|
| PO duyệt ERD v1.2 (Q-91) | `So_do_CSDL.drawio`, từ điển dữ liệu v1.2; bảng tạo dần theo sprint (S3: đăng ký, khuyến mãi) |
| Lịch trễ 2 ngày (TD-14): PO chọn **chỉ làm phần Must của yêu cầu mới** | US-57 (mã giới thiệu, Should) ra khỏi phạm vi giai đoạn này. Các story cũ giữ nguyên ưu tiên; story Should / Could cũ chỉ làm khi còn thời gian |
| Q-92 → Q-98 quá hạn trả lời (03/12) | Làm theo đề xuất của BA, ghi là giả định; PO vẫn có thể sửa. Riêng Q-95 cần thêm bảng lịch học và chấm công nên vẫn chờ PO duyệt trước khi làm US-45 |
