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

export class TestData {
  readonly tag = randomUUID().slice(0, 8);
  private userIds: number[] = [];
  private courseIds: number[] = [];
  private classIds: number[] = [];
  private promotionIds: number[] = [];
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
    // Thứ tự theo khoá ngoại: con trước, cha sau.
    const enrollmentIds = (
      await db.enrollment.findMany({ where: enrollmentFilter, select: { id: true } })
    ).map((row) => row.id);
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
    await db.exam.deleteMany({ where: { class: classFilter } });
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
