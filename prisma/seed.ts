// Dữ liệu mẫu để demo (T-1.2). Chạy: npm run db:seed
// Chỉ nạp khi CSDL chưa có tài khoản nào, nên chạy lại nhiều lần không bị trùng.
// Mọi tài khoản mẫu dùng chung mật khẩu DEMO_PASSWORD — chỉ dùng trên máy cá nhân.
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { todayDate } from "../src/lib/format";
import { hashPassword } from "../src/lib/password";
import { generateSessions } from "../src/server/shared/payroll";
import { PG_SESSION_OPTIONS } from "../src/lib/pg-options";

export const DEMO_PASSWORD = "matkhau123";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, options: PG_SESSION_OPTIONS }),
});

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

const COURSES = [
  {
    name: "Lập trình Python cơ bản",
    description: "Làm quen với Python: biến, kiểu dữ liệu, câu lệnh điều kiện, vòng lặp, hàm và xử lý file.",
    status: "PUBLISHED" as const,
    sections: [
      {
        name: "Làm quen với Python",
        lessons: ["Cài đặt Python và VS Code", "Chương trình đầu tiên", "Biến và kiểu dữ liệu"],
      },
      { name: "Cấu trúc điều khiển", lessons: ["Câu lệnh if", "Vòng lặp for và while"] },
      { name: "Hàm và module", lessons: ["Định nghĩa hàm", "Module và gói"] },
    ],
  },
  {
    name: "Cơ sở dữ liệu",
    description: "Mô hình quan hệ, thiết kế ERD, chuẩn hoá và truy vấn SQL với PostgreSQL.",
    status: "PUBLISHED" as const,
    sections: [
      { name: "Mô hình quan hệ", lessons: ["Bảng, khoá chính, khoá ngoại", "Sơ đồ ERD"] },
      { name: "Truy vấn SQL", lessons: ["SELECT và WHERE", "JOIN", "GROUP BY và HAVING"] },
    ],
  },
  {
    name: "Thiết kế web với HTML và CSS",
    description: "Xây dựng trang web tĩnh, bố cục responsive bằng Flexbox và Grid.",
    status: "PUBLISHED" as const,
    sections: [
      { name: "HTML", lessons: ["Cấu trúc trang HTML", "Form và bảng"] },
      { name: "CSS", lessons: ["Bộ chọn và hộp", "Flexbox", "Grid và responsive"] },
    ],
  },
  {
    name: "Kiểm thử phần mềm",
    description: "Môn học đang soạn nội dung, chưa mở cho học viên.",
    status: "DRAFT" as const,
    sections: [{ name: "Tổng quan kiểm thử", lessons: ["Các mức kiểm thử"] }],
  },
];

/**
 * Khuyến mãi mẫu (Sprint 3, US-51 → US-53): môn Python giảm 20% (tối đa 500.000 ₫) từ hôm qua tới 10 ngày sau.
 * Chạy riêng với phần trên để CSDL đã có dữ liệu cũ cũng nhận được; chỉ tạo khi chưa có chương trình nào.
 */
async function seedPromotions() {
  if ((await db.promotion.count()) > 0) return;
  const admin = await db.admin.findFirst({ where: { user: { email: "admin@elearning.local" } } });
  const python = await db.course.findFirst({ where: { name: "Lập trình Python cơ bản" } });
  if (!admin || !python) return;
  const now = new Date();
  await db.promotion.create({
    data: {
      adminId: admin.userId,
      name: "Khai giảng tháng 12",
      description: "Giảm 20% học phí các lớp Python khi trả đủ.",
      discountType: "PERCENT",
      discountValue: 20,
      maxDiscount: 500_000,
      startAt: addDays(now, -1),
      endAt: addDays(now, 10),
      status: "PUBLISHED",
      courses: { create: [{ courseId: python.id }] },
    },
  });
  console.log("Đã nạp khuyến mãi mẫu: Khai giảng tháng 12 (Python −20%).");
}

type Tx = Prisma.TransactionClient;
type DemoClass = { id: number; name: string; courseId: number; tuitionFee: number; depositAmount: number };
type DemoPromotion = { id: number; discountValue: number; maxDiscount: number | null } | null;

/** Mã lớp → bài học của môn theo thứ tự chương, bài. */
async function lessonIdsOf(tx: Tx, courseId: number): Promise<number[]> {
  const lessons = await tx.lesson.findMany({
    where: { section: { courseId } },
    orderBy: [{ section: { orderNo: "asc" } }, { orderNo: "asc" }],
    select: { id: true },
  });
  return lessons.map((lesson) => lesson.id);
}

