import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "@/generated/prisma/client";
import { PG_SESSION_OPTIONS } from "@/lib/pg-options";

// Dùng một PrismaClient duy nhất cho cả tiến trình (tránh mở quá nhiều kết nối khi hot reload).
// `models` ghi lại danh sách bảng của client đã lưu: sau `prisma generate` (thêm bảng mới) mà dev server chưa
// khởi động lại thì client cũ trong globalThis không có bảng mới, nên tạo client mới thay vì dùng lại.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient; prismaModels?: string };

const MODELS = Object.values(Prisma.ModelName).join(",");

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL, options: PG_SESSION_OPTIONS });
  return new PrismaClient({ adapter });
}

function sharedClient(): PrismaClient {
  const cached = globalForPrisma.prisma;
  if (cached && globalForPrisma.prismaModels === MODELS) return cached;
  if (cached) void cached.$disconnect();
  return createClient();
}

export const db = sharedClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
  globalForPrisma.prismaModels = MODELS;
}
