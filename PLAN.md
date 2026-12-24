# PLAN — Dự án E-Learning (vibe coding với Claude Code)

| Mục | Nội dung |
|---|---|
| Sản phẩm | Ứng dụng web học trực tuyến cho trung tâm đào tạo: môn học, lớp, đăng ký & thanh toán, quiz theo chương, thi cuối kỳ, lương giảng viên |
| Yêu cầu | [docs/requirement.md](docs/requirement.md) — tài liệu yêu cầu người dùng (URD) v1.3 · câu hỏi ở [docs/QA.md](docs/QA.md) |
| Sơ đồ CSDL | [So_do_CSDL.drawio](So_do_CSDL.drawio) — ERD v1.3, 36 bảng (PO duyệt ngày 07/12) |
| Phương pháp | Agile / Scrum; từ 02/12 mỗi sprint **1 ngày** |
| Hạn nộp | **07/12/2026** (đã qua; ngày 24/12 PO yêu cầu làm nốt việc tồn) (Q-39, PO dời từ 06/12 sang 07/12 ngày 02/12; làm đủ cũ và mới, ưu tiên yêu cầu mới) |
| Nhóm | 4 thành viên + Claude Code (Planner, Coder, Tester, E2E) |
| Sprint hiện tại | **Sprint 7** — hoàn thiện và bàn giao (Sprint 2 – 6 đã merge vào `main`; Sprint 7 trên nhánh `feature/sprint-7-handover`) |
| Cập nhật lần cuối | 24/12/2026 |

---

## 1. Tiến độ tổng quan

**Tổng tiến độ phát triển: `▓▓▓▓▓▓▓▓▓▓` 256 / 259 SP user story code xong (99%)** · còn US-06 (Could, 3 SP) chờ dịch vụ email · việc kỹ thuật kiến trúc 3 lớp: 13 / 13 SP 👀 (chờ review)

| Sprint | Thời gian | Mục tiêu | SP kế hoạch | SP xong | Trạng thái |
|---|---|---|---:|---:|---|
| S0 | 16/10 – 14/11 | Khởi động, chốt yêu cầu & môi trường | — | — | ✅ Xong |
| S1 | 23/11 – 25/11 | Tài khoản, môn học & lớp học | 43 | 43 | ✅ Merge vào `main` qua PR #1 ngày 30/11 |
| — | 26/11 – 02/12 | Không có sprint: PO đưa yêu cầu mới R-1 → R-5, BA hỏi Q-39 → Q-90, PO trả lời | — | — | ✅ |
| S2 | 02/12 | Kiến trúc 3 lớp (NFR-13), tái cấu trúc mã Sprint 1 | 13 (kỹ thuật) | 13 | ✅ Merge vào `main` qua PR #2 ngày 07/12 |
| S3 | 05 – 06/12 (kế hoạch cũ 03/12) | Đăng ký, thanh toán, học tập + khuyến mãi theo môn; giao diện theo bản demo | 47 | 47 | ✅ Merge vào `main` qua PR #2 ngày 07/12 (US-18 mới có thanh toán giả lập, chưa có Stripe — TD-02) |
| S4 | 06 – 07/12 (kế hoạch cũ 04/12) | Voucher, thống kê, nhập xuất Excel / PDF (chỉ Must) | 50 | 50 | ✅ Merge vào `main` qua PR #2 ngày 07/12; không phải cắt story nào |
| S5 | 07/12 | Câu hỏi, đề thi, làm bài, quiz, lương | 81 | 81 | ✅ 68 SP merge qua PR #3 ngày 07/12; lương US-45 (+ US-46, US-47) merge qua PR #4 ngày 24/12 |
| S6 | 07/12 | Các story Should & Could cũ | 29 | 29 | ✅ Merge vào `main` qua PR #4 ngày 24/12; US-06 để lại (cần email, bảng token — TD-20) |
| S7 | 24/12 (kế hoạch cũ 07/12) | Hoàn thiện & bàn giao | — | — | 👀 Phần của Claude Code xong 24/12, chờ PO merge; báo cáo và slide (T-7.5) do nhóm làm |
| | | **Tổng** | **259** + 13 | **256** + 13 | |

> **Lịch xếp lại ngày 02/12** theo Q-39: hạn nộp **07/12/2026**, PO chọn làm đủ cả yêu cầu cũ lẫn mới và **ưu tiên yêu cầu mới**. Tổng còn lại 221 SP user story + 13 SP việc kỹ thuật trong 5 ngày. Thứ tự: kiến trúc 3 lớp trước (PO chọn tái cấu trúc ngay, Q-80) → đăng ký và thanh toán (nền cho khuyến mãi, voucher, thống kê) cùng khuyến mãi → voucher, thống kê, Excel / PDF → các story Must cũ còn lại (thi, quiz, lương) → Should / Could. **Rủi ro rất cao** (R1): S5 có 81 SP trong một ngày. Khi một sprint trễ, Claude Code báo PO ngay và đề xuất story Should / Could để PO chọn bỏ; không tự bỏ story.

```mermaid
gantt
    title Lộ trình dự án E-Learning (hạn nộp 07/12/2026)
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    section Đã xong
    S0 Khởi động & môi trường             :done, s0, 2026-11-13, 2d
    S1 Tài khoản, môn học, lớp            :done, s1, 2026-11-23, 3d
    Yêu cầu mới, hỏi đáp Q-39 → Q-90      :done, qa, 2026-11-30, 3d
    section Yêu cầu mới trước
    S2 Kiến trúc 3 lớp                    :active, s2, 2026-12-02, 1d
    S3 Đăng ký, thanh toán, khuyến mãi    :s3, 2026-12-03, 1d
    S4 Voucher, thống kê, Excel / PDF     :s4, 2026-12-04, 1d
    section Must cũ còn lại
    S5 Thi, quiz, lương                   :s5, 2026-12-05, 1d
    section Should / Could
    S6 Story Should & Could               :s6, 2026-12-06, 1d
    section Bàn giao
    S7 Hoàn thiện & bàn giao              :s7, 2026-12-07, 1d
    Nộp đồ án                             :milestone, 2026-12-07, 0d
```

---

## 2. Quy ước

### 2.1 Ký hiệu

| Ký hiệu | Ý nghĩa |
|---|---|
| ⬜ | Chưa làm |
| 🔄 | Đang làm |
| 👀 | Làm xong, chờ nhóm review |
| ✅ | Xong (đạt Definition of Done) |
| ⛔ | Bị chặn (ghi rõ lý do) |
| `- [ ]` / `- [x]` | Việc trong sprint chưa xong / đã xong |

### 2.2 Mã số

- **E1 → E13**: Epic, tức nhóm chức năng lớn (requirement.md mục 6). E11 → E13 thêm ở v1.3.
- **US-xx**: User story, định nghĩa và tiêu chí chấp nhận nằm trong requirement.md.
- **T-x.y**: Việc kỹ thuật thứ *y* của Sprint *x*.
- **⛔ Q-xx**: việc chờ PO trả lời câu hỏi Q-xx trong [docs/QA.md](docs/QA.md) mục 12.
- **UR-xx / FR-m.n / AT-xx**: Yêu cầu người dùng / Chức năng hệ thống / Kịch bản nghiệm thu (requirement.md mục 4, 7, 12).
- **BR-xx / NFR-xx / Q-xx**: Quy tắc nghiệp vụ / Yêu cầu phi chức năng / Câu hỏi (requirement.md mục 8, 9 và Phụ lục A).
- **SP (story point)**: độ lớn tương đối của một user story theo dãy 1, 2, 3, 5, 8, 13.
- **Ưu tiên MoSCoW**: Must (bắt buộc), Should (nên có), Could (có thì tốt).

