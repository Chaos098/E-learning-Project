# E-Learning

Ứng dụng web học trực tuyến cho trung tâm đào tạo — đồ án môn Công nghệ phần mềm. Quản trị viên tạo môn học, mở lớp và phân công giảng viên; học viên đăng ký lớp, thanh toán, học bài, làm quiz và thi cuối kỳ; giảng viên soạn câu hỏi, chấm bài và nhận lương.

## Yêu cầu

- [Node.js](https://nodejs.org) 22 trở lên
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (đang chạy)

## Chạy trên máy cá nhân

```bash
npm run up
```

Lệnh này tạo file `.env` (tự sinh `AUTH_SECRET`), cài thư viện, bật PostgreSQL trong Docker (cổng 5440), áp migration, nạp dữ liệu mẫu nếu CSDL còn trống rồi chạy ứng dụng ở http://localhost:3000.

### Chạy cả hệ thống trong Docker

Dùng khi demo, không cần cài thư viện trên máy:

```bash
npm run docker:up
```

Lệnh này đóng gói ứng dụng, bật CSDL, áp migration, nạp dữ liệu mẫu rồi mở ứng dụng ở http://localhost:3000 (đổi cổng bằng `APP_PORT` trong `.env`). Lần đầu mất vài phút. Dừng bằng `npm run docker:down`; dữ liệu vẫn được giữ.

Nếu lệnh đứng yên ở dòng `load metadata for docker.io/library/node`, Docker Desktop đang chờ quyền đọc mật khẩu đã lưu: khởi động lại Docker Desktop rồi chạy lại.

## Tài khoản mẫu

Dữ liệu mẫu (`prisma/seed.ts`) dùng chung mật khẩu **`matkhau123`** — chỉ dùng trên máy cá nhân.

| Vai trò | Email |
|---|---|
| Admin | `admin@elearning.local` |
| Giảng viên | `gv.tranb@elearning.local`, `gv.lec@elearning.local`, `gv.phamd@elearning.local` |
| Học viên | `hv01@elearning.local` → `hv10@elearning.local` |

Từ lần sau chỉ cần:

```bash
npm run db:up
```

```bash
npm run dev
```

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run check` | Lint, typecheck, kiểm tra format và unit test |
| `npm run test` | Unit test và test tích hợp (Vitest); test tích hợp cần CSDL đang chạy |
| `npm run test:e2e` | Kiểm thử trên trình duyệt (Playwright, cổng 3100); lần đầu chạy `npx playwright install chromium`. Phải tắt `npm run dev` trước vì Next 16 không cho chạy hai dev server trong cùng thư mục |
| `npm run test:e2e:prod` | Như trên nhưng chạy trên bản `npm run build` và CSDL riêng `elearning_e2e` (tạo mới mỗi lần), không phụ thuộc dữ liệu demo; không cần tắt `npm run dev`. Chưa tải Chromium thì tự dùng Google Chrome đã cài. **Chạy trước khi merge** |
| `npm run db:migrate` | Tạo và áp migration sau khi sửa `prisma/schema.prisma` |
| `npm run db:seed` | Nạp dữ liệu mẫu. CSDL trống thì nạp đủ; CSDL đã có dữ liệu thì chỉ thêm phần còn thiếu (khuyến mãi mẫu; lớp đã kết thúc, đang học, sắp khai giảng; giao dịch nhiều tháng; câu hỏi, đề thi, quiz; voucher; khoản chi; chấm công). Chạy lại nhiều lần không bị trùng |
| `npm run db:clean-test` | Dọn dữ liệu test còn sót (email `@e2e.local`, `@test.local`, môn / lớp / khuyến mãi tên "E2E…") khi test bị ngắt giữa chừng. Không chạy khi test đang chạy |
| `npm run db:reset` | **Xoá toàn bộ CSDL**, chạy lại migration và nạp dữ liệu mẫu từ đầu. Chỉ dùng khi muốn làm lại dữ liệu demo sạch |
| `npm run db:studio` | Xem dữ liệu bằng Prisma Studio |
| `npm run db:down` | Tắt PostgreSQL |
| `npm run docker:up` / `docker:down` | Bật / tắt cả ứng dụng và CSDL trong Docker |

## CI trên GitHub Actions

File [.github/workflows/ci.yml](.github/workflows/ci.yml) chạy: PostgreSQL, migration, lint, typecheck, kiểm tra format, Vitest, build. Kịch bản Playwright chỉ chạy trên máy.

| Khi nào | CI chạy |
|---|---|
| Mở PR hoặc push thêm commit vào nhánh đang có PR | Tự động |
| Push hoặc merge vào `main` | Tự động |
| Nhánh bất kỳ, khi cần | Bằng tay: nút **Run workflow** ở tab Actions, hoặc `gh workflow run CI --ref <tên-nhánh>` |

Xem kết quả: `gh pr checks`, `gh run list`, `gh run watch`. CI lỗi: `gh run view --log-failed`, sửa rồi chạy `npm run check && npm run build` trên máy trước khi push lại.

## Công nghệ

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 + shadcn/ui · PostgreSQL 17 · Prisma 7 · Auth.js v5 · Zod · Vitest · Playwright

Thanh toán hiện là **giả lập**; Stripe chế độ test chờ khoá (TD-02).

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [PLAN.md](PLAN.md) | Kế hoạch sprint, backlog, tiến độ |
| [docs/requirement.md](docs/requirement.md) | Đặc tả yêu cầu: user story, quy tắc nghiệp vụ |
| [docs/user-guide.md](docs/user-guide.md) | Hướng dẫn sử dụng theo vai trò |
| [docs/demo-script.md](docs/demo-script.md) | Kịch bản demo cho buổi bảo vệ |
| [docs/nfr-review.md](docs/nfr-review.md) | Kết quả rà soát yêu cầu phi chức năng, số liệu đo tải |
| [docs/architecture.md](docs/architecture.md) | Cấu trúc hệ thống: thành phần, các tầng, phân hệ, luồng xử lý |
| [So_do_CSDL.drawio](So_do_CSDL.drawio) | Sơ đồ CSDL (ERD v1.3, 36 bảng), mở bằng draw.io |
| [docs/database/data-dictionary.md](docs/database/data-dictionary.md) | Từ điển dữ liệu |
| [docs/ui/wireframes.md](docs/ui/wireframes.md) | Sơ đồ màn hình và wireframe |
| [CLAUDE.md](CLAUDE.md) | Quy ước làm việc với Claude Code |

## Biến môi trường

Xem [.env.example](.env.example). Khoá Stripe chỉ dùng loại test (`sk_test_…`, `pk_test_…`) và chỉ đặt trong `.env`, không commit.
