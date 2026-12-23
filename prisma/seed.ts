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
 * Khuyến mãi mẫu (Sprint 3, US-51 → US-53): môn Python giảm 20% (tối đa 500.000 ₫) từ hôm qua tới 30 ngày sau.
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
      endAt: addDays(now, 30),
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

type SeedQuestion = { text: string; options?: [string, string, string, string]; answer?: number };

/** Ngân hàng câu hỏi mẫu; `answer` là vị trí phương án đúng, câu không có `options` là tự luận. */
const QUESTIONS: Record<string, SeedQuestion[]> = {
  "Lập trình Python cơ bản": [
    {
      text: "Hàm nào in dữ liệu ra màn hình?",
      options: ["print()", "input()", "len()", "type()"],
      answer: 0,
    },
    { text: "Kiểu dữ liệu của giá trị 3.14 là gì?", options: ["int", "float", "str", "bool"], answer: 1 },
    {
      text: "Từ khoá nào dùng để định nghĩa hàm?",
      options: ["func", "function", "def", "lambda"],
      answer: 2,
    },
    { text: "Kết quả của 7 // 2 là gì?", options: ["3.5", "4", "1", "3"], answer: 3 },
    {
      text: "Cấu trúc nào lưu các cặp khoá – giá trị?",
      options: ["list", "dict", "tuple", "set"],
      answer: 1,
    },
    {
      text: "Lệnh nào kết thúc vòng lặp ngay lập tức?",
      options: ["break", "continue", "pass", "return"],
      answer: 0,
    },
    { text: "len([1, 2, 3]) trả về giá trị nào?", options: ["2", "6", "3", "Báo lỗi"], answer: 2 },
    {
      text: "Cách nào viết chú thích một dòng trong Python?",
      options: ["// chú thích", "/* chú thích */", "<!-- chú thích -->", "# chú thích"],
      answer: 3,
    },
    { text: "Trình bày sự khác nhau giữa list và tuple, cho ví dụ." },
    { text: "Viết hàm tính tổng các số chẵn trong một danh sách và giải thích từng bước." },
  ],
  "Cơ sở dữ liệu": [
    {
      text: "Khoá chính có tính chất nào?",
      options: ["Được phép trùng", "Duy nhất và khác NULL", "Chỉ là số", "Luôn gồm một cột"],
      answer: 1,
    },
    {
      text: "Mệnh đề nào lọc các dòng trước khi gom nhóm?",
      options: ["WHERE", "HAVING", "ORDER BY", "LIMIT"],
      answer: 0,
    },
    {
      text: "Phép nối nào giữ lại mọi dòng của bảng bên trái?",
      options: ["INNER JOIN", "CROSS JOIN", "LEFT JOIN", "RIGHT JOIN"],
      answer: 2,
    },
    { text: "Hàm nào đếm số dòng?", options: ["SUM()", "AVG()", "MAX()", "COUNT()"], answer: 3 },
    {
      text: "Quan hệ nhiều – nhiều được cài đặt bằng cách nào?",
      options: ["Một cột chung", "Bảng trung gian", "Chỉ mục", "View"],
      answer: 1,
    },
    {
      text: "Lệnh nào thêm dòng mới vào bảng?",
      options: ["INSERT", "UPDATE", "ALTER", "CREATE"],
      answer: 0,
    },
    { text: "Giải thích khoá ngoại và cho ví dụ hai bảng có quan hệ một – nhiều." },
    { text: "Vì sao cần chuẩn hoá tới dạng chuẩn 3? Nêu một ví dụ dư thừa dữ liệu." },
  ],
};

async function seedQuestionBank(tx: Tx, courseId: number, teacherId: number, items: SeedQuestion[]) {
  if ((await tx.question.count({ where: { courseId } })) > 0) return;
  for (const item of items) {
    await tx.question.create({
      data: {
        courseId,
        teacherId,
        type: item.options ? "SINGLE" : "ESSAY",
        description: item.text,
        options: item.options
          ? {
              create: item.options.map((content, index) => ({
                content,
                orderNo: index + 1,
                isCorrect: index === item.answer,
              })),
            }
          : undefined,
      },
    });
  }
}

const SINGLE_COUNT = 4;
const EXAM_POINT = 2;