/**
 * Một đơn mẫu một lớp: giá như lúc đăng ký, các giao dịch đã thanh toán, quyền vào lớp và bài đã học.
 * Số tiền tính đúng quy tắc của hệ thống (BR-27: chỉ đơn trả đủ được khuyến mãi).
 */
async function demoEnrollment(
  tx: Tx,
  input: {
    studentId: number;
    klass: DemoClass;
    plan: "FULL" | "DEPOSIT";
    promotion?: DemoPromotion;
    payments: { type: "FULL" | "DEPOSIT" | "REMAINDER"; at: Date }[];
    status: "DEPOSITED" | "PAID";
    detailStatus: "STUDYING" | "COMPLETED";
    lessonsDone: number;
    enrolledAt: Date;
  },
) {
  const { klass, promotion } = input;
  const discount =
    input.plan === "FULL" && promotion
      ? Math.min(
          Math.floor((klass.tuitionFee * promotion.discountValue) / 100),
          promotion.maxDiscount ?? Infinity,
        )
      : 0;
  const finalFee = klass.tuitionFee - discount;
  const depositFee = Math.min(klass.depositAmount, klass.tuitionFee);
  const enrollment = await tx.enrollment.create({
    data: {
      studentId: input.studentId,
      paymentPlan: input.plan,
      originalTotal: klass.tuitionFee,
      discountTotal: discount,
      tuition: finalFee,
      deposit: input.plan === "DEPOSIT" ? depositFee : 0,
      status: input.status,
      dateEnroll: input.enrolledAt,
    },
  });
  const lessons = await lessonIdsOf(tx, klass.courseId);
  const done = lessons.slice(0, input.lessonsDone);
  const detail = await tx.studentCourseDetail.create({
    data: {
      enrollmentId: enrollment.id,
      studentId: input.studentId,
      classId: klass.id,
      tuitionFee: klass.tuitionFee,
      depositFee,
      discountAmount: discount,
      discountSource: discount > 0 ? "PROMOTION" : "NONE",
      promotionId: discount > 0 && promotion ? promotion.id : null,
      finalFee,
      status: input.detailStatus,
      courseProcess: new Prisma.Decimal(
        lessons.length ? Math.round((done.length / lessons.length) * 10000) / 100 : 0,
      ),
    },
  });
  for (const payment of input.payments) {
    await tx.payment.create({
      data: {
        enrollmentId: enrollment.id,
        amount:
          payment.type === "DEPOSIT"
            ? depositFee
            : payment.type === "REMAINDER"
              ? finalFee - depositFee
              : finalFee,
        paymentType: payment.type,
        method: "SIMULATED",
        transactionCode: `DEMO-${klass.name}-${input.studentId}-${payment.type}`,
        status: "SUCCEEDED",
        paidAt: payment.at,
        description: "Dữ liệu demo",
      },
    });
  }
  await tx.study.create({ data: { studentId: input.studentId, classId: klass.id } });
  for (const [index, lessonId] of done.entries()) {
    await tx.lessonProgress.create({
      data: { detailId: detail.id, lessonId, completedAt: addDays(input.enrolledAt, index + 1) },
    });
  }
}

/**
 * Dữ liệu demo cho buổi bảo vệ (TD-15, nhóm D): ngày tính theo hôm nay nên lúc nào nạp cũng hợp lệ.
 * - PY-00 (Python) và DB-00 (CSDL) đã kết thúc, có học viên học xong và giao dịch trong 3 tháng gần đây (để thống kê).
 * - Lớp Python sắp khai giảng có đủ 5 học viên (3 trả đủ giá khuyến mãi, 2 mới cọc) nên sẽ mở lớp, không bị huỷ.
 * - WEB-02 nhận đăng ký, thay cho WEB-01.
 * Chỉ nạp một lần: đã có lớp PY-00 thì bỏ qua.
 */
