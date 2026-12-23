// Lớp truy cập dữ liệu của lịch học, chấm công và lương: bảng `class_session`, `salary_config`, `salary`.
import { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import type { SalaryConfigRecord, SalaryRecord, SessionRecord } from "@/server/salary/dto";
import { workedMinutes } from "@/server/shared/payroll";
import type { SalaryStatus, SessionStatus } from "@/server/shared/enums";

const sessionInclude = {
  class: { select: { name: true, course: { select: { name: true } } } },
  teacher: { select: { user: { select: { name: true } } } },
} as const satisfies Prisma.ClassSessionInclude;

type SessionRow = Prisma.ClassSessionGetPayload<{ include: typeof sessionInclude }>;

function toSession(row: SessionRow): SessionRecord {
  const worked = workedMinutes(row);
  return {
    id: row.id,
    classId: row.classId,
    className: row.class.name,
    courseName: row.class.course.name,
    teacherId: row.teacherId,
    teacherName: row.teacher.user.name,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    status: row.status,
    checkInAt: row.checkInAt,
    checkOutAt: row.checkOutAt,
    adjustReason: row.adjustReason,
    adjustedAt: row.adjustedAt,
    minutes: worked.minutes,
    flagged: worked.flagged,
  };
}

export async function findClassForSchedule(classId: number, ctx?: DbContext) {
  return conn(ctx).class.findUnique({
    where: { id: classId },
    select: { id: true, name: true, status: true, teacherId: true, startDate: true, endDate: true },
  });
}

export async function listClassSessions(classId: number, ctx?: DbContext): Promise<SessionRecord[]> {
  const rows = await conn(ctx).classSession.findMany({
    where: { classId },
    orderBy: { startsAt: "asc" },
    include: sessionInclude,
  });
  return rows.map(toSession);
}

export async function findSession(id: number, ctx?: DbContext): Promise<SessionRecord | null> {
  const row = await conn(ctx).classSession.findUnique({ where: { id }, include: sessionInclude });
  return row ? toSession(row) : null;
}

export async function lockSession(ctx: DbContext, id: number): Promise<void> {
  await ctx.$queryRaw`SELECT session_id FROM class_session WHERE session_id = ${id} FOR UPDATE`;
}

/** Lịch mới thay các buổi từ `from` trở đi chưa chấm công; buổi đã chấm công hoặc đã qua giữ nguyên. */
export async function replaceSessionsFrom(
  ctx: DbContext,
  classId: number,
  teacherId: number,
  from: Date,
  sessions: { startsAt: Date; endsAt: Date }[],
): Promise<number> {
  await ctx.classSession.deleteMany({ where: { classId, startsAt: { gte: from }, checkInAt: null } });
  const taken = await ctx.classSession.findMany({
    where: { classId, startsAt: { gte: from } },
    select: { startsAt: true },
  });
  const busy = new Set(taken.map((row) => row.startsAt.getTime()));
  const fresh = sessions.filter((session) => !busy.has(session.startsAt.getTime()));
  await ctx.classSession.createMany({ data: fresh.map((session) => ({ classId, teacherId, ...session })) });
  return fresh.length;
}

/** Đổi giảng viên lớp: các buổi từ nay chưa chấm công chuyển sang giảng viên mới. */
export async function reassignFutureSessions(ctx: DbContext, classId: number, teacherId: number, from: Date) {
  await ctx.classSession.updateMany({
    where: { classId, startsAt: { gte: from }, checkInAt: null },
    data: { teacherId },
  });
}

export async function setSessionStatus(ctx: DbContext, id: number, status: SessionStatus): Promise<void> {
  await ctx.classSession.update({ where: { id }, data: { status } });
}

export async function setCheckIn(ctx: DbContext, id: number, at: Date): Promise<void> {
  await ctx.classSession.update({ where: { id }, data: { checkInAt: at } });
}

export async function setCheckOut(ctx: DbContext, id: number, at: Date): Promise<void> {
  await ctx.classSession.update({ where: { id }, data: { checkOutAt: at } });
}

export async function adjustSession(
  ctx: DbContext,
  id: number,
  data: { checkInAt: Date | null; checkOutAt: Date | null; adminId: number; reason: string; now: Date },
): Promise<void> {
  await ctx.classSession.update({
    where: { id },
    data: {
      checkInAt: data.checkInAt,
      checkOutAt: data.checkOutAt,
      adjustedBy: data.adminId,
      adjustReason: data.reason,
      adjustedAt: data.now,
    },
  });
}

/** Buổi của giảng viên trong khoảng [from, to) (không tính buổi nghỉ). */
export async function listTeacherSessions(teacherId: number, from: Date, to: Date): Promise<SessionRecord[]> {
  const rows = await conn().classSession.findMany({
    where: { teacherId, status: "SCHEDULED", startsAt: { gte: from, lt: to } },
    orderBy: { startsAt: "asc" },
    include: sessionInclude,
  });
  return rows.map(toSession);
}

/** Buổi đã vào ca mà chưa ra ca của giảng viên (để hiện nút "Ra ca" kể cả khi đã qua ngày). */
export async function listOpenSessions(teacherId: number): Promise<SessionRecord[]> {
  const rows = await conn().classSession.findMany({
    where: { teacherId, status: "SCHEDULED", checkInAt: { not: null }, checkOutAt: null },
    orderBy: { startsAt: "asc" },
    include: sessionInclude,
  });
  return rows.map(toSession);
}

/** Mọi buổi trong tháng (mọi giảng viên) để tính lương. */
export async function listSessionsBetween(from: Date, to: Date, ctx?: DbContext): Promise<SessionRecord[]> {
  const rows = await conn(ctx).classSession.findMany({
    where: { startsAt: { gte: from, lt: to } },
    orderBy: { startsAt: "asc" },
    include: sessionInclude,
  });
  return rows.map(toSession);
}

export async function findTeacherCoefficients(
  teacherIds: number[],
  ctx?: DbContext,
): Promise<Map<number, number>> {
  const rows = await conn(ctx).teacher.findMany({
    where: { userId: { in: teacherIds } },
    select: { userId: true, salaryCoefficient: true },
  });
  return new Map(rows.map((row) => [row.userId, Number(row.salaryCoefficient)]));
}

// ---------- Tham số lương ----------

export async function listConfigs(): Promise<SalaryConfigRecord[]> {
  const rows = await conn().salaryConfig.findMany({
    orderBy: { effectiveFrom: "desc" },
    include: { admin: { select: { user: { select: { name: true } } } } },
  });
  return rows.map((row) => ({
    id: row.id,
    effectiveFrom: row.effectiveFrom,
    hourlyRate: row.hourlyRate,
    adminName: row.admin.user.name,
    createdAt: row.createdAt,
  }));
}

export async function configExists(effectiveFrom: Date, ctx?: DbContext): Promise<boolean> {
  return (await conn(ctx).salaryConfig.count({ where: { effectiveFrom } })) > 0;
}

/** Mức lương có hiệu lực đúng từ ngày này; chưa có thì `null`. */
export async function findConfigRate(effectiveFrom: Date, ctx?: DbContext): Promise<number | null> {
  const row = await conn(ctx).salaryConfig.findFirst({
    where: { effectiveFrom },
    select: { hourlyRate: true },
  });
  return row?.hourlyRate ?? null;
}

export async function createConfig(ctx: DbContext, adminId: number, effectiveFrom: Date, hourlyRate: number) {
  await ctx.salaryConfig.create({ data: { adminId, effectiveFrom, hourlyRate, createdAt: new Date() } });
}

/** Q-83: cấu hình có ngày hiệu lực gần nhất không sau `day`. */
export async function findRateOn(day: Date, ctx?: DbContext): Promise<number | null> {
  const row = await conn(ctx).salaryConfig.findFirst({
    where: { effectiveFrom: { lte: day } },
    orderBy: { effectiveFrom: "desc" },
    select: { hourlyRate: true },
  });
  return row?.hourlyRate ?? null;
}

// ---------- Bảng lương ----------

const salaryInclude = { teacher: { select: { user: { select: { name: true, email: true } } } } } as const;

type SalaryRow = Prisma.SalaryGetPayload<{ include: typeof salaryInclude }>;

function toSalary(row: SalaryRow): SalaryRecord {
  return {
    id: row.id,
    teacherId: row.teacherId,
    teacherName: row.teacher.user.name,
    teacherEmail: row.teacher.user.email,
    month: row.month,
    salaryCoefficient: Number(row.salaryCoefficient),
    totalMinutes: row.totalMinutes,
    hourlyRate: row.hourlyRate,
    totalAmount: row.totalAmount,
    status: row.status,
    dateCreated: row.dateCreated,
  };
}

export async function listSalaries(
  where: { month?: Date; teacherId?: number; statuses?: SalaryStatus[] },
  ctx?: DbContext,
): Promise<SalaryRecord[]> {
  const rows = await conn(ctx).salary.findMany({
    where: {
      ...(where.month ? { month: where.month } : {}),
      ...(where.teacherId ? { teacherId: where.teacherId } : {}),
      ...(where.statuses ? { status: { in: where.statuses } } : {}),
    },
    orderBy: [{ month: "desc" }, { teacher: { user: { name: "asc" } } }],
    include: salaryInclude,
  });
  return rows.map(toSalary);
}

export async function findSalary(id: number, ctx?: DbContext): Promise<SalaryRecord | null> {
  const row = await conn(ctx).salary.findUnique({ where: { id }, include: salaryInclude });
  return row ? toSalary(row) : null;
}

export async function lockSalariesOfMonth(ctx: DbContext, month: Date): Promise<void> {
  await ctx.$queryRaw`SELECT salary_id FROM salary WHERE month = ${month}::date FOR UPDATE`;
}

/** Ghi (hoặc ghi lại) bảng lương `DRAFT` của một giảng viên. */
export async function upsertDraft(
  ctx: DbContext,
  data: {
    teacherId: number;
    adminId: number;
    month: Date;
    salaryCoefficient: number;
    totalMinutes: number;
    hourlyRate: number;
    totalAmount: number;
    now: Date;
  },
): Promise<void> {
  const fields = {
    adminId: data.adminId,
    salaryCoefficient: new Prisma.Decimal(data.salaryCoefficient),
    totalMinutes: data.totalMinutes,
    hourlyRate: data.hourlyRate,
    totalAmount: data.totalAmount,
    status: "DRAFT" as const,
    dateCreated: data.now,
  };
  await ctx.salary.upsert({
    where: { teacherId_month: { teacherId: data.teacherId, month: data.month } },
    create: { teacherId: data.teacherId, month: data.month, ...fields },
    update: fields,
  });
}

export async function setSalaryStatus(ctx: DbContext, id: number, status: SalaryStatus): Promise<void> {
  await ctx.salary.update({ where: { id }, data: { status } });
}

/** Thống kê (G-9): lương đã trả theo tháng của bảng lương. */
export async function monthlyPaidSalaries(
  fromDay: Date,
  toDay: Date,
): Promise<{ month: string; amount: number }[]> {
  const rows = await conn().salary.groupBy({
    by: ["month"],
    where: { status: "PAID", month: { gte: fromDay, lt: toDay } },
    _sum: { totalAmount: true },
  });
  return rows.map((row) => ({
    month: row.month.toISOString().slice(0, 7),
    amount: row._sum.totalAmount ?? 0,
  }));
}
