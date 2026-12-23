// Dọn dữ liệu do kịch bản E2E tạo ra (tên môn, lớp, chương trình khuyến mãi bắt đầu bằng "E2E",
// email @e2e.local), giữ nguyên dữ liệu mẫu.
// Được e2e/global-teardown.ts gọi sau khi chạy Playwright; chạy tay: npx tsx scripts/e2e-cleanup.ts
// `--all` (lệnh `npm run db:clean-test`): dọn thêm dữ liệu Vitest còn sót (email @test.local) khi test bị ngắt
// giữa chừng. Không dùng `--all` trong lúc Vitest đang chạy.
import "dotenv/config";

import { rm } from "node:fs/promises";
import path from "node:path";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { PG_SESSION_OPTIONS } from "../src/lib/pg-options";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, options: PG_SESSION_OPTIONS }),
});

const ALL = process.argv.includes("--all");
const testEmail = ALL
  ? { OR: [{ email: { endsWith: "@e2e.local" } }, { email: { endsWith: "@test.local" } }] }
  : { email: { endsWith: "@e2e.local" } };

async function main() {
  const testAdmin = { user: testEmail };
  const courseFilter = { OR: [{ name: { startsWith: "E2E" } }, { admin: testAdmin }] };
  const classFilter = {
    OR: [
      { name: { startsWith: "E2E" } },
      { course: courseFilter },
      { teacher: { user: testEmail } },
      { admin: testAdmin },
    ],
  };
  const lessons = await db.lesson.findMany({
    where: { section: { course: courseFilter }, attachmentUrl: { not: null } },
    select: { attachmentUrl: true },
  });
  const uploadRoot = path.resolve(process.env.UPLOAD_DIR ?? "./uploads");
  for (const lesson of lessons) {
    const file = path.resolve(uploadRoot, lesson.attachmentUrl!);
    if (file.startsWith(uploadRoot + path.sep)) await rm(file, { force: true });
  }
  // Sprint 3: đơn đăng ký, thanh toán, học tập, tiến độ của học viên E2E và của các lớp E2E;
  // chương trình khuyến mãi tên "E2E…". Không đụng tới dữ liệu của học viên mẫu hay của Vitest.
  const e2eStudent = { user: testEmail };
  const detailFilter = { OR: [{ student: e2eStudent }, { class: classFilter }] };
  const enrollmentIds = (
    await db.studentCourseDetail.findMany({ where: detailFilter, select: { enrollmentId: true } })
  ).map((row) => row.enrollmentId);
  const enrollmentFilter = { OR: [{ student: e2eStudent }, { id: { in: enrollmentIds } }] };
  // Sprint 4: voucher mã "E2E…" và voucher trong ví học viên E2E (trỏ tới đơn nên xoá trước đơn).
  const voucherFilter = { OR: [{ code: { startsWith: "E2E" } }, { admin: testAdmin }] };
  await db.studentVoucher.deleteMany({
    where: {
      OR: [{ voucher: voucherFilter }, { student: e2eStudent }, { usedEnrollment: enrollmentFilter }],
    },
  });
  await db.lessonProgress.deleteMany({ where: { detail: detailFilter } });
  await db.studentCourseDetail.deleteMany({
    where: { OR: [detailFilter, { enrollment: enrollmentFilter }] },
  });
  await db.study.deleteMany({ where: { OR: [{ student: e2eStudent }, { class: classFilter }] } });
  await db.payment.deleteMany({ where: { enrollment: enrollmentFilter } });
  await db.enrollment.deleteMany({ where: enrollmentFilter });
  const promotionFilter = { OR: [{ name: { startsWith: "E2E" } }, { admin: testAdmin }] };
  await db.promotionCourse.deleteMany({
    where: { OR: [{ course: courseFilter }, { promotion: promotionFilter }] },
  });
  await db.promotion.deleteMany({ where: promotionFilter });
  await db.voucherCourse.deleteMany({
    where: { OR: [{ voucher: voucherFilter }, { course: courseFilter }] },
  });
  await db.voucher.deleteMany({ where: voucherFilter });
  // Khoản chi ghi chú "E2E…" và lịch sử nạp của file "e2e-…".
  await db.expense.deleteMany({ where: { note: { startsWith: "E2E" } } });
  await db.importLog.deleteMany({ where: { fileName: { startsWith: "e2e-" } } });

  // Sprint 5: bài làm, quiz, câu hỏi của lớp / môn / tài khoản E2E.
  await db.answer.deleteMany({ where: { OR: [{ exam: { class: classFilter } }, { student: e2eStudent }] } });
  // Sprint 6: đề xuất không dạy và báo sai sót của lớp / giảng viên E2E.
  await db.classDeclineRequest.deleteMany({
    where: { OR: [{ class: classFilter }, { teacher: { user: testEmail } }] },
  });
  await db.quizFeedback.deleteMany({
    where: { OR: [{ quiz: { class: classFilter } }, { teacher: { user: testEmail } }] },
  });
  await db.quizResult.deleteMany({
    where: { OR: [{ quiz: { class: classFilter } }, { student: e2eStudent }] },
  });
  await db.quiz.deleteMany({ where: { class: classFilter } });
  // US-45: buổi học của lớp / giảng viên E2E, bảng lương của giảng viên E2E.
  await db.classSession.deleteMany({
    where: { OR: [{ class: classFilter }, { teacher: { user: testEmail } }] },
  });
  await db.salary.deleteMany({ where: { OR: [{ teacher: { user: testEmail } }, { admin: testAdmin }] } });
  await db.exam.deleteMany({ where: { class: classFilter } });
  await db.question.deleteMany({
    where: {
      OR: [
        { course: courseFilter },
        { teacher: { user: testEmail } },
        { description: { startsWith: "E2E" } },
      ],
    },
  });
  await db.class.deleteMany({ where: classFilter });
  await db.course.deleteMany({ where: courseFilter });
  const users = await db.user.deleteMany({ where: testEmail });
  console.log(`Đã dọn dữ liệu ${ALL ? "E2E và Vitest" : "E2E"} (${users.count} tài khoản).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
