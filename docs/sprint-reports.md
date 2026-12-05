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
| TD-03 | Ứng dụng chưa chạy trong Docker: hiện chỉ CSDL chạy bằng Docker Compose, ứng dụng chạy bằng `npm`. NFR-09 yêu cầu cả hệ thống chạy bằng Docker Compose | S0 | Sprint 6 | ⬜ |
| TD-04 | ERD chưa có chỗ lưu 3 tham số lương (lương cơ bản, phụ cấp lớp, đơn giá học viên) | S0 | Sprint 5 (US-45) | 🔄 02/12: PO chọn bảng `SALARY_CONFIG` có ngày hiệu lực (Q-83); công thức lương đổi sang theo giờ dạy (Q-50), chi tiết chờ Q-95 |
| TD-05 | Chưa có thành viên nhóm nào review Sprint 0 (Definition of Done yêu cầu) | S0 | Trước khi merge Sprint 1 | ⬜ Chờ nhóm (Sprint 1 đã merge ngày 30/11 mà chưa có review chính thức) |
| TD-06 | `npm audit` báo 7 lỗ hổng mức trung bình trong thư viện phụ thuộc, chưa xem xét | S0 | Sprint 6 | ⬜ 23/11: còn 7 lỗ hổng (4 trung bình, 3 cao) sau khi cài lại thư viện |
| TD-07 | Lịch đang trễ: Sprint 1 dự kiến 15 – 17/11 nhưng tới 16/11 chưa bắt đầu | S0 | Ngay | ✅ 23/11: PO dời hạn nộp sang 06/12/2026, giữ đủ 195 SP; lịch mới S1 23 – 25/11 → S6 05 – 06/12 trong PLAN.md |
| TD-08 | Sprint 1 chưa commit và chưa được nhóm review: toàn bộ thay đổi nằm trên nhánh `feature/sprint-1` (chưa commit), chưa merge vào `main` | S1 | Trước khi bắt đầu Sprint 2 | ✅ 30/11: PO merge PR #1 vào `main` (commit `ebf3c58`). PR không có review chính thức của thành viên nhóm |
| TD-09 | US-13 và US-11 phụ thuộc Sprint 2: giảng viên chưa thấy học viên trong lớp, số chỗ còn lại đang bằng sĩ số tối đa (chưa có bảng `study` / `enrollment`). Chỗ cần sửa: `src/server/classes/counts.ts` và `teacherGetClass` | S1 | Sprint 3 (T-3.4) | ⬜ Dời sang Sprint 3 theo lịch mới ngày 02/12 |
| TD-10 | Học viên chưa tải được file đính kèm bài học (`canDownloadLessonAttachment` trả `false` cho học viên) vì chưa có quyền vào lớp | S1 | Sprint 3 (T-3.4) | ⬜ Dời sang Sprint 3 theo lịch mới ngày 02/12 |
| TD-11 | 8 câu hỏi đợt 4 chờ PO (Q-91 → Q-98 trong `docs/QA.md`), nhất là Q-91 duyệt ERD v1.2: chặn khuyến mãi, voucher, thống kê, nạp Excel, lương | Giai đoạn yêu cầu mới (02/12) | Hết 03/12 (Sprint 3) | ⬜ Chờ PO — **quá hạn** từ 04/12 |
| TD-12 | Không có sprint nào từ 26/11 tới 01/12: PO đưa yêu cầu mới R-1 → R-5 ngày 30/11, BA hỏi Q-39 → Q-90; lịch cũ S2 → S4 không được làm, phải xếp lại | Giai đoạn yêu cầu mới | Ngay | ✅ 02/12: PO dời hạn sang 07/12; PLAN.md xếp lại S2 → S7 |
| TD-13 | Góp ý nhỏ của Tester ở Sprint 2 chưa sửa: (1) trang `admin/classes/[id]` tự tính `editable` / `canChangeTeacher`, trùng quy tắc ở service — nên để `adminGetClass` trả sẵn; (2) vài quy tắc nhỏ nằm trong repository (đề thi `DISABLED`, chọn bảng con theo vai trò, lọc giảng viên `ACTIVE`); (3) `findCourseForAdmin`, `findClassForAdmin` trải `...rest` của Prisma, cột mới sẽ tự lộ ra; (4) đăng nhập gọi `authenticate` hai lần (bcrypt chạy hai lần) | S2 | Sprint 3 (khi sửa các file này) | ⬜ |
| TD-14 | Lịch trễ 2 ngày so với PLAN.md (xếp ngày 02/12): S3 (03/12) và S4 (04/12) chưa bắt đầu, ngày 05/12 theo kế hoạch đã là S5; còn khoảng 221 SP user story cho 06 – 07/12. Cần PO chọn: bỏ bớt story Should / Could, hoặc chỉ làm phần Must của yêu cầu mới | S2 | Ngay (05/12) | ⬜ Chờ PO |

