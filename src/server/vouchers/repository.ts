// Lớp truy cập dữ liệu của phân hệ voucher: bảng `voucher`, `voucher_course`, `student_voucher`.
import type { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import { translateErrors } from "@/server/data/errors";
import type { VoucherStatus } from "@/server/shared/enums";
import type {
  OwnedVoucher,
  StudentOption,
  VoucherDetail,
  VoucherFields,
  VoucherGrantRow,
  VoucherHolder,
  VoucherListItem,
  VoucherRecord,
  WalletVoucher,
} from "@/server/vouchers/dto";

const voucherInclude = {
  courses: { select: { course: { select: { id: true, name: true } } }, orderBy: { courseId: "asc" } },
} as const satisfies Prisma.VoucherInclude;

type VoucherRow = Prisma.VoucherGetPayload<{ include: typeof voucherInclude }>;

function toRecord(row: VoucherRow): VoucherRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    scope: row.scope,
    discountType: row.discountType,
    discountValue: row.discountValue,
    maxDiscount: row.maxDiscount,
    minOrderValue: row.minOrderValue,
    validFrom: row.validFrom,
    validTo: row.validTo,
    source: row.source,
    status: row.status,
    createdAt: row.createdAt,
    courses: row.courses.map((item) => item.course),
  };
}

async function usageCounts(voucherIds: number[], ctx?: DbContext) {
  const rows = await conn(ctx).studentVoucher.groupBy({
    by: ["voucherId", "status"],
    where: { voucherId: { in: voucherIds } },
    _count: { _all: true },
  });
  const result = new Map(voucherIds.map((id) => [id, { grantedCount: 0, usedCount: 0 }]));
  for (const row of rows) {
    const entry = result.get(row.voucherId)!;
    entry.grantedCount += row._count._all;
    if (row.status === "USED") entry.usedCount += row._count._all;
  }
  return result;
}

export async function listVouchers(): Promise<VoucherListItem[]> {
  const rows = await conn().voucher.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: voucherInclude,
  });
  const counts = await usageCounts(rows.map((row) => row.id));
  return rows.map((row) => ({ ...toRecord(row), ...counts.get(row.id)! }));
}

export async function findVoucher(id: number, ctx?: DbContext): Promise<VoucherListItem | null> {
  const row = await conn(ctx).voucher.findUnique({ where: { id }, include: voucherInclude });
  if (!row) return null;
  const counts = await usageCounts([id], ctx);
  return { ...toRecord(row), ...counts.get(id)! };
}

export async function findVoucherDetail(id: number): Promise<VoucherDetail | null> {
  const voucher = await findVoucher(id);
  if (!voucher) return null;
  const rows = await conn().studentVoucher.findMany({
    where: { voucherId: id },
    orderBy: [{ grantedAt: "desc" }, { id: "desc" }],
    include: { student: { select: { user: { select: { name: true, email: true } } } } },
  });
  const holders = rows.map((row): VoucherHolder => ({
    studentVoucherId: row.id,
    studentId: row.studentId,
    name: row.student.user.name,
    email: row.student.user.email,
    status: row.status,
    grantedAt: row.grantedAt,
    usedEnrollmentId: row.usedEnrollmentId,
    usedAt: row.usedAt,
  }));
  return { ...voucher, holders };
}

/** Mã voucher → id (mã lưu chữ hoa). */
export async function findVoucherIdByCode(code: string, ctx?: DbContext): Promise<number | null> {
  const row = await conn(ctx).voucher.findUnique({
    where: { code: code.trim().toUpperCase() },
    select: { id: true },
  });
  return row?.id ?? null;
}

/** Mọi lượt tặng voucher, để xuất Excel (US-62). */
export async function listAllGrants(): Promise<VoucherGrantRow[]> {
  const rows = await conn().studentVoucher.findMany({
    orderBy: [{ voucherId: "desc" }, { id: "asc" }],
    select: {
      status: true,
      grantedAt: true,
      voucher: { select: { code: true } },
      student: { select: { user: { select: { name: true, email: true } } } },
    },
  });
  return rows.map((row) => ({
    code: row.voucher.code,
    studentName: row.student.user.name,
    studentEmail: row.student.user.email,
    status: row.status,
    grantedAt: row.grantedAt,
  }));
}

export async function voucherCodeExists(code: string, ctx?: DbContext): Promise<boolean> {
  return (await conn(ctx).voucher.count({ where: { code } })) > 0;
}

export async function createVoucher(
  ctx: DbContext,
  adminId: number,
  fields: VoucherFields,
  courseIds: number[],
): Promise<VoucherRecord> {
  const row = await translateErrors(() =>
    ctx.voucher.create({
      data: {
        adminId,
        ...fields,
        createdAt: new Date(),
        courses: { create: courseIds.map((courseId) => ({ courseId })) },
      },
      include: voucherInclude,
    }),
  );
  return toRecord(row);
}

export async function setVoucherStatus(ctx: DbContext, id: number, status: VoucherStatus): Promise<void> {
  await ctx.voucher.update({ where: { id }, data: { status } });
}

/** Khoá dòng voucher tới hết transaction để tặng và huỷ cùng một voucher không chạy chồng. */
export async function lockVoucher(ctx: DbContext, id: number): Promise<void> {
  await ctx.$queryRaw`SELECT voucher_id FROM voucher WHERE voucher_id = ${id} FOR UPDATE`;
}