### 2.3 Vai trò

| Vai trò | Ai | Việc chính |
|---|---|---|
| Product Owner | Bạn (trưởng nhóm) | Duyệt yêu cầu, sắp ưu tiên backlog, giao việc cho Claude Code, nghiệm thu cuối sprint |
| Thành viên nhóm | 3 thành viên còn lại | Review thay đổi, chạy thử theo kịch bản demo, viết báo cáo và slide |
| **Planner** | Claude Code | Đọc requirement.md và PLAN.md, chia user story thành việc nhỏ, cập nhật PLAN.md |
| **Coder** | Claude Code | Viết code cho từng việc trên nhánh riêng |
| **Tester** | Claude Code | Viết và chạy unit / integration test (Vitest) cho tiêu chí chấp nhận và quy tắc nghiệp vụ |
| **E2E** | Claude Code | Viết và chạy kịch bản trên trình duyệt (Playwright) cho các luồng chính |

Bốn vai trò của Claude Code là bốn agent trong `.claude/agents/` (`planner`, `coder`, `tester`, `e2e`), mỗi agent có hướng dẫn và giới hạn công cụ riêng. Agent mới chỉ được nạp khi mở phiên Claude Code mới.

---

## 3. Quy trình làm việc

| Nghi thức | Khi nào | Làm gì |
|---|---|---|
| Sprint Planning | Đầu sprint | Planner chia user story thành việc T-x.y; PO duyệt |
| Daily | Mỗi phiên làm việc với Claude Code | Chọn việc ⬜ → 🔄, làm, test, tick `[x]`; cuối phiên ghi một dòng vào mục "Nhật ký trong sprint" của [docs/sprint-reports.md](docs/sprint-reports.md) |
| Sprint Review | Cuối sprint | Cả nhóm chạy demo theo mục "Demo cuối sprint", cập nhật SP xong ở mục 1 |
| Retrospective | Sau Review | Ghi 3 ý vào mục 9: tốt / chưa tốt / cải tiến |
| Báo cáo sprint | Sau Retrospective, **trước khi bắt đầu sprint kế tiếp** | Claude Code viết vào [docs/sprint-reports.md](docs/sprint-reports.md): đã hoàn thành, chưa thực hiện, thiếu sót, lỗi đã mắc; cập nhật bảng việc tồn |

**Một vòng làm một user story:**

1. PO giao việc, ví dụ: *"Làm US-17"*.
2. **Planner** đọc tiêu chí chấp nhận, chia thành các việc nhỏ trong sprint backlog.
3. **Coder** tạo nhánh `feature/us-17-don-dang-ky` và viết code.
4. **Tester** viết test cho từng tiêu chí chấp nhận, chạy cho đến khi pass.
5. **E2E** chạy kịch bản trình duyệt cho luồng liên quan.
6. Thành viên nhóm review và chạy thử, sau đó merge vào `main`, commit theo Conventional Commits (ví dụ `feat(enrollment): tạo đơn đăng ký nhiều lớp`).
7. **Planner** tick việc, cập nhật trạng thái user story và tiến độ.

### 3.1 Definition of Ready

- User story có tiêu chí chấp nhận rõ ràng trong requirement.md.
- Câu hỏi liên quan đã có câu trả lời hoặc đã thống nhất dùng phương án mặc định.
- Đã ước lượng SP; không phụ thuộc vào việc chưa xong.

### 3.2 Definition of Done

- Đạt toàn bộ tiêu chí chấp nhận của user story.
- Test của Tester và kịch bản của E2E đều pass; lint pass.
- Phân quyền được kiểm tra ở phía server.
- Giao diện tiếng Việt, hiển thị được trên máy tính và điện thoại.
- Đã được một thành viên nhóm review; code đã merge vào `main` và `main` vẫn chạy được.
- PLAN.md đã cập nhật trạng thái.

---

## 4. Công nghệ

| Thành phần | Lựa chọn | Lý do |
|---|---|---|
| Ngôn ngữ | TypeScript | Một ngôn ngữ cho cả giao diện và backend |
| Framework | Next.js 16 (App Router) | Giao diện và API trong cùng một project |
| Giao diện | Tailwind CSS 4 + shadcn/ui | Nhanh, đẹp, responsive sẵn |
| CSDL | PostgreSQL 17 (chạy bằng Docker, cổng 5440) | Transaction tốt, phù hợp ERD nhiều quan hệ |
| ORM | Prisma 7 | Migration, seed, truy vấn có kiểu dữ liệu |
| Xác thực | Auth.js + bcrypt | Phiên đăng nhập an toàn, mật khẩu băm |
| Thanh toán | Stripe chế độ test (Checkout + webhook), nút giả lập dự phòng | Q-13; PO đã có tài khoản Stripe test |
| Lưu file | Thư mục `uploads/` trên máy cá nhân | File bài học, file đề và file nộp quiz |
| Kiểm tra dữ liệu | Zod | Dùng chung cho form và API |
| Kiểm thử | Vitest (Tester), Playwright (E2E) | |
| Triển khai | Docker Compose trên máy cá nhân; chưa triển khai online | Quyết định ngày 13/11 |

Đã chốt theo Q-24 trong requirement.md.

---

## 5. Product Backlog

