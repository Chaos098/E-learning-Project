# Báo cáo sprint — E-Learning

> Trước ngày 23/11/2026 file này tên là `docs/CLAUDE.md`. Đổi tên để không trùng với `CLAUDE.md` ở gốc project — file quy tắc mà Claude Code tự nạp — và để nhật ký không bị Claude Code tự nạp như chỉ dẫn.

File này ghi lại **kết quả thật** của từng sprint, gồm hai phần: **nhật ký trong sprint** (cập nhật cuối mỗi ngày làm việc) và **báo cáo cuối sprint** (việc đã xong, việc chưa làm, thiếu sót, lỗi đã mắc). Claude Code đọc file này trước khi bắt đầu một sprint hoặc một phiên làm việc để không lặp lại lỗi cũ và không bỏ sót việc tồn.

## Quy định

**Nhật ký trong sprint** (thêm ngày 05/12/2026 theo yêu cầu của PO):

- **Khi nào ghi:** cuối mỗi phiên làm việc, và trước khi commit nếu phiên đó có commit. Ngày không có phiên làm việc cũng ghi một dòng nếu ngày đó ảnh hưởng tới lịch.
- **Ghi gì:** mỗi ngày một dòng, gồm bốn cột: đã làm (kèm commit nếu có); lỗi và vướng mắc gặp trong ngày, kể cả lỗi đã sửa ngay; việc đang dở; việc tiếp theo.
- **Thứ tự:** ngày mới nhất ở trên cùng. Dòng của ngày đã qua không sửa nữa; tình hình thay đổi thì ghi ở dòng của ngày mới.
- **Quan hệ với báo cáo:** khi kết thúc sprint, báo cáo cuối sprint lấy số liệu từ nhật ký. Nhật ký của sprint đã kết thúc vẫn giữ nguyên.

**Báo cáo cuối sprint:**

- **Khi nào viết:** ngay sau khi kết thúc một sprint và **trước khi** bắt đầu sprint kế tiếp. Chưa có báo cáo của sprint trước thì chưa được làm sprint sau.
- **Ai viết:** Claude Code (vai trò Planner), PO đọc và bổ sung.
- **Viết gì:** theo đúng 6 mục của mẫu ở cuối file. Chỉ ghi điều đã kiểm chứng; điều chưa kiểm chứng phải ghi rõ là chưa kiểm chứng. Không tô hồng: việc làm dở ghi là làm dở.
- **Thứ tự:** sprint mới nhất nằm trên cùng. Không sửa nội dung báo cáo cũ, chỉ cập nhật cột "Trạng thái" của bảng việc tồn khi việc đó được xử lý.
- Kế hoạch và tiến độ theo số liệu nằm ở [PLAN.md](../PLAN.md); yêu cầu nằm ở [requirement.md](requirement.md) (URD). File này không lặp lại hai tài liệu đó.

## Việc tồn đang mở (gom từ mọi sprint)

| Mã | Việc tồn | Từ sprint | Cần xử lý trước | Trạng thái |
|---|---|---|---|---|
| TD-01 | Bật CI: chuyển `.github/workflows-pending/ci.yml` vào `.github/workflows/` sau khi PO cấp quyền `workflow` cho token GitHub | S0 | Càng sớm càng tốt | ✅ 23/11: `ci.yml` đã ở `.github/workflows/`, push bằng token mới (`docs/secrets/`, không commit); CI chạy lần đầu ở commit `698b043` pass |
| TD-02 | PO điền khoá Stripe test vào `.env` (`STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`) | S0 | Sprint 2 | ⬜ Chờ PO |
| TD-03 | Ứng dụng chưa chạy trong Docker: hiện chỉ CSDL chạy bằng Docker Compose, ứng dụng chạy bằng `npm`. NFR-09 yêu cầu cả hệ thống chạy bằng Docker Compose | S0 | Sprint 6 | ✅ 24/12: `npm run docker:up` chạy CSDL, migration + dữ liệu mẫu và ứng dụng (đã thử trên CSDL tạo mới) |
| TD-04 | ERD chưa có chỗ lưu 3 tham số lương (lương cơ bản, phụ cấp lớp, đơn giá học viên) | S0 | Sprint 5 (US-45) | ✅ 07/12: `salary_config` có ngày hiệu lực, lương theo giờ dạy (Q-95, ERD v1.3) |
| TD-05 | Chưa có thành viên nhóm nào review Sprint 0 (Definition of Done yêu cầu) | S0 | Trước khi merge Sprint 1 | ⬜ Chờ nhóm (Sprint 1 đã merge ngày 30/11 mà chưa có review chính thức) |
| TD-06 | `npm audit` báo 7 lỗ hổng mức trung bình trong thư viện phụ thuộc, chưa xem xét | S0 | Sprint 6 | ✅ 24/12: `npm audit` còn 0 lỗ hổng (nâng `shadcn`, thêm `overrides`) |
| TD-07 | Lịch đang trễ: Sprint 1 dự kiến 15 – 17/11 nhưng tới 16/11 chưa bắt đầu | S0 | Ngay | ✅ 23/11: PO dời hạn nộp sang 06/12/2026, giữ đủ 195 SP; lịch mới S1 23 – 25/11 → S6 05 – 06/12 trong PLAN.md |
| TD-08 | Sprint 1 chưa commit và chưa được nhóm review: toàn bộ thay đổi nằm trên nhánh `feature/sprint-1` (chưa commit), chưa merge vào `main` | S1 | Trước khi bắt đầu Sprint 2 | ✅ 30/11: PO merge PR #1 vào `main` (commit `ebf3c58`). PR không có review chính thức của thành viên nhóm |
| TD-09 | US-13 và US-11 phụ thuộc Sprint 2: giảng viên chưa thấy học viên trong lớp, số chỗ còn lại đang bằng sĩ số tối đa (chưa có bảng `study` / `enrollment`). Chỗ cần sửa: `src/server/classes/counts.ts` và `teacherGetClass` | S1 | Sprint 3 (T-3.4) | ✅ 05/12: `countActiveStudents` đếm dòng đang học / đã học; giảng viên thấy danh sách học viên (test `classes/students.test.ts`) |
| TD-10 | Học viên chưa tải được file đính kèm bài học (`canDownloadLessonAttachment` trả `false` cho học viên) vì chưa có quyền vào lớp | S1 | Sprint 3 (T-3.4) | ✅ 05/12: học viên đã cọc / trả đủ tải được file bài học (test `learning/service.test.ts`) |
| TD-11 | 8 câu hỏi đợt 4 chờ PO (Q-91 → Q-98 trong `docs/QA.md`), nhất là Q-91 duyệt ERD v1.2: chặn khuyến mãi, voucher, thống kê, nạp Excel, lương | Giai đoạn yêu cầu mới (02/12) | Hết 03/12 (Sprint 3) | 🔄 05/12: PO duyệt Q-91; Q-92 → Q-98 quá hạn, làm theo đề xuất của BA; bảng lịch học / chấm công (Q-95) còn chờ PO |
| TD-12 | Không có sprint nào từ 26/11 tới 01/12: PO đưa yêu cầu mới R-1 → R-5 ngày 30/11, BA hỏi Q-39 → Q-90; lịch cũ S2 → S4 không được làm, phải xếp lại | Giai đoạn yêu cầu mới | Ngay | ✅ 02/12: PO dời hạn sang 07/12; PLAN.md xếp lại S2 → S7 |
| TD-13 | Góp ý nhỏ của Tester ở Sprint 2 chưa sửa: (1) trang `admin/classes/[id]` tự tính `editable` / `canChangeTeacher`, trùng quy tắc ở service — nên để `adminGetClass` trả sẵn; (2) vài quy tắc nhỏ nằm trong repository (đề thi `DISABLED`, chọn bảng con theo vai trò, lọc giảng viên `ACTIVE`); (3) `findCourseForAdmin`, `findClassForAdmin` trải `...rest` của Prisma, cột mới sẽ tự lộ ra; (4) đăng nhập gọi `authenticate` hai lần (bcrypt chạy hai lần) | S2 | Sprint 3 (khi sửa các file này) | ✅ 24/12: sửa cả 4 ý; riêng ánh xạ vai trò → bảng con giữ ở repository vì là cách lưu trữ (architecture.md, quyết định 30) |
| TD-14 | Lịch trễ 2 ngày so với PLAN.md (xếp ngày 02/12): S3 (03/12) và S4 (04/12) chưa bắt đầu, ngày 05/12 theo kế hoạch đã là S5; còn khoảng 221 SP user story cho 06 – 07/12. Cần PO chọn: bỏ bớt story Should / Could, hoặc chỉ làm phần Must của yêu cầu mới | S2 | Ngay (05/12) | ✅ 05/12: PO chọn chỉ làm phần Must của yêu cầu mới (bỏ US-57; Should / Could cũ làm khi còn thời gian); lịch mới trong PLAN.md |
| TD-15 | Dữ liệu demo không còn hợp lệ: lớp mẫu WEB-01 đã bị tự huỷ (quá ngày khai giảng, thiếu sĩ số); PY-01 khai giảng 07/12 — đúng ngày nộp — sẽ bị huỷ nếu chưa đủ 5 học viên đã cọc / trả đủ. Cần seed lại lớp có ngày khai giảng sau buổi bảo vệ, có sẵn học viên, đơn, giao dịch nhiều tháng | S3 | Trước buổi demo (T-7.3) | ✅ 06/12: `npm run db:seed` thêm dữ liệu demo theo ngày tương đối (PY-00, DB-00 đã kết thúc; lớp Python sắp khai giảng đủ 5 học viên; WEB-02); `npm run db:reset` để làm lại sạch |
| TD-16 | Docker Desktop hỏng tối 05/12 vì ổ hệ thống gần đầy ("no space left on device"); phải buộc tắt tiến trình nền rồi mở lại. Ổ hệ thống còn khoảng 6 GB | S3 | Trước buổi demo | ✅ 24/12: ổ hệ thống còn trống 36 GB |
| TD-17 | Nạp / xuất Excel cho câu hỏi, điểm, bảng lương, tham số lương, môn học + chương + bài (nạp) chưa làm vì các bảng câu hỏi, điểm, lương tạo ở Sprint 5; Sprint 4 chỉ làm phần dữ liệu đã có | S4 | Sprint 5 | ✅ 24/12: nạp 10 loại, xuất thêm câu hỏi, điểm lớp, bảng lương, danh sách tặng voucher; điểm và bảng lương chỉ xuất, không nạp, vì do hệ thống tính |
| TD-18 | Lệch múi giờ: `docker-compose.yml` đặt CSDL `TZ: Asia/Ho_Chi_Minh`, còn adapter Prisma (`@prisma/adapter-pg`) gửi / đọc mốc giờ theo giờ "UTC trên đồng hồ" mà không kèm múi giờ. Mốc giờ do ứng dụng ghi bị lưu sớm 7 tiếng; Prisma đọc lại vẫn đúng, nhưng hàm giờ trong SQL và cột `DEFAULT now()` lệch 7 tiếng. CI dùng UTC nên không thấy. Đã sửa truy vấn thống kê thu theo tháng và ghi `created_at` từ server cho bảng của Sprint 4. Sửa tận gốc: kết nối đặt `TimeZone=UTC` (hoặc bỏ `TZ` trong docker-compose) rồi chạy lại seed / chuyển đổi dữ liệu cũ | S4 | Trước buổi demo hoặc sau khi nộp | ✅ 07/12: PO chọn đặt phiên kết nối ở UTC (`src/lib/pg-options.ts`) cho ứng dụng, seed và script; CSDL demo được seed lại (PO đồng ý xoá) |
| TD-19 | Dev server chạy trên ổ ngoài (`/Volumes/MySSD`) đôi khi không nhận file vừa sửa, phải khởi động lại `npm run dev` (gặp với `shell-frame.tsx` ngày 06/12) | S4 | Khi gặp | ⬜ Ghi nhận |
| TD-20 | US-06 quên mật khẩu (Could) chưa làm: cần dịch vụ gửi email (SMTP hoặc dịch vụ thư) và bảng token đặt lại mật khẩu có hạn dùng — bảng mới phải PO duyệt vào ERD | S6 | Sau khi nộp | ⬜ Chờ PO (cấp dịch vụ email, duyệt bảng) |