async function seedDemo() {
  if (await db.class.findFirst({ where: { name: "PY-00" } })) return;
  const admin = await db.admin.findFirst({ where: { user: { email: "admin@elearning.local" } } });
  const teachers = await db.teacher.findMany({
    where: {
      user: {
        email: { in: ["gv.tranb@elearning.local", "gv.lec@elearning.local", "gv.phamd@elearning.local"] },
      },
    },
    include: { user: { select: { email: true } } },
  });
  const teacher = (email: string) => teachers.find((item) => item.user.email === email)!.userId;
  const students = await db.student.findMany({
    where: { user: { email: { endsWith: "@elearning.local", startsWith: "hv" } } },
    include: { user: { select: { email: true } } },
  });
  const student = (n: number) =>
    students.find((item) => item.user.email === `hv${String(n).padStart(2, "0")}@elearning.local`)!.userId;
  const python = await db.course.findFirst({ where: { name: "Lập trình Python cơ bản" } });
  const database = await db.course.findFirst({ where: { name: "Cơ sở dữ liệu" } });
  const web = await db.course.findFirst({ where: { name: "Thiết kế web với HTML và CSS" } });
  if (!admin || teachers.length < 3 || students.length < 10 || !python || !database || !web) {
    console.log("Thiếu dữ liệu mẫu gốc — bỏ qua dữ liệu demo.");
    return;
  }
  const promotion = await db.promotion.findFirst({
    where: { name: "Khai giảng tháng 12", status: "PUBLISHED" },
    select: { id: true, discountValue: true, maxDiscount: true, startAt: true, endAt: true },
  });
  const now = new Date();
  const today = todayDate(now);
  const promoRunning = promotion && promotion.startAt <= now && promotion.endAt > now ? promotion : null;

  await db.$transaction(
    async (tx) => {
      const newClass = (data: {
        courseId: number;
        teacherId: number;
        name: string;
        fee: number;
        deposit: number;
        min: number;
        max: number;
        start: Date;
        end: Date;
        status: "UPCOMING" | "FINISHED";
      }) =>
        tx.class.create({
          data: {
            courseId: data.courseId,
            teacherId: data.teacherId,
            adminId: admin.userId,
            name: data.name,
            tuitionFee: data.fee,
            depositAmount: data.deposit,
            minStudents: data.min,
            maxStudents: data.max,
            startDate: data.start,
            endDate: data.end,
            status: data.status,
            dateCreated: addDays(data.start, -21),
            exam: { create: { adminId: admin.userId, status: "DISABLED" } },
          },
        });

      // Lớp đã kết thúc: dữ liệu cho "Môn học của tôi" (đã hoàn thành) và thống kê thu theo tháng.
      const py0 = await newClass({
        courseId: python.id,
        teacherId: teacher("gv.tranb@elearning.local"),
        name: "PY-00",
        fee: 2_000_000,
        deposit: 500_000,
        min: 3,
        max: 30,
        start: addDays(today, -91),
        end: addDays(today, -35),
        status: "FINISHED",
      });
      for (const [index, n] of [6, 7, 8].entries()) {
        await demoEnrollment(tx, {
          studentId: student(n),
          klass: py0,
          plan: "FULL",
          status: "PAID",
          detailStatus: "COMPLETED",
          payments: [{ type: "FULL", at: addDays(today, -100 + index) }],
          lessonsDone: 99,
          enrolledAt: addDays(today, -101 + index),
        });
      }
      const db0 = await newClass({
        courseId: database.id,
        teacherId: teacher("gv.lec@elearning.local"),
        name: "DB-00",
        fee: 1_500_000,
        deposit: 400_000,
        min: 3,
        max: 25,
        start: addDays(today, -60),
        end: addDays(today, -6),
        status: "FINISHED",
      });
      await demoEnrollment(tx, {
        studentId: student(6),
        klass: db0,
        plan: "FULL",
        status: "PAID",
        detailStatus: "COMPLETED",
        payments: [{ type: "FULL", at: addDays(today, -66) }],
        lessonsDone: 99,
        enrolledAt: addDays(today, -67),
      });
      await demoEnrollment(tx, {
        studentId: student(9),
        klass: db0,
        plan: "DEPOSIT",
        status: "PAID",
        detailStatus: "COMPLETED",
        payments: [
          { type: "DEPOSIT", at: addDays(today, -64) },
          { type: "REMAINDER", at: addDays(today, -30) },
        ],
        lessonsDone: 99,
        enrolledAt: addDays(today, -65),
      });
      await demoEnrollment(tx, {
        studentId: student(10),
        klass: db0,
        plan: "FULL",
        status: "PAID",
        detailStatus: "COMPLETED",
        payments: [{ type: "FULL", at: addDays(today, -62) }],
        lessonsDone: 4,
        enrolledAt: addDays(today, -63),
      });

      // Lớp Python sắp khai giảng có đủ sĩ số tối thiểu (5): PY-01 nếu còn nhận đăng ký, không thì mở PY-03.
      let upcoming = await tx.class.findFirst({
        where: { name: "PY-01", courseId: python.id, status: "UPCOMING", startDate: { gt: today } },
      });
      upcoming ??= await newClass({
        courseId: python.id,
        teacherId: teacher("gv.tranb@elearning.local"),
        name: "PY-03",
        fee: 2_000_000,
        deposit: 500_000,
        min: 5,
        max: 30,
        start: addDays(today, 14),
        end: addDays(today, 70),
        status: "UPCOMING",
      });
      for (const [index, n] of [1, 2, 3].entries()) {
        await demoEnrollment(tx, {
          studentId: student(n),
          klass: upcoming,
          plan: "FULL",
          promotion: promoRunning,
          status: "PAID",
          detailStatus: "STUDYING",
          payments: [{ type: "FULL", at: new Date(now.getTime() - (index + 1) * 3_600_000) }],
          lessonsDone: n === 1 ? 2 : 0,
          enrolledAt: new Date(now.getTime() - (index + 2) * 3_600_000),
        });
      }
      for (const [index, n] of [4, 5].entries()) {
        await demoEnrollment(tx, {
          studentId: student(n),
          klass: upcoming,
          plan: "DEPOSIT",
          status: "DEPOSITED",
          detailStatus: "STUDYING",
          payments: [{ type: "DEPOSIT", at: addDays(today, -3 + index) }],
          lessonsDone: 0,
          enrolledAt: addDays(today, -3 + index),
        });
      }

      // Lớp web mới nhận đăng ký, thay cho WEB-01 đã bị tự huỷ.
      await newClass({
        courseId: web.id,
        teacherId: teacher("gv.phamd@elearning.local"),
        name: "WEB-02",
        fee: 1_800_000,
        deposit: 450_000,
        min: 3,
        max: 25,
        start: addDays(today, 21),
        end: addDays(today, 63),
        status: "UPCOMING",
      });
    },
    { timeout: 60_000 },
  );
  console.log(
    "Đã nạp dữ liệu demo: PY-00, DB-00 đã kết thúc; lớp Python sắp khai giảng đủ 5 học viên; WEB-02.",
  );
}