| Mã | Epic | User story (tóm tắt) | Ưu tiên | SP | Sprint | Trạng thái |
|---|---|---|---|---:|---|---|
| US-01 | E1 Tài khoản | Khách đăng ký tài khoản học viên | Must | 3 | S1 | ✅ |
| US-02 | E1 Tài khoản | Đăng nhập / đăng xuất | Must | 3 | S1 | ✅ |
| US-03 | E1 Tài khoản | Phân quyền 3 vai trò | Must | 5 | S1 | ✅ |
| US-04 | E1 Tài khoản | Hồ sơ cá nhân, đổi mật khẩu | Should | 2 | S6 | 👀 |
| US-05 | E1 Tài khoản | Admin quản lý tài khoản, tạo giảng viên và Admin khác | Must | 5 | S1 | ✅ |
| US-06 | E1 Tài khoản | Quên mật khẩu | Could | 3 | S6 | ⬜ |
| US-07 | E2 Môn học | Admin tạo / sửa / ẩn môn học (môn Ngừng không hiện công khai — đã đúng từ S1) | Must | 3 | S1 | ✅ |
| US-08 | E2 Môn học | Quản lý chương (chặn xoá chương đã có người học ⛔ Q-94) | Must | 3 | S1 | ✅ |
| US-09 | E2 Môn học | Quản lý bài học (video, văn bản, file) | Must | 5 | S1 | ✅ |
| US-10 | E2 Môn học | Danh mục môn học + tìm kiếm | Must | 3 | S1 | ✅ |
| US-11 | E2 Môn học | Chi tiết môn học, lớp đang mở | Must | 3 | S1 | ✅ (số chỗ còn lại tính đúng từ S3) |
| US-12 | E3 Lớp học | Admin mở lớp, phân công giảng viên (v1.3: khai giảng cách ≥ 7 ngày — sửa ở S2) | Must | 5 | S1 | ✅ |
| US-13 | E3 Lớp học | Giảng viên xem lớp được phân công | Must | 3 | S1 | ✅ (danh sách học viên có dữ liệu từ S3) |
| US-14 | E3 Lớp học | Giảng viên đề xuất không dạy lớp | Should | 3 | S6 | 👀 |
| US-15 | E3 Lớp học | Admin duyệt / từ chối đề xuất | Should | 3 | S6 | 👀 |
| US-16 | E3 Lớp học | Mở lớp theo sĩ số tối thiểu, huỷ + hoàn tiền, kết thúc lớp | Must | 5 | S3 | 👀 |
| US-17 | E4 Đăng ký | Tạo đơn đăng ký một hoặc nhiều lớp, chọn trả đủ / đặt cọc (chặn khi còn nợ) | Must | 8 | S3 | 👀 |
| US-18 | E4 Đăng ký | Thanh toán Stripe test / giả lập, cọc hoặc trả đủ | Must | 8 | S3 | 👀 (giả lập; Stripe chờ khoá test — TD-02) |
| US-19 | E4 Đăng ký | Kích hoạt đơn, mở quyền vào lớp | Must | 5 | S3 | 👀 |
| US-20 | E4 Đăng ký | Huỷ đơn chưa thanh toán | Should | 2 | S6 | 👀 Làm sớm ngày 06/12 (nhóm 1, B4) |
| US-21 | E4 Đăng ký | Lịch sử đơn và thanh toán | Should | 2 | S6 | 👀 |
| US-22 | E4 Đăng ký | Admin theo dõi thanh toán, hoàn tiền | Should | 3 | S6 | 👀 |
| US-23 | E5 Học tập | "Môn học của tôi" | Must | 3 | S3 | 👀 |
| US-24 | E5 Học tập | Học bài, đánh dấu hoàn thành, tiến độ | Must | 5 | S3 | 👀 |
| US-25 | E5 Học tập | Giảng viên xem tiến độ học viên | Should | 3 | S6 | 👀 |
| US-26 | E6 Câu hỏi | Giảng viên soạn câu hỏi (trắc nghiệm, tự luận) cho môn | Must | 5 | S5 | 👀 |
| US-27 | E6 Câu hỏi | Phương án và đáp án đúng | Must | 5 | S5 | 👀 |
| US-28 | E6 Câu hỏi | ~~Nhập câu hỏi từ Excel/CSV~~ — gộp vào US-63 | Could | — | — | ➖ Gộp |
| US-29 | E7 Đề thi | Tự tạo đề cuối kỳ khi mở lớp | Must | 2 | S1 | ✅ |
| US-30 | E7 Đề thi | Admin lên lịch thi | Must | 3 | S5 | 👀 |
| US-31 | E7 Đề thi | Admin random câu hỏi tạo đề | Must | 5 | S5 | 👀 |
| US-32 | E7 Đề thi | Xem trước đề thi | Should | 2 | S6 | 👀 |
| US-33 | E8 Làm bài | Học viên xem đề thi của lớp | Must | 2 | S5 | 👀 |
| US-34 | E8 Làm bài | Làm bài và nộp bài | Must | 8 | S5 | 👀 |
| US-35 | E8 Làm bài | Tự chấm câu trắc nghiệm 1 đáp án | Must | 5 | S5 | 👀 |
| US-36 | E8 Làm bài | Giảng viên chấm tự luận | Must | 5 | S5 | 👀 |
| US-37 | E8 Làm bài | Công bố đáp án và điểm | Must | 3 | S5 | 👀 |
| US-38 | E8 Làm bài | Ghi điểm cuối kỳ | Must | 3 | S5 | 👀 |
| US-39 | E8 Làm bài | Bảng điểm của lớp | Should | 3 | S6 | 👀 |
| US-40 | E8 Làm bài | ~~Xuất bảng điểm Excel~~ — gộp vào US-62 | Could | — | — | ➖ Gộp |
| US-41 | E9 Quiz | Giảng viên tạo quiz cho từng chương (trắc nghiệm hoặc nộp file) | Must | 8 | S5 | 👀 |
| US-42 | E9 Quiz | Học viên làm quiz (trắc nghiệm 2 lần / nộp file 1 lần) | Must | 8 | S5 | 👀 |
| US-43 | E9 Quiz | Chấm quiz | Must | 5 | S5 | 👀 |
| US-44 | E9 Quiz | Xem điểm quiz, điểm quá trình | Must | 3 | S5 | 👀 |
| US-45 | E10 Lương | Admin tính lương tháng theo giờ dạy và chấm công (Q-50, Q-95); lịch học, giảng viên tự chấm công | Must | 13 | S5 | 👀 |
| US-46 | E10 Lương | Duyệt và đánh dấu đã trả lương | Should | 2 | S5 | 👀 |
| US-47 | E10 Lương | Giảng viên xem bảng lương | Should | 2 | S5 | 👀 |
| US-48 | E10 Thống kê | Dashboard Admin | Should | 3 | S6 | 👀 |
| US-49 | E10 Thống kê | Dashboard giảng viên | Could | 2 | S6 | 👀 |
| US-50 | E9 Quiz | Giảng viên báo sai sót quiz, Admin sửa điểm | Should | 3 | S6 | 👀 |
| US-51 | E11 Khuyến mãi | Admin quản lý chương trình khuyến mãi theo môn | Must | 5 | S3 | 👀 |
| US-52 | E11 Khuyến mãi | Hiện giá khuyến mãi, % giảm, đếm ngược kiểu Udemy | Must | 3 | S3 | 👀 |
| US-53 | E11 Khuyến mãi | Áp khuyến mãi cho đơn trả đủ, tính lại lúc thanh toán | Must | 5 | S3 | 👀 |
| US-54 | E11 Voucher | Admin tạo voucher môn / hoá đơn, tặng cho học viên | Must | 5 | S4 | 👀 |
| US-55 | E11 Voucher | Ví voucher của học viên | Must | 2 | S4 | 👀 |
| US-56 | E11 Voucher | Dùng voucher khi đăng ký, không cộng dồn | Must | 5 | S4 | 👀 |
| US-57 | E11 Voucher | ~~Mã giới thiệu~~ — ngoài phạm vi (PO chỉ làm Must của yêu cầu mới, 05/12) | Should | — | — | ➖ Bỏ |
| US-58 | E11 Voucher | Trả voucher, hoàn tiền sau giảm khi huỷ đơn / huỷ lớp | Must | 3 | S4 | 👀 |
| US-59 | E12 Thống kê | Khoản chi khác | Must | 2 | S4 | 👀 |
| US-60 | E12 Thống kê | Thu, chi, lợi nhuận theo tháng, quý, năm | Must | 8 | S4 | 👀 |
| US-61 | E12 Thống kê | Số liệu theo môn, nhãn "Cân nhắc ngừng" | Must | 5 | S4 | 👀 |
| US-62 | E13 Nhập xuất | Xuất Excel các bảng dữ liệu và thống kê | Must | 5 | S4 | 👀 |
| US-63 | E13 Nhập xuất | Nạp Excel dữ liệu gốc (xem trước, cả file hoặc không gì) | Must | 8 | S4 | 👀 |
| US-64 | E13 Nhập xuất | Lịch sử nạp dữ liệu | Must | 2 | S4 | 👀 |
| US-65 | E13 Nhập xuất | Xuất PDF báo cáo thống kê và bảng danh sách | Must | 5 | S4 | 👀 |
| TS-01 | NFR-13 Kiến trúc | Kiến trúc 3 lớp: repository, DTO, luật chặn import sai tầng, tái cấu trúc mã S1, tài liệu kiến trúc | Must | 13 | S2 | 👀 |