---

## Nhật ký trong sprint

### Sprint 7 — Hoàn thiện & bàn giao (24/12, kế hoạch cũ 07/12)

| Ngày | Đã làm | Lỗi, vướng mắc | Đang dở | Việc tiếp theo |
|---|---|---|---|---|
| 24/12 | PR #4 merge vào `main`. TD-06, TD-13 (`60e6505`), TD-17 (`ea4419d`), TD-03, rà soát phi chức năng, dữ liệu demo lớp DB-02, kịch bản demo, hướng dẫn sử dụng, cập nhật tài liệu | File tải lên trên 1 MB bị Next chặn từ Sprint 1 tới nay mà không ai thấy; trang chủ tràn ở 360 px; `npm install` lại làm mất gói native trong lockfile; build Docker đứng yên vì trình lấy mật khẩu của Docker Desktop bị treo | — | PO merge PR Sprint 7; nhóm viết báo cáo, slide (T-7.5); PO cấp khoá Stripe test (TD-02) nếu muốn |

### Sprint 6 — Các story Should & Could (07/12)

| Ngày | Đã làm | Lỗi, vướng mắc | Đang dở | Việc tiếp theo |
|---|---|---|---|---|
| 24/12 | Chốt Sprint 6: chạy lại check, build, E2E; sửa lỗi đăng xuất ở bản production (`src/proxy.ts`, 5 test mới); thêm `npm run test:e2e:prod` (bản build, CSDL riêng `elearning_e2e`); kịch bản AT-06 không chờ giờ thật nữa (hơn 4 phút còn dưới 1 phút) | Bấm "Đăng xuất" ở bản production có lúc không thoát (xem mục 5); khuyến mãi mẫu hết hạn 17/12 làm 5 kịch bản E2E lỗi khi chạy trên CSDL demo cũ; Playwright mất Chromium nên dùng Google Chrome có sẵn | — | Merge Sprint 6, làm Sprint 7 và việc tồn |
| 08/12 – 23/12 | Không có phiên làm việc nào được ghi lại | Lần chốt Sprint 6 ngày 07/12 dừng giữa chừng vì Docker tắt khi đang chạy E2E (máy 8 GB RAM) | Sprint 6 chưa commit | Chạy lại kiểm tra, commit |
| 07/12 (đêm) | Push `feature/us-45-salary`. Nhánh `feature/sprint-6-should`: migration `class_decline_request`, `quiz_feedback`; phân hệ `requests/`; đề xuất không dạy (giảng viên gửi, Admin duyệt kèm đổi giảng viên trong cùng transaction); trang Giao dịch; cột "Còn phải trả"; bảng tiến độ / điểm lớp; xem trước đề; báo sai sót quiz và Admin điều chỉnh điểm (tính lại điểm quá trình); hồ sơ và đổi mật khẩu (`/profile`); tổng quan Admin, giảng viên; test 13 mới; E2E `sprint6.spec.ts` | Lần đầu thêm model bằng chuỗi cố định thất bại vì `prisma format` căn cột — chuyển sang sửa bằng biểu thức chính quy, xoá migration rỗng sinh ra; form gửi xong bị thay bằng trạng thái nên mất thông báo — E2E kiểm tra trạng thái thay vì thông báo | US-06 (TD-20) | Chờ PO cho commit; Sprint 7 bàn giao |

### Sprint 5 — Câu hỏi, đề thi, làm bài, quiz (07/12)

| Ngày | Đã làm | Lỗi, vướng mắc | Đang dở | Việc tiếp theo |
|---|---|---|---|---|
| 07/12 (chiều) | PO cho commit, push, merge PR #2 vào `main` (CI pass). Sprint 5 trên nhánh `feature/sprint-5-exam-quiz`: migration 10 bảng theo ERD v1.2; phân hệ `questions/`, `exams/`, `quizzes/`; trang ngân hàng câu hỏi, lên lịch thi, làm bài (tự lưu, đồng hồ, tự nộp), chấm tự luận, công bố, quiz trắc nghiệm / nộp file, điểm quá trình; test thuần `scoring`, test tích hợp thi (16) và quiz (8); E2E AT-06, AT-07 | Migration lần đầu lỗi vì trùng tên CHECK `exam_max_attempts_check` (đã có từ Sprint 1) — bỏ dòng trùng; `gh pr edit` cần quyền `read:org` nên cập nhật PR bằng REST API; AT-06 cần lớp đã khai giảng mà giao diện không mở được (BR-35) → thêm `scripts/e2e-fixture.ts` | US-45 lương ⛔ Q-95 | Chờ PO cho commit Sprint 5; Sprint 7 bàn giao. Kết quả: `npm run check` 469 / 469, E2E 46 / 46, build thành công |
| 07/12 (tối) | PR #3 merge vào `main`. PO trả lời Q-95, duyệt ERD v1.3, chọn cách sửa TD-18. Trên nhánh `feature/us-45-salary`: kết nối CSDL giờ UTC, `db:reset` (thêm bước seed); `class_session`, sửa `salary` (drawio, từ điển dữ liệu, schema, migration); phân hệ `salary/`: lịch học sinh buổi, giảng viên tự chấm công, Admin sửa chấm công, mức lương theo giờ, tính lương tháng, duyệt / trả, giảng viên xem; lương đã trả vào thống kê; seed lương mẫu; test `payroll` (9), `salary` (9); E2E AT-08 | `npm run db:reset` của Prisma 7 không tự seed; Prisma chặn lệnh xoá CSDL cho tới khi PO xác nhận lần nữa | — | Chờ PO cho commit, mở PR. Kết quả: `npm run check` 499 / 499, build thành công; E2E 45 / 48 khi chạy cả bộ (AT-07, AT-10, AT-11 quá thời gian chờ do dev server quá tải), chạy lại riêng 3 kịch bản này 6 / 6 pass |

### Sprint 4 — Voucher, thống kê, nhập xuất Excel / PDF (06/12, kế hoạch cũ 04/12)

| Ngày | Đã làm | Lỗi, vướng mắc | Đang dở | Việc tiếp theo |
|---|---|---|---|---|
| 06/12 (đêm) | Bắt đầu Sprint 4 theo yêu cầu PO: lập kế hoạch (thứ tự T-4.1 → T-4.8, giả định G-8 → G-10 cho Q-96 → Q-98 quá hạn, thu hẹp phạm vi nạp / xuất Excel cho bảng đã có, TD-17) | Còn 131 SP (S4 + S5) cho 07/12: đã báo PO thứ tự cắt | T-4.1 | Schema, voucher |
| 06/12 (chiều) | Voucher (US-54 → US-58), khoản chi, thống kê thu chi / theo môn có biểu đồ, xuất Excel 8 loại, xuất PDF thống kê (pdfkit + Roboto) và nút In / Lưu PDF cho danh sách, nạp Excel 4 loại (xem trước, savepoint từng dòng, cả file hoặc không gì) và lịch sử nạp; `npm run check` pass (360 test) | Tester tìm 2 lỗi voucher (cuộc đua huỷ mẫu – tạo đơn; lớp phần chia 0 ₫ bị cộng khuyến mãi) — đã sửa; `npm install` làm mất 32 mục gói native trong lockfile — đã khôi phục; dev server trên ổ ngoài không nhận sửa `shell-frame.tsx` (cần khởi động lại) | Test Vitest cho thống kê / khoản chi / nạp Excel; E2E AT-09 → AT-11; báo cáo Sprint 4 | T-4.8 |
| 07/12 (sáng) | Viết test còn thiếu: thống kê (13), đọc Excel / CSV (6), khoản chi + thu chi khớp giao dịch (9), nạp Excel (12); E2E AT-09 → AT-11 (`e2e/sprint4.spec.ts`), dọn dữ liệu E2E cho bảng mới; cập nhật menu trong `auth.spec.ts`; PLAN, báo cáo Sprint 4 | Docker tắt qua đêm, mở lại; test thu chi phát hiện lệch múi giờ CSDL (TD-18) — đã sửa truy vấn; AT-11 mở lớp Python giá thấp làm lệch giá "Từ …" của kịch bản khác chạy song song — đổi giá | — | Chờ PO cho commit; Sprint 5. Kết quả: `npm run check` 400 / 400, E2E 42 / 42 |

### Sprint 3 — Đăng ký, thanh toán, học tập + khuyến mãi (05/12, kế hoạch cũ 03/12)

| Ngày | Đã làm | Lỗi, vướng mắc | Đang dở | Việc tiếp theo |
|---|---|---|---|---|
| 06/12 (tối) | PO báo lỗi "hydration mismatch" ở `<html>`, `<body>` mỗi lần chạy. Nguyên nhân: tiện ích trình duyệt (Liner và một tiện ích khác) gắn thuộc tính `data-*` vào hai thẻ này trước khi React hydrate — không phải lỗi mã. Thêm `suppressHydrationWarning` cho riêng `<html>`, `<body>` trong `src/app/layout.tsx`. Kiểm chứng bằng Playwright giả lập tiện ích: chưa sửa 3 lỗi trên 3 trang, sau khi sửa 0 lỗi; trang chủ và chi tiết môn không có lỗi hydrate nào khác | Lần giả lập đầu bằng `document.write` không làm trang hydrate lại nên không dùng được làm bằng chứng; đổi sang script chạy trước khi trang tải | PO cho commit: commit và push lên PR #2 | Nhóm review PR #2; Sprint 4 |
| 06/12 (chiều) | PO yêu cầu tổng hợp dữ liệu chưa chặt, rồi chọn làm **nhóm 1**: B1 chặn xoá bài đã có người học (BR-36); B2 chặn giảm sĩ số dưới số đã đăng ký (BR-37); B3 chặn thanh toán khi môn đã Ngừng; B4 huỷ đơn chưa thanh toán (US-20, có khoá dòng đơn chống chạy chồng với thanh toán); B6 chặn khoá giảng viên đang dạy (BR-38); B10 email không phân biệt hoa / thường (migration `user_email_case_insensitive`, BR-39); C2 tính lại tiến độ khi thêm / xoá bài; D1 dữ liệu demo; D2 `db:seed` bổ sung, `db:reset`; D3 `db:clean-test`. Thêm `integrity.test.ts` (8 test) và kịch bản Playwright huỷ đơn. `npm run check` 256 / 256, Playwright 36 / 36 | Docker lại tự tắt lúc 00:44 (mở lại trước khi chạy test). Kiểm tra trước: Prisma bỏ qua chỉ mục viết tay nên chỉ mục `lower(email)` không bị migration sau xoá. Thử lệnh dọn bằng dữ liệu "sót" giả lập: xoá đúng 3 tài khoản, không đụng dữ liệu mẫu | PO cho commit: commit và push lên PR #2. Nhóm 2 (B5, C1), nhóm 3 (B7, B8, D4, Q-95 — cần PO) chưa làm | Nhóm review PR #2; Sprint 4 |
| 06/12 | Khởi động lại Docker (buộc tắt tiến trình nền bị treo, không Reset; CSDL còn nguyên). `npm run check` 247 / 247 test (gồm 109 test mới của Tester). Xem giao diện mới trên trình duyệt (trang chủ, đăng nhập, chi tiết môn, giỏ, khung trang học viên, ngăn kéo menu trên điện thoại). Dọn dữ liệu test sót lại. Sửa lỗi mất thông báo sau khi thanh toán và lỗi ẩn nút trả phần còn lại sau khi đặt cọc. Cập nhật 2 kịch bản E2E theo nhãn mới. Playwright 34 / 34 lượt, build thành công. Viết báo cáo cuối Sprint 3. PO cho commit: commit tài liệu và Sprint 3, push lên PR #2 | Agent E2E đã bắt đúng lỗi mất thông báo bằng `expect.soft`. Ngày "Cập nhật" ở trang chủ tính theo UTC nên lệch một ngày (đã sửa). Docker tự tắt lúc 00:44 ngày 06/12, mở lại trước khi chạy `npm run check` (247 / 247). Còn khoảng 169 SP cho 06 – 07/12 | Chờ nhóm review PR #2 | Làm Sprint 4 (voucher, thống kê, Excel / PDF — chỉ Must); làm lại dữ liệu demo (TD-15) |
| 05/12 | PO duyệt ERD v1.2 (Q-91) và chọn chỉ làm Must của yêu cầu mới (bỏ US-57). Cập nhật `So_do_CSDL.drawio` (35 bảng), từ điển dữ liệu v1.2, QA.md, requirement.md, PLAN.md. Migration `sprint3_enrollment_payment_promotion` (7 bảng, CHECK, chỉ mục duy nhất một phần BR-21). Code US-16 → US-19, US-23, US-24, US-51 → US-53: phân hệ `enrollments`, `learning`, `promotions`; giỏ, đơn, thanh toán giả lập, chốt sĩ số và hoàn tiền tự động, học bài, tiến độ, khuyến mãi kiểu Udemy, quản lý khuyến mãi. Tester viết 109 test mới (giá, khuyến mãi, đơn, chốt sĩ số, học tập, sĩ số / học viên của lớp); E2E viết `enrollment-flow.spec.ts`, `promotion-admin.spec.ts`. Theo yêu cầu PO, đổi giao diện theo bản demo HTML: token màu, nút, ô nhập, nhãn, bảng, khung trang (thanh gradient, breadcrumb, sidebar), header / footer công khai, trang chủ, thẻ môn, đăng nhập, chi tiết môn, bài học hai cột | Prisma 7 không tự sinh client sau `migrate dev` (phải `prisma generate`). Tester tìm lỗi: `settleClasses` chạy đồng thời → lỗi 500 (đã sửa bằng "giành" lớp có điều kiện); nhiều truy vấn song song trên cùng transaction (đã đổi sang tuần tự); đăng ký được lớp đã tới ngày khai giảng mà chưa chốt (đã chặn). Lớp mẫu WEB-01 bị tự huỷ khi chạy test (đúng G-5) — dữ liệu demo cần làm lại. **Docker Desktop hỏng giữa chừng ("no space left on device")**: `npm run check` toàn bộ và E2E chưa chạy lại được sau các sửa đổi trên. PO dừng agent E2E giữa chừng | Chưa kiểm chứng: toàn bộ Vitest sau khi sửa 3 lỗi, toàn bộ Playwright (kịch bản cũ và mới) sau khi đổi giao diện, xem giao diện trên trình duyệt. Chưa commit | PO cho Docker chạy lại (Quit rồi mở lại, không Reset). Chạy `npm run check`, `npm run test:e2e`, xem giao diện trên máy tính và điện thoại; sửa lỗi; làm lại dữ liệu demo; viết báo cáo cuối Sprint 3 |