---

## Nhật ký trong sprint

### Sprint 3 — Đăng ký, thanh toán, học tập + khuyến mãi (kế hoạch 03/12)

Chưa bắt đầu. Lý do ở dòng 05/12 của Sprint 2 và ở việc tồn TD-14.

### Sprint 2 — Kiến trúc 3 lớp (02/12)

| Ngày | Đã làm | Lỗi, vướng mắc | Đang dở | Việc tiếp theo |
|---|---|---|---|---|
| 05/12 | PO cho commit: tài liệu `197e786`, Sprint 2 `5d3f294`; push lên PR #2, CI pass (1 phút 9 giây). Sửa tiêu đề và mô tả PR #2 cho khớp ba phần nội dung. Thêm nhật ký trong sprint vào file này theo yêu cầu của PO | Báo cáo Sprint 2 viết ngày 02/12 nhưng 05/12 mới commit, nên 3 ngày nhóm không thấy được trên GitHub; trên `main` vẫn chưa thấy vì PR #2 chưa merge. **Lịch trễ 2 ngày:** S3 (03/12) và S4 (04/12) theo PLAN.md chưa bắt đầu (TD-14). Hạn trả lời Q-91 → Q-98 (03/12) đã qua (TD-11) | PR #2 chờ một thành viên nhóm review rồi merge. Báo cáo Sprint 2 ghi "chưa commit" là đúng với lúc viết (02/12); từ 05/12 đã commit | PO trả lời Q-91 (chặn khuyến mãi, voucher, thống kê, nạp Excel); PO quyết định cách xử lý lịch trễ (TD-14); bắt đầu Sprint 3 bằng phần không chờ câu hỏi: đăng ký và thanh toán theo giá gốc |
| 03 – 04/12 | Không có commit và không có phiên làm việc nào được ghi nhận | Sprint 3 chưa bắt đầu: chờ PO cho commit Sprint 2 và trả lời Q-91 → Q-98 | — | — |
| 02/12 | **Tài liệu:** ghi câu trả lời Q-39 → Q-90 vào QA.md v0.3, hỏi tiếp Q-91 → Q-98, thêm giả định G-6, G-7; requirement.md lên v1.3; PLAN.md xếp lại theo hạn 07/12; cập nhật TD-04, TD-08 → TD-12. **Code (T-2.1 → T-2.6):** repository, DTO, `src/server/data`, `shared`; tái cấu trúc mã Sprint 1; luật ESLint phân tầng; BR-35; architecture.md v1.1. **Kiểm tra (T-2.7):** Tester kiểm tra độc lập, thêm 56 test; `npm run check` 119 / 119; E2E 24 / 24 (chạy 2 lần); build thành công. Viết báo cáo cuối Sprint 2 | Docker Desktop không chạy, phải bật lại. Lệnh `git reset` thiếu `--` làm bỏ qua bước tạo `files/rules.ts`, phải tạo lại. Tester tìm ra lỗi `updateClass` không kiểm tra mã lớp; đếm bài học ngoài transaction khi xoá chương; luật ESLint để lọt import tương đối và `import()` động — cả ba đã sửa trong ngày | Toàn bộ thay đổi chưa commit, chờ PO cho phép; 4 góp ý nhỏ của Tester (TD-13) | PO cho commit; PO trả lời Q-91 → Q-98 |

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