**Tổng:** 62 user story còn hiệu lực, **259 SP** (Must 47 story · Should 13 · Could 2; US-57 bỏ ngày 05/12) + việc kỹ thuật TS-01 13 SP.

---

## 6. Sprint Backlog

### Sprint 0 — Khởi động (16/10 – 14/11) ✅

**Mục tiêu:** Chốt yêu cầu, sơ đồ CSDL và công nghệ; dựng xong khung project chạy được.

- [x] T-0.1 Phân tích sơ đồ CSDL ban đầu
- [x] T-0.2 Dọn thư mục `docs/` (xoá tài liệu cũ, giữ thư mục)
- [x] T-0.3 Viết bản demo `docs/requirement.md`
- [x] T-0.4 Lập `PLAN.md`
- [x] T-0.5 **(PO)** Trả lời câu hỏi Q-01 → Q-26
- [x] T-0.6 Chốt ERD v1.0 (`So_do_CSDL.drawio`), requirement v1.0 và lập lại backlog theo câu trả lời
- [x] T-0.7 **(PO)** Trả lời 12 câu còn mở Q-27 → Q-38, nhất là hạn nộp đồ án (Q-30)
- [x] T-0.8 Viết từ điển dữ liệu (kiểu dữ liệu, ràng buộc, chỉ mục) → `docs/database/data-dictionary.md`
- [x] T-0.9 `.gitignore`, `CLAUDE.md` (quy ước cho Claude Code), cập nhật `README.md`
- [x] T-0.10 Tạo 4 agent Claude Code trong `.claude/agents/`: Planner, Coder, Tester, E2E
- [x] T-0.11 Khởi tạo project Next.js 16 + TypeScript, shadcn/ui, Vitest, Playwright, cấu trúc thư mục, lint + format
- [x] T-0.12 Docker Compose cho PostgreSQL, Prisma 7, `.env.example` (khoá Stripe test do PO điền vào `.env` trước Sprint 2)
- [x] T-0.13 CI trên GitHub Actions: lint, typecheck, format, unit test, build — bật ngày 23/11 (`.github/workflows/ci.yml`); lần chạy đầu tiên ở commit `698b043` pass. Token push lưu ở `docs/secrets/`, không commit
- [x] T-0.14 Wireframe các màn hình chính → `docs/ui/wireframes.md`
- [x] T-0.15 Commit và push bản nền lên GitHub

**Demo cuối sprint:** Chạy `npm run up` là có trang chủ hiển thị "Cơ sở dữ liệu: Đã kết nối"; 4 agent có trong `.claude/agents/`.

### Sprint 1 — Tài khoản, môn học & lớp học (23/11 – 25/11) · 43 SP ✅

**Mục tiêu:** Ba vai trò đăng nhập được; Admin xây xong môn học, mở lớp và phân công giảng viên; khách xem được.
**User story:** US-01, US-02, US-03, US-05, US-07, US-08, US-09, US-10, US-11, US-12, US-13, US-29

- [x] T-1.1 Prisma schema + migration: `USER`, `ADMIN`, `TEACHER`, `STUDENT`, `COURSE`, `SECTION`, `LESSON`, `CLASSES`, `EXAM` (thông tin cơ bản)
- [x] T-1.2 Seed: 1 Admin, 3 giảng viên (có hệ số lương), 10 học viên, môn học, chương, bài học, lớp mẫu
- [x] T-1.3 Đăng ký học viên, đăng nhập / đăng xuất, quản lý phiên (US-01, US-02)
- [x] T-1.4 Middleware phân quyền theo vai trò, trang 403; layout và menu theo vai trò (US-03)
- [x] T-1.5 Admin: danh sách tài khoản, tạo giảng viên, tạo Admin khác, sửa hệ số lương, khoá / mở (US-05)
- [x] T-1.6 Admin: tạo / sửa / ẩn môn học; quản lý chương và bài học, sắp xếp thứ tự (US-07, US-08, US-09)
- [x] T-1.7 Tải lên file đính kèm bài học, giới hạn dung lượng và định dạng (NFR-05)
- [x] T-1.8 Danh mục và chi tiết môn học (US-10, US-11)
- [x] T-1.9 Admin: mở lớp, phân công giảng viên; tự tạo đề cuối kỳ `DISABLED` (US-12, US-29)
- [x] T-1.10 Giảng viên: xem lớp được phân công và học viên trong lớp (US-13)
- [x] T-1.11 Tester: đăng ký, đăng nhập, phân quyền · E2E: đăng nhập 3 vai trò; Admin tạo môn → mở lớp → khách thấy lớp

**Demo cuối sprint:** Đăng nhập bằng 3 vai trò, mỗi vai trò thấy menu riêng; Admin tạo môn học có chương và bài học, mở lớp và giao cho giảng viên; khách thấy lớp đang nhận đăng ký.

### Sprint 2 — Kiến trúc 3 lớp (02/12) · 13 SP kỹ thuật 👀

**Mục tiêu:** mã nguồn theo đúng kiến trúc 3 lớp mà PO chọn (Q-78 → Q-80, NFR-13) trước khi viết thêm tính năng; có Tester kiểm tra độc lập; sửa các điểm nhỏ đã chốt không cần đổi CSDL.
**Việc:** TS-01; sửa US-12 theo Q-84.

- [x] T-2.1 Lớp truy cập dữ liệu: `src/server/<phân hệ>/repository.ts` cho accounts, courses, classes, auth, health; **chỉ** repository được import `@/lib/db` và `@/generated/prisma`
- [x] T-2.2 DTO: kiểu dữ liệu trả về của mỗi phân hệ (`dto.ts`); lớp nghiệp vụ không trả đối tượng Prisma lên giao diện
- [x] T-2.3 Chuyển `queries.ts` và `service.ts` của Sprint 1 sang gọi repository; Server Action chỉ đọc form → gọi service → trả kết quả
- [x] T-2.4 Luật ESLint chặn import sai tầng (trang / component / action không import repository, Prisma, `db`; service không import trang, action); `npm run check` báo lỗi khi vi phạm
- [x] T-2.5 Q-84: ngày khai giảng cách ngày mở lớp ít nhất 7 ngày (BR-35), có test
- [x] T-2.6 `architecture.md`: sơ đồ gói, sơ đồ tuần tự đi qua 3 lớp, bảng đối chiếu 3 lớp ↔ MVC, quy tắc phụ thuộc
- [x] T-2.7 Tester: kiểm tra độc lập việc tuân thủ kiến trúc, chạy lại toàn bộ test · E2E: chạy lại 24 kịch bản Sprint 1

**Demo cuối sprint:** `npm run check` pass; cố ý thêm một dòng `import { db }` vào một trang thì lint báo lỗi; toàn bộ test Vitest và Playwright của Sprint 1 vẫn pass; mở lớp có ngày khai giảng sau 3 ngày bị từ chối.

### Sprint 3 — Đăng ký, thanh toán, học tập + khuyến mãi (05 – 06/12) · 47 SP 👀

**Mục tiêu:** học viên đăng ký nhiều lớp trong một đơn, chọn trả đủ hoặc đặt cọc, thanh toán, vào lớp học bài; lớp mở hoặc huỷ đúng quy tắc sĩ số; môn đang khuyến mãi hiện giá giảm và đơn trả đủ được giảm.
**User story:** US-16, US-17, US-18, US-19, US-23, US-24 (34 SP) · US-51, US-52, US-53 (13 SP, ⛔ Q-91)

