// Lớp truy cập dữ liệu — hạ tầng dùng chung cho mọi repository (NFR-13).
// Chỉ thư mục `src/server/data/` và các file `repository.ts` được import Prisma và `@/lib/db`.
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

/**
 * Kết nối dùng cho một lần đọc / ghi: hoặc kết nối chung, hoặc transaction đang mở.
 * Lớp nghiệp vụ chỉ cầm kiểu này như một "thẻ" để truyền lại cho repository, không gọi trực tiếp.
 */
export type DbContext = Prisma.TransactionClient;

/** Kết nối để repository dùng: transaction nếu có, không thì kết nối chung. */
export function conn(ctx?: DbContext): DbContext {
  return ctx ?? db;
}

/**
 * Chạy nhiều thao tác ghi trong một transaction (NFR-03). Lỗi ở bất kỳ bước nào thì không ghi gì.
 * Lớp nghiệp vụ gọi hàm này và truyền `ctx` cho từng hàm repository.
 */
export function runInTransaction<T>(work: (ctx: DbContext) => Promise<T>): Promise<T> {
  return db.$transaction(work);
}

/**
 * Chạy `work` trong transaction `ctx` nếu nơi gọi đã mở sẵn (ví dụ nạp Excel cả file trong một transaction, US-63),
 * không thì mở transaction mới.
 */
export function withTransaction<T>(
  ctx: DbContext | undefined,
  work: (ctx: DbContext) => Promise<T>,
): Promise<T> {
  return ctx ? work(ctx) : runInTransaction(work);
}

/** Transaction cho thao tác dài (nạp tới 5.000 dòng Excel): nới thời gian chờ mặc định 5 giây. */
export function runLongTransaction<T>(work: (ctx: DbContext) => Promise<T>): Promise<T> {
  return db.$transaction(work, { maxWait: 10_000, timeout: 120_000 });
}
