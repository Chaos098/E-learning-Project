# Cấu trúc hệ thống — E-Learning

| Mục | Nội dung |
|---|---|
| Phiên bản | v1.2 — cập nhật khi bàn giao (Sprint 7) |
| Ngày | 24/12/2026 |
| Tài liệu liên quan | [Yêu cầu người dùng](requirement.md) · [Từ điển dữ liệu](database/data-dictionary.md) · [Wireframe](ui/wireframes.md) · [PLAN.md](../PLAN.md) |

Tài liệu này mô tả hệ thống được chia thành những phần nào, mỗi phần nằm ở đâu trong mã nguồn và các phần nói chuyện với nhau ra sao. Yêu cầu nghiệp vụ nằm ở tài liệu yêu cầu; chi tiết từng bảng nằm ở từ điển dữ liệu.

> **Hiện trạng (Sprint 7, 24/12/2026):** đủ 13 phân hệ, 36 / 36 bảng của ERD v1.3. Cả hệ thống chạy được bằng Docker Compose. Phần đánh dấu ✅ đã có trong mã nguồn; phần ⬜ còn lại là Stripe (TD-02). Lịch sử theo từng sprint nằm ở [sprint-reports.md](sprint-reports.md).

## Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Hệ thống và môi trường xung quanh](#2-hệ-thống-và-môi-trường-xung-quanh)
3. [Các thành phần chạy](#3-các-thành-phần-chạy)
4. [Các tầng bên trong ứng dụng](#4-các-tầng-bên-trong-ứng-dụng)
5. [Cấu trúc thư mục](#5-cấu-trúc-thư-mục)
6. [Phân hệ chức năng](#6-phân-hệ-chức-năng)
7. [Đường đi của một yêu cầu](#7-đường-đi-của-một-yêu-cầu)
8. [Xác thực và phân quyền](#8-xác-thực-và-phân-quyền)
9. [Dữ liệu](#9-dữ-liệu)
10. [Tích hợp và lưu trữ file](#10-tích-hợp-và-lưu-trữ-file)
11. [Xử lý phụ thuộc thời gian](#11-xử-lý-phụ-thuộc-thời-gian)
12. [Triển khai và cấu hình](#12-triển-khai-và-cấu-hình)
13. [Kiểm thử và chất lượng](#13-kiểm-thử-và-chất-lượng)
14. [Các quyết định kiến trúc](#14-các-quyết-định-kiến-trúc)

---

## 1. Tổng quan

E-Learning là một **ứng dụng web nguyên khối** (monolith): giao diện và phần xử lý phía server nằm chung trong một project Next.js, dùng một cơ sở dữ liệu PostgreSQL. Không có dịch vụ backend riêng, không có hàng đợi hay bộ nhớ đệm ngoài.

| Đặc điểm | Lựa chọn |
|---|---|
| Kiểu kiến trúc | Nguyên khối, **kiến trúc 3 lớp**: trình bày → nghiệp vụ → truy cập dữ liệu, cộng DTO dùng chung (Q-78, NFR-13) |
| Cách render | Phía server theo từng yêu cầu (Server Component); phần tương tác chạy ở trình duyệt (Client Component) |
| Giao tiếp trình duyệt ↔ server | Server Action cho thao tác ghi; Route Handler cho webhook, tải file và kiểm tra sức khoẻ |
| Trạng thái | Toàn bộ nằm trong PostgreSQL và thư mục `uploads/`; server không giữ trạng thái giữa các yêu cầu |
| Người dùng | Bốn tác nhân: khách, học viên, giảng viên, quản trị viên |

Lý do chọn nguyên khối: nhóm nhỏ, thời gian ngắn, sản phẩm chỉ chạy trên một máy; một project duy nhất giúp chia sẻ kiểu dữ liệu giữa giao diện và server và chỉ cần một lệnh để chạy.

## 2. Hệ thống và môi trường xung quanh

```mermaid
flowchart LR
    K(["Khách"])
    HV(["Học viên"])
    GV(["Giảng viên"])
    AD(["Quản trị viên"])

    SYS["Hệ thống E-Learning<br/>(ứng dụng web)"]

    ST["Stripe<br/>(chế độ test)"]
    VID["YouTube / Google Drive"]

    K -->|"xem môn học, đăng ký tài khoản"| SYS
    HV -->|"đăng ký lớp, học, làm quiz, thi"| SYS
    GV -->|"soạn câu hỏi, quiz, chấm bài"| SYS
    AD -->|"quản lý môn học, lớp, thi, lương"| SYS
    SYS -->|"tạo phiên thanh toán"| ST
    ST -->|"webhook báo kết quả"| SYS
    SYS -.->|"nhúng video theo đường dẫn"| VID
```

Hệ thống chỉ phụ thuộc hai dịch vụ ngoài: **Stripe** để thu học phí (có thanh toán giả lập thay thế khi không có Stripe) và **YouTube / Google Drive** để phát video bài học (hệ thống chỉ lưu đường dẫn).

## 3. Các thành phần chạy

```mermaid
flowchart TB
    subgraph CLIENT["Máy người dùng"]
        BR["Trình duyệt<br/>HTML + React (Client Component)"]
    end

    subgraph HOST["Máy chạy hệ thống"]
        subgraph APP["Ứng dụng Next.js 16 (Node.js) — cổng 3000"]
            PX["proxy.ts<br/>chặn theo vai trò"]
            UI["Trang và layout<br/>(Server Component)"]
            SA["Server Action<br/>Route Handler"]
            SV["Tầng nghiệp vụ<br/>src/server"]
            PR["Prisma Client"]
        end
        DB[("PostgreSQL 17<br/>Docker — cổng 5440")]
        FS[/"Thư mục uploads/"/]
    end

    ST["Stripe (test)"]

    BR -->|"HTTP"| PX
    PX --> UI
    PX --> SA
    UI --> SV
    SA --> SV
    SV --> PR
    PR -->|"SQL"| DB
    SV --> FS
    SV -->|"HTTPS"| ST
    ST -->|"webhook"| SA
```

| Thành phần | Công nghệ | Vai trò | Trạng thái |
|---|---|---|---|
| Trình duyệt | React 19, Tailwind CSS 4, shadcn/ui | Hiển thị giao diện, xử lý tương tác (form, đồng hồ làm bài) | ✅ |
| Ứng dụng | Next.js 16.4 (App Router), TypeScript, Node.js 22+ | Render trang, xử lý nghiệp vụ, kiểm tra quyền | ✅ |
| Cơ sở dữ liệu | PostgreSQL 17 trong Docker | Lưu toàn bộ dữ liệu nghiệp vụ (36 bảng) | ✅ |
| Lưu file | Thư mục `uploads/` trên máy chạy | File đính kèm bài học, file đề và bài nộp quiz | ✅ |
| Stripe | Stripe Checkout + webhook, chế độ test | Thu học phí | ⬜ chờ khoá test (TD-02); đang dùng thanh toán giả lập |

## 4. Các tầng bên trong ứng dụng

PO chọn **kiến trúc 3 lớp** (Q-78) với các ràng buộc ở Q-79; PO chọn tái cấu trúc mã Sprint 1 ngay (Q-80). Từ Sprint 2 mã nguồn chia như sau.

### 4.1 Sơ đồ gói

```mermaid
flowchart TB
    subgraph P["Lớp trình bày (Presentation)"]
        P1["src/app — trang, layout, Route Handler"]
        P2["src/components — component dùng chung"]
        P3["src/server/*/actions.ts — Server Action"]
        P4["src/server/auth/session.ts, config.ts — phiên đăng nhập (Auth.js)"]
        P5["src/proxy.ts — chặn sớm theo vai trò"]
    end
    subgraph B["Lớp nghiệp vụ (Business Logic)"]
        B1["src/server/*/service.ts — thao tác ghi, quy tắc nghiệp vụ, transaction"]
        B2["src/server/*/queries.ts — thao tác đọc"]
        B3["src/server/*/schemas.ts — kiểm tra dữ liệu (Zod); pricing.ts — ghép giá"]
        B4["src/server/auth/roles.ts — assertRole"]
    end
    subgraph D["Lớp truy cập dữ liệu (Data Access)"]
        D1["src/server/*/repository.ts — đọc ghi từng nhóm bảng"]
        D2["src/server/data — conn, runInTransaction, DuplicateKeyError"]
        D3["src/server/files/storage.ts — đọc ghi file trong uploads/"]
        D4["src/lib/db.ts — Prisma Client duy nhất"]
    end
    subgraph S["Dùng chung (DTO)"]
        S1["src/server/*/dto.ts — kiểu dữ liệu đi qua ranh giới các lớp"]
        S2["src/server/shared — enum nghiệp vụ, phân trang"]
        S3["src/server/errors.ts, files/rules.ts"]
    end
    U["src/lib — tiện ích thuần: định dạng tiền, ngày, mật khẩu"]
    DB[("PostgreSQL")]
    FS[("uploads/")]

    P --> B --> D
    D4 --> DB
    D3 --> FS
    P -.-> S
    B -.-> S
    D -.-> S
    P -.-> U
    B -.-> U
```

### 4.2 Trách nhiệm và quy tắc phụ thuộc

| Lớp | Chứa gì | Được gọi | Không được gọi |
|---|---|---|---|
| Trình bày | Trang, layout, component, Server Action, Route Handler, phiên đăng nhập | Lớp nghiệp vụ (`service`, `queries`, `schemas`, `roles`); DTO; `src/lib` | Repository, `src/server/data`, `storage.ts`, `@/lib/db`, Prisma |
| Nghiệp vụ | Kiểm tra quyền (`assertRole`), kiểm tra dữ liệu (Zod), quy tắc nghiệp vụ, mở transaction | Repository, `src/server/data`, `storage.ts`; DTO; `src/lib` (trừ `db`) | Prisma, `@/lib/db`; trang, component, Server Action, `next/*`, React |
| Truy cập dữ liệu | Câu truy vấn Prisma, đổi kết quả thành DTO, đổi lỗi Prisma thành lỗi của ứng dụng | Prisma, `@/lib/db`; DTO | Lớp nghiệp vụ, lớp trình bày |
| Dùng chung (DTO) | Kiểu dữ liệu, enum nghiệp vụ, lỗi nghiệp vụ, quy tắc file thuần | Lẫn nhau | Mọi lớp khác |
| Tiện ích `src/lib` | Hàm thuần không phụ thuộc nghiệp vụ | — | `src/server`, Prisma (trừ `db.ts`) |

**Ba nguyên tắc:** chỉ gọi xuống lớp ngay dưới; không gọi ngược lên; không gọi vượt tầng (trang không gọi thẳng repository).

**Transaction (NFR-03):** lớp nghiệp vụ mở transaction bằng `runInTransaction((ctx) => …)` và truyền `ctx` cho từng hàm repository. `ctx` có kiểu `DbContext`; lớp nghiệp vụ chỉ cầm nó như một "thẻ" để truyền đi, không tự gọi truy vấn.

**DTO:** repository không trả đối tượng Prisma lên trên. Ví dụ `teacher.user.name` được làm phẳng thành `teacherName`, `_count.lessons` thành `lessonCount`, `Decimal` thành `number`. Enum nghiệp vụ nằm ở `src/server/shared/enums.ts`; file `src/server/data/enum-check.ts` làm typecheck báo lỗi nếu enum này lệch với enum trong `schema.prisma`.

**Kiểm tra tự động:** luật `no-restricted-imports` trong `eslint.config.mjs` (mỗi nhóm file một luật) làm `npm run lint` và `npm run check` báo lỗi khi import sai tầng. Test (`*.test.ts`, `src/test/`) được miễn vì test tích hợp cần đọc CSDL để kiểm tra kết quả.

### 4.3 Sơ đồ tuần tự mẫu: Admin mở lớp (US-12, US-29, BR-35)

```mermaid
sequenceDiagram
    actor AD as Admin
    participant PG as Trang /admin/classes/new<br/>(trình bày)
    participant AC as openClassAction<br/>(trình bày)
    participant SV as classes/service.openClass<br/>(nghiệp vụ)
    participant CR as courses/repository<br/>(dữ liệu)
    participant KR as classes/repository<br/>(dữ liệu)
    participant DB as PostgreSQL

    AD->>PG: Điền form, bấm "Mở lớp"
    PG->>AC: Gửi FormData
    AC->>AC: requireActor("ADMIN") — đọc phiên đăng nhập
    AC->>SV: openClass(actor, input)
    SV->>SV: assertRole(ADMIN) · Zod · ngày khai giảng ≥ hôm nay + 7 (BR-35)
    SV->>DB: runInTransaction(ctx)
    SV->>CR: findCourse(courseId, ctx)
    CR->>DB: SELECT course
    CR-->>SV: Course (DTO)
    SV->>SV: Môn không ARCHIVED, khai giảng trước ngày ngừng mở lớp
    SV->>KR: findTeacherAccountStatus(ctx, teacherId)
    KR-->>SV: "ACTIVE"
    SV->>KR: createClassWithExam(ctx, …)
    KR->>DB: INSERT classes + INSERT exam (DISABLED)
    KR-->>SV: ClassRecord (DTO)
    SV-->>AC: Lớp vừa mở
    AC-->>AD: Chuyển tới /admin/classes/{id}
```

Lỗi ở bất kỳ bước nào trong transaction thì không ghi gì: không có lớp, không có đề thi.

### 4.4 Đối chiếu 3 lớp với MVC (Q-93)

Next.js không có khái niệm Controller riêng, nên hệ thống không đặt tên thư mục theo MVC. Khi cần trình bày theo MVC, dùng bảng đối chiếu sau:

| MVC | Tương ứng trong hệ thống | Lớp |
|---|---|---|
| View | `src/app/**/page.tsx`, `layout.tsx`, `src/components` | Trình bày |
| Controller | Server Action (`src/server/*/actions.ts`), Route Handler (`src/app/api/**/route.ts`), `proxy.ts` | Trình bày |
| Model — quy tắc | `service.ts`, `queries.ts`, `schemas.ts`, `roles.ts` | Nghiệp vụ |
| Model — dữ liệu | `repository.ts`, `src/server/data`, `schema.prisma` | Truy cập dữ liệu |

## 5. Cấu trúc thư mục

```text
E-Learning Project/
├── src/
│   ├── app/                        tầng giao diện: mỗi thư mục là một đường dẫn
│   │   ├── layout.tsx              ✅ khung trang gốc, font, ngôn ngữ vi
│   │   ├── globals.css             ✅ Tailwind + biến màu shadcn/ui
│   │   ├── api/
│   │   │   ├── health/route.ts     ✅ kiểm tra sức khoẻ ứng dụng và CSDL
│   │   │   ├── auth/[...nextauth]/ ✅ Auth.js
│   │   │   ├── lessons/[id]/attachment/ ✅ tải file bài học có kiểm tra quyền
│   │   │   └── stripe/webhook/     ⬜ nhận kết quả thanh toán (TD-02)
│   │   ├── (public)/               ✅ trang chủ, đăng nhập, đăng ký, 403, danh mục và chi tiết môn học
│   │   ├── student/                ✅ môn học của tôi, học bài, giỏ, đơn đăng ký, ví voucher, thi, quiz
│   │   ├── teacher/                ✅ lớp của tôi (S1), ngân hàng câu hỏi, thi cuối kỳ (chấm, công bố), quiz theo chương, chấm công, bảng lương (S5)
│   │   └── admin/                  ✅ tổng quan, tài khoản, môn học, lớp học (S1), khuyến mãi (S3), voucher, khoản chi, thống kê + PDF (`reports/pdf`), xuất Excel (`exports/[kind]`), nạp Excel + lịch sử (`imports/`) (S4); lịch thi và random đề ở trang chi tiết lớp, lịch học và chấm công (`classes/[id]/schedule`), lương (`salaries`) (S5)
│   ├── components/
│   │   ├── ui/                     ✅ component shadcn/ui: button, input, label, textarea
│   │   └── …                       ✅ khung trang theo vai trò, bảng responsive, ô nhập có nhãn, nhãn trạng thái, phân trang
│   ├── server/                     lớp nghiệp vụ + lớp truy cập dữ liệu, mỗi phân hệ một thư mục (mục 4)
│   │   ├── auth/                   ✅ config, session (trình bày) · service, roles (nghiệp vụ)
│   │   ├── data/                   ✅ conn, runInTransaction, DuplicateKeyError, kiểm tra enum (dữ liệu)
│   │   ├── shared/                 ✅ enum nghiệp vụ, phân trang, quy tắc tính giá `pricing.ts` (dùng chung)
│   │   ├── files/                  ✅ rules.ts (quy tắc file, dùng chung) · storage.ts (đọc ghi uploads/, dữ liệu)
│   │   ├── system/                 ✅ kiểm tra kết nối CSDL
│   │   ├── accounts/  courses/  classes/   ✅ (S1, tái cấu trúc S2; S3 thêm sĩ số thật, giá khuyến mãi ở trang công khai)
│   │   ├── enrollments/  learning/  promotions/                    ✅ S3: đơn, thanh toán giả lập, chốt sĩ số, học bài, khuyến mãi
│   │   ├── vouchers/  expenses/                                     ✅ S4: voucher, ví voucher, khoản chi
│   │   ├── reports/  exports/  imports/                             ✅ S4: thống kê, dữ liệu xuất Excel, nạp Excel 10 loại (savepoint từng dòng; xử lý từng loại dòng ở `imports/handlers/`) và lịch sử nạp
│   │   ├── questions/  exams/  quizzes/                             ✅ S5: ngân hàng câu hỏi; thi cuối kỳ (lịch, random, làm bài, chấm, công bố); quiz; báo sai sót quiz (S6)
│   │   ├── requests/                                                ✅ S6: đề xuất không dạy lớp, Admin duyệt / từ chối
│   │   └── salary/                                                  ✅ lịch học, chấm công, lương tháng (US-45 → US-47, ERD v1.3)
│   ├── lib/
│   │   ├── db.ts                   ✅ Prisma Client dùng chung (chỉ lớp dữ liệu được import)
│   │   ├── password.ts             ✅ băm và kiểm tra mật khẩu (bcrypt)
│   │   ├── format.ts               ✅ định dạng tiền VND, phần trăm (có test)
│   │   ├── excel.ts                ✅ tạo file .xlsx (exceljs), đọc .xlsx / .csv UTF-8 khi nạp (S4)
│   │   ├── pdf.ts                  ✅ dựng PDF báo cáo bằng pdfkit + font Roboto: đầu trang, bảng, biểu đồ, ô ký, số trang (S4)
│   │   └── utils.ts                ✅ tiện ích của shadcn/ui
│   ├── test/factories.ts           ✅ tạo và dọn dữ liệu cho test tích hợp
│   ├── generated/prisma/           mã Prisma tự sinh, không commit
│   └── proxy.ts                    ✅ chặn đường dẫn theo vai trò
├── prisma/
│   ├── schema.prisma               ✅ 36 model (ERD v1.3)
│   ├── migrations/                 ✅ lịch sử thay đổi CSDL (kèm ràng buộc CHECK viết tay)
│   └── seed.ts                     ✅ dữ liệu mẫu và dữ liệu demo theo ngày tương đối (đơn, đề thi, quiz, voucher, khoản chi, chấm công)
├── e2e/                            ✅ kịch bản Playwright theo AT-xx và theo sprint
├── scripts/setup.mjs               ✅ chuẩn bị môi trường cho `npm run up`
├── uploads/                        file người dùng tải lên, không commit
├── docs/                           tài liệu
├── Dockerfile  .dockerignore       ✅ đóng gói ứng dụng (standalone) và bước migration + dữ liệu mẫu
├── docker-compose.yml              ✅ PostgreSQL; thêm ứng dụng khi dùng profile `app`
├── prisma.config.ts                ✅ cấu hình Prisma 7
├── next.config.ts                  ✅ cấu hình Next.js: header bảo mật, giới hạn file tải lên, bản đóng gói
└── So_do_CSDL.drawio               ✅ sơ đồ CSDL (ERD v1.3)
```

Bên trong mỗi thư mục phân hệ của `src/server/` (đã dùng từ S1):

| File | Lớp | Nội dung |
|---|---|---|
| `actions.ts` | Trình bày | Server Action: lấy phiên đăng nhập (`requireActor`) → đọc form → gọi service → trả kết quả cho form |
| `schemas.ts` | Nghiệp vụ | Lược đồ Zod cho dữ liệu đầu vào |
| `queries.ts` | Nghiệp vụ | Hàm đọc cho trang: kiểm tra quyền, gọi repository, ghép kết quả |
| `service.ts` | Nghiệp vụ | Hàm ghi: kiểm tra quyền, kiểm tra dữ liệu, quy tắc nghiệp vụ, mở transaction |
| `handlers/*.ts` | Nghiệp vụ | Chỉ có ở `imports/`: mỗi loại dữ liệu một hàm xử lý dòng, gọi lại service của phân hệ tương ứng (BR-33) |
| `dto.ts` | Dùng chung | Kiểu dữ liệu trả về và nhận vào của phân hệ |
| `repository.ts` | Truy cập dữ liệu | Truy vấn Prisma, trả về DTO; **chỉ file này được import Prisma** |
| `*.test.ts` | Test | Test Vitest cho service và quy tắc nghiệp vụ (được miễn luật phân tầng) |

## 6. Phân hệ chức năng

Hệ thống gồm 13 phân hệ: 10 phân hệ ban đầu và 3 phân hệ của yêu cầu mới v1.3 (khuyến mãi & voucher, thống kê, nhập xuất), tương ứng các epic và nhóm chức năng `FR-m.n` trong tài liệu yêu cầu.

| # | Phân hệ | Thư mục nghiệp vụ | Bảng chính | Đường dẫn chính | Sprint |
|---|---|---|---|---|---|
| 1 | Tài khoản & phân quyền | `auth/`, `accounts/` | `user`, `admin`, `teacher`, `student` | `/login`, `/register`, `/admin/users` | S1 |
| 2 | Môn học & nội dung | `courses/` | `course`, `section`, `lesson` | `/courses`, `/admin/courses` | S1 |
| 3 | Lớp học & phân công | `classes/` | `classes`, `class_decline_request` | `/admin/classes`, `/teacher` | S1, S2, S5 |
| 4 | Đăng ký & thanh toán | `enrollments/` | `enrollment`, `student_courses_detail`, `study`, `payment` | `/student/enroll`, `/student/enrollments`, `/admin/payments` | S2 |
| 5 | Học tập & tiến độ | `learning/` | `lesson_progress`, `student_courses_detail` | `/student`, `/student/classes/[id]` | S2 |
| 6 | Ngân hàng câu hỏi | `questions/` | `questions`, `question_option` | `/teacher/questions` | S3 |
| 7 | Đề thi cuối kỳ | `exams/` | `exam`, `exam_question` | `/admin/classes/[id]/exam` | S1, S3 |
| 8 | Làm bài & chấm điểm | `attempts/` | `answer`, `answer_detail` | `/student/classes/[id]/exam`, `/teacher/classes/[id]/exam` | S3 |
| 9 | Quiz theo chương | `quizzes/` | `quiz`, `quiz_question`, `quiz_option`, `quiz_result`, `quiz_result_detail`, `quiz_feedback` | `…/quizzes` | S4, S5 |
| 10 | Lương & thống kê | `salary/` | `salary` | `/admin/salaries`, `/teacher/salary`, `/admin` | S4, S5 |
| 11 | Khuyến mãi & voucher (v1.3, E10 – E11) | `promotions/`, `vouchers/` | `promotion`, `promotion_course`, `voucher`, `voucher_course`, `student_voucher` | `/admin/promotions`, `/admin/vouchers`, `/student/vouchers` | S3, S4 |
| 12 | Thống kê (v1.3, E12) | `expenses/`, `reports/` | `expense` (+ đọc `payment`, `classes`, `student_courses_detail`) | `/admin/expenses`, `/admin/reports`, `/admin/reports/pdf` | S4 |
| 13 | Nhập xuất Excel / PDF (v1.3, E13) | `exports/`, `imports/` | `import_log` | `/admin/exports/[kind]`, `/admin/imports`, `/admin/imports/[id]` | S4 |

Phụ thuộc giữa các phân hệ (mũi tên: "cần dữ liệu của"):

```mermaid
flowchart LR
    M1["1 Tài khoản"]
    M2["2 Môn học"]
    M3["3 Lớp học"]
    M4["4 Đăng ký & thanh toán"]
    M5["5 Học tập"]
    M6["6 Ngân hàng câu hỏi"]
    M7["7 Đề thi"]
    M8["8 Làm bài & chấm"]
    M9["9 Quiz"]
    M10["10 Lương & thống kê"]

    M2 --> M1
    M3 --> M2
    M3 --> M1
    M4 --> M3
    M5 --> M4
    M5 --> M2
    M6 --> M2
    M7 --> M3
    M7 --> M6
    M8 --> M7
    M8 --> M4
    M9 --> M3
    M9 --> M4
    M10 --> M3
    M10 --> M4
```

Thứ tự các sprint trong PLAN.md đi theo đúng chiều phụ thuộc này: phân hệ ở gốc mũi tên chỉ làm được sau khi phân hệ ở đầu mũi tên đã có.

## 7. Đường đi của một yêu cầu

Ví dụ: học viên bấm "Đánh dấu hoàn thành" ở một bài học.

```mermaid
sequenceDiagram
    actor HV as Học viên
    participant BR as Trình duyệt
    participant PX as proxy.ts
    participant AC as Server Action
    participant SV as Service (learning)
    participant RP as Repository (learning)
    participant DB as PostgreSQL

    HV->>BR: Bấm "Đánh dấu hoàn thành"
    BR->>PX: Gửi form (POST)
    PX->>PX: Có phiên đăng nhập? Đúng khu vực /student?
    PX->>AC: Cho qua
    AC->>AC: Lấy phiên, kiểm tra vai trò học viên
    AC->>AC: Kiểm tra dữ liệu bằng Zod
    AC->>SV: completeLesson(studentId, lessonId)
    SV->>RP: Học viên có quyền vào lớp này không?
    RP->>DB: SELECT study
    RP-->>SV: Có
    SV->>RP: runInTransaction: thêm lesson_progress, cập nhật course_process
    RP->>DB: INSERT, UPDATE
    RP-->>SV: Xong
    SV-->>AC: Tiến độ mới
    AC-->>BR: Làm mới dữ liệu trang
    BR-->>HV: Hiện tiến độ mới
```

Mọi thao tác ghi đều đi qua bốn bước theo thứ tự: **xác thực → phân quyền → kiểm tra dữ liệu → nghiệp vụ trong transaction**. Trang chỉ đọc đi đường ngắn hơn: Server Component gọi hàm trong `queries.ts` (lớp nghiệp vụ), hàm này tự kiểm tra quyền rồi gọi repository. Trang không bao giờ gọi thẳng repository.

## 8. Xác thực và phân quyền

| Lớp bảo vệ | Ở đâu | Làm gì | Trạng thái |
|---|---|---|---|
| Phiên đăng nhập | Auth.js v5 (Credentials, phiên JWT 8 giờ), cookie HttpOnly | Xác định người dùng và vai trò; mật khẩu băm bằng bcrypt (`bcryptjs`, 10 vòng). `getActor()` đọc lại người dùng trong CSDL ở mỗi request nên tài khoản vừa bị khoá mất quyền ngay | ✅ S1 |
| Chặn theo khu vực | `src/proxy.ts` | Chưa đăng nhập → về `/login?callbackUrl=…`; sai vai trò với `/admin`, `/teacher`, `/student` → trang 403 (mã 403) | ✅ S1 |
| Kiểm tra vai trò | Trang và server action: `requireActor(...)`; service và truy vấn: `assertRole(actor, ...)` | Hàm dùng chung trong `src/server/auth/` | ✅ S1 |
| Kiểm tra quyền trên dữ liệu | Trong service và truy vấn | Giảng viên chỉ thao tác trên lớp được phân công; học viên chỉ xem lớp đã được mở quyền và bài làm của mình | ✅ |

`proxy.ts` chỉ là lớp chặn sớm để điều hướng cho gọn; **quyết định cuối cùng luôn nằm ở tầng nghiệp vụ**, vì server action có thể bị gọi trực tiếp mà không đi qua trang (US-03, BR-20). Đáp án đúng không bao giờ được gửi về trình duyệt khi học viên đang làm bài (BR-24): truy vấn cho màn hình làm bài không chọn cột `is_correct`.

## 9. Dữ liệu

Cơ sở dữ liệu gồm 36 bảng chia thành 8 nhóm. Sơ đồ đầy đủ ở `So_do_CSDL.drawio`, chi tiết cột ở [từ điển dữ liệu](database/data-dictionary.md).

```mermaid
flowchart LR
    G1["Người dùng<br/>user, admin, teacher, student"]
    G2["Môn học<br/>course, section, lesson"]
    G3["Lớp & lương<br/>classes, class_decline_request,<br/>class_session, salary_config, salary"]
    G4["Đăng ký & học tập<br/>enrollment, student_courses_detail,<br/>study, payment, lesson_progress"]
    G5["Câu hỏi & thi<br/>questions, question_option, exam,<br/>exam_question, answer, answer_detail"]
    G6["Quiz<br/>quiz, quiz_question, quiz_option,<br/>quiz_result, quiz_result_detail, quiz_feedback"]
    G7["Khuyến mãi & voucher<br/>promotion, promotion_course,<br/>voucher, voucher_course, student_voucher"]
    G8["Thu chi & nhập xuất<br/>expense, import_log"]

    G1 --> G2 --> G3 --> G4
    G2 --> G5
    G3 --> G5
    G3 --> G6
    G4 --> G5
    G4 --> G6
    G2 --> G7 --> G4
    G1 --> G8
```

| Chủ đề | Cách làm |
|---|---|
| Truy cập | Chỉ qua một Prisma Client (`db` trong `src/lib/db.ts`), kết nối bằng driver adapter `@prisma/adapter-pg` |
| Thay đổi cấu trúc | Sửa `prisma/schema.prisma` → `npm run db:migrate` tạo migration; không sửa CSDL bằng tay. Sơ đồ và từ điển dữ liệu được sửa cùng lúc |
| Toàn vẹn | Ràng buộc khoá ngoại, duy nhất và kiểu enum đặt ở CSDL; quy tắc phức tạp hơn kiểm tra ở service |
| Transaction | Bắt buộc với: kích hoạt đơn, huỷ lớp hoàn tiền, nộp bài, chấm điểm, công bố điểm, tính lương (NFR-03) |
| Xoá | Không xoá hẳn dữ liệu đã có lịch sử; dùng cột trạng thái (BR-19) |
| Dữ liệu mẫu | `prisma/seed.ts`, nạp bằng `npm run db:seed` |

## 10. Tích hợp và lưu trữ file

### 10.1 Thanh toán qua Stripe ⬜ (thiết kế, chờ khoá test — TD-02)

```mermaid
sequenceDiagram
    actor HV as Học viên
    participant APP as Ứng dụng
    participant ST as Stripe (test)
    participant DB as PostgreSQL

    HV->>APP: Chọn trả cọc hoặc trả đủ
    APP->>DB: Tạo payment (PENDING)
    APP->>ST: Tạo phiên Checkout
    ST-->>HV: Trang thanh toán của Stripe
    HV->>ST: Nhập thẻ test
    ST->>APP: Webhook: thanh toán thành công
    APP->>APP: Kiểm tra chữ ký webhook
    APP->>DB: Transaction: payment SUCCEEDED, enrollment DEPOSITED/PAID,<br/>chi tiết STUDYING, thêm study
    ST-->>HV: Chuyển về trang đơn đăng ký
```

- Việc kích hoạt đơn chỉ dựa vào **webhook**, không dựa vào việc trình duyệt quay lại trang.
- `payment.transaction_code` là duy nhất, nên webhook gửi lặp không làm ghi trùng.
- Thanh toán giả lập đi cùng một hàm kích hoạt đơn, chỉ khác nguồn xác nhận.
- Khoá Stripe nằm trong `.env`, chỉ dùng loại test (NFR-02).

### 10.2 Lưu trữ file ✅ Sprint 1

File đính kèm bài học, file đề và bài nộp quiz được lưu trong thư mục `uploads/` với tên do hệ thống sinh (`<uuid>__<tên gốc đã làm sạch>`); CSDL chỉ giữ đường dẫn tương đối. Đường dẫn thoát khỏi `uploads/` bị chặn. File **không** được phục vụ trực tiếp như file tĩnh: mọi lượt tải về đi qua một route handler để kiểm tra quyền trước (`/api/lessons/[id]/attachment`: Admin, giảng viên dạy lớp của môn, học viên đã được mở quyền vào lớp). Dung lượng và định dạng được kiểm tra ở server (NFR-05); ô chọn file báo quá dung lượng ngay khi chọn.

## 11. Xử lý phụ thuộc thời gian

Một số việc phải xảy ra đúng thời điểm mà không có người bấm: chốt sĩ số tại ngày khai giảng, mở và đóng đề thi, tự nộp bài khi hết giờ, kết thúc lớp. Hệ thống **không có tiến trình chạy nền**; cách xử lý:

| Việc | Cách xử lý |
|---|---|
| Đề thi mở / đóng | Trạng thái được **tính từ giờ server** so với `open_at`, `close_at` mỗi khi đọc, không cần ai chuyển trạng thái |
| Hết giờ làm bài | Trình duyệt đếm ngược và tự gửi bài; server luôn kiểm tra lại hạn theo `started_at` + thời lượng, bài quá hạn được chốt với những câu đã lưu |
| Chốt sĩ số, kết thúc lớp | Một hàm xử lý **chạy lại nhiều lần vẫn cho cùng kết quả**, được gọi khi có người mở trang liên quan tới lớp và khi Admin mở trang quản lý lớp |

Cách làm thứ ba là hàm `settleClasses()` (quyết định 18). Mọi mốc thời gian đều lấy theo giờ server (BR-25).

## 12. Triển khai và cấu hình

```mermaid
flowchart LR
    subgraph PC["Máy cá nhân"]
        N["Node.js<br/>ứng dụng Next.js :3000"]
        subgraph DK["Docker"]
            P[("PostgreSQL :5440")]
        end
        V[("volume elearning-db-data")]
        U[/"uploads/"/]
    end
    N --> P
    P --- V
    N --- U
```

| Chủ đề | Hiện tại |
|---|---|
| Để phát triển | `npm run up`: tạo `.env`, bật PostgreSQL bằng Docker Compose, sinh Prisma Client, áp migration, nạp dữ liệu mẫu, chạy dev server |
| Để demo | `npm run docker:up`: chạy cả hệ thống trong Docker. Thứ tự: `db` sẵn sàng → `migrate` áp migration, nạp dữ liệu mẫu rồi thoát → `app` chạy bản production. Hai cách dùng chung một CSDL nhưng thư mục file tải lên khác nhau |
| Cấu hình | Biến môi trường trong `.env` (mẫu ở `.env.example`): kết nối CSDL, khoá Auth.js, khoá Stripe, thư mục và giới hạn file tải lên |
| Dữ liệu bền vững | Volume `elearning-db-data`; file tải lên ở thư mục `uploads/` (khi phát triển) hoặc volume `elearning-uploads` (khi chạy trong Docker) |
| Chưa làm | Chưa triển khai online — ngoài phạm vi giai đoạn này |

## 13. Kiểm thử và chất lượng

| Lớp | Công cụ | Kiểm tra gì | Lệnh |
|---|---|---|---|
| Tĩnh | ESLint, TypeScript, Prettier | Lỗi cú pháp, kiểu dữ liệu, định dạng; **import sai tầng** (mục 4.2); enum nghiệp vụ khớp enum CSDL | `npm run check` |
| Đơn vị và tích hợp | Vitest | Hàm tiện ích, service, quy tắc nghiệp vụ, phân quyền | `npm run test` |
| Đầu cuối | Playwright (máy tính và điện thoại) | Luồng chính và kịch bản nghiệm thu `AT-xx` trên trình duyệt; tự nạp dữ liệu mẫu trước và dọn dữ liệu `E2E…` sau khi chạy. `test:e2e:prod` chạy trên bản build và CSDL riêng `elearning_e2e` | `npm run test:e2e`, `npm run test:e2e:prod` |
| Tự động khi push / mở PR, hoặc chạy bằng tay | GitHub Actions (có PostgreSQL để chạy test tích hợp; `workflow_dispatch` để chạy tay cho nhánh bất kỳ) | Lint, typecheck, format, migration, unit và integration test, build | ✅ bật từ 23/11 |

## 14. Các quyết định kiến trúc

| # | Quyết định | Lý do | Đánh đổi |
|---|---|---|---|
| 1 | Một ứng dụng Next.js nguyên khối, không tách backend | Nhóm nhỏ, hạn ngắn, chạy trên một máy | Khó tách thành nhiều dịch vụ về sau — không cần cho đồ án |
| 2 | Tách tầng nghiệp vụ `src/server` khỏi tầng giao diện | Quy tắc nghiệp vụ nằm một chỗ, test được bằng Vitest | Thêm một lớp gọi hàm |
| 3 | Server Action cho thao tác ghi, không dựng REST API riêng | Ít mã hơn, dùng chung kiểu dữ liệu | Không có API cho ứng dụng khác gọi — ngoài phạm vi |
| 4 | Không bật Cache Components của Next.js 16 | Gần như mọi trang phụ thuộc phiên đăng nhập và CSDL; render theo từng yêu cầu đơn giản và luôn đúng | Không tận dụng được bộ nhớ đệm; chấp nhận với quy mô đồ án |
| 5 | PostgreSQL + Prisma 7, migration là cách duy nhất đổi CSDL | Nhiều quan hệ và transaction; lịch sử thay đổi rõ ràng | Prisma 7 bắt buộc dùng driver adapter, cấu hình khác các bản cũ |
| 6 | Kiểm tra quyền ở tầng nghiệp vụ, `proxy.ts` chỉ chặn sớm | Server action có thể bị gọi trực tiếp | Mỗi hàm phải tự gọi kiểm tra quyền; có test cho từng vai trò |
| 7 | Tiền lưu bằng số nguyên đồng | VND không có phần lẻ; tránh sai số số thực | PO xác nhận ngày 02/12 (Q-82) |
| 8 | File lưu ở thư mục `uploads/` trên máy | Không cần dịch vụ lưu trữ khi chỉ chạy trên máy cá nhân | Phải đổi sang lưu trữ đám mây nếu triển khai online |
| 9 | Không có tiến trình chạy nền; việc theo thời gian được tính khi đọc | Ít thành phần phải chạy và phải giải thích | Trạng thái lớp chỉ được cập nhật khi có người truy cập |
| 10 | Kích hoạt đơn chỉ qua webhook của Stripe | Trình duyệt có thể đóng trước khi quay lại trang | Khi chạy trên máy cá nhân phải dùng Stripe CLI để chuyển tiếp webhook |
| 11 | Auth.js v5 (bản beta 5.0.0-beta.32) với đăng nhập email + mật khẩu, phiên JWT | Bản duy nhất của Auth.js hỗ trợ Next.js 16; không cần bảng phiên trong CSDL | Là bản beta; phiên JWT không thu hồi được nên mỗi request đọc lại trạng thái tài khoản trong CSDL |
| 12 | Service nhận `actor` làm tham số và tự gọi `assertRole` | Test được phân quyền bằng Vitest mà không cần trình duyệt hay cookie | Mỗi service phải nhớ gọi kiểm tra quyền |
| 13 | Form trả lại dữ liệu vừa nhập trong kết quả action (`values`) | React 19 xoá trắng form sau mỗi lần gửi; không có trường mật khẩu trong dữ liệu trả lại | Thêm một bước trong mỗi form |
| 14 | Kiến trúc 3 lớp có lớp truy cập dữ liệu riêng (repository) và DTO; chỉ repository dùng Prisma (Sprint 2) | PO chọn ở Q-78 → Q-80; lớp nghiệp vụ không phụ thuộc Prisma, thấy rõ ranh giới khi chấm đồ án | Thêm một lớp gọi hàm và các kiểu DTO; truyền `ctx` qua tham số khi cần transaction |
| 15 | Kiểm tra phân tầng bằng luật `no-restricted-imports` của ESLint, không dùng thư viện riêng | Chạy sẵn trong `npm run check` và CI; thông báo lỗi tiếng Việt chỉ rõ cách sửa | Không bắt được `import()` động; test được miễn luật |
| 16 | Giữ tên thư mục theo 3 lớp, không đổi sang Model / View / Controller | Next.js bắt buộc `src/app/`; đổi tên sát hạn nộp dễ gây lỗi (Q-93) | Người quen MVC cần đọc bảng đối chiếu ở mục 4.4 |
| 17 | Giỏ đăng ký lưu trong cookie HttpOnly chỉ gồm mã lớp; giá luôn tính lại ở server | Không cần bảng giỏ hàng trong ERD; trình duyệt không gửi được giá giả | Giỏ mất khi đổi trình duyệt; tối đa 10 lớp |
| 18 | Chốt sĩ số, huỷ lớp, hoàn tiền, kết thúc lớp chạy trong `settleClasses()`, được gọi khi mở trang công khai, trang học viên, trang lớp của Admin và giảng viên (tiếp tục quyết định 9) | Không cần tiến trình chạy nền; kết quả đúng ngay khi có người xem | Trang đầu tiên sau ngày khai giảng chạy thêm một transaction; mã hoàn tiền `REFUND-<lớp>-<dòng>` là duy nhất nên chạy lại không hoàn hai lần |
| 19 | Giá đơn chưa thanh toán tính lại lúc thanh toán; trình duyệt gửi kèm số tiền đã thấy, lệch thì từ chối (BR-29) | Học viên luôn thấy giá mới trước khi trả khi khuyến mãi vừa hết | Thêm một lần tải lại trang khi giá đổi |
| 20 | Nạp Excel gọi lại đúng hàm service của giao diện (mở lớp, tạo tài khoản, ghi khoản chi, tặng voucher) với tham số `ctx` tuỳ chọn; cả file chạy trong một transaction dài (`runLongTransaction`), mỗi dòng sau một `SAVEPOINT` (S4) | Quy tắc nghiệp vụ không bị viết hai lần (BR-33); dòng lỗi CSDL không làm hỏng việc kiểm tra các dòng sau; xem trước = chạy thật rồi huỷ | Xem trước tốn thời gian như áp dụng; transaction giữ khoá tới hết file (giới hạn 5.000 dòng) |
| 21 | Tải file nạp qua Route Handler `POST /admin/imports/run`, không qua Server Action (S4) | Server Action mặc định chỉ nhận 1 MB, file nạp tới 5 MB; trả về được JSON có danh sách lỗi từng dòng | Kiểm tra quyền vẫn ở service; route tự đổi lỗi thành JSON |
| 22 | PDF thống kê vẽ bằng pdfkit trên server với font Roboto; biểu đồ vẽ lại bằng lệnh pdfkit, không chụp ảnh trang (S4) | Tiếng Việt đúng dấu, không cần trình duyệt không giao diện; bảng danh sách thì dùng trang in của trình duyệt (nút "In / Lưu PDF") | Biểu đồ PDF và SVG trên trang là hai bản vẽ, dùng chung bảng màu |
| 23 | Mọi kết nối Prisma (ứng dụng, seed, script) đặt phiên `TimeZone=UTC` (`src/lib/pg-options.ts`); giờ Việt Nam chỉ dùng khi hiển thị và khi tính tháng trong SQL (`AT TIME ZONE`) (S4 → S5, TD-18) | Adapter Prisma gửi mốc giờ theo giờ UTC không kèm múi giờ; CSDL Docker đặt `TZ` giờ VN làm giá trị lưu lệch 7 tiếng. Đặt UTC ở phiên kết nối sửa tận gốc mà không đổi cấu hình Docker | Dữ liệu ghi trước khi sửa phải seed lại (`npm run db:reset`, PO đồng ý 07/12) |
| 24 | Không có tiến trình nền: trạng thái đề (chưa mở / đang mở / đã đóng) tính theo giờ server lúc đọc; bài thi / quiz quá giờ được tự nộp khi học viên hoặc giảng viên mở trang, kèm đồng hồ tự nộp ở trình duyệt (S5, G-11) | Đơn giản, không cần cron; giờ chuẩn là giờ server (BR-25); lưu từng câu nên tự nộp không mất bài | Bài quá hạn chỉ được chấm khi có người mở trang; thời gian cho phép trễ 15 giây cho độ trễ mạng |
| 25 | Câu hỏi đang làm bài chỉ gửi id và nội dung phương án; DTO "đang làm" và DTO "kết quả" tách riêng (S5, BR-24) | Không lộ đáp án qua công cụ trình duyệt; test kiểm tra chuỗi JSON không chứa `isCorrect` | Hai DTO cho cùng một bài làm |
| 26 | `proxy.ts` đọc cookie phiên bằng `getToken`, không dùng `auth()` của Auth.js (24/12) | `auth()` ghi lại cookie trong mọi phản hồi, kể cả yêu cầu tải trước, nên có thể khôi phục phiên vừa đăng xuất | Phiên không tự gia hạn: hết 8 giờ thì đăng nhập lại |
| 27 | Bản Docker dùng `output: "standalone"` của Next, chỉ bật khi build image (`NEXT_OUTPUT`); migration và dữ liệu mẫu chạy ở container riêng (24/12, NFR-09) | Image ứng dụng khoảng 250 MB, không chứa công cụ build; ứng dụng chỉ chạy khi CSDL đã đúng phiên bản | Font PDF phải khai báo trong `outputFileTracingIncludes` vì được đọc theo đường dẫn lúc chạy |
| 28 | Header bảo mật đặt tĩnh trong `next.config.ts`, CSP không dùng nonce (24/12, NFR-01) | Áp cho mọi trang mà không phải mở rộng `proxy.ts`, vốn chỉ chạy ở ba khu vực | CSP còn cho phép script nội tuyến |
| 29 | Tên cột khi xuất Excel trùng với file mẫu nạp (24/12, TD-17) | Xuất ra, sửa, nạp lại được ngay | Đổi tên cột phải sửa cả hai bên; có test xuất rồi nạp lại |
| 30 | Quan hệ vai trò → bảng con (`admin`, `teacher`, `student`) nằm ở `accounts/repository.ts` (TD-13) | Là cách lưu trữ của BR-02, không phải quy tắc nghiệp vụ | Thêm vai trò mới phải sửa repository |