- [x] T-3.1 Schema: `ENROLLMENT`, `STUDENT COURSES DETAIL`, `STUDY`, `PAYMENT`, `LESSON_PROGRESS` (kèm cột giảm giá của ERD v1.2 nếu PO đã duyệt Q-91)
- [x] T-3.2 Chọn nhiều lớp, tạo đơn, chọn trả đủ / đặt cọc; chặn khi còn đơn chưa trả đủ; thông báo nợ theo từng lớp (US-17, BR-22, Q-90)
- [x] T-3.3 *(một phần: chưa có Stripe vì chưa có khoá test, TD-02)* Nút thanh toán giả lập (chỉ hiện khi chưa có khoá Stripe, Q-89); Stripe Checkout + webhook nếu PO đã cấp khoá (TD-02) (US-18)
- [x] T-3.4 Kích hoạt đơn, mở quyền vào lớp; học viên tải file bài học (US-19, TD-10); số chỗ còn lại và danh sách học viên thật (TD-09)
- [x] T-3.5 Chốt sĩ số tại ngày khai giảng, huỷ lớp + hoàn tiền theo số đã trả (US-16, G-6); kết thúc lớp
- [x] T-3.6 "Môn học của tôi", học bài, đánh dấu hoàn thành, tiến độ (US-23, US-24)
- [x] T-3.7 ⛔ Q-91 — Schema `PROMOTION`, `PROMOTION_COURSE`; Admin quản lý chương trình khuyến mãi (US-51)
- [x] T-3.8 ⛔ Q-91 — Hiển thị giá giảm, % và đếm ngược ở thẻ môn, chi tiết môn, giỏ (US-52); áp và tính lại giá khi thanh toán (US-53)
- [x] T-3.9 Tester: tính tiền, giảm giá, làm tròn, hết hạn khuyến mãi lúc thanh toán, trùng lớp, hết chỗ, chặn nợ, kích hoạt, huỷ lớp hoàn tiền · E2E: đăng ký 2 lớp → thanh toán → vào lớp → học bài; khách thấy giá khuyến mãi

**Demo cuối sprint:** học viên chọn 2 lớp, trả đủ bằng thanh toán giả lập với giá khuyến mãi, vào lớp học 3 bài và thấy tiến độ tăng; chuyển sang đặt cọc thì giá về gốc; lớp không đủ sĩ số bị huỷ và hoàn đúng số đã trả.

### Sprint 4 — Voucher, thống kê, nhập xuất Excel / PDF (06/12, kế hoạch cũ 04/12) · 50 SP

**Mục tiêu:** Admin tặng voucher, học viên dùng voucher không cộng dồn; Admin xem thống kê thu chi và theo môn, xuất Excel / PDF, nạp Excel có lịch sử.
**User story:** US-54, US-55, US-56, US-58 (15 SP) · US-59, US-60, US-61 (15 SP) · US-62, US-63, US-64, US-65 (20 SP)
**Definition of Ready (06/12):** Q-91 đã duyệt (ERD v1.2). Q-96, Q-97, Q-98 quá hạn nên làm theo đề xuất của BA và ghi là **giả định G-8 → G-10** (requirement.md mục 10.2); PO vẫn có thể sửa.

**Giả định áp dụng trong sprint:**

- **G-8 (Q-97):** mỗi đơn tối đa 1 voucher, chỉ đơn trả đủ. Voucher hoá đơn bỏ **mọi** khuyến mãi trong đơn, chia cho từng lớp theo tỉ lệ giá gốc (G-7: làm tròn xuống, phần lẻ dồn vào lớp cuối). Voucher môn giảm từng lớp thuộc môn áp dụng và chỉ bỏ khuyến mãi của chính các lớp đó. Giỏ hiện hai tổng để học viên tự chọn.
- **G-9 (Q-98):** thu theo tháng chia 4 cột: thu từ đơn mới (đơn tạo trong tháng) · thu phần còn lại của đơn tạo tháng trước · hoàn tiền (số âm) · tổng thu thuần. Chi = lương đã trả (bằng 0 cho tới Sprint 5) + khoản chi còn hiệu lực.
- **G-10 (Q-96):** thống kê chỉ xuất (Excel, PDF), không nạp lại; người quản lý trung tâm là một tài khoản Admin.
- **Phạm vi nạp / xuất trong sprint này** (phần Q-71 phụ thuộc Sprint 5 để lại sau): nạp **khoản chi, lớp, tài khoản giảng viên / học viên, danh sách tặng voucher**; xuất **tài khoản, môn học, lớp, khuyến mãi, voucher, khoản chi, giao dịch, thống kê**. Câu hỏi, điểm, bảng lương, tham số lương xuất / nạp khi Sprint 5 tạo xong các bảng đó (TD-17).

**Thứ tự làm:** T-4.1 → T-4.3 (voucher, AT-09) → T-4.4, T-4.5 (thống kê) → T-4.6 (xuất) → T-4.7 (nạp, AT-11) → T-4.8. Nếu không kịp, cắt theo thứ tự ở mục "Rủi ro lịch" bên dưới.

- [x] T-4.1 Schema `VOUCHER`, `VOUCHER_COURSE`, `STUDENT_VOUCHER`, `EXPENSE`, `IMPORT_LOG` + migration (CHECK theo từ điển dữ liệu mục 2.7, 2.8)
- [x] T-4.2 Admin tạo voucher, tặng cho một / nhiều học viên, huỷ mẫu chưa ai dùng; ví voucher ba nhóm (US-54, US-55)
- [x] T-4.3 Dùng voucher ở giỏ, hai tổng để so sánh, chia voucher hoá đơn (US-56, G-7, G-8); giữ voucher khi tạo đơn; trả voucher khi huỷ đơn / huỷ lớp (US-58)
- [x] T-4.4 Khoản chi khác (ghi, huỷ); thống kê thu chi theo tháng, quý, năm có % so với kỳ trước (G-9); thống kê theo môn, ngưỡng "Cân nhắc ngừng", chuyển môn sang Ngừng (US-59 → US-61)
- [x] T-4.5 Biểu đồ SVG (cột nhóm thu – chi + đường lợi nhuận, cột ngang có vạch ngưỡng) và nút Biểu đồ / Bảng / Cả hai
- [x] T-4.6 Xuất Excel theo bộ lọc (US-62); xuất PDF thống kê do server tạo, font tiếng Việt, kèm biểu đồ; bảng danh sách dùng trang in (US-65)
- [x] T-4.7 Nạp Excel: file mẫu, xem trước lỗi theo dòng, áp dụng trong một transaction; lịch sử nạp có giá trị trước / sau (US-63, US-64)
- [x] T-4.8 Tester: không cộng dồn, chia voucher, trả voucher, số liệu thống kê khớp giao dịch, nạp Excel cả file hoặc không gì · E2E: AT-09, AT-10, AT-11

**Demo cuối sprint:** chạy AT-09 → AT-11 trong requirement.md mục 12.2 (kịch bản Playwright `e2e/sprint4.spec.ts`, pass trên máy tính và điện thoại).

**Rủi ro lịch (báo PO 06/12):** còn 50 SP (S4) + 81 SP (S5) mà hạn nộp 07/12. Nếu không kịp, đề xuất cắt theo thứ tự: (1) PDF bảng danh sách chỉ dùng trang in trình duyệt (đã chọn sẵn); (2) nạp Excel chỉ còn khoản chi và lớp (đủ AT-11); (3) biểu đồ cơ cấu doanh thu cột chồng 100% của US-61; (4) ở Sprint 5: US-45 lương theo giờ (vẫn chờ PO duyệt bảng lịch học / chấm công của Q-95).