/** Gắn đề 4 câu trắc nghiệm + 1 câu tự luận (mỗi câu 2 điểm) và lịch thi cho lớp. */
async function demoExam(
  tx: Tx,
  input: {
    klass: { id: number; courseId: number };
    adminId: number;
    name: string;
    openAt: Date;
    closeAt: Date;
    publishedAt?: Date;
  },
) {
  const pick = (type: "SINGLE" | "ESSAY", take: number) =>
    tx.question.findMany({
      where: { courseId: input.klass.courseId, type, status: "ACTIVE" },
      orderBy: { id: "asc" },
      take,
      include: { options: { orderBy: { orderNo: "asc" } } },
    });
  const questions = [...(await pick("SINGLE", SINGLE_COUNT)), ...(await pick("ESSAY", 1))];
  const data = {
    name: input.name,
    description: "Được dùng tài liệu giấy. Bài tự lưu sau mỗi câu trả lời.",
    questionCount: questions.length,
    durationMinutes: 30,
    maxAttempts: 2,
    openAt: input.openAt,
    closeAt: input.closeAt,
    status: input.publishedAt ? ("CLOSED" as const) : ("SCHEDULED" as const),
    answersPublishedAt: input.publishedAt ?? null,
    questions: {
      create: questions.map((question, index) => ({ questionId: question.id, orderNo: index + 1 })),
    },
  };
  const exam = await tx.exam.upsert({
    where: { classId: input.klass.id },
    create: { classId: input.klass.id, adminId: input.adminId, ...data },
    update: data,
  });
  return { id: exam.id, questions };
}

/** Một bài thi đã nộp: `correct` câu trắc nghiệm đúng; `essay` là điểm tự luận, `null` là chờ giảng viên chấm. */
async function demoAnswer(
  tx: Tx,
  exam: Awaited<ReturnType<typeof demoExam>>,
  input: { studentId: number; teacherId: number; correct: number; essay: number | null; at: Date },
) {
  const graded = input.essay !== null;
  const submittedAt = new Date(input.at.getTime() + 24 * 60_000);
  await tx.answer.create({
    data: {
      examId: exam.id,
      studentId: input.studentId,
      gradedBy: graded ? input.teacherId : null,
      attemptNo: 1,
      status: graded ? "GRADED" : "SUBMITTED",
      score: input.essay === null ? null : new Prisma.Decimal(input.correct * EXAM_POINT + input.essay),
      startedAt: input.at,
      submittedAt,
      gradedAt: graded ? addDays(submittedAt, 1) : null,
      details: {
        create: exam.questions.map((question, index) => {
          if (question.type === "ESSAY") {
            return {
              questionId: question.id,
              answerText:
                "Em trình bày theo nội dung bài học: nêu khái niệm, so sánh hai trường hợp và cho ví dụ.",
              pointEarned: input.essay,
              teacherComment: graded ? "Đúng ý chính, ví dụ cần cụ thể hơn." : null,
            };
          }
          const isCorrect = index < input.correct;
          return {
            questionId: question.id,
            chosenOptionId: question.options.find((option) => option.isCorrect === isCorrect)!.id,
            isCorrect,
            pointEarned: isCorrect ? EXAM_POINT : 0,
          };
        }),
      },
    },
  });
}

/**
 * Dữ liệu demo cho phần học và thi (T-7.3). Mốc thời gian tính theo hôm nay.
 * - Ngân hàng câu hỏi Python, CSDL; đề đã công bố điểm của lớp DB-00.
 * - Lớp DB-02 đang học: quiz chương 1 đã có điểm, quiz chương 2 nộp file đang mở; đề thi mở tới hết khoá, có một bài
 *   chờ chấm tự luận. hv01 đủ điều kiện thi mà chưa làm bài; hv04 mới cọc nên học được nhưng chưa được thi (BR-10).
 * - Voucher trong ví của hv06 → hv09 và khoản chi 3 tháng để thống kê thu chi.
 * Chỉ nạp một lần: đã có lớp DB-02 thì bỏ qua.
 */