/**
 * Khoá chia sẻ dòng voucher khi tạo đơn: Admin huỷ mẫu (khoá `FOR UPDATE`) phải chờ đơn commit rồi mới đếm số lượt dùng.
 */
export async function lockVoucherForShare(ctx: DbContext, id: number): Promise<void> {
  await ctx.$queryRaw`SELECT voucher_id FROM voucher WHERE voucher_id = ${id} FOR SHARE`;
}

/** Học viên (đang hoạt động) tìm theo id hoặc email — để tặng voucher. Email so sánh chữ thường (BR-39). */
export async function findActiveStudents(
  ids: number[],
  emails: string[],
  ctx?: DbContext,
): Promise<StudentOption[]> {
  if (ids.length === 0 && emails.length === 0) return [];
  const rows = await conn(ctx).user.findMany({
    where: {
      role: "STUDENT",
      status: "ACTIVE",
      OR: [{ id: { in: ids } }, { email: { in: emails } }],
    },
    select: { id: true, name: true, email: true },
  });
  return rows;
}

export async function listStudentOptions(): Promise<StudentOption[]> {
  return conn().user.findMany({
    where: { role: "STUDENT", status: "ACTIVE" },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, email: true },
  });
}

/** Học viên đã có voucher này (bất kể đã dùng hay chưa). */
export async function findHolderIds(
  ctx: DbContext,
  voucherId: number,
  studentIds: number[],
): Promise<Set<number>> {
  if (studentIds.length === 0) return new Set();
  const rows = await ctx.studentVoucher.findMany({
    where: { voucherId, studentId: { in: studentIds } },
    select: { studentId: true },
  });
  return new Set(rows.map((row) => row.studentId));
}

export async function grantVoucher(
  ctx: DbContext,
  voucherId: number,
  studentIds: number[],
  grantedBy: number,
  now: Date,
): Promise<number> {
  if (studentIds.length === 0) return 0;
  const { count } = await ctx.studentVoucher.createMany({
    data: studentIds.map((studentId) => ({ voucherId, studentId, grantedBy, grantedAt: now })),
  });
  return count;
}

const ownedInclude = { voucher: { include: voucherInclude } } as const satisfies Prisma.StudentVoucherInclude;

type OwnedRow = Prisma.StudentVoucherGetPayload<{ include: typeof ownedInclude }>;

function toWallet(row: OwnedRow): WalletVoucher {
  return {
    studentVoucherId: row.id,
    status: row.status,
    grantedAt: row.grantedAt,
    usedEnrollmentId: row.usedEnrollmentId,
    usedAt: row.usedAt,
    voucher: toRecord(row.voucher),
  };
}

export async function listWallet(studentId: number): Promise<WalletVoucher[]> {
  const rows = await conn().studentVoucher.findMany({
    where: { studentId },
    orderBy: [{ voucher: { validTo: "asc" } }, { id: "asc" }],
    include: ownedInclude,
  });
  return rows.map(toWallet);
}

function toOwned(row: OwnedRow): OwnedVoucher {
  const voucher = toRecord(row.voucher);
  return {
    studentVoucherId: row.id,
    studentId: row.studentId,
    status: row.status,
    voucher,
    rule: {
      scope: voucher.scope,
      discountType: voucher.discountType,
      discountValue: voucher.discountValue,
      maxDiscount: voucher.maxDiscount,
      minOrderValue: voucher.minOrderValue,
      courseIds: voucher.courses.map((course) => course.id),
    },
  };
}

export async function findOwnedVoucher(
  studentVoucherId: number,
  ctx?: DbContext,
): Promise<OwnedVoucher | null> {
  const row = await conn(ctx).studentVoucher.findUnique({
    where: { id: studentVoucherId },
    include: ownedInclude,
  });
  return row ? toOwned(row) : null;
}

/** Khoá dòng voucher trong ví để hai đơn không cùng dùng một voucher. */
export async function lockStudentVoucher(ctx: DbContext, studentVoucherId: number): Promise<void> {
  await ctx.$queryRaw`SELECT student_voucher_id FROM student_voucher WHERE student_voucher_id = ${studentVoucherId} FOR UPDATE`;
}

/** Giữ voucher cho đơn (US-56): chuyển `USED` kèm đơn đã dùng. */
export async function markVoucherUsed(
  ctx: DbContext,
  studentVoucherId: number,
  enrollmentId: number,
  now: Date,
): Promise<void> {
  await ctx.studentVoucher.update({
    where: { id: studentVoucherId },
    data: { status: "USED", usedEnrollmentId: enrollmentId, usedAt: now },
  });
}

/** Voucher đã dùng cho một đơn (nếu có). */
export async function findVoucherOfEnrollment(ctx: DbContext, enrollmentId: number) {
  return ctx.studentVoucher.findUnique({
    where: { usedEnrollmentId: enrollmentId },
    select: { id: true, voucher: { select: { scope: true } } },
  });
}

/** US-58: trả voucher của đơn về ví. Trả về `true` nếu đơn có dùng voucher. */
export async function releaseVoucherOfEnrollment(ctx: DbContext, enrollmentId: number): Promise<boolean> {
  const { count } = await ctx.studentVoucher.updateMany({
    where: { usedEnrollmentId: enrollmentId },
    data: { status: "AVAILABLE", usedEnrollmentId: null, usedAt: null },
  });
  return count > 0;
}