### Sprint 5 — Câu hỏi, đề thi, làm bài, quiz (07/12) · 68 SP (+ lương 13 SP ⛔)

**Mục tiêu:** hoàn thành các story Must cũ còn lại: thi cuối kỳ, quiz theo chương. Lương theo giờ dạy chờ PO.
**User story:** US-26, US-27, US-30, US-31, US-33 → US-38 (44 SP) · US-41 → US-44 (24 SP) · US-45 (13 SP, ⛔ Q-95)
**Definition of Ready (07/12):** các bảng `questions`, `question_option`, `exam_question`, `answer`, `answer_detail`, `quiz`, `quiz_question`, `quiz_option`, `quiz_result`, `quiz_result_detail` và cột lịch thi của `exam` đã có trong ERD v1.2 (PO duyệt 05/12) và từ điển dữ liệu mục 2.5, 2.6, nên không đổi sơ đồ. **US-45 chưa sẵn sàng:** Q-95 (bảng lịch học, chấm công, lương theo giờ chung hay riêng) chưa có câu trả lời và PO chưa duyệt bảng mới → không làm trong sprint này.

**Giả định áp dụng trong sprint (theo yêu cầu và từ điển dữ liệu, không cần hỏi thêm):**

- **G-11:** hệ thống không có tiến trình chạy nền: trạng thái đề thi (Chưa mở / Đang mở / Đã đóng) tính theo giờ server lúc đọc; bài thi quá giờ (`started_at` + thời lượng, hoặc `close_at`) được tự nộp khi học viên hoặc giảng viên mở trang, kèm đồng hồ đếm ngược tự nộp ở trình duyệt.
- **G-12:** điểm đề thi thang 10, mỗi câu 10 / số câu (BR-14), làm tròn 2 chữ số. Điểm quá trình = trung bình điểm quiz các chương **đã có điểm** của lớp, quy về thang 10 theo tổng điểm câu của quiz trắc nghiệm; quiz nộp file chấm thang 10.

**Thứ tự làm:** T-5.1 → T-5.4 (thi cuối kỳ, AT-06) → T-5.5 (quiz, AT-07) → T-5.7.

- [x] T-5.1 Schema: `QUESTIONS`, `QUESTION_OPTION`, `EXAM_QUESTION`, `ANSWER`, `ANSWER_DETAIL`; cột lịch thi cho `EXAM`; `QUIZ`, `QUIZ_QUESTION`, `QUIZ_OPTION`, `QUIZ_RESULT`, `QUIZ_RESULT_DETAIL`
- [x] T-5.2 Giảng viên soạn câu hỏi (ẩn được, khoá khi đã có bài làm); Admin lên lịch thi, random đề (US-26, US-27, US-30, US-31)
- [x] T-5.3 Học viên xem đề, làm bài, lưu từng câu, nộp bài, tự nộp khi hết giờ, chỉ đơn đã trả đủ (US-33, US-34)
- [x] T-5.4 Tự chấm trắc nghiệm, giảng viên chấm tự luận, công bố, ghi điểm cuối kỳ (US-35 → US-38)
- [x] T-5.5 Giảng viên soạn quiz (trắc nghiệm / nộp file), publish, khoá khi có bài làm; học viên làm quiz, chấm quiz, điểm quá trình (US-41 → US-44)
- [x] T-5.6 Q-95 (PO trả lời 07/12, ERD v1.3) — Lịch học, buổi học, chấm công giảng viên, `SALARY_CONFIG`, `SALARY`; tính lương tháng, duyệt, giảng viên xem (US-45 → US-47)
- [x] T-5.7 Tester: random đề, chấm điểm, hết giờ, ẩn đáp án, số lần làm quiz, khoá quiz · E2E: AT-06, AT-07, AT-08

**Demo cuối sprint:** chạy AT-06, AT-07 (kịch bản Playwright `e2e/sprint5.spec.ts`, dữ liệu lớp đã khai giảng dựng bằng `scripts/e2e-fixture.ts`).

### Sprint 6 — Các story Should & Could (07/12) · 29 SP

**Mục tiêu:** bổ sung chức năng nên có (Should) và một story Could, theo yêu cầu PO ngày 07/12.
**User story:** US-04, US-14, US-15, US-21, US-22, US-25, US-32, US-39, US-48, US-50 (Should, 27 SP) · US-49 (Could, 2 SP). Đã làm trước: US-20 (S3), US-46, US-47 (cùng US-45). Bỏ: US-57 (05/12).
**Definition of Ready (07/12):** bảng `CLASS_DECLINE_REQUEST`, `QUIZ_FEEDBACK` đã có trong ERD từ v1.1 (từ điển dữ liệu mục 2.3, 2.6) nên không đổi sơ đồ. **US-06 (quên mật khẩu, Could) chưa sẵn sàng:** cần dịch vụ gửi email và bảng token đặt lại mật khẩu chưa có trong ERD → để lại, ghi việc tồn.

- [x] T-6.1 Schema + migration: `CLASS_DECLINE_REQUEST`, `QUIZ_FEEDBACK` (đúng từ điển dữ liệu)
- [x] T-6.2 Giảng viên đề xuất không dạy lớp; Admin duyệt (chọn giảng viên khác) hoặc từ chối (US-14, US-15)
- [x] T-6.3 Lịch sử đơn của học viên đủ cột "còn phải trả"; Admin theo dõi giao dịch, lọc theo trạng thái / loại (US-21, US-22)
- [x] T-6.4 Bảng tiến độ và bảng điểm lớp cho giảng viên, xem trước đề thi kèm đáp án (US-25, US-39, US-32)
- [x] T-6.5 Báo sai sót quiz; Admin điều chỉnh điểm bài làm (ghi chú), tính lại điểm quá trình (US-50)
- [x] T-6.6 Hồ sơ cá nhân, đổi mật khẩu; tổng quan Admin; tổng quan giảng viên (US-04, US-48, US-49)
- [x] T-6.7 Tester và E2E cho các story đã làm

**Demo cuối sprint:** giảng viên xin không dạy, Admin duyệt và giao lớp cho người khác; giảng viên báo sai sót quiz, Admin điều chỉnh điểm; người dùng đổi mật khẩu (`e2e/sprint6.spec.ts`; báo sai sót kiểm bằng `quizzes/feedback.test.ts`).

### Sprint 7 — Hoàn thiện & bàn giao (24/12, kế hoạch cũ 07/12)

**Mục tiêu:** không thêm tính năng; sản phẩm ổn định trên máy cá nhân, tài liệu đầy đủ, nộp trong ngày 07/12.

- [x] T-7.1 Rà soát yêu cầu phi chức năng: bảo mật, file tải lên, responsive, hiệu năng, kiến trúc (NFR-13) → [docs/nfr-review.md](docs/nfr-review.md)
- [x] T-7.2 Sửa lỗi tồn đọng (TD-13, TD-17); `npm audit` (TD-06); chạy ứng dụng bằng Docker Compose (TD-03)
- [x] T-7.3 Seed dữ liệu demo đầy đủ (có khuyến mãi, voucher, giao dịch nhiều tháng cho thống kê), viết kịch bản demo → [docs/demo-script.md](docs/demo-script.md)
- [x] T-7.4 Hoàn thiện tài liệu: README, `docs/` (kiến trúc, hướng dẫn sử dụng, kịch bản demo, rà soát phi chức năng)
- [ ] T-7.5 **(Thành viên nhóm)** Báo cáo đồ án và slide → `docs/report/`

