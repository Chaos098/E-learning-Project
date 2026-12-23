// Hàm tạo dữ liệu cho test tích hợp. Mỗi bộ test tạo dữ liệu riêng (email có hậu tố ngẫu nhiên)
// và gọi cleanup() ở afterAll để không ảnh hưởng dữ liệu mẫu hay bộ test khác.
import { randomUUID } from "node:crypto";

import { Prisma, type UserRole } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import type { Actor } from "@/server/auth/roles";

export const TEST_PASSWORD = "matkhau-test-123";

export type TestClassOptions = {
  courseId: number;
  teacherId: number;
  adminId: number;
  name?: string;
  status?: "UPCOMING" | "ONGOING" | "FINISHED" | "CANCELLED";
  tuitionFee?: number;
  depositAmount?: number;
  minStudents?: number;
  maxStudents?: number;
  /** Số ngày tính từ hôm nay (giờ server); được phép âm để tạo lớp đã tới ngày khai giảng. */
  startInDays?: number;
  endInDays?: number;
};

export type TestPromotionOptions = {
  courseIds: number[];
  name?: string;
  status?: "DRAFT" | "PUBLISHED" | "CANCELLED";
  discountType?: "PERCENT" | "AMOUNT";
  discountValue?: number;
  maxDiscount?: number | null;
  startAt: Date;
  endAt: Date;
};

export type TestVoucherOptions = {
  /** Mặc định voucher hoá đơn; voucher môn phải có `courseIds`. */
  scope?: "COURSE" | "ORDER";
  courseIds?: number[];
  code?: string;
  name?: string;
  discountType?: "PERCENT" | "AMOUNT";
  discountValue?: number;
  maxDiscount?: number | null;
  minOrderValue?: number | null;
  /** Mặc định từ 1 ngày trước tới 30 ngày sau (giờ thật). */
  validFrom?: Date;
  validTo?: Date;
  status?: "ACTIVE" | "CANCELLED";
};

export class TestData {
  readonly tag = randomUUID().slice(0, 8);
  private userIds: number[] = [];
  private courseIds: number[] = [];
  private classIds: number[] = [];
  private promotionIds: number[] = [];
  private voucherIds: number[] = [];
  private hashed?: string;

  email(prefix: string) {
    return `${prefix}.${this.tag}@test.local`;
  }

  trackUser(id: number) {
    this.userIds.push(id);
  }

  trackCourse(id: number) {
    this.courseIds.push(id);
  }

  trackClass(id: number) {
    this.classIds.push(id);
  }

  trackPromotion(id: number) {
    this.promotionIds.push(id);
  }

  trackVoucher(id: number) {
    this.voucherIds.push(id);
  }

  async user(
    role: UserRole,
    options: { status?: "ACTIVE" | "LOCKED"; coefficient?: string } = {},
  ): Promise<Actor> {
    this.hashed ??= await hashPassword(TEST_PASSWORD);
    const email = this.email(`${role.toLowerCase()}-${this.userIds.length + 1}`);
    const user = await db.user.create({
      data: {
        email,
        name: `${role} ${this.tag}`,
        hashedPwd: this.hashed,
        role,
        status: options.status ?? "ACTIVE",
        ...(role === "ADMIN" ? { admin: { create: {} } } : {}),
        ...(role === "TEACHER"
          ? { teacher: { create: { salaryCoefficient: new Prisma.Decimal(options.coefficient ?? "1.00") } } }
          : {}),
        ...(role === "STUDENT" ? { student: { create: {} } } : {}),
      },
    });
    this.trackUser(user.id);
    return { id: user.id, role: user.role, name: user.name, email: user.email };
  }

  async course(adminId: number, status: "DRAFT" | "PUBLISHED" | "ARCHIVED" = "PUBLISHED", name?: string) {
    const course = await db.course.create({
      data: { adminId, name: name ?? `Môn test ${this.tag} ${this.courseIds.length + 1}`, status },
    });
    this.trackCourse(course.id);
    return course;
  }

  /** Môn có `lessons` bài học chia đều vào `sections` chương (ghi thẳng CSDL). Trả về id các bài theo thứ tự. */
  async courseWithLessons(adminId: number, sections: number, lessonsPerSection: number) {
    const course = await this.course(adminId, "PUBLISHED");
    const lessonIds: number[] = [];
    for (let s = 1; s <= sections; s++) {
      const section = await db.section.create({
        data: { courseId: course.id, name: `Chương ${s}`, orderNo: s },
      });
      for (let l = 1; l <= lessonsPerSection; l++) {
        const lesson = await db.lesson.create({
          data: { sectionId: section.id, title: `Bài ${s}.${l}`, orderNo: l, content: "Nội dung" },
        });
        lessonIds.push(lesson.id);
      }
    }
    return { course, lessonIds };
  }