### Sprint 2 — Kiến trúc 3 lớp (02/12)

| Ngày | Đã làm | Lỗi, vướng mắc | Đang dở | Việc tiếp theo |
|---|---|---|---|---|
| 05/12 | PO cho commit: tài liệu `197e786`, Sprint 2 `5d3f294`; push lên PR #2, CI pass (1 phút 9 giây). Sửa tiêu đề và mô tả PR #2 cho khớp ba phần nội dung. Thêm nhật ký trong sprint vào file này theo yêu cầu của PO | Báo cáo Sprint 2 viết ngày 02/12 nhưng 05/12 mới commit, nên 3 ngày nhóm không thấy được trên GitHub; trên `main` vẫn chưa thấy vì PR #2 chưa merge. **Lịch trễ 2 ngày:** S3 (03/12) và S4 (04/12) theo PLAN.md chưa bắt đầu (TD-14). Hạn trả lời Q-91 → Q-98 (03/12) đã qua (TD-11) | PR #2 chờ một thành viên nhóm review rồi merge. Báo cáo Sprint 2 ghi "chưa commit" là đúng với lúc viết (02/12); từ 05/12 đã commit | PO trả lời Q-91 (chặn khuyến mãi, voucher, thống kê, nạp Excel); PO quyết định cách xử lý lịch trễ (TD-14); bắt đầu Sprint 3 bằng phần không chờ câu hỏi: đăng ký và thanh toán theo giá gốc |
| 03 – 04/12 | Không có commit và không có phiên làm việc nào được ghi nhận | Sprint 3 chưa bắt đầu: chờ PO cho commit Sprint 2 và trả lời Q-91 → Q-98 | — | — |
| 02/12 | **Tài liệu:** ghi câu trả lời Q-39 → Q-90 vào QA.md v0.3, hỏi tiếp Q-91 → Q-98, thêm giả định G-6, G-7; requirement.md lên v1.3; PLAN.md xếp lại theo hạn 07/12; cập nhật TD-04, TD-08 → TD-12. **Code (T-2.1 → T-2.6):** repository, DTO, `src/server/data`, `shared`; tái cấu trúc mã Sprint 1; luật ESLint phân tầng; BR-35; architecture.md v1.1. **Kiểm tra (T-2.7):** Tester kiểm tra độc lập, thêm 56 test; `npm run check` 119 / 119; E2E 24 / 24 (chạy 2 lần); build thành công. Viết báo cáo cuối Sprint 2 | Docker Desktop không chạy, phải bật lại. Lệnh `git reset` thiếu `--` làm bỏ qua bước tạo `files/rules.ts`, phải tạo lại. Tester tìm ra lỗi `updateClass` không kiểm tra mã lớp; đếm bài học ngoài transaction khi xoá chương; luật ESLint để lọt import tương đối và `import()` động — cả ba đã sửa trong ngày | Toàn bộ thay đổi chưa commit, chờ PO cho phép; 4 góp ý nhỏ của Tester (TD-13) | PO cho commit; PO trả lời Q-91 → Q-98 |

---

## Sprint 7 — Hoàn thiện & bàn giao (24/12/2026)