---

## 7. Cấu trúc tài liệu

```text
So_do_CSDL.drawio            ← ERD v1.3 (chính thức)
CLAUDE.md                    ← quy ước cho Claude Code
.claude/agents/              ← 4 agent: planner, coder, tester, e2e
docs/
├── sprint-reports.md        ← việc tồn, nhật ký từng ngày trong sprint, báo cáo cuối sprint
├── QA.md                    ← tổng hợp câu hỏi BA ↔ PO (Q-01 → Q-98)
├── requirement.md           ← tài liệu yêu cầu người dùng (URD) v1.3
├── architecture.md          ← cấu trúc hệ thống: thành phần, tầng, phân hệ, luồng xử lý
├── database/                ← từ điển dữ liệu (data-dictionary.md)
├── user-guide.md            ← hướng dẫn sử dụng theo vai trò
├── demo-script.md           ← kịch bản demo buổi bảo vệ
├── nfr-review.md            ← rà soát yêu cầu phi chức năng, số liệu đo tải
├── ui/                      ← wireframe (wireframes.md), giao diện demo chuẩn (E-Learning_Demo.html, Q-87)
└── report/                  ← báo cáo, slide đồ án (T-6.5)
```

---

## 8. Rủi ro

| Mã | Rủi ro | Ảnh hưởng | Cách giảm |
|---|---|---|---|
| R1 | Hạn nộp 07/12/2026: còn 221 SP user story + 13 SP kỹ thuật trong 5 ngày (02 – 07/12); S5 có 81 SP trong một ngày | Không kịp làm hết, không kịp review và chạy thử | Yêu cầu mới làm trước (PO chọn ở Q-39); sprint nào trễ thì báo PO ngay kèm danh sách story Should / Could đề xuất bỏ, PO quyết định; ngừng thêm tính năng sau 06/12 |
| R2 | Phạm vi lớn: 195 SP, 27 bảng; nhóm review không kịp tốc độ viết code | Lỗi ẩn lọt tới buổi bảo vệ | Làm Must trước; S5 gom story Should / Could để có thể cắt; mỗi sprint có demo để nhóm chạy thử |
| R3 | Tích hợp Stripe (webhook, môi trường test) gặp khó | Trễ Sprint 2 | Có nút thanh toán giả lập dự phòng |
| R4 | Sơ đồ CSDL đổi giữa chừng | Lỗi dữ liệu, phải làm lại | Mọi thay đổi đi qua migration; cập nhật `So_do_CSDL.drawio` cùng lúc |
| R5 | Code do AI sinh ra khó kiểm soát | Lỗi ẩn | Chia việc nhỏ; Tester và E2E chạy trước khi merge; thành viên nhóm review |
| R6 | PO đổi yêu cầu đã chốt giữa chừng (đã xảy ra ngày 30/11: R-1 → R-5; ngày 02/12: công thức lương Q-50) | Phải sửa story đã làm, trễ hạn 07/12 | Mọi thay đổi đi qua QA.md và requirement.md trước khi code; sau 06/12 không nhận thay đổi |
| R8 | Còn 8 câu chờ PO (Q-91 → Q-98), trong đó Q-91 (duyệt ERD v1.2) chặn hầu hết story mới | S3, S4 không làm được phần khuyến mãi, voucher, thống kê | Hạn trả lời đề xuất hết 03/12; trong lúc chờ làm phần không phụ thuộc (S2, đăng ký và thanh toán giá gốc) |
| R7 | File chưa commit bị mất | Mất công sức | Commit và push sau mỗi phiên làm việc |

---

## 9. Nhật ký sprint (Review & Retrospective)

| Sprint | Đã demo | Tốt | Chưa tốt | Cải tiến sprint sau |
|---|---|---|---|---|
| S0 | Chạy `npm run up`: trang chủ báo đã kết nối CSDL; `npm run check` và 4 kịch bản E2E pass (14/11) | Yêu cầu và ERD chốt xong trước khi code; khung project có sẵn lint và test | Trễ 6 ngày so với lịch đầu; draw.io ghi đè sơ đồ một lần | Đóng file `.drawio` trước khi nhờ Claude sửa sơ đồ; mỗi sprint commit ngay khi xong |
| S1 | 24 kịch bản Playwright pass; PO merge PR #1 ngày 30/11 | 12 story xong trong 1 ngày; test tích hợp bắt được 2 lỗi trước khi giao | Không có review chính thức trên PR; 7 ngày (24/11 – 01/12) không có sprint vì yêu cầu mới | Chốt câu hỏi trước khi mở sprint; giữ quy tắc DoD có người review |
| S2 | `npm run check` 119 / 119 test, 24 / 24 E2E, build thành công; 17 cách import sai tầng đều bị ESLint chặn (02/12) | Tester độc lập tìm được 1 lỗi thật và 3 lỗ hổng của luật ESLint, sửa ngay trong sprint | Chưa có thành viên nhóm review; 4 góp ý nhỏ của Tester để lại (TD-13) | Cho Tester chạy song song với E2E ngay từ đầu mỗi sprint |

---

## 10. Nhật ký thay đổi

