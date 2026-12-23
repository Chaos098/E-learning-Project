// Dời giờ thi của một lớp E2E để kịch bản AT-06 không phải chờ giờ thật; server vẫn tự so giờ mở / đóng như thường.
// Chạy: npx tsx scripts/e2e-exam-time.ts <mã lớp> open|close   ·   chỉ sửa đề của lớp tên "E2E…".
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { PG_SESSION_OPTIONS } from "../src/lib/pg-options";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, options: PG_SESSION_OPTIONS }),
});

async function main() {
  const classId = Number(process.argv[2]);
  const justNow = new Date(Date.now() - 1_000);
  const { count } = await db.exam.updateMany({
    where: { classId, class: { name: { startsWith: "E2E" } } },
    data: process.argv[3] === "close" ? { closeAt: justNow } : { openAt: justNow },
  });
  if (count !== 1) throw new Error(`Không có đề thi của lớp E2E mã ${classId}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