  /**
   * Lớp ghi thẳng CSDL (bỏ qua kiểm tra BR-35 của service mở lớp) để dựng được lớp đã tới ngày khai giảng
   * hoặc đã qua ngày kết thúc.
   */
  async klass(options: TestClassOptions) {
    const created = await db.class.create({
      data: {
        courseId: options.courseId,
        teacherId: options.teacherId,
        adminId: options.adminId,
        name: options.name ?? `L-${this.tag}-${this.classIds.length + 1}`,
        status: options.status ?? "UPCOMING",
        tuitionFee: options.tuitionFee ?? 2_000_000,
        depositAmount: options.depositAmount ?? 500_000,
        minStudents: options.minStudents ?? 1,
        maxStudents: options.maxStudents ?? 30,
        startDate: dateOnly(options.startInDays ?? 14),
        endDate: dateOnly(options.endInDays ?? 70),
      },
    });
    this.trackClass(created.id);
    return created;
  }

  /** Đề thi cuối kỳ `DISABLED` của lớp (như khi mở lớp qua service, US-29). */
  async exam(classId: number, adminId: number) {
    return db.exam.create({ data: { classId, adminId } });
  }

  /**
   * Học viên đã được mở quyền vào lớp: một đơn `PAID` (trả đủ) hoặc `DEPOSITED` (mới cọc) và dòng chi tiết `STUDYING`.
   * Ghi thẳng CSDL, không qua thanh toán.
   */
  async seat(studentId: number, classId: number, status: "PAID" | "DEPOSITED" = "PAID") {
    const enrollment = await db.enrollment.create({
      data: {
        studentId,
        tuition: 2_000_000,
        deposit: 500_000,
        status,
        paymentPlan: status === "PAID" ? "FULL" : "DEPOSIT",
        originalTotal: 2_000_000,
        details: {
          create: {
            studentId,
            classId,
            tuitionFee: 2_000_000,
            depositFee: 500_000,
            finalFee: 2_000_000,
            status: "STUDYING",
          },
        },
      },
      include: { details: true },
    });
    return enrollment.details[0]!;
  }

  /** Chương trình khuyến mãi ghi thẳng CSDL (mặc định đã công bố, giảm 20%). */
  async promotion(adminId: number, options: TestPromotionOptions) {
    const created = await db.promotion.create({
      data: {
        adminId,
        name: options.name ?? `KM ${this.tag} ${this.promotionIds.length + 1}`,
        discountType: options.discountType ?? "PERCENT",
        discountValue: options.discountValue ?? 20,
        maxDiscount: options.maxDiscount ?? null,
        startAt: options.startAt,
        endAt: options.endAt,
        status: options.status ?? "PUBLISHED",
        courses: { create: options.courseIds.map((courseId) => ({ courseId })) },
      },
    });
    this.trackPromotion(created.id);
    return created;
  }

  /**
   * Mẫu voucher ghi thẳng CSDL (bỏ qua kiểm tra của service, để dựng được voucher đã hết hạn hoặc đã huỷ).
   * Mặc định: voucher hoá đơn giảm 300.000 ₫, còn hạn 30 ngày.
   */
  async voucher(adminId: number, options: TestVoucherOptions = {}) {
    const now = new Date();
    const created = await db.voucher.create({
      data: {
        adminId,
        code: options.code ?? `T-${this.tag.toUpperCase()}-${this.voucherIds.length + 1}`,
        name: options.name ?? `Voucher ${this.tag} ${this.voucherIds.length + 1}`,
        scope: options.scope ?? "ORDER",
        discountType: options.discountType ?? "AMOUNT",
        discountValue: options.discountValue ?? 300_000,
        maxDiscount: options.maxDiscount ?? null,
        minOrderValue: options.minOrderValue ?? null,
        validFrom: options.validFrom ?? hoursFrom(now, -24),
        validTo: options.validTo ?? hoursFrom(now, 30 * 24),
        status: options.status ?? "ACTIVE",
        courses: { create: (options.courseIds ?? []).map((courseId) => ({ courseId })) },
      },
    });
    this.trackVoucher(created.id);
    return created;
  }

  /** Tặng một mẫu voucher có sẵn vào ví học viên (ghi thẳng CSDL). Trả về dòng `student_voucher`. */
  async giveVoucher(voucherId: number, studentId: number, grantedBy: number | null = null) {
    return db.studentVoucher.create({ data: { voucherId, studentId, grantedBy } });
  }

  /** Tạo mẫu voucher rồi tặng cho học viên; trả về `studentVoucherId` để dùng khi tạo đơn. */
  async walletVoucher(adminId: number, studentId: number, options: TestVoucherOptions = {}) {
    const voucher = await this.voucher(adminId, options);
    const owned = await this.giveVoucher(voucher.id, studentId, adminId);
    return { voucher, studentVoucherId: owned.id };
  }