/**
 * US-45 (ERD v1.3): mức lương theo giờ 150.000 ₫ từ 01/01/2026 và chấm công tháng trước cho các lớp đã học trong
 * tháng đó (Thứ 2, 4, 6, 18:00 – 20:00): đa số đúng giờ, vài buổi vào trễ 10 phút, một buổi quên "Ra ca" (để demo
 * Admin xem lại). Chỉ nạp một lần: đã có mức lương thì bỏ qua.
 */
async function seedPayroll() {
  if ((await db.salaryConfig.count()) > 0) return;
  const admin = await db.user.findUniqueOrThrow({ where: { email: "admin@elearning.local" } });
  await db.salaryConfig.create({
    data: { adminId: admin.id, effectiveFrom: new Date("2026-01-01T00:00:00Z"), hourlyRate: 150_000 },
  });
  const today = todayDate();
  const firstOfThisMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const firstOfLastMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
  const lastOfLastMonth = addDays(firstOfThisMonth, -1);
  const classes = await db.class.findMany({
    where: {
      status: { in: ["ONGOING", "FINISHED"] },
      startDate: { lte: lastOfLastMonth },
      endDate: { gte: firstOfLastMonth },
    },
    select: { id: true, teacherId: true, startDate: true, endDate: true },
  });
  let count = 0;
  for (const klass of classes) {
    const from = klass.startDate > firstOfLastMonth ? klass.startDate : firstOfLastMonth;
    const to = klass.endDate < lastOfLastMonth ? klass.endDate : lastOfLastMonth;
    const sessions = generateSessions(from, to, [2, 4, 6], 18 * 60, 20 * 60);
    await db.classSession.createMany({
      data: sessions.map((session, index) => {
        const late = index % 4 === 1 ? 10 : 0;
        const forgot = index === sessions.length - 1 && count === 0;
        return {
          classId: klass.id,
          teacherId: klass.teacherId,
          ...session,
          checkInAt: new Date(session.startsAt.getTime() + (late - 5) * 60_000),
          checkOutAt: forgot ? null : new Date(session.endsAt.getTime() + 3 * 60_000),
        };
      }),
    });
    count += sessions.length;
  }
  console.log(`Đã nạp lương mẫu: 150.000 ₫ / giờ từ 01/01/2026, ${count} buổi chấm công tháng trước.`);
}

