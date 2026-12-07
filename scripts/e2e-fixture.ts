// Dựng dữ liệu cho kịch bản E2E thi cuối kỳ và quiz (AT-06, AT-07): một môn "E2E…" có 2 chương, một lớp "E2E…" đã
// khai giảng 3 ngày trước (giao diện không mở được lớp như vậy vì BR-35), giảng viên mẫu gv.tranb, đề thi DISABLED,
// hai học viên @e2e.local: một trả đủ, một mới cọc. In JSON ra stdout. Dữ liệu được scripts/e2e-cleanup.ts dọn.
// Chạy: npx tsx scripts/e2e-fixture.ts <hậu tố> [payroll]
// `payroll` (AT-08): 3 giảng viên @e2e.local (hệ số 1,0 / 1,5 / 2,0), mỗi người một lớp "E2E…" đã học trong tháng
// trước với 4 buổi 18:00 – 20:00 đã chấm công; giảng viên thứ 2 vào trễ 15 phút một buổi.
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";
import { PG_SESSION_OPTIONS } from "../src/lib/pg-options";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, options: PG_SESSION_OPTIONS }),
});
const DEMO_PASSWORD = "matkhau123";
const DAY_MS = 86_400_000;

function vnDate(days: number): Date {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  return new Date(new Date(`${today}T00:00:00Z`).getTime() + days * DAY_MS);
}

async function payroll(suffix: string) {
  const admin = await db.user.findUniqueOrThrow({ where: { email: "admin@elearning.local" } });
  const course = await db.course.create({
    data: { adminId: admin.id, name: `E2E Lương ${suffix}`, status: "PUBLISHED" },
  });
  const today = vnDate(0);
  const firstOfLastMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
  const hashedPwd = await hashPassword(DEMO_PASSWORD);
  const teachers: { email: string; coefficient: string }[] = [];
  for (const [index, coefficient] of ["1.00", "1.50", "2.00"].entries()) {
    const email = `gv-${index + 1}-${suffix}@e2e.local`;
    const user = await db.user.create({
      data: {
        email,
        name: `GV E2E ${index + 1} ${suffix}`,
        hashedPwd,
        role: "TEACHER",
        teacher: { create: { salaryCoefficient: coefficient } },
      },
    });
    const klass = await db.class.create({
      data: {
        courseId: course.id,
        teacherId: user.id,
        adminId: admin.id,
        name: `E2E-L${index + 1}-${suffix}`.slice(0, 20),
        status: "FINISHED",
        tuitionFee: 1_000_000,
        depositAmount: 200_000,
        minStudents: 1,
        maxStudents: 30,
        startDate: firstOfLastMonth,
        endDate: new Date(firstOfLastMonth.getTime() + 20 * DAY_MS),
        exam: { create: { adminId: admin.id } },
      },
    });
    // 4 buổi vào các ngày 2, 4, 6, 8 của tháng trước, 18:00 – 20:00 giờ VN.
    await db.classSession.createMany({
      data: [1, 3, 5, 7].map((offset, n) => {
        const startsAt = new Date(firstOfLastMonth.getTime() + offset * DAY_MS + 11 * 3_600_000);
        const endsAt = new Date(startsAt.getTime() + 2 * 3_600_000);
        const late = index === 1 && n === 0 ? 15 : 0;
        return {
          classId: klass.id,
          teacherId: user.id,
          startsAt,
          endsAt,
          checkInAt: new Date(startsAt.getTime() + late * 60_000),
          checkOutAt: endsAt,
        };
      }),
    });
    teachers.push({ email, coefficient });
  }
  const month = firstOfLastMonth.toISOString().slice(0, 7);
  console.log(JSON.stringify({ month, teachers }));
}

async function main() {
  const suffix = process.argv[2] ?? Date.now().toString(36);
  if (process.argv[3] === "payroll") return payroll(suffix);
  const admin = await db.user.findUniqueOrThrow({ where: { email: "admin@elearning.local" } });
  const teacher = await db.user.findUniqueOrThrow({ where: { email: "gv.tranb@elearning.local" } });
  const course = await db.course.create({
    data: {
      adminId: admin.id,
      name: `E2E Thi ${suffix}`,
      status: "PUBLISHED",
      sections: {
        create: [1, 2].map((orderNo) => ({
          name: `Chương ${orderNo}`,
          orderNo,
          lessons: { create: { title: `Bài ${orderNo}.1`, orderNo: 1, content: "Nội dung" } },
        })),
      },
    },
  });
  const klass = await db.class.create({
    data: {
      courseId: course.id,
      teacherId: teacher.id,
      adminId: admin.id,
      name: `E2E-T-${suffix}`.slice(0, 20),
      status: "ONGOING",
      tuitionFee: 1_000_000,
      depositAmount: 200_000,
      minStudents: 1,
      maxStudents: 30,
      startDate: vnDate(-3),
      endDate: vnDate(60),
      exam: { create: { adminId: admin.id } },
    },
  });
  const hashedPwd = await hashPassword(DEMO_PASSWORD);
  const students: Record<string, string> = {};
  for (const plan of ["PAID", "DEPOSITED"] as const) {
    const email = `hv-${plan.toLowerCase()}-${suffix}@e2e.local`;
    const user = await db.user.create({
      data: {
        email,
        name: `HV ${plan === "PAID" ? "Trả đủ" : "Mới cọc"} ${suffix}`,
        hashedPwd,
        role: "STUDENT",
        student: { create: {} },
      },
    });
    await db.enrollment.create({
      data: {
        studentId: user.id,
        tuition: 1_000_000,
        deposit: 200_000,
        status: plan,
        paymentPlan: plan === "PAID" ? "FULL" : "DEPOSIT",
        originalTotal: 1_000_000,
        details: {
          create: {
            studentId: user.id,
            classId: klass.id,
            tuitionFee: 1_000_000,
            depositFee: 200_000,
            finalFee: 1_000_000,
            status: "STUDYING",
          },
        },
      },
    });
    students[plan] = email;
  }
  console.log(
    JSON.stringify({
      courseId: course.id,
      courseName: course.name,
      classId: klass.id,
      className: klass.name,
      paidEmail: students.PAID,
      depositedEmail: students.DEPOSITED,
    }),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
