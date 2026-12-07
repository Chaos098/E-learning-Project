// Lớp truy cập dữ liệu của phân hệ đăng ký: bảng `enrollment`, `student_courses_detail`, `study`, `payment`,
// và cập nhật trạng thái lớp khi chốt sĩ số (US-16).
import type { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import type { CartClass, Order, PaymentRecord } from "@/server/enrollments/dto";
import type {
  ClassStatus,
  CourseDetailStatus,
  EnrollmentStatus,
  PaymentMethod,
  PaymentPlan,
  PaymentType,
} from "@/server/shared/enums";
import type { PriceLine } from "@/server/shared/pricing";

/** Trạng thái chi tiết được tính là "đang học / đã học" (đã cọc hoặc trả đủ, BR-08). */
export const ACTIVE_DETAIL_STATUSES: CourseDetailStatus[] = ["STUDYING", "COMPLETED"];

// ---------- Lớp trong giỏ ----------

export async function findCartClasses(classIds: number[], ctx?: DbContext): Promise<CartClass[]> {
  if (classIds.length === 0) return [];
  const rows = await conn(ctx).class.findMany({
    where: { id: { in: classIds } },
    select: {
      id: true,
      name: true,
      status: true,
      tuitionFee: true,
      depositAmount: true,
      maxStudents: true,
      startDate: true,
      endDate: true,
      teacher: { select: { user: { select: { name: true } } } },
      course: { select: { id: true, name: true, status: true } },
    },
  });
  const byId = new Map(
    rows.map(({ teacher, ...row }) => [row.id, { ...row, teacherName: teacher.user.name }]),
  );
  return classIds.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
}

/** Khoá dòng đơn tới hết transaction, để thanh toán và huỷ cùng một đơn không chạy chồng lên nhau (B4). */
export async function lockEnrollment(ctx: DbContext, enrollmentId: number): Promise<void> {
  await ctx.$queryRaw`SELECT enrollment_id FROM enrollment WHERE enrollment_id = ${enrollmentId} FOR UPDATE`;
}

/** Khoá các dòng lớp tới hết transaction để hai người không cùng lấy chỗ cuối cùng (BR-08). */
export async function lockClasses(ctx: DbContext, classIds: number[]): Promise<void> {
  if (classIds.length === 0) return;
  await ctx.$queryRaw`SELECT class_id FROM classes WHERE class_id = ANY(${classIds}) FOR UPDATE`;
}

/** Số học viên đã cọc hoặc trả đủ của từng lớp. */
export async function countActiveStudents(classIds: number[], ctx?: DbContext): Promise<Map<number, number>> {
  const result = new Map(classIds.map((id) => [id, 0]));
  if (classIds.length === 0) return result;
  const rows = await conn(ctx).studentCourseDetail.groupBy({
    by: ["classId"],
    where: { classId: { in: classIds }, status: { in: ACTIVE_DETAIL_STATUSES } },
    _count: { _all: true },
  });
  for (const row of rows) result.set(row.classId, row._count._all);
  return result;
}

/** Lớp mà học viên đã có đăng ký còn hiệu lực (chưa huỷ) — BR-21. */
export async function findRegisteredClassIds(
  studentId: number,
  classIds: number[],
  ctx?: DbContext,
): Promise<Set<number>> {
  const rows = await conn(ctx).studentCourseDetail.findMany({
    where: { studentId, classId: { in: classIds }, status: { not: "CANCELLED" } },
    select: { classId: true },
  });
  return new Set(rows.map((row) => row.classId));
}

/** Đơn còn nợ (mới đặt cọc) của học viên — BR-22. */
export async function countDepositedEnrollments(studentId: number, ctx?: DbContext): Promise<number> {
  return conn(ctx).enrollment.count({ where: { studentId, status: "DEPOSITED" } });
}

// ---------- Đơn đăng ký ----------

export type NewEnrollment = {
  studentId: number;
  paymentPlan: PaymentPlan;
  totals: { originalTotal: number; discountTotal: number; tuition: number; deposit: number };
  lines: (PriceLine & { classId: number })[];
};

export async function createEnrollment(ctx: DbContext, input: NewEnrollment): Promise<number> {
  const created = await ctx.enrollment.create({
    data: {
      studentId: input.studentId,
      paymentPlan: input.paymentPlan,
      ...input.totals,
      details: {
        create: input.lines.map((line) => ({
          studentId: input.studentId,
          classId: line.classId,
          tuitionFee: line.tuitionFee,
          depositFee: line.depositFee,
          discountAmount: line.discountAmount,
          discountSource: line.discountSource,
          promotionId: line.promotionId,
          finalFee: line.finalFee,
        })),
      },
    },
    select: { id: true },
  });
  return created.id;
}

const orderInclude = {
  details: {
    orderBy: { id: "asc" },
    include: {
      promotion: { select: { name: true } },
      class: {
        select: {
          id: true,
          name: true,
          status: true,
          startDate: true,
          course: { select: { id: true, name: true } },
        },
      },
    },
  },
  payments: { orderBy: { id: "asc" } },
  voucher: { select: { voucher: { select: { code: true, name: true, scope: true } } } },
} as const satisfies Prisma.EnrollmentInclude;

type OrderRow = Prisma.EnrollmentGetPayload<{ include: typeof orderInclude }>;

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    studentId: row.studentId,
    status: row.status,
    paymentPlan: row.paymentPlan,
    tuition: row.tuition,
    deposit: row.deposit,
    originalTotal: row.originalTotal,
    discountTotal: row.discountTotal,
    dateEnroll: row.dateEnroll,
    voucher: row.voucher?.voucher ?? null,
    lines: row.details.map((detail) => ({
      detailId: detail.id,
      status: detail.status,
      tuitionFee: detail.tuitionFee,
      depositFee: detail.depositFee,
      discountAmount: detail.discountAmount,
      discountSource: detail.discountSource,
      finalFee: detail.finalFee,
      promotionName: detail.promotion?.name ?? null,
      klass: detail.class,
    })),
    payments: row.payments.map((payment): PaymentRecord => ({
      id: payment.id,
      amount: payment.amount,
      paymentType: payment.paymentType,
      method: payment.method,
      status: payment.status,
      transactionCode: payment.transactionCode,
      paidAt: payment.paidAt,
    })),
  };
}