| Ngày | Nội dung |
|---|---|
| 16/10/2026 | Khởi động lại dự án theo hướng vibe coding với Claude Code. Xoá tài liệu cũ trong `docs/`. Tạo `docs/requirement.md` v0.1 và `PLAN.md` v0.1 từ sơ đồ `So_do_CSDL_doan.drawio`. |
| 19/10/2026 | Sơ đồ bỏ trang 2, thêm bảng `ADMIN`. Requirement lên v0.2. |
| 23/10/2026 | Sơ đồ đề xuất `So_do_CSDL_de_xuat.drawio`: gộp `COURSE`, Admin tạo môn học, thêm cụm QUIZ. |
| 02/11/2026 | Theo câu trả lời Q-01 → Q-26: ERD v1.0 (`So_do_CSDL.drawio`, 27 bảng), requirement v1.0 (49 user story), lập lại backlog 192 SP thành 9 sprint, thêm vai trò Planner / Coder / Tester / E2E cho Claude Code. |
| 13/11/2026 | PO trả lời Q-27 → Q-38 (hạn nộp 01/12/2026; demo chỉ chạy trên máy cá nhân). Xoá `So_do_CSDL_de_xuat.drawio` và các file `.bkp`, thêm `.gitignore`, commit bản nền. |
| 13/11/2026 | Theo câu trả lời Q-27 → Q-38: ERD v1.1 (bỏ `ANSWER_CHOICE`, thêm `QUIZ_FEEDBACK`, mở rộng cụm QUIZ), requirement v1.1 (50 user story, thêm US-50), backlog 195 SP xếp lại thành S1 → S6 kết thúc ngày 30/11; bỏ triển khai online. |
| 14/11/2026 | Xong Sprint 0: khung Next.js 16 + Prisma 7 + PostgreSQL (Docker, cổng 5440), shadcn/ui, Vitest, Playwright; từ điển dữ liệu, wireframe, `CLAUDE.md`, 4 agent. Không bật Cache Components của Next.js để đơn giản hoá việc render theo phiên đăng nhập. CI đã viết nhưng chưa bật vì token GitHub thiếu quyền `workflow` (T-0.13). |
| 16/11/2026 | Thêm quy định viết báo cáo sprint vào `docs/CLAUDE.md` sau mỗi sprint; viết báo cáo Sprint 0. `docs/requirement.md` lên v1.2: sắp xếp lại thành tài liệu yêu cầu người dùng (URD) với 22 UR, 72 chức năng hệ thống, tiêu chí nghiệm thu AT-01 → AT-08, ma trận truy vết; thêm NFR-10 → NFR-12. Sprint 1 chưa bắt đầu, trễ 1 ngày so với lịch. |
| 16/11/2026 | Thêm `docs/architecture.md` mô tả cấu trúc hệ thống (thành phần chạy, các tầng, cấu trúc thư mục, 10 phân hệ, luồng xử lý, quyết định kiến trúc). |
| 23/11/2026 | Đổi tên `docs/CLAUDE.md` thành `docs/sprint-reports.md`: tránh trùng tên với `CLAUDE.md` ở gốc, và tránh để Claude Code tự nạp nhật ký sprint như một file chỉ dẫn. |
| 23/11/2026 | Xử lý TD-07: PO dời hạn nộp từ 01/12 sang **06/12/2026**, giữ nguyên 195 SP. Xếp lại lịch: S1 23 – 25/11, S2 26 – 27/11, S3 28 – 30/11, S4 01 – 02/12, S5 03 – 04/12, S6 05 – 06/12. TD-01: PO cấp token GitHub mới, chuyển `ci.yml` vào `.github/workflows/`, push và CI chạy lần đầu pass — xong T-0.13. |
| 23/11/2026 | Code xong Sprint 1 (T-1.1 → T-1.11, 12 user story, 43 SP) trên nhánh `feature/sprint-1`, chờ nhóm review: migration 9 bảng đầu tiên kèm ràng buộc CHECK, dữ liệu mẫu, Auth.js v5 (đăng nhập bằng email + mật khẩu, phiên JWT), `proxy.ts` và trang 403, quản lý tài khoản, môn học / chương / bài học có file đính kèm, mở lớp tự tạo đề thi cuối kỳ, trang giảng viên. 61 test Vitest, 24 kịch bản Playwright (máy tính và điện thoại). CI thêm PostgreSQL để chạy test tích hợp. |
| 02/12/2026 | PO trả lời Q-39 → Q-90: hạn nộp dời sang **07/12/2026**, làm đủ cũ và mới, ưu tiên yêu cầu mới. Requirement lên **v1.3** (65 user story, thêm E11 → E13, US-51 → US-65, NFR-13 kiến trúc 3 lớp); gộp US-28 vào US-63, US-40 vào US-62; US-45 đổi công thức lương (13 SP). Lập lại lịch S2 → S7 (02 – 07/12). Hỏi tiếp Q-91 → Q-98 (đánh dấu ⛔). Sprint 1 ✅ (PR #1 đã merge 30/11). Bắt đầu Sprint 2 — kiến trúc 3 lớp. |
| 05/12/2026 | PO yêu cầu ghi **nhật ký từng ngày** trong sprint: thêm mục "Nhật ký trong sprint" vào `docs/sprint-reports.md` (ghi cuối mỗi phiên làm việc). Ghi nhận lịch trễ 2 ngày: S3, S4 chưa bắt đầu (TD-14, chờ PO quyết định). Commit tài liệu và Sprint 2 lên PR #2, CI pass. |
| 05/12/2026 | PO duyệt ERD v1.2 (Q-91) và chọn **chỉ làm phần Must của yêu cầu mới** để xử lý lịch trễ (TD-14): bỏ US-57; story Should / Could cũ chỉ làm khi còn thời gian. Lịch mới: S3 05/12, S4 06/12, S5 06 – 07/12, bàn giao 07/12. `So_do_CSDL.drawio` và từ điển dữ liệu lên v1.2 (8 bảng mới). Bắt đầu Sprint 3. |
| 06/12/2026 | Docker Desktop hỏng (hết dung lượng) tối 05/12, khởi động lại sáng 06/12. Sửa 3 lỗi Tester tìm ra và lỗi mất thông báo sau khi thanh toán. Giao diện đổi theo bản demo HTML (Q-87) theo yêu cầu PO. Sprint 3 code xong: 247 test Vitest, 34 lượt Playwright, build thành công; chưa commit. Còn khoảng 169 SP cho ngày 06 – 07/12 (S4, S5). |
| 06/12/2026 | Nhóm 1 sửa dữ liệu chưa chặt (theo yêu cầu PO): B1 → B4, B6, B10, C2 (BR-36 → BR-39, US-20 làm sớm), D1 → D3 (dữ liệu demo theo ngày tương đối, `npm run db:clean-test`, `npm run db:reset`). 256 test Vitest, 36 lượt Playwright. |
| 06/12/2026 | Bắt đầu Sprint 4. Q-96, Q-97, Q-98 quá hạn nên làm theo đề xuất của BA, ghi thành giả định G-8 → G-10. Thu hẹp phạm vi nạp / xuất Excel cho các bảng đã có (câu hỏi, điểm, lương chờ Sprint 5, TD-17). Báo PO thứ tự cắt nếu không kịp. |
| 07/12/2026 | Sprint 4 code xong đủ 11 story Must (50 SP), không phải cắt story nào: 400 test Vitest, Playwright 42 / 42 (6 lượt mới cho AT-09 → AT-11). Phát hiện lệch múi giờ giữa adapter Prisma và CSDL đặt `Asia/Ho_Chi_Minh` (TD-18): đã sửa truy vấn thống kê, sửa tận gốc chờ PO. Chưa commit. |
| 07/12/2026 | PO cho commit, push và merge PR #2 (Sprint 2 – 4) vào `main` sau khi CI pass. Sprint 5 làm trên nhánh `feature/sprint-5-exam-quiz`: 10 bảng mới theo ERD v1.2, ngân hàng câu hỏi, thi cuối kỳ, quiz theo chương (68 SP). US-45 lương chưa làm vì Q-95 chưa có câu trả lời. Giả định G-11, G-12. |
| 07/12/2026 | PR #3 (Sprint 5, 68 SP) merge vào `main`. PO trả lời Q-95 và duyệt ERD v1.3 (`CLASS_SESSION`, sửa `SALARY`); làm US-45 → US-47 trên nhánh `feature/us-45-salary` (13 + 4 SP). PO chọn sửa TD-18 bằng cách đặt phiên kết nối CSDL ở UTC và seed lại CSDL demo. |
| 07/12/2026 | Push nhánh `feature/us-45-salary`. PO yêu cầu làm Sprint 6: nhánh `feature/sprint-6-should`, 11 story (29 SP) — đề xuất không dạy lớp, theo dõi giao dịch, bảng điểm, xem trước đề, báo sai sót quiz, hồ sơ, tổng quan Admin / giảng viên; bảng `class_decline_request`, `quiz_feedback` theo ERD v1.1. US-06 để lại (TD-20). |
| 24/12/2026 | PO cho chốt, push và merge Sprint 6 cùng lương (US-45 → US-47). Chạy E2E trên bản production lần đầu, tìm ra và sửa lỗi đăng xuất bị khôi phục phiên (`src/proxy.ts`). Thêm `npm run test:e2e:prod`. PO yêu cầu làm hết việc tồn. |
| 24/12/2026 | PR #4 merge vào `main`. Sprint 7 trên nhánh `feature/sprint-7-handover`: vá thư viện (TD-06), quy tắc về đúng tầng (TD-13), nạp / xuất Excel đủ 10 loại (TD-17), Docker Compose cho cả hệ thống (TD-03), rà soát phi chức năng (sửa lỗi file trên 1 MB, trang chủ tràn ở 360 px), dữ liệu và kịch bản demo, hướng dẫn sử dụng. |