  async cleanup() {
    const classFilter: Prisma.ClassWhereInput = {
      OR: [
        { id: { in: this.classIds } },
        { courseId: { in: this.courseIds } },
        { teacherId: { in: this.userIds } },
        { adminId: { in: this.userIds } },
      ],
    };
    const detailFilter: Prisma.StudentCourseDetailWhereInput = {
      OR: [{ studentId: { in: this.userIds } }, { class: classFilter }],
    };
    const enrollmentFilter: Prisma.EnrollmentWhereInput = {
      OR: [{ studentId: { in: this.userIds } }, { details: { some: { class: classFilter } } }],
    };
    const promotionFilter: Prisma.PromotionWhereInput = {
      OR: [{ id: { in: this.promotionIds } }, { adminId: { in: this.userIds } }],
    };
    const voucherFilter: Prisma.VoucherWhereInput = {
      OR: [{ id: { in: this.voucherIds } }, { adminId: { in: this.userIds } }],
    };
    // Thứ tự theo khoá ngoại: con trước, cha sau.
    const enrollmentIds = (
      await db.enrollment.findMany({ where: enrollmentFilter, select: { id: true } })
    ).map((row) => row.id);
    // student_voucher trỏ tới voucher, student, admin (người tặng) và enrollment (đơn đã dùng) — xoá trước tất cả.
    await db.studentVoucher.deleteMany({
      where: {
        OR: [
          { voucher: voucherFilter },
          { studentId: { in: this.userIds } },
          { grantedBy: { in: this.userIds } },
          { usedEnrollmentId: { in: enrollmentIds } },
        ],
      },
    });
    await db.lessonProgress.deleteMany({ where: { detail: detailFilter } });
    await db.payment.deleteMany({ where: { enrollmentId: { in: enrollmentIds } } });
    await db.studentCourseDetail.deleteMany({
      where: { OR: [detailFilter, { enrollmentId: { in: enrollmentIds } }] },
    });
    await db.study.deleteMany({
      where: { OR: [{ studentId: { in: this.userIds } }, { class: classFilter }] },
    });
    await db.enrollment.deleteMany({ where: { id: { in: enrollmentIds } } });
    await db.promotionCourse.deleteMany({
      where: { OR: [{ promotion: promotionFilter }, { courseId: { in: this.courseIds } }] },
    });
    await db.promotion.deleteMany({ where: promotionFilter });
    // voucher_course trỏ tới course (RESTRICT) nên xoá trước môn; voucher trỏ tới admin nên xoá trước tài khoản.
    await db.voucherCourse.deleteMany({
      where: { OR: [{ voucher: voucherFilter }, { courseId: { in: this.courseIds } }] },
    });
    await db.voucher.deleteMany({ where: voucherFilter });
    // Khoản chi và lịch sử nạp (Sprint 4) trỏ tới admin.
    await db.expense.deleteMany({ where: { adminId: { in: this.userIds } } });
    await db.importLog.deleteMany({ where: { adminId: { in: this.userIds } } });
    // Sprint 5: bài làm, quiz, câu hỏi (con trước cha; câu hỏi sau đề vì `exam_question` trỏ tới câu hỏi).
    await db.answer.deleteMany({
      where: { OR: [{ exam: { class: classFilter } }, { studentId: { in: this.userIds } }] },
    });
    // Sprint 6: đề xuất không dạy lớp, báo sai sót quiz.
    await db.classDeclineRequest.deleteMany({
      where: {
        OR: [{ class: classFilter }, { teacherId: { in: this.userIds } }, { adminId: { in: this.userIds } }],
      },
    });
    await db.quizFeedback.deleteMany({
      where: {
        OR: [
          { quiz: { class: classFilter } },
          { teacherId: { in: this.userIds } },
          { adminId: { in: this.userIds } },
        ],
      },
    });
    await db.quizResult.deleteMany({
      where: { OR: [{ quiz: { class: classFilter } }, { studentId: { in: this.userIds } }] },
    });
    await db.quiz.deleteMany({ where: { class: classFilter } });
    // US-45: buổi học, bảng lương, mức lương theo giờ.
    await db.classSession.deleteMany({
      where: {
        OR: [
          { class: classFilter },
          { teacherId: { in: this.userIds } },
          { adjustedBy: { in: this.userIds } },
        ],
      },
    });
    await db.salary.deleteMany({
      where: { OR: [{ teacherId: { in: this.userIds } }, { adminId: { in: this.userIds } }] },
    });
    await db.salaryConfig.deleteMany({ where: { adminId: { in: this.userIds } } });
    await db.exam.deleteMany({ where: { class: classFilter } });
    await db.question.deleteMany({
      where: { OR: [{ courseId: { in: this.courseIds } }, { teacherId: { in: this.userIds } }] },
    });
    await db.class.deleteMany({ where: classFilter });
    await db.course.deleteMany({
      where: { OR: [{ id: { in: this.courseIds } }, { adminId: { in: this.userIds } }] },
    });
    await db.user.deleteMany({
      where: { OR: [{ id: { in: this.userIds } }, { email: { endsWith: `.${this.tag}@test.local` } }] },
    });
  }
}

/** Ngày dạng "yyyy-MM-dd" cách hôm nay `days` ngày (giờ server). */
export function dateFromToday(days: number, now = new Date()): string {
  const base = new Date(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(now) + "T00:00:00Z",
  );
  return new Date(base.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Giá trị cột DATE (nửa đêm UTC) cách hôm nay `days` ngày. */
export function dateOnly(days: number, now = new Date()): Date {
  return new Date(`${dateFromToday(days, now)}T00:00:00Z`);
}

/** Mốc thời gian cách `base` một số giờ (âm là quá khứ). */
export function hoursFrom(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * 3_600_000);
}