export async function findOrder(enrollmentId: number, ctx?: DbContext): Promise<Order | null> {
  const row = await conn(ctx).enrollment.findUnique({ where: { id: enrollmentId }, include: orderInclude });
  return row ? toOrder(row) : null;
}

export async function listOrdersOfStudent(studentId: number): Promise<Order[]> {
  const rows = await conn().enrollment.findMany({
    where: { studentId },
    orderBy: [{ dateEnroll: "desc" }, { id: "desc" }],
    include: orderInclude,
  });
  return rows.map(toOrder);
}

/** Ghi lại giá của một dòng (tính lại lúc thanh toán, BR-29). */
export async function updateLinePrice(ctx: DbContext, detailId: number, line: PriceLine): Promise<void> {
  await ctx.studentCourseDetail.update({
    where: { id: detailId },
    data: {
      discountAmount: line.discountAmount,
      discountSource: line.discountSource,
      promotionId: line.promotionId,
      finalFee: line.finalFee,
    },
  });
}

export async function updateEnrollment(
  ctx: DbContext,
  enrollmentId: number,
  data: Partial<{
    status: EnrollmentStatus;
    tuition: number;
    deposit: number;
    originalTotal: number;
    discountTotal: number;
  }>,
): Promise<void> {
  await ctx.enrollment.update({ where: { id: enrollmentId }, data });
}