async function main() {
  const userCount = await db.user.count();
  if (userCount > 0) {
    console.log(`CSDL đã có ${userCount} tài khoản — bỏ qua dữ liệu mẫu.`);
    await seedPromotions();
    await seedDemo();
    await seedPayroll();
    return;
  }

  const hashedPwd = await hashPassword(DEMO_PASSWORD);

  await db.$transaction(
    async (tx) => {
      const admin = await tx.user.create({
        data: {
          email: "admin@elearning.local",
          name: "Quản trị viên",
          hashedPwd,
          role: "ADMIN",
          admin: { create: {} },
        },
      });

      const teacherData = [
        { email: "gv.tranb@elearning.local", name: "Trần Văn B", coefficient: "1.50" },
        { email: "gv.lec@elearning.local", name: "Lê Thị C", coefficient: "1.20" },
        { email: "gv.phamd@elearning.local", name: "Phạm Văn D", coefficient: "1.00" },
      ];
      const teachers = [];
      for (const item of teacherData) {
        teachers.push(
          await tx.user.create({
            data: {
              email: item.email,
              name: item.name,
              hashedPwd,
              role: "TEACHER",
              teacher: { create: { salaryCoefficient: new Prisma.Decimal(item.coefficient) } },
            },
          }),
        );
      }

      const studentNames = [
        "Nguyễn Văn An",
        "Trần Thị Bình",
        "Lê Văn Cường",
        "Phạm Thị Dung",
        "Hoàng Văn Em",
        "Vũ Thị Giang",
        "Đặng Văn Hùng",
        "Bùi Thị Lan",
        "Đỗ Văn Minh",
        "Ngô Thị Nga",
      ];
      for (const [index, name] of studentNames.entries()) {
        await tx.user.create({
          data: {
            email: `hv${String(index + 1).padStart(2, "0")}@elearning.local`,
            name,
            hashedPwd,
            role: "STUDENT",
            student: { create: {} },
          },
        });
      }

      const courseIds: number[] = [];
      for (const course of COURSES) {
        const created = await tx.course.create({
          data: {
            adminId: admin.id,
            name: course.name,
            description: course.description,
            status: course.status,
          },
        });
        courseIds.push(created.id);
        for (const [sIndex, section] of course.sections.entries()) {
          await tx.section.create({
            data: {
              courseId: created.id,
              name: section.name,
              orderNo: sIndex + 1,
              lessons: {
                create: section.lessons.map((title, lIndex) => ({
                  title,
                  orderNo: lIndex + 1,
                  content: `Nội dung bài "${title}". Bài học mẫu gồm phần văn bản và có thể kèm video.`,
                  videoUrl: lIndex === 0 ? "https://www.youtube.com/watch?v=rfscVS0vtbw" : null,
                })),
              },
            },
          });
        }
      }

      const today = todayDate();
      const classData = [
        {
          course: 0,
          teacher: 0,
          name: "PY-01",
          fee: 2_000_000,
          deposit: 500_000,
          min: 5,
          max: 30,
          start: 14,
          weeks: 8,
        },
        {
          course: 0,
          teacher: 1,
          name: "PY-02",
          fee: 2_000_000,
          deposit: 500_000,
          min: 5,
          max: 20,
          start: 28,
          weeks: 8,
        },
        {
          course: 1,
          teacher: 1,
          name: "DB-01",
          fee: 1_500_000,
          deposit: 400_000,
          min: 5,
          max: 25,
          start: 21,
          weeks: 6,
        },
        {
          course: 2,
          teacher: 2,
          name: "WEB-01",
          fee: 1_800_000,
          deposit: 450_000,
          min: 3,
          max: 15,
          start: 10,
          weeks: 6,
        },
      ];
      for (const item of classData) {
        const startDate = addDays(today, item.start);
        await tx.class.create({
          data: {
            courseId: courseIds[item.course]!,
            teacherId: teachers[item.teacher]!.id,
            adminId: admin.id,
            name: item.name,
            tuitionFee: item.fee,
            depositAmount: item.deposit,
            minStudents: item.min,
            maxStudents: item.max,
            startDate,
            endDate: addDays(startDate, item.weeks * 7),
            exam: { create: { adminId: admin.id, status: "DISABLED" } },
          },
        });
      }
    },
    { timeout: 30_000 },
  );

  console.log("Đã nạp dữ liệu mẫu: 1 Admin, 3 giảng viên, 10 học viên, 4 môn học, 4 lớp.");
  console.log(`Mật khẩu chung của tài khoản mẫu: ${DEMO_PASSWORD} (ví dụ admin@elearning.local).`);
  await seedPromotions();
  await seedDemo();
  await seedPayroll();
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