async function seedLearning() {
  if (await db.class.findFirst({ where: { name: "DB-02" } })) return;
  const admin = await db.admin.findFirst({ where: { user: { email: "admin@elearning.local" } } });
  const teacher = await db.teacher.findFirst({ where: { user: { email: "gv.tranb@elearning.local" } } });
  const finished = await db.class.findFirst({ where: { name: "DB-00" } });
  const courses = await db.course.findMany({ where: { name: { in: COURSES.map((course) => course.name) } } });
  const courseId = (name: string) => courses.find((course) => course.name === name)?.id;
  const database = courseId("Cơ sở dữ liệu");
  const python = courseId("Lập trình Python cơ bản");
  const web = courseId("Thiết kế web với HTML và CSS");
  const students = await db.user.findMany({
    where: { email: { startsWith: "hv", endsWith: "@elearning.local" } },
    select: { id: true, email: true },
  });
  const student = (n: number) =>
    students.find((item) => item.email === `hv${String(n).padStart(2, "0")}@elearning.local`)?.id ?? 0;
  if (!admin || !teacher || !finished || !database || !python || !web || !student(1) || !student(10)) {
    console.log("Thiếu dữ liệu mẫu gốc — bỏ qua dữ liệu học và thi.");
    return;
  }
  const now = new Date();
  const today = todayDate(now);

  await db.$transaction(
    async (tx) => {
      await seedQuestionBank(tx, python, teacher.userId, QUESTIONS["Lập trình Python cơ bản"]!);
      await seedQuestionBank(tx, database, teacher.userId, QUESTIONS["Cơ sở dữ liệu"]!);

      // DB-00 đã kết thúc: đề đã đóng, chấm xong và công bố.
      if ((await tx.answer.count({ where: { exam: { classId: finished.id } } })) === 0) {
        const openAt = addDays(now, -10);
        const exam = await demoExam(tx, {
          klass: finished,
          adminId: admin.userId,
          name: "Thi cuối kỳ Cơ sở dữ liệu – DB-00",
          openAt,
          closeAt: addDays(now, -8),
          publishedAt: addDays(now, -6),
        });
        for (const [n, correct, essay] of [
          [6, 4, 1.5],
          [9, 3, 1],
          [10, 2, 1],
        ] as const) {
          await demoAnswer(tx, exam, {
            studentId: student(n),
            teacherId: finished.teacherId,
            correct,
            essay,
            at: addDays(openAt, 1),
          });
          await tx.studentCourseDetail.updateMany({
            where: { classId: finished.id, studentId: student(n) },
            data: { lastExamPoint: correct * EXAM_POINT + essay },
          });
        }
      }

      const klass = await tx.class.create({
        data: {
          courseId: database,
          teacherId: teacher.userId,
          adminId: admin.userId,
          name: "DB-02",
          tuitionFee: 1_500_000,
          depositAmount: 400_000,
          minStudents: 3,
          maxStudents: 25,
          startDate: addDays(today, -28),
          endDate: addDays(today, 28),
          status: "ONGOING",
          dateCreated: addDays(today, -49),
        },
      });
      for (const [n, lessonsDone] of [
        [1, 3],
        [2, 5],
        [3, 2],
        [4, 1],
      ] as const) {
        const enrolledAt = addDays(now, -35 + n);
        await demoEnrollment(tx, {
          studentId: student(n),
          klass,
          plan: n === 4 ? "DEPOSIT" : "FULL",
          status: n === 4 ? "DEPOSITED" : "PAID",
          detailStatus: "STUDYING",
          payments: [{ type: n === 4 ? "DEPOSIT" : "FULL", at: enrolledAt }],
          lessonsDone,
          enrolledAt,
        });
      }

      const sections = await tx.section.findMany({
        where: { courseId: database },
        orderBy: { orderNo: "asc" },
        take: 2,
      });
      const quiz = await tx.quiz.create({
        data: {
          classId: klass.id,
          sectionId: sections[0]!.id,
          title: "Quiz chương 1: Mô hình quan hệ",
          type: "MCQ",
          description: "5 câu trắc nghiệm, mỗi câu 2 điểm.",
          timeLimit: 15,
          maxAttempts: 2,
          status: "PUBLISHED",
          publishedAt: addDays(now, -14),
          questions: {
            create: QUESTIONS["Cơ sở dữ liệu"]!.slice(0, 5).map((item, index) => ({
              content: item.text,
              orderNo: index + 1,
              point: 2,
              options: {
                create: item.options!.map((content, optionIndex) => ({
                  content,
                  orderNo: optionIndex + 1,
                  isCorrect: optionIndex === item.answer,
                })),
              },
            })),
          },
        },
        include: { questions: { orderBy: { orderNo: "asc" }, include: { options: true } } },
      });
      for (const [n, correct] of [
        [1, 4],
        [2, 5],
        [3, 3],
      ] as const) {
        const startedAt = addDays(now, -13 + n);
        const submittedAt = new Date(startedAt.getTime() + 9 * 60_000);
        await tx.quizResult.create({
          data: {
            quizId: quiz.id,
            studentId: student(n),
            attemptNo: 1,
            score: correct * 2,
            status: "GRADED",
            startedAt,
            submittedAt,
            gradedAt: submittedAt,
            details: {
              create: quiz.questions.map((question, index) => {
                const isCorrect = index < correct;
                return {
                  quizQuestionId: question.id,
                  chosenOptionId: question.options.find((option) => option.isCorrect === isCorrect)!.id,
                  isCorrect,
                  pointEarned: isCorrect ? 2 : 0,
                };
              }),
            },
          },
        });
        await tx.studentCourseDetail.updateMany({
          where: { classId: klass.id, studentId: student(n) },
          data: { middleExamPoint: correct * 2 },
        });
      }
      await tx.quiz.create({
        data: {
          classId: klass.id,
          sectionId: sections[1]!.id,
          title: "Bài tập chương 2: Truy vấn SQL",
          type: "FILE",
          description: "Viết 5 câu truy vấn trên CSDL bán hàng, nộp một file PDF hoặc ZIP.",
          dueAt: addDays(now, 14),
          maxAttempts: 1,
          status: "PUBLISHED",
          publishedAt: addDays(now, -2),
        },
      });

      const openAt = addDays(now, -1);
      const exam = await demoExam(tx, {
        klass,
        adminId: admin.userId,
        name: "Thi cuối kỳ Cơ sở dữ liệu – DB-02",
        openAt,
        closeAt: addDays(now, 27),
      });
      for (const [n, correct, essay] of [
        [2, 3, null],
        [3, 3, 1.5],
      ] as const) {
        await demoAnswer(tx, exam, {
          studentId: student(n),
          teacherId: teacher.userId,
          correct,
          essay,
          at: new Date(openAt.getTime() + n * 3_600_000),
        });
      }

      // Voucher: một mẫu giảm cả hoá đơn, một mẫu theo môn, đã nằm trong ví của hv06 → hv09.
      const validity = { validFrom: addDays(now, -5), validTo: addDays(now, 60) };
      const vouchers = [
        await tx.voucher.create({
          data: {
            adminId: admin.userId,
            code: "HOCVIENCU10",
            name: "Tri ân học viên cũ",
            scope: "ORDER",
            discountType: "PERCENT",
            discountValue: 10,
            maxDiscount: 300_000,
            minOrderValue: 1_000_000,
            ...validity,
          },
        }),
        await tx.voucher.create({
          data: {
            adminId: admin.userId,
            code: "WEB200K",
            name: "Giảm 200.000 ₫ môn Thiết kế web",
            scope: "COURSE",
            discountType: "AMOUNT",
            discountValue: 200_000,
            ...validity,
            courses: { create: [{ courseId: web }] },
          },
        }),
      ];
      await tx.studentVoucher.createMany({
        data: vouchers.flatMap((voucher) =>
          [6, 7, 8, 9].map((n) => ({
            voucherId: voucher.id,
            studentId: student(n),
            grantedBy: admin.userId,
          })),
        ),
      });

      // Khoản chi của 3 tháng gần đây (ngày 5 hằng tháng, không ghi ngày ở tương lai).
      for (const monthsAgo of [1, 2, 3]) {
        const expenseDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - monthsAgo, 5));
        await tx.expense.createMany({
          data: [
            {
              adminId: admin.userId,
              expenseDate,
              category: "Mặt bằng",
              amount: 1_200_000,
              note: "Thuê phòng học",
            },
            {
              adminId: admin.userId,
              expenseDate,
              category: "Điện nước",
              amount: 250_000 + monthsAgo * 20_000,
            },
            {
              adminId: admin.userId,
              expenseDate,
              category: "Quảng cáo",
              amount: 300_000,
              note: "Quảng cáo mạng xã hội",
            },
          ],
        });
      }
    },
    { timeout: 60_000 },
  );
  console.log(
    "Đã nạp dữ liệu học và thi: ngân hàng câu hỏi, lớp DB-02 (quiz, đề đang mở), voucher, khoản chi.",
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
    await seedLearning();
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
  await seedLearning();
  await seedPayroll();
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