Báo cáo viết ngày 24/12/2026. Làm trên nhánh `feature/sprint-7-handover` (tách từ `main` sau PR #4).

### 1. Kết quả so với mục tiêu

**Mục tiêu:** không thêm tính năng mới; đóng việc tồn, sản phẩm chạy ổn định trên máy cá nhân, tài liệu đầy đủ.
**Kết quả:** xong 4 / 5 việc (T-7.1 → T-7.4). T-7.5 (báo cáo, slide) do thành viên nhóm làm.

| Hạng mục | Kết quả | Cách kiểm chứng |
|---|---|---|
| Chạy cả hệ thống bằng Docker Compose | Đạt | Chạy từ CSDL trống: migration, dữ liệu mẫu, đăng nhập, tải file, PDF, Excel |
| 100 học viên cùng làm một đề | Đạt | `scripts/load-exam.ts`; số liệu ở [nfr-review.md](nfr-review.md) |
| Mọi trang dùng được ở 360 px | Đạt trên Chrome | Duyệt tự động từng loại trang của 4 vai trò |
| PO / nhóm chạy thử theo kịch bản demo | **Chưa có kết quả** | [demo-script.md](demo-script.md) |

### 2. Đã hoàn thành

| Việc | Sản phẩm | Test |
|---|---|---|
| TD-06 | `npm audit` 0 lỗ hổng | Toàn bộ test sau khi nâng thư viện |
| TD-13 | Quy tắc nghiệp vụ về service; đăng nhập chỉ băm mật khẩu một lần; tên mới hiện ngay trên thanh trên | `classes`, `authorization` |
| TD-17 | Nạp thêm môn, chương + bài, câu hỏi, khuyến mãi, mẫu voucher, mức lương; xuất câu hỏi, điểm lớp, bảng lương, danh sách tặng | `imports/content.test.ts`, `e2e/sprint7.spec.ts` |
| TD-03 | `Dockerfile`, profile `app` trong `docker-compose.yml`, `npm run docker:up` | Chạy thử |
| T-7.1 | Header bảo mật, sửa giới hạn file tải lên, trang chủ ở 360 px, nhãn ô nhập | `e2e/sprint7.spec.ts` |
| T-7.3 | Dữ liệu demo lớp DB-02 (quiz, đề đang mở, bài chờ chấm), đề đã công bố của DB-00, voucher, khoản chi; kịch bản demo | E2E chạy trên dữ liệu mẫu này |
| T-7.4 | Hướng dẫn sử dụng, README, kiến trúc, rà soát phi chức năng | — |

Kết quả ngày 24/12: lint, typecheck, format không lỗi; Vitest **559 / 559** (33 file); `npm run test:e2e:prod` **58 / 58** (máy tính và điện thoại); build thành công.

### 3. Chưa thực hiện

| Việc | Lý do | Xử lý |
|---|---|---|
| Thanh toán Stripe chế độ test | PO chưa cấp khoá | TD-02; đang dùng thanh toán giả lập |
| US-06 quên mật khẩu | Cần dịch vụ email và bảng token trong ERD | TD-20 |
| Báo cáo và slide | Việc của thành viên nhóm | T-7.5 |
| Review của nhóm | Chưa có ai review từ Sprint 0 | TD-05 |

### 4. Thiếu sót

- Chưa thử trên Firefox, Safari, Edge (NFR-10); chưa thử chỉ dùng bàn phím và trình đọc màn hình (NFR-12).
- Đo tải một lần, máy khách và máy chủ trên cùng một máy.
- Chưa giới hạn số lần đăng nhập sai; CSP còn cho phép script nội tuyến.

### 5. Lỗi đã mắc và cách tránh

| Lỗi | Hậu quả | Cách tránh từ nay |
|---|---|---|
| Không đặt `serverActions.bodySizeLimit`, trong khi quyết định 21 ở Sprint 4 đã ghi rõ mặc định là 1 MB | File bài học, file quiz từ 1 MB trở lên không tải lên được suốt từ Sprint 1; test chỉ dùng file vài chục byte | Test giới hạn bằng dữ liệu sát giới hạn; có kịch bản tải file 3 MB |
| Kiểm tra giao diện điện thoại chỉ ở khổ Pixel 7 (412 px) | Trang chủ tràn 113 px ở 360 px mà không biết | Có kịch bản kiểm tra ở 360 px |
| `npm install`, `npm audit fix` xoá gói native của nền tảng khác khỏi `package-lock.json` (lặp lại lỗi Sprint 4) | Vitest không chạy; CI có thể lỗi | So lockfile với bản đã commit sau mỗi lần cài; `npm ci` thì an toàn |

### 6. Lưu ý khi bàn giao

- Trước buổi demo chạy `npm run db:reset` để ngày khai giảng, khuyến mãi, giờ thi tính theo ngày demo (lệnh này xoá CSDL đang có).
- Lần đầu chạy `npm run docker:up` cần mạng để tải ảnh gốc; nên chạy trước ở nhà.

---

## Sprint 6 — Các story Should & Could (07/12/2026)

Báo cáo viết ngày 07/12/2026. Làm trên nhánh `feature/sprint-6-should` (tách từ `feature/us-45-salary`). Chốt ngày 24/12/2026: kiểm tra lại, sửa lỗi đăng xuất, commit và mở PR theo yêu cầu PO.

### 1. Kết quả so với mục tiêu

**Mục tiêu:** bổ sung các story Should và Could cũ theo yêu cầu PO ngày 07/12.
**Kết quả:** 11 / 12 story, 29 / 32 SP. **US-06 (quên mật khẩu, Could) chưa làm** vì cần dịch vụ gửi email và bảng token mới chưa có trong ERD (TD-20). US-20, US-46, US-47 đã làm ở các sprint trước; US-57 đã bỏ (05/12).

| Hạng mục demo | Kết quả | Cách kiểm chứng |
|---|---|---|
| Giảng viên xin không dạy, Admin duyệt và giao lớp cho giảng viên khác | Đạt | `e2e/sprint6.spec.ts` (máy tính, điện thoại); `requests/service.test.ts` |
| Giảng viên báo sai sót quiz, Admin điều chỉnh điểm, điểm quá trình tính lại | Đạt (test tích hợp) | `quizzes/feedback.test.ts` (4 test) |
| Người dùng sửa tên, đổi mật khẩu, đăng nhập bằng mật khẩu mới | Đạt | `e2e/sprint6.spec.ts`; `requests/service.test.ts` |
| PO / nhóm chạy thử | **Chưa có kết quả** | |

### 2. Đã hoàn thành

| User story | Sản phẩm | Test |
|---|---|---|
| Schema | Migration `sprint6_decline_request_quiz_feedback`: 2 bảng theo từ điển dữ liệu, chỉ mục duy nhất một phần "mỗi lớp 1 đề xuất đang chờ", CHECK người duyệt / thời điểm | Test tích hợp |
| US-14, US-15 | Giảng viên gửi đề xuất (lý do bắt buộc) ở trang lớp; Admin duyệt (bắt buộc chọn giảng viên khác, đổi giảng viên và chuyển buổi học chưa chấm công trong cùng transaction) hoặc từ chối ở menu "Đề xuất"; giảng viên thấy kết quả | `requests/service.test.ts`, E2E |
| US-21, US-22 | Lịch sử đơn thêm cột "Còn phải trả"; trang "Giao dịch" lọc theo trạng thái, loại (gồm hoàn tiền), ngày, có tổng đã thu / đã hoàn và xuất Excel | Test tích hợp, E2E |
| US-25, US-39 | Trang "Tiến độ và bảng điểm" của lớp: tiến độ, điểm quá trình, điểm cuối kỳ, mở bài thi điểm cao nhất; sắp xếp theo tên / tiến độ / điểm | `requests/service.test.ts` |
| US-32 | Xem trước đề kèm đáp án đúng cho Admin (trang lớp) và giảng viên đứng lớp (trang thi); học viên không gọi được | Test tích hợp |
| US-50 | Giảng viên báo sai sót quiz đã publish; Admin điều chỉnh điểm từng bài (ghi `adjust_note`, không vượt điểm tối đa, không sửa nội dung quiz) hoặc từ chối; điểm quá trình tính lại; menu "Báo sai sót quiz" | `quizzes/feedback.test.ts` |
| US-04 | Trang "Hồ sơ cá nhân" (mở từ menu tài khoản ở thanh trên) cho mọi vai trò: sửa tên, đổi mật khẩu phải nhập mật khẩu cũ; giảng viên thấy hệ số lương | Test tích hợp, E2E |
| US-48, US-49 | Tổng quan Admin thêm đơn, tiền đã thu thuần, tổng lương tháng, việc đang chờ; trang chủ giảng viên có ô lớp đang dạy, học viên, bài chờ chấm, đề và quiz sắp tới | Test tích hợp, E2E |

Kết quả ngày 24/12: `npm run check` pass (**533 / 533** test, 32 file); `npm run test:e2e:prod` **54 / 54** (máy tính và điện thoại, bản production, CSDL riêng); `npm run build` thành công.

### 3. Chưa thực hiện

| Việc | Lý do | Xử lý |
|---|---|---|
| US-06 quên mật khẩu | Cần dịch vụ email và bảng token mới (ERD) | TD-20 |
| Xác nhận thủ công giao dịch giả lập (một phần của US-22) | Thanh toán giả lập thành công ngay, không có giao dịch chờ; Stripe chưa có khoá (TD-02) | Làm cùng Stripe |
| Nhóm review | Chưa có; PO cho commit và merge ngày 24/12 | TD-05 |

### 4. Thiếu sót

- Sau khi gửi / duyệt, dòng hoặc form được thay bằng trạng thái mới nên không còn thông báo "Đã gửi…"; người dùng thấy kết quả qua trạng thái.
- Tên mới sau khi sửa hồ sơ chỉ hiện ở thanh trên khi đăng nhập lại (phiên đăng nhập lưu tên cũ).
- Bảng điểm chưa có xuất Excel (TD-17).

### 5. Lỗi đã mắc và cách tránh

| Lỗi | Hậu quả | Cách tránh từ nay |
|---|---|---|
| Thay chuỗi trong `schema.prisma` theo khoảng trắng cũ trong khi `prisma format` đã căn cột | Script dừng giữa chừng; `migrate --create-only` sinh migration rỗng | Sửa schema bằng biểu thức chính quy; kiểm tra file migration trước khi áp dụng |
| E2E chờ thông báo của form đã bị thay bằng trạng thái | Test lỗi giả | Kiểm tra trạng thái trên trang (đã nêu ở Sprint 5 nhưng lặp lại) |
| `proxy.ts` dùng `auth()` của Auth.js, hàm này ghi lại cookie phiên trong mọi phản hồi. Bản production tự tải trước các liên kết `/admin/…`; phản hồi về sau lúc bấm "Đăng xuất" khôi phục phiên vừa xoá | Bấm "Đăng xuất" có lúc vẫn còn đăng nhập (nguy hiểm trên máy dùng chung). E2E trước đây chỉ chạy trên dev server (không tải trước) nên không thấy | `proxy.ts` chỉ đọc cookie (`getToken`), có test "không ghi lại cookie phiên"; chạy E2E trên bản production trước khi merge |
| E2E dựa vào dữ liệu demo của CSDL đang dùng | 5 kịch bản lỗi khi khuyến mãi mẫu hết hạn | `npm run test:e2e:prod` tạo CSDL mới mỗi lần |

### 6. Lưu ý cho Sprint 7 (bàn giao)

- Chạy lại toàn bộ kiểm tra trên máy sạch (`npm run db:reset`, `npm run check`, `npm run test:e2e`, `npm run build`).
- Hướng dẫn cài đặt và tài khoản demo cho buổi bảo vệ.

---

## Sprint 5 — Câu hỏi, đề thi, làm bài, quiz (07/12/2026)

Báo cáo viết ngày 07/12/2026. Làm trên nhánh `feature/sprint-5-exam-quiz` (tách từ `main` sau khi merge PR #2), **chưa commit** (chờ PO cho phép).

### 1. Kết quả so với mục tiêu

**Mục tiêu:** thi cuối kỳ (soạn câu hỏi, lên lịch và random đề, làm bài, chấm, công bố, điểm cuối kỳ) và quiz theo chương (trắc nghiệm 2 lần, nộp file, chấm, điểm quá trình); lương theo giờ dạy nếu PO trả lời Q-95.
**Kết quả (cập nhật tối 07/12):** 15 / 15 user story Must (81 / 81 SP) và 2 story Should US-46, US-47. Ban đầu US-45 (lương, 13 SP) chưa làm: Q-95 (bảng lịch học, cách chấm công, lương theo giờ chung hay riêng) chưa có câu trả lời, nên story chưa đạt Definition of Ready và không tự thêm bảng khi PO chưa duyệt. Trạng thái 👀: chưa commit, chưa có thành viên nhóm review.

| Hạng mục demo | Kết quả | Cách kiểm chứng |
|---|---|---|
| AT-06: giảng viên soạn câu hỏi, Admin lên lịch và random đề, học viên trả đủ làm bài và nộp, mới cọc bị chặn, giảng viên chấm tự luận, công bố, học viên thấy điểm và đáp án | Đạt (đề 4 câu thay vì 20 câu để kịch bản chạy nhanh) | `e2e/sprint5.spec.ts` (máy tính, điện thoại); `exams/service.test.ts` (16 test) |
| AT-07: quiz trắc nghiệm làm 2 lần lấy điểm lần sau cùng, quiz khoá khi có bài làm, quiz nộp file được chấm, điểm quá trình | Đạt | `e2e/sprint5.spec.ts`; `quizzes/service.test.ts` (8 test) |
| AT-08: Admin tính lương tháng cho 3 giảng viên rồi duyệt; giảng viên chỉ thấy bảng lương của mình | Đạt (bổ sung tối 07/12 sau khi PO trả lời Q-95) | `e2e/salary.spec.ts`; `salary/service.test.ts` (9 test), `shared/payroll.test.ts` (9 test) |
| PO / nhóm chạy thử | **Chưa có kết quả** | |

### 2. Đã hoàn thành

| User story / việc | Sản phẩm | Test |
|---|---|---|
| T-5.1 schema | Migration `sprint5_exam_quiz`: 10 bảng, cột lịch thi của `exam`, CHECK và chỉ mục duy nhất một phần "đúng 1 đáp án đúng" theo từ điển dữ liệu mục 2.5, 2.6 | Test tích hợp thử ghi 2 đáp án đúng bị CSDL chặn |
| US-26, US-27 | Ngân hàng câu hỏi theo môn của giảng viên (menu mới "Ngân hàng câu hỏi"): trắc nghiệm 2 – 6 phương án đúng 1 đáp án, tự luận; ẩn / hiện; câu đã có trong bài làm thì khoá (BR-23) | `exams/service.test.ts` |
| US-30, US-31 | Admin lên lịch thi ở trang chi tiết lớp: giờ mở / đóng trong thời gian học, thời lượng, số lần làm; random câu `ACTIVE` không trùng; random lại được tới giờ mở | `exams/service.test.ts`, `shared/scoring.test.ts` |
| US-33, US-34 | Trang thi của học viên (Chưa mở / Đang mở / Đã đóng / Đã làm / Đã có điểm); làm bài lưu từng câu, đồng hồ đếm ngược, tự nộp khi hết giờ (G-11); chỉ đơn trả đủ được thi (BR-10); không gửi đáp án khi đang làm (BR-24) | Test tích hợp, E2E |
| US-35 → US-38 | Tự chấm trắc nghiệm khi nộp; giảng viên chấm tự luận; công bố khi đề đã đóng và mọi bài đã chấm; ghi điểm cuối kỳ là lần cao nhất | Test tích hợp, E2E |
| US-45 → US-47 *(bổ sung tối 07/12, PO trả lời Q-95, ERD v1.3)* | Bảng `class_session`, sửa `salary`; Admin đặt lịch học theo tuần (sinh buổi), cho nghỉ buổi, sửa chấm công có lý do; giảng viên tự "Vào ca" / "Ra ca" (menu "Chấm công"); mức lương theo giờ có ngày hiệu lực; tính lương tháng = hệ số × phút dạy trong khung giờ ÷ 60 × lương theo giờ; duyệt, đánh dấu đã trả; giảng viên xem bảng lương của mình (menu "Bảng lương"); lương đã trả vào thống kê thu chi | `salary/service.test.ts`, `shared/payroll.test.ts`, E2E AT-08 |
| US-41 → US-44 | Quiz theo chương: trắc nghiệm (giới hạn phút, 2 lần) hoặc nộp file (hạn nộp, 1 lần); publish; khoá khi có bài làm; tự chấm, giảng viên chấm bài nộp; điểm quá trình (G-12) ghi vào `middle_exam_point` | `quizzes/service.test.ts`, E2E |

Kết quả ngày 07/12: `npm run check` pass (lint, typecheck, format, **469 / 469** test, 27 file); `npm run test:e2e` **46 / 46** (máy tính và điện thoại, gồm 4 lượt mới của AT-06, AT-07); `npm run build` thành công.

### 3. Chưa thực hiện

| Việc | Lý do | Xử lý |
|---|---|---|
| ~~US-45 tính lương theo giờ dạy, AT-08~~ | ~~Q-95 chưa trả lời~~ | ✅ Bổ sung tối 07/12 (xem cuối mục 2) |
| Nạp / xuất câu hỏi, điểm (TD-17) | Ưu tiên luồng thi và quiz | Thêm `RowHandler` cho `imports/` và sheet xuất khi còn thời gian |
| Xem trước đề kèm đáp án (US-32, Should) | Ngoài phần Must | Sprint 6 nếu còn thời gian |
| Nhóm review, PO cho commit | Chưa có | — |

### 4. Thiếu sót

- Bài thi / quiz quá giờ chỉ được tự nộp khi có người mở trang (G-11); trước đó bài vẫn ở trạng thái "Đang làm" trong danh sách.
- Đề trong E2E chỉ 4 câu (AT-06 nêu 30 câu hỏi, đề 20 câu); số câu không ảnh hưởng logic, test tích hợp đã random trên ngân hàng lớn hơn.
- Ngân hàng câu hỏi chưa có tìm kiếm, phân trang.
- Câu hỏi thử "Kiểu dữ liệu nào lưu số nguyên trong Python?" mình tạo khi chạy thử nằm trong CSDL demo của môn Python (có thể ẩn hoặc giữ làm mẫu).

### 5. Lỗi đã mắc và cách tránh

| Lỗi | Hậu quả | Cách tránh từ nay |
|---|---|---|
| Thêm CHECK `exam_max_attempts_check` đã có từ migration Sprint 1 | Migration lỗi, phải sửa lại | Trước khi thêm ràng buộc, tìm tên trong `prisma/migrations/` |
| Kịch bản E2E chờ thông báo thành công mà `ActionForm` chỉ hiện lỗi | Test treo tới hết thời gian chờ | Chờ theo trạng thái trên trang (nút biến mất, nhãn đổi) |
| Hàm thuần export từ `service.ts` (tính điểm, khoá đề) | Test phân quyền đòi đăng ký như hàm cần quyền | Hàm thuần đặt ở `src/server/shared/scoring.ts` |

### 6. Lưu ý cho Sprint 7 (bàn giao)

- PO cho commit Sprint 5, mở PR từ `feature/sprint-5-exam-quiz`; quyết định TD-18 (múi giờ CSDL) và Q-95 (lương).
- Seed thêm câu hỏi mẫu và một đề đã lên lịch cho buổi demo (TD-15).
- Chạy lại toàn bộ `npm run check`, `npm run test:e2e`, `npm run build` trên máy sạch trước khi nộp.

---

## Sprint 4 — Voucher, thống kê, nhập xuất Excel / PDF (06 – 07/12/2026)

Báo cáo viết ngày 07/12/2026. Làm trên nhánh `docs/qa-requirements-demo`, **chưa commit** (chờ PO cho phép). Nhật ký từng ngày ở mục "Nhật ký trong sprint".

### 1. Kết quả so với mục tiêu

**Mục tiêu:** Admin tặng voucher, học viên dùng voucher không cộng dồn; Admin ghi khoản chi, xem thống kê thu chi và theo môn, xuất Excel / PDF, nạp Excel có lịch sử. Chỉ làm phần Must (quyết định 05/12); Q-96 → Q-98 quá hạn nên làm theo giả định G-8 → G-10.
**Kết quả:** 11 / 11 user story, 50 / 50 SP code xong, **không phải cắt** mục nào trong danh sách "Rủi ro lịch". Trạng thái 👀: chưa commit, chưa có thành viên nhóm review.

| Hạng mục demo | Kết quả | Cách kiểm chứng |
|---|---|---|
| AT-09: Admin tạo voucher hoá đơn, tặng học viên; giỏ hiện hai tổng; dùng voucher thì bỏ khuyến mãi; voucher chuyển "Đã dùng" | Đạt | `e2e/sprint4.spec.ts` (máy tính, điện thoại); `vouchers/service.test.ts` (48 test), `shared/pricing.test.ts` |
| AT-10: nhập 2 khoản chi, thống kê quý khớp số, thống kê theo môn có nhãn "Cân nhắc ngừng", xuất Excel và PDF đúng bộ lọc | Đạt | `e2e/sprint4.spec.ts`; `expenses/service.test.ts` (thu chi khớp giao dịch, ranh giới tháng theo giờ VN), `shared/statistics.test.ts`; PDF đã mở ra xem: tiếng Việt đúng dấu |
| AT-11: nạp lớp có 1 dòng sai → không ghi gì, báo đúng dòng; sửa rồi nạp lại → thêm 2, sửa 1; lịch sử có cả hai lần với giá trị trước / sau | Đạt | `e2e/sprint4.spec.ts`; `imports/service.test.ts` (12 test), `lib/excel.test.ts` |
| PO / nhóm chạy thử | **Chưa có kết quả** | |

### 2. Đã hoàn thành

| User story / việc | Sản phẩm | Test |
|---|---|---|
| Schema (T-4.1) | 5 bảng `voucher`, `voucher_course`, `student_voucher`, `expense`, `import_log`; migration `sprint4_voucher_expense_import` có CHECK theo từ điển dữ liệu | Ràng buộc kiểm tra trong test tích hợp |
| US-54, US-55 | Tạo voucher môn / hoá đơn (mã tự sinh), tặng nhiều học viên một lần, huỷ mẫu chưa ai dùng; ví voucher ba nhóm | `vouchers/service.test.ts` |
| US-56, US-58 | Chọn voucher ở giỏ, hai tổng để so sánh, chia voucher hoá đơn theo tỉ lệ (G-7, G-8); giữ voucher khi tạo đơn; trả voucher khi huỷ đơn / huỷ lớp | `vouchers/service.test.ts`, `shared/pricing.test.ts`, E2E AT-09 |
| US-59 | Ghi, sửa (khi nạp), huỷ khoản chi; lọc theo ngày, trạng thái | `expenses/service.test.ts` |
| US-60, US-61 | Thống kê thu chi theo tháng / quý / năm có % so kỳ trước (G-9); theo môn: học viên, doanh thu thuần, lớp mở / huỷ / sắp mở, tỉ lệ lấp đầy, ngưỡng "Cân nhắc ngừng", nút chuyển môn sang Ngừng; biểu đồ SVG, nút Biểu đồ / Bảng / Cả hai | `shared/statistics.test.ts`, `expenses/service.test.ts`, E2E AT-10 |
| US-62 | Xuất Excel 8 loại (tài khoản, môn học, lớp, khuyến mãi, voucher, khoản chi, giao dịch, thống kê) đúng bộ lọc đang chọn | E2E AT-10; đã tải thử cả 8 loại |
| US-65 | PDF thống kê do server tạo (pdfkit + Roboto): đầu trang, bộ lọc, KPI, biểu đồ, bảng, ô ký, số trang; danh sách dùng nút "In / Lưu PDF" của trình duyệt | E2E AT-10 |
| US-63, US-64 | Nạp khoản chi, lớp, tài khoản GV / HV, danh sách tặng voucher: file mẫu, xem trước, lỗi theo dòng, cả file hoặc không gì (SAVEPOINT từng dòng trong một transaction), gọi lại đúng service của giao diện; lịch sử nạp lọc theo loại / ngày, chi tiết trước / sau | `imports/service.test.ts`, `lib/excel.test.ts`, E2E AT-11 |

Kết quả ngày 07/12: `npm run check` pass (lint, typecheck, format, **400 / 400** test, 24 file); `npm run test:e2e` **42 / 42** (máy tính và điện thoại, gồm 6 lượt mới của AT-09 → AT-11).

### 3. Chưa thực hiện

| Việc | Lý do | Xử lý |
|---|---|---|
| Nạp / xuất câu hỏi, điểm, bảng lương, tham số lương; nạp môn + chương + bài | Các bảng tạo ở Sprint 5 | TD-17 |
| Sửa tận gốc lệch múi giờ giữa adapter Prisma và CSDL | Phải chuyển đổi dữ liệu cũ, cần PO chọn | TD-18 |
| Kiểm tra bản in "In / Lưu PDF" trên dev server của PO | Dev server trên ổ ngoài không nhận file sửa (TD-19) | Đã kiểm tra CSS in được sinh; PO khởi động lại `npm run dev` rồi thử |
| Nhóm review, PO cho commit | Chưa có | — |

### 4. Thiếu sót

- Mốc giờ do CSDL tự điền (`DEFAULT now()`) ở các bảng cũ vẫn hiện lệch 7 tiếng trên máy PO (TD-18); bảng của Sprint 4 đã ghi giờ từ server.
- Xem trước khi nạp Excel chạy thật rồi huỷ nên mất thời gian như khi áp dụng; file 5.000 dòng tài khoản (băm mật khẩu) có thể mất vài phút.
- Biểu đồ trong PDF là bản vẽ lại bằng pdfkit, không phải ảnh chụp biểu đồ trên trang (cùng bảng màu).
- Tài khoản tạo bằng file nạp phải ghi mật khẩu ban đầu trong file Excel; nhắc người dùng xoá file sau khi nạp.

### 5. Lỗi đã mắc và cách tránh

| Lỗi | Hậu quả | Cách tránh từ nay |
|---|---|---|
| Lỗi trong sản phẩm, do Tester tìm ra: huỷ mẫu voucher và tạo đơn dùng voucher chạy chồng | Voucher "đã huỷ" nhưng vẫn có người đã dùng | Tạo đơn khoá chia sẻ (`FOR SHARE`) dòng voucher rồi đọc lại; có test tái hiện tất định |
| Lỗi trong sản phẩm, do Tester tìm ra: lớp thuộc voucher môn có phần chia 0 ₫ bị cộng khuyến mãi lúc thanh toán | Giá đổi sau khi tạo đơn | Lớp trong phạm vi voucher luôn ghi nguồn giảm `VOUCHER` |
| Lỗi trong sản phẩm, do test tìm ra: CSDL đặt múi giờ VN còn adapter Prisma gửi giờ UTC không kèm múi giờ | Thu chi theo tháng sai ở ranh giới nửa đêm | Hàm giờ trong SQL đổi theo `current_setting('TimeZone')`; test có ca 00:30 ngày đầu tháng (TD-18) |
| `npm install` thêm thư viện làm mất 32 mục gói native trong `package-lock.json` (lỗi npm #4828) | Vitest không chạy, `npm ci` ở CI sẽ hỏng | Sau mỗi lần cài thư viện, so `git diff --stat package-lock.json` và chạy `npm ci --dry-run` |
| Server Action chỉ nhận 1 MB | Nạp file 5 MB sẽ lỗi | Tải file qua Route Handler (quyết định kiến trúc 21) |
| E2E: chờ thông báo "Đã ghi" khớp luôn thông báo của lần trước; dữ liệu E2E (lớp giá thấp) làm lệch kịch bản khác chạy song song | Test chập chờn | Chờ theo dữ liệu duy nhất của lần chạy (mã ngẫu nhiên); dữ liệu E2E không được đổi giá "Từ …" của môn mẫu |

### 6. Lưu ý cho Sprint 5

- Sprint 5 (81 SP): câu hỏi, đề thi, làm bài, quiz, lương. Lương (US-45) vẫn chờ PO duyệt bảng lịch học / chấm công (Q-95).
- Khi có bảng lương: cột "Lương đã trả" của thống kê (đang bằng 0) lấy từ bảng lương đã duyệt; thêm nạp / xuất câu hỏi, điểm, lương (TD-17) theo khung `imports/` (thêm một `RowHandler`).
- Hàm service mới cần ghi trong transaction của người gọi thì nhận tham số `ctx` tuỳ chọn (`withTransaction`), như các hàm đã dùng khi nạp Excel.
- PO chọn cách xử lý TD-18 trước buổi demo.

---

## Sprint 3 — Đăng ký, thanh toán, học tập + khuyến mãi (05 – 06/12/2026)

Báo cáo viết ngày 06/12/2026. Làm trên nhánh `docs/qa-requirements-demo`, **chưa commit** (chờ PO cho phép). Nhật ký từng ngày ở mục "Nhật ký trong sprint".

### 1. Kết quả so với mục tiêu

**Mục tiêu:** học viên đăng ký nhiều lớp trong một đơn, chọn trả đủ hoặc đặt cọc, thanh toán, vào lớp học bài; lớp mở hoặc huỷ đúng quy tắc sĩ số; môn đang khuyến mãi hiện giá giảm và đơn trả đủ được giảm. Thêm theo yêu cầu PO trong sprint: giao diện theo bản demo HTML (Q-87).
**Kết quả:** 9 / 9 user story, 47 / 47 SP code xong. US-18 mới có thanh toán giả lập, chưa có Stripe (chưa có khoá test, TD-02). Trạng thái 👀: chưa commit, chưa có thành viên nhóm review.

| Hạng mục demo | Kết quả | Cách kiểm chứng |
|---|---|---|
| Học viên chọn 2 lớp, trả đủ với giá khuyến mãi, vào lớp học bài, tiến độ tăng | Đạt | `e2e/enrollment-flow.spec.ts` (máy tính, điện thoại); `enrollments/service.test.ts`, `learning/service.test.ts` |
| Đặt cọc thì giá gốc, thấy thông báo nợ, bị chặn đơn mới, trả phần còn lại thì hết nợ | Đạt | Cùng file E2E; test BR-22, BR-27 |
| Lớp không đủ sĩ số bị huỷ và hoàn đúng số đã trả | Đạt (test tích hợp) | `enrollments/settlement.test.ts` (cọc, trả đủ sau giảm, chạy lại không hoàn hai lần, chạy đồng thời) — chưa có kịch bản trình duyệt vì cần đổi ngày |
| Khách thấy giá gạch ngang, −x%, đếm ngược; Admin tạo / công bố / kết thúc sớm / huỷ / xoá khuyến mãi, chặn trùng thời gian | Đạt | `e2e/promotion-admin.spec.ts`, `promotions/service.test.ts` |
| Giao diện giống bản demo HTML | Đạt phần chung và các trang chính | Xem trên trình duyệt (máy tính, khung 375 px); Playwright cũ vẫn pass |
| PO / nhóm chạy thử | **Chưa có kết quả** | |

### 2. Đã hoàn thành

| User story / việc | Sản phẩm | Test |
|---|---|---|
| ERD v1.2 (Q-91) | `So_do_CSDL.drawio` 35 bảng, từ điển dữ liệu v1.2; migration `sprint3_enrollment_payment_promotion` (7 bảng, CHECK, chỉ mục duy nhất một phần BR-21) | Ràng buộc kiểm tra trong test tích hợp |
| US-17, US-18, US-19 | Giỏ đăng ký (cookie chỉ chứa mã lớp), chọn trả đủ / đặt cọc, tạo đơn, thanh toán giả lập, kích hoạt đơn, mở quyền vào lớp; thông báo nợ theo lớp (Q-90); khoá dòng lớp khi lấy chỗ cuối | `enrollments/service.test.ts` (36 test), E2E |
| US-16 | `settleClasses`: chốt sĩ số tại ngày khai giảng, huỷ lớp + hoàn tiền, kết thúc lớp; chạy khi có người mở trang | `enrollments/settlement.test.ts` (15 test) |
| US-23, US-24 | "Môn học của tôi", mục lục lớp, bài học hai cột, nút Hoàn thành, tiến độ %; học viên tải file bài học (TD-10) | `learning/service.test.ts` (14 test), E2E |
| US-51 → US-53 | Phân hệ `promotions`: quản lý chương trình (Q-92 xoá khi chưa có đơn dùng), giá kiểu Udemy, áp và tính lại giá lúc thanh toán (BR-29) | `promotions/service.test.ts` (22 test), `shared/pricing.test.ts` (19 test), E2E |
| TD-09 | Sĩ số thật, danh sách học viên cho giảng viên | `classes/students.test.ts` |
| Giao diện demo (Q-87) | Token màu, nút, ô nhập, nhãn, bảng, thông báo; khung trang gradient + breadcrumb + sidebar + ngăn kéo điện thoại; header / footer công khai; trang chủ, thẻ môn, đăng nhập, đăng ký, danh mục, chi tiết môn, bài học hai cột | Playwright 34 / 34 |

Kết quả ngày 06/12: `npm run check` pass (lint, typecheck, format, **247 / 247** test, 18 file); `npm run test:e2e` **34 / 34**; `npm run build` thành công.

### 3. Chưa thực hiện

| Việc | Lý do | Xử lý |
|---|---|---|
| Thanh toán Stripe Checkout + webhook | Chưa có khoá Stripe test | TD-02; nút giả lập dùng thay (Q-89) |
| Kịch bản trình duyệt cho huỷ lớp và hoàn tiền | Cần đổi ngày hệ thống; đã có test tích hợp | Giữ ở Vitest |
| Trang Admin, giảng viên, đơn / giỏ chỉ đổi qua component chung, chưa đối chiếu từng màn với demo | Ưu tiên các trang chính | Sprint 4 – 7 khi chạm tới |
| Nhóm review, PO cho commit | Chưa có | — |

### 4. Thiếu sót

- `settleClasses` chạy khi có người mở trang (quyết định kiến trúc 18): ngày khai giảng không ai mở trang thì lớp chưa được chốt; đơn và thanh toán đã chặn lớp tới ngày khai giảng để bù.
- Giỏ đăng ký lưu trong cookie nên mất khi đổi trình duyệt.
- Dữ liệu demo không còn hợp lệ (TD-15).
- Thẻ môn ở danh mục: dòng đếm ngược xuống hàng khi thẻ hẹp.

### 5. Lỗi đã mắc và cách tránh

| Lỗi | Hậu quả | Cách tránh từ nay |
|---|---|---|
| Lỗi trong sản phẩm, do Tester tìm ra: `settleClasses` chạy đồng thời → lỗi 500 (trùng mã hoàn tiền) | Người mở trang thứ hai vào ngày khai giảng gặp lỗi | "Giành" bản ghi bằng UPDATE có điều kiện trạng thái trước khi ghi; có test chạy đồng thời |
| Lỗi trong sản phẩm, do Tester tìm ra: `Promise.all` trên cùng transaction | Cảnh báo của `pg`, sẽ hỏng khi nâng cấp | Trong transaction luôn truy vấn lần lượt |
| Lỗi trong sản phẩm, do Tester tìm ra: đăng ký được lớp đã tới ngày khai giảng mà chưa chốt | Học viên trả tiền cho lớp sắp bị chốt | Kiểm tra `start_date > hôm nay` khi tạo đơn và khi thanh toán |
| Lỗi trong sản phẩm, do E2E tìm ra: form thanh toán bị gỡ khi đơn hết nợ nên mất thông báo thành công; sau khi đặt cọc nút trả phần còn lại bị ẩn | Người dùng không thấy xác nhận đã trả | Form kết quả của Server Action phải nằm cố định trên trang |
| Ngày "Cập nhật" dùng `formatDate(new Date())` (định dạng cột DATE, theo UTC) | Lệch một ngày sau 17:00 giờ Việt Nam | Ngày hiện tại luôn lấy qua `todayDate()` |
| Prisma 7 không tự sinh client sau `migrate dev` | Typecheck báo thiếu kiểu | Sau mỗi migration chạy `npx prisma generate` |
| Chạy test song song với Docker khi ổ hệ thống gần đầy | Docker hỏng, mất nửa ngày kiểm chứng; test bị ngắt để lại dữ liệu rác | Kiểm tra `df -h /` trước khi chạy bộ test dài; sau khi bị ngắt chạy `scripts/e2e-cleanup.ts` |
| Agent Tester để lại vòng lặp `docker ps` chạy nền | Tiến trình thừa | Khi giao việc cho agent, yêu cầu không để lại tiến trình nền |

### 6. Lưu ý cho Sprint 4

- Chỉ làm Must của yêu cầu mới (quyết định 05/12): US-54 → US-56, US-58, US-59 → US-65. Q-96, Q-97, Q-98 làm theo đề xuất của BA (giả định).
- Voucher dùng chung bảng giá: thêm nguồn giảm `VOUCHER` vào `priceLine` / `orderTotals`, không cộng dồn với khuyến mãi (BR-28).
- Bảng tạo ở Sprint 4: `voucher`, `voucher_course`, `student_voucher`, `expense`, `import_log` (từ điển dữ liệu mục 2.7, 2.8).
- Thống kê thu dựa trên bảng `payment` (đã có REFUND); lương chưa có (Sprint 5), nên cột chi lương tạm bằng 0.
- Còn khoảng 169 SP cho 06 – 07/12: báo PO danh sách cắt nếu không kịp.

---

## Sprint 2 — Kiến trúc 3 lớp (02/12/2026)

Báo cáo viết ngày 02/12/2026, ngay sau khi code xong. Làm trên nhánh `docs/qa-requirements-demo` cùng phần tài liệu, **chưa commit** (chờ PO cho phép). Trước sprint này: PO đưa yêu cầu mới R-1 → R-5 (30/11) và trả lời Q-39 → Q-90; BA cập nhật `QA.md` v0.3 (hỏi tiếp Q-91 → Q-98), `requirement.md` v1.3 và xếp lại `PLAN.md` (TD-12).

### 1. Kết quả so với mục tiêu

**Mục tiêu:** mã nguồn theo đúng kiến trúc 3 lớp mà PO chọn (Q-78 → Q-80, NFR-13) trước khi viết thêm tính năng; có Tester kiểm tra độc lập; làm quy tắc BR-35 (Q-84).
**Kết quả:** xong 7 / 7 việc T-2.x, 13 / 13 SP kỹ thuật (TS-01). Trạng thái 👀: chưa commit, chưa có thành viên nhóm review.

| Hạng mục demo | Kết quả | Cách kiểm chứng |
|---|---|---|
| `npm run check` pass | Đạt | Lint 0 lỗi, typecheck, format, Vitest 12 file / **119 test** pass (63 trước khi Tester thêm test) |
| Import sai tầng thì lint báo lỗi | Đạt | Thử 23 dòng import bằng `eslint --stdin`: 17 cách vi phạm đều bị báo (kể cả import tương đối, `import()` động, file mới chưa thuộc nhóm), 6 cách hợp lệ không bị báo; Tester thêm `src/server/architecture.test.ts` làm lưới thứ hai |
| Test Vitest và Playwright của Sprint 1 vẫn pass | Đạt | 24 / 24 kịch bản Playwright (máy tính, điện thoại) chạy lại sau lần sửa cuối; `npm run build` thành công |
| Mở lớp khai giảng sau 3 ngày bị từ chối | Đạt | `classes/service.test.ts`, `classes/start-date.test.ts` (ca biên 6 / 7 ngày, giờ Việt Nam so với UTC, dời ngày của lớp đã mở) |
| PO / nhóm chạy thử | **Chưa có kết quả** | |

### 2. Đã hoàn thành

| Việc | Sản phẩm | Test |
|---|---|---|
| T-2.1 Lớp truy cập dữ liệu | `repository.ts` cho `accounts`, `courses`, `classes`, `system`; `src/server/data/` (`conn`, `runInTransaction`, `DbContext`, `DuplicateKeyError`, kiểm tra enum lúc biên dịch); `files/storage.ts` chỉ còn đọc ghi đĩa | Toàn bộ test tích hợp cũ chạy lại |
| T-2.2 DTO | `dto.ts` mỗi phân hệ; `shared/enums.ts`, `shared/paging.ts`; làm phẳng `teacher.user.name` → `teacherName`, `_count` → `…Count`, `Decimal` → `number` | `src/server/dto.test.ts` (Tester) |
| T-2.3 Tái cấu trúc mã Sprint 1 | `service.ts`, `queries.ts` chỉ gọi repository; `auth/authenticate.ts` → `auth/service.ts` (thêm `loadActiveActor`); `lib/health.ts` → `server/system/`; `classes/counts.ts` → `classes/repository.ts`; tải file bài học đi qua `downloadLessonAttachment` (service) thay vì route gọi thẳng `storage`; `files/rules.ts` tách quy tắc file thuần | `src/server/authorization.test.ts` (Tester: 28 hàm chặn khách và sai vai trò) |
| T-2.4 Luật ESLint | `eslint.config.mjs`: mỗi lớp một luật `no-restricted-imports`, mặc định nghiêm nhất cho `src/server/**`, chặn `import()` động và `require()` | Thử bằng `eslint --stdin`; `architecture.test.ts` |
| T-2.5 BR-35 (Q-84) | Mở lớp: khai giảng ≥ hôm nay + 7 ngày; sửa ngày khai giảng: ≥ ngày mở lớp + 7 ngày; form có dòng gợi ý | `classes/service.test.ts`, `classes/start-date.test.ts` |
| T-2.6 Tài liệu | `architecture.md` v1.1: sơ đồ gói, bảng trách nhiệm từng lớp, sơ đồ tuần tự "Admin mở lớp", bảng đối chiếu 3 lớp ↔ MVC (Q-93), quyết định 14 → 16; `CLAUDE.md` và agent `coder` có quy tắc phân tầng | — |
| T-2.7 Kiểm tra độc lập | Agent Tester rà toàn bộ mã: không có vi phạm phân tầng; tìm được 1 lỗi, 3 lỗ hổng luật ESLint, 1 rủi ro tranh chấp ghi — đã sửa (mục 5) | 56 test mới |

### 3. Chưa thực hiện

| Việc | Lý do | Xử lý |
|---|---|---|
| Các góp ý nhỏ của Tester (quy tắc lặp ở trang, quy tắc nhỏ trong repository, `...rest`, đăng nhập gọi `authenticate` hai lần) | Không sai chức năng; ưu tiên sửa lỗi thật trước | TD-13, Sprint 3 |
| Nhóm review, PO cho commit | Chưa có | — |

### 4. Thiếu sót

- Ô ngày khai giảng chưa có thuộc tính `min` theo BR-35; server vẫn chặn và báo rõ ngày sớm nhất.
- Trang chủ công khai vẫn hiện phiên bản PostgreSQL (có từ Sprint 0); nên ẩn trước khi demo.
- Hàm repository trả về DTO nhưng hai hàm `find…ForAdmin` vẫn trải toàn bộ cột Prisma (TD-13): kiểu dữ liệu đúng, nhưng cột thêm sau này sẽ có mặt khi chạy.

### 5. Lỗi đã mắc và cách tránh

| Lỗi | Hậu quả | Cách tránh từ nay |
|---|---|---|
| Lỗi trong sản phẩm, do Tester tìm ra: `updateClass` dùng `Number(classId)` không kiểm tra, mã `"abc"` làm lọt lỗi Prisma ra ngoài | Người dùng thấy câu lỗi chung thay vì "dữ liệu không hợp lệ" | Mọi mã nhận từ form / đường dẫn đi qua lược đồ Zod (`classIdSchema`, `idSchema`) |
| `deleteSection` đếm bài học ngoài transaction trong khi khoá ngoại là CASCADE | Bài thêm vào giữa chừng có thể bị xoá theo chương | Kiểm tra điều kiện và ghi trong cùng `runInTransaction` |
| Luật ESLint lần đầu chỉ viết theo alias `@/…` | Import tương đối, `import()` động, file mới chưa xếp nhóm lọt qua | Pattern có cả dạng `**/…`; cấu hình mặc định nghiêm cho `src/server/**`; test quét import độc lập |
| Nối `git reset src/lib/health.ts` (thiếu `--`) bằng `&&` trước lệnh tạo file | Lệnh hỏng làm bỏ qua việc tạo `files/rules.ts`, phải tạo lại | Đường dẫn file trong lệnh git luôn đứng sau `--`; không nối lệnh phụ bằng `&&` trước lệnh chính |

### 6. Lưu ý cho Sprint 3

- Phân hệ mới (`enrollments`, `learning`, `promotions`) tạo đủ `actions` / `service` / `queries` / `schemas` / `dto` / `repository`; thao tác ghi nhiều bảng dùng `runInTransaction` và truyền `ctx`.
- Khuyến mãi (US-51 → US-53) và các cột giảm giá **chờ PO duyệt Q-91** (đổi ERD); làm trước phần đăng ký và thanh toán theo giá gốc.
- Sửa `classes/repository.countActiveStudents` để đếm từ `study` (TD-09); mở quyền tải file bài học cho học viên (TD-10); làm TD-13 khi chạm tới các file đó.
- Khoá Stripe test vẫn chưa có (TD-02): làm nút thanh toán giả lập trước, chỉ hiện khi chưa có khoá (Q-89).

---

## Sprint 1 — Tài khoản, môn học & lớp học (23/11 – 25/11/2026)

Báo cáo viết ngày 23/11/2026, ngay sau khi code xong. Nhánh `feature/sprint-1`, **chưa commit** (chờ PO cho phép, TD-08).

### 1. Kết quả so với mục tiêu

**Mục tiêu:** ba vai trò đăng nhập được; Admin xây xong môn học, mở lớp và phân công giảng viên; khách xem được.
**Kết quả:** code xong 12 / 12 user story, 43 / 43 SP, 11 / 11 việc T-1.x. Trạng thái 👀: chưa được thành viên nhóm review, chưa merge vào `main` nên chưa đạt đủ Definition of Done.

**Demo cuối sprint:**

| Hạng mục | Kết quả | Cách kiểm chứng |
|---|---|---|
| Đăng nhập 3 vai trò, mỗi vai trò thấy menu riêng | Đạt | `e2e/auth.spec.ts` (3 kịch bản × máy tính, điện thoại); Claude Code thử tay bằng tài khoản Admin |
| Admin tạo môn học có chương và bài học | Đạt | `e2e/admin-flow.spec.ts`: tạo môn, chương, bài có video + văn bản + file PDF; file `.exe` bị từ chối |
| Admin mở lớp và giao cho giảng viên | Đạt | Cùng kịch bản: mở lớp, đề thi cuối kỳ tự tạo ở trạng thái "Chưa mở" |
| Khách thấy lớp đang nhận đăng ký | Đạt | Cùng kịch bản: khách tìm môn, xem chi tiết, thấy lớp, giảng viên, học phí, cọc, số chỗ; không thấy nội dung bài học |
| PO / nhóm chạy thử | **Chưa có kết quả** | Chưa ai trong nhóm chạy |

### 2. Đã hoàn thành

| User story / việc | Sản phẩm | Test |
|---|---|---|
| T-1.1 Schema + migration | 9 bảng `user`, `admin`, `teacher`, `student`, `course`, `section`, `lesson`, `classes`, `exam` (cột cơ bản); 9 ràng buộc CHECK viết tay trong migration | Test tích hợp chạy trên CSDL thật |
| T-1.2 Dữ liệu mẫu | `prisma/seed.ts`: 1 Admin, 3 giảng viên, 10 học viên, 4 môn (3 đang mở, 1 nháp), 11 chương, 4 lớp kèm đề thi; chạy lại không bị trùng; `npm run up` tự nạp | Chạy hai lần liên tiếp |
| US-01, US-02 Đăng ký, đăng nhập / đăng xuất | `/register`, `/login`, Auth.js v5; lỗi đăng nhập là câu chung; tài khoản khoá bị chặn; đăng nhập xong về trang theo vai trò hoặc trang đang muốn vào | `accounts/service.test.ts`, `accounts/schemas.test.ts`, `e2e/auth.spec.ts` |
| US-03 Phân quyền | `src/proxy.ts`, trang 403 (mã 403), `requireActor` ở mọi trang và server action, `assertRole` ở mọi service | `auth/roles.test.ts`, phần ForbiddenError trong các test service, `e2e/auth.spec.ts` |
| US-05 Quản lý tài khoản | `/admin/users`: lọc vai trò, tìm kiếm, tạo giảng viên / Admin, sửa hệ số lương, khoá / mở khoá (có hộp xác nhận) | `accounts/service.test.ts`, `e2e/admin-flow.spec.ts` |
| US-07 → US-09 Môn học, chương, bài học | `/admin/courses`, `/admin/courses/[id]`, sửa bài học; đổi thứ tự bằng nút ↑ ↓ (dùng được trên điện thoại) | `courses/service.test.ts` |
| T-1.7 File đính kèm (NFR-05) | `src/server/files/storage.ts`; tối đa 10 MB; pdf, docx, pptx, zip, png, jpg; tải qua `/api/lessons/[id]/attachment` có kiểm tra quyền | `files/storage.test.ts`, `courses/service.test.ts` |
| US-10, US-11 Danh mục và chi tiết | `/courses` (tìm, 9 môn / trang), `/courses/[id]` (không trả nội dung bài học về trình duyệt) | `courses/service.test.ts`, `e2e/admin-flow.spec.ts` |
| US-12, US-29 Mở lớp, đề cuối kỳ | `/admin/classes`, `/admin/classes/new`, `/admin/classes/[id]`: mở lớp và tạo đề `DISABLED` trong một transaction; sửa lớp khi còn nhận đăng ký; đổi giảng viên | `classes/service.test.ts`, `classes/schemas.test.ts` |
| US-13 Giảng viên xem lớp | `/teacher`, `/teacher/classes/[id]`; lớp của giảng viên khác trả 404 | `classes/service.test.ts`, `e2e/admin-flow.spec.ts` |
| T-1.11 Test | 61 test Vitest (8 file, gồm test tích hợp với CSDL); 12 kịch bản Playwright × 2 cấu hình = 24 lượt | — |

Kết quả kiểm tra ngày 23/11 (chưa commit): `npm run check` pass (lint 0 cảnh báo, typecheck, format, 61 / 61 test); `npm run build` thành công; `npm run test:e2e` 24 / 24 pass. CI đã thêm PostgreSQL và bước `prisma migrate deploy` nhưng **chưa chạy trên GitHub** vì chưa push.

### 3. Chưa thực hiện

| Việc | Lý do | Xử lý |
|---|---|---|
| Danh sách học viên trong lớp của giảng viên (US-13), số chỗ còn lại thật (US-11) | Chưa có bảng `study`, `enrollment` | TD-09, Sprint 2 |
| Học viên tải file bài học | Chưa có quyền vào lớp | TD-10, Sprint 2 |
| Nút "Đăng ký lớp" trên trang chi tiết môn học | Thuộc US-17 | Sprint 2; hiện hiện câu "đang được hoàn thiện" cho người đã đăng nhập |
| Nhóm review, merge, PO nghiệm thu | Chưa commit | TD-08 |

### 4. Thiếu sót

- **Thứ tự chương / bài học đổi bằng nút ↑ ↓**, chưa kéo thả như wireframe 7.3 (wireframe cho phép nút ↑ ↓ trên điện thoại; trên máy tính cũng đang dùng nút).
- **Danh mục môn học chưa có ảnh bìa**, mô tả ngắn cắt 3 dòng.
- **Ngày khai giảng được kiểm tra không ở quá khứ**, nhưng chưa có quy định khoảng cách tối thiểu tới ngày khai giảng — chưa hỏi PO.
- **Mở lớp cho môn đang ở trạng thái Nháp được phép** (chỉ chặn môn Ngừng). Requirement không nói rõ, Claude Code tự quyết định; lớp của môn nháp không hiện ở trang công khai.
- **Xoá chương / bài học là xoá hẳn** (FR-2.2, FR-2.3 cho phép xoá). Từ Sprint 2, khi có `lesson_progress`, phải chặn xoá bài đã có người học (BR-19).
- **Chưa thử trên điện thoại thật**, mới chạy cấu hình Pixel 7 của Playwright và xem giao diện ở khung hẹp trong trình duyệt của Claude Code.
- **Auth.js đang là bản beta** (5.0.0-beta.32) — bản duy nhất hỗ trợ Next.js 16.

### 5. Lỗi đã mắc và cách tránh

| Lỗi | Hậu quả | Cách tránh từ nay |
|---|---|---|
| Lỗi trong sản phẩm, do test bắt được: ô tiền nhận "1500.5" rồi bỏ dấu chấm thành 15.005 ₫ | Có thể lưu sai học phí | Chỉ nhận dấu chấm ở vị trí phân cách hàng nghìn; có test cho trường hợp này |
| Lỗi trong sản phẩm, do test bắt được: ngày giờ hiển thị "08:30 23/11/2026" (định dạng `vi-VN` để giờ trước ngày) | Sai NFR-11 | Ghép ngày giờ bằng `formatToParts`; có test |
| Cài thêm thư viện làm mất mục thư viện gốc của rolldown trong `package-lock.json` (lỗi đã gặp ở S0) | Vitest không chạy; CI cũng sẽ hỏng | Sau mỗi lần thêm thư viện chạy ngay `npm run test`; khi lỗi thì xoá `node_modules` + `package-lock.json` rồi cài lại |
| Xoá `node_modules` khi ổ hệ thống của máy PO chỉ còn khoảng 1 GB: lần cài lại hỏng giữa chừng vì bộ nhớ đệm npm (`~/.npm`, 2,6 GB) nằm trên ổ đó | Project tạm thời không có thư viện | Kiểm tra dung lượng trống (`df -h /`) trước khi cài lại; cài với `--cache /Volumes/MySSD/.npm-cache` |
| Tạo thư mục có `[id]` bằng `mkdir` không đặt trong ngoặc kép trên zsh | Lệnh lỗi, phải tạo lại | Luôn đặt đường dẫn route động trong ngoặc kép |
| Kịch bản E2E dùng `getByRole("alert")` trùng với vùng thông báo chuyển trang của Next; bấm lại `<summary>` làm đóng khối đang mở; chuyển trang khi đăng nhập chưa xong | 9 kịch bản thất bại ở lần chạy đầu | Dùng `formAlert()`, `openDetails()`, `logout()` trong `e2e/helpers.ts`; luôn chờ URL sau khi đăng nhập |
| Chạy Playwright khi PO đang mở `npm run dev` | Next 16 không cho chạy hai dev server trong một thư mục | Hỏi hoặc chờ PO tắt dev server trước khi chạy `npm run test:e2e`; đã ghi vào README |

### 6. Lưu ý cho Sprint 2

- **Trước khi làm Sprint 2:** PO cho commit Sprint 1, nhóm review (TD-08); PO điền khoá Stripe test (TD-02).
- Sửa `src/server/classes/counts.ts` để đếm học viên đã cọc / trả đủ từ bảng `study`; bổ sung danh sách học viên trong `teacherGetClass` (TD-09); cho học viên có quyền vào lớp tải file bài học (TD-10).
- Chặn xoá bài học đã có `lesson_progress` (BR-19).
- Mẫu viết service đã thống nhất: service nhận `actor`, gọi `assertRole`, kiểm tra bằng Zod, ghi nhiều bảng trong `db.$transaction`; action chỉ gọi `requireActor` rồi gọi service. Test tích hợp dùng `TestData` trong `src/test/factories.ts`.
- Sprint 2 chỉ có 2 ngày (26 – 27/11) cho 34 SP, phần Stripe có rủi ro (R3): làm nút thanh toán giả lập trước.

---

## Sprint 0 — Khởi động (16/10 – 14/11/2026)

Báo cáo viết ngày 16/11/2026. Commit cuối của sprint: `fed17ef`.

### 1. Kết quả so với mục tiêu

**Mục tiêu:** chốt yêu cầu, sơ đồ CSDL và công nghệ; dựng xong khung project chạy được.
**Kết quả:** đạt 14 / 15 việc. Yêu cầu, ERD và khung project đã xong; CI đã viết nhưng chưa bật.

**Demo cuối sprint** ("chạy một lệnh là có trang chủ + CSDL; 4 agent gọi được"):

| Hạng mục | Kết quả | Cách kiểm chứng |
|---|---|---|
| Trang chủ + CSDL bằng một lệnh | Đạt trên máy của Claude Code | `npm run setup` chạy được; 4 kịch bản Playwright pass, trang chủ báo "Đã kết nối" |
| PO tự chạy `npm run up` | **Chưa có kết quả** | PO nói sẽ chạy thử ngày 14/11 nhưng chưa báo lại |
| 4 agent gọi được | Đạt một phần | 4 agent đã được nạp vào phiên làm việc; **chưa gọi thử agent nào** làm việc thật |

### 2. Đã hoàn thành

| Việc | Sản phẩm |
|---|---|
| T-0.1 → T-0.7 Chốt yêu cầu | `docs/requirement.md` v1.1 (50 user story, 25 quy tắc nghiệp vụ, 9 yêu cầu phi chức năng); PO trả lời hết Q-01 → Q-38 và xác nhận G-1 → G-5 |
| T-0.6 Sơ đồ CSDL | `So_do_CSDL.drawio` — ERD v1.1, 27 bảng |
| T-0.8 Từ điển dữ liệu | `docs/database/data-dictionary.md`: kiểu dữ liệu, ràng buộc, chỉ mục, 18 kiểu enum, thứ tự tạo bảng theo sprint |
| T-0.9 Quy ước | `CLAUDE.md`, `README.md`, `.gitignore` |
| T-0.10 Agent | `.claude/agents/`: `planner`, `coder`, `tester`, `e2e` |
| T-0.11 Khung project | Next.js 16.4 + TypeScript + Tailwind CSS 4 + shadcn/ui; ESLint, Prettier; Vitest (5 test); Playwright (4 kịch bản, máy tính và điện thoại) |
| T-0.12 CSDL | Docker Compose cho PostgreSQL 17 (cổng 5440), Prisma 7 + `@prisma/adapter-pg`, `.env.example`, lệnh `npm run up` |
| T-0.14 Wireframe | `docs/ui/wireframes.md`: sơ đồ màn hình và bố cục cho 3 vai trò |
| T-0.15 Lưu trữ | 4 commit trên `main`, đã push lên GitHub |

Kết quả kiểm tra tại commit `fed17ef`: `npm run check` pass (lint, typecheck, format, 5 unit test); `npm run build` thành công; `npm run test:e2e` 4 / 4 pass.

### 3. Chưa thực hiện

| Việc | Lý do | Xử lý |
|---|---|---|
| T-0.13 Bật CI trên GitHub Actions | GitHub từ chối push vào `.github/workflows/` vì token của PO thiếu quyền `workflow` | TD-01 |
| Chạy ứng dụng trong Docker | Sprint 0 chỉ đưa CSDL vào Docker; chưa viết `Dockerfile` cho ứng dụng | TD-03 |
| Cài Auth.js, Stripe | Chủ ý để tới sprint dùng tới (S1, S2) | Theo PLAN.md |
| Model Prisma, migration, dữ liệu mẫu | `schema.prisma` chưa có model nào, `prisma/seed.ts` còn rỗng — đúng kế hoạch (T-1.1, T-1.2) | Sprint 1 |
| Nhóm review Sprint 0 | Chưa ai review | TD-05 |

### 4. Thiếu sót

- **Wireframe chỉ là bản phác bằng ký tự**, chưa có thiết kế trực quan, chưa được PO hay nhóm duyệt. Bố cục thật có thể khác khi code.
- **Thư viện shadcn/ui mới có một component** (`button`); các component khác thêm dần khi cần.
- **Từ điển dữ liệu có hai chỗ tự quyết định ngoài ERD**: tiền lưu bằng `INTEGER` (đồng), khoá chính là `INTEGER` tự tăng. PO chưa xác nhận hai lựa chọn này.
- **Thiếu chỗ lưu tham số lương** trong ERD (TD-04).
- **Chưa đo hiệu năng** (NFR-06) và chưa kiểm tra giao diện trên điện thoại thật, mới chạy cấu hình giả lập của Playwright.
- **Mục 9 của PLAN.md** (Review & Retrospective) của S0 do Claude Code tự điền, chưa có ý kiến của nhóm.

### 5. Lỗi đã mắc và cách tránh

| Lỗi | Hậu quả | Cách tránh từ nay |
|---|---|---|
| Báo "đã commit và push" trước khi kiểm tra kết quả lệnh: lệnh commit bị dừng giữa chừng do một bước `grep` trả mã lỗi | Phải sửa lại ngay trong cùng lượt; suýt báo sai cho PO | Sau mỗi commit / push luôn đọc `git log` và `git status` rồi mới báo; không nối lệnh kiểm tra có thể trả mã lỗi vào trước lệnh commit |
| Sửa `So_do_CSDL.drawio` khi PO đang mở file trong draw.io | draw.io lưu đè, mất toàn bộ thay đổi ERD v1.1, phải áp lại | Nhắc PO đóng file trước khi sửa; sau khi sửa kiểm tra lại nội dung file ngay trước khi commit |
| Dùng `npm install` / `npm uninstall` nhiều lần trên cùng `node_modules` | Hai lần mất thư viện gốc của Vitest (lỗi optional dependency của npm), phải xoá `node_modules` và `package-lock.json` để cài lại | Khi Vitest báo "Cannot find native binding": xoá `node_modules` + `package-lock.json` rồi `npm install`; thêm bớt thư viện xong chạy lại `npm run test` |
| Chọn cổng CSDL mà không kiểm tra máy của PO | Hai lần khởi động CSDL thất bại (cổng 5432 và 5433 đã có chương trình khác dùng) | Kiểm tra cổng trống trước khi chọn; project dùng cổng 5440 |
| Đưa file CI vào commit mà không biết token thiếu quyền | Push bị từ chối, phải sửa commit | Đã ghi vào bộ nhớ: không commit file vào `.github/workflows/` cho tới khi TD-01 xong |
| Ước lượng lịch quá lạc quan | Sprint 0 dự kiến xong 08/11, thực tế 14/11; Sprint 1 đã trễ 1 ngày khi viết báo cáo này | Mốc ngày trong PLAN.md là trần; báo ngay cho PO khi một sprint không kịp, đề xuất bỏ story Could / Should |
| Dùng công cụ sinh mã mà không lường trước file thừa: `prisma init` tự tạo thư mục `.agents/`, `.windsurf/`, `.claude/skills/` | Phải dọn tay | Sau khi chạy công cụ khởi tạo, xem `git status` trước khi làm tiếp |

### 6. Lưu ý cho Sprint 1

- **Next.js 16 khác các bản cũ**: middleware nay là `src/proxy.ts`; kiểu `PageProps` / `LayoutProps` là kiểu toàn cục do `next typegen` sinh ra; đọc `node_modules/next/dist/docs/` trước khi dùng API. Project **không bật Cache Components**.
- **Prisma 7**: bắt buộc dùng driver adapter, client sinh vào `src/generated/prisma`; cấu hình ở `prisma.config.ts`. Prisma 8 mới ở bản RC — không nâng cấp trong đồ án này.
- **Docker Desktop thường không chạy sẵn** trên máy PO: bật bằng `open -a Docker` rồi mới `npm run db:up`.
- **Auth.js với Next.js 16** là phần chưa thử: đọc hướng dẫn `authentication.md` trong tài liệu của Next trước khi cài, kiểm tra bản Auth.js tương thích.
- Sprint 1 gồm 12 user story (43 SP) trong 3 ngày và đã trễ: làm theo thứ tự schema → đăng nhập và phân quyền → môn học → lớp học; nếu không kịp thì báo PO ngay.

---

## Mẫu báo cáo sprint

Mẫu nhật ký trong sprint (đặt ở mục "Nhật ký trong sprint", ngày mới nhất ở trên):

```markdown
### Sprint N — Tên sprint (ngày bắt đầu – ngày kết thúc)

| Ngày | Đã làm | Lỗi, vướng mắc | Đang dở | Việc tiếp theo |
|---|---|---|---|---|
| dd/MM | Việc đã xong, commit `…`, kết quả test | Lỗi gặp trong ngày (kể cả đã sửa), việc bị chặn | Việc làm dở, chưa commit | Việc của ngày sau, việc chờ PO |
```

Mẫu báo cáo cuối sprint:

```markdown
## Sprint N — Tên sprint (ngày bắt đầu – ngày kết thúc)

Báo cáo viết ngày …. Commit cuối của sprint: `…`.

### 1. Kết quả so với mục tiêu
Mục tiêu, kết quả (x / y user story, a / b SP), bảng demo cuối sprint: hạng mục · kết quả · cách kiểm chứng.

### 2. Đã hoàn thành
Bảng: user story hoặc việc · sản phẩm · test / kịch bản E2E tương ứng. Kèm kết quả `npm run check`, `npm run build`, `npm run test:e2e`.

### 3. Chưa thực hiện
Bảng: việc · lý do · xử lý (mã TD hoặc sprint sẽ làm).

### 4. Thiếu sót
Tiêu chí chấp nhận chỉ đạt một phần, phần chưa kiểm chứng, khác biệt so với requirement / wireframe / ERD.

### 5. Lỗi đã mắc và cách tránh
Bảng: lỗi · hậu quả · cách tránh từ nay. Gồm cả lỗi trong sản phẩm (bug) và lỗi trong cách làm.

### 6. Lưu ý cho sprint sau
Điều cần biết trước khi làm sprint kế tiếp. Cập nhật bảng "Việc tồn đang mở" ở đầu file.
```