export async function createPayment(
  ctx: DbContext,
  payment: {
    enrollmentId: number;
    amount: number;
    paymentType: PaymentType;
    method: PaymentMethod;
    transactionCode: string;
    paidAt: Date;
    description?: string;
  },
): Promise<void> {
  await ctx.payment.create({ data: { ...payment, status: "SUCCEEDED" } });
}

export async function setDetailStatus(ctx: DbContext, detailIds: number[], status: CourseDetailStatus) {
  if (detailIds.length === 0) return;
  await ctx.studentCourseDetail.updateMany({ where: { id: { in: detailIds } }, data: { status } });
}

/** Ghi quan hệ học viên ↔ lớp khi đơn được kích hoạt (US-19). Đã có thì bỏ qua. */
export async function addStudies(ctx: DbContext, studentId: number, classIds: number[]): Promise<void> {
  if (classIds.length === 0) return;
  await ctx.study.createMany({
    data: classIds.map((classId) => ({ studentId, classId })),
    skipDuplicates: true,
  });
}

// ---------- Chốt sĩ số, kết thúc lớp (US-16) ----------

/** Lớp `UPCOMING` đã tới ngày khai giảng. */
export async function findClassesDueToStart(
  today: Date,
  ctx: DbContext,
): Promise<{ id: number; minStudents: number }[]> {
  return ctx.class.findMany({
    where: { status: "UPCOMING", startDate: { lte: today } },
    select: { id: true, minStudents: true },
  });
}

/** Lớp `ONGOING` đã qua ngày kết thúc. */
export async function findClassesDueToFinish(today: Date, ctx: DbContext): Promise<{ id: number }[]> {
  return ctx.class.findMany({ where: { status: "ONGOING", endDate: { lt: today } }, select: { id: true } });
}

/**
 * Đổi trạng thái lớp chỉ khi lớp vẫn đang ở `from`; trả về `false` nếu một transaction khác đã đổi trước.
 * Câu UPDATE có điều kiện khoá dòng nên hai request chốt cùng lớp không cùng ghi.
 */
export async function claimClassStatus(
  ctx: DbContext,
  classId: number,
  from: ClassStatus,
  to: ClassStatus,
): Promise<boolean> {
  const { count } = await ctx.class.updateMany({
    where: { id: classId, status: from },
    data: { status: to },
  });
  return count === 1;
}

/** Các dòng còn hiệu lực của một lớp, kèm trạng thái đơn — để mở lớp, huỷ lớp hoặc kết thúc lớp. */
export async function findOpenDetailsOfClass(ctx: DbContext, classId: number) {
  return ctx.studentCourseDetail.findMany({
    where: { classId, status: { not: "CANCELLED" } },
    select: {
      id: true,
      status: true,
      depositFee: true,
      finalFee: true,
      enrollment: { select: { id: true, status: true } },
    },
  });
}

/** Dòng còn hiệu lực của một đơn, để tính lại tổng sau khi một lớp bị huỷ. */
export async function findOpenLinesOfEnrollment(ctx: DbContext, enrollmentId: number) {
  return ctx.studentCourseDetail.findMany({
    where: { enrollmentId, status: { not: "CANCELLED" } },
    select: {
      tuitionFee: true,
      depositFee: true,
      discountAmount: true,
      discountSource: true,
      finalFee: true,
    },
  });
}

export async function findEnrollmentPlan(ctx: DbContext, enrollmentId: number) {
  return ctx.enrollment.findUnique({
    where: { id: enrollmentId },
    select: { paymentPlan: true, status: true },
  });
}

// ---------- Thông tin cho giảng viên (US-13) ----------

export async function findStudentsOfClass(classId: number) {
  return conn().studentCourseDetail.findMany({
    where: { classId, status: { not: "CANCELLED" } },
    orderBy: { student: { user: { name: "asc" } } },
    select: {
      status: true,
      student: { select: { user: { select: { id: true, name: true, email: true } } } },
      enrollment: { select: { status: true } },
    },
  });
}
