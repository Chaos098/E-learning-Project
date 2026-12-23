// Lớp truy cập dữ liệu của đề xuất không dạy lớp: bảng `class_decline_request`.
import type { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import { translateErrors } from "@/server/data/errors";
import type { DeclineRequestRecord } from "@/server/requests/dto";
import type { RequestStatus } from "@/server/shared/enums";

const include = {
  class: { select: { name: true, status: true, course: { select: { name: true } } } },
  teacher: { select: { user: { select: { name: true, email: true } } } },
  admin: { select: { user: { select: { name: true } } } },
} as const satisfies Prisma.ClassDeclineRequestInclude;

type Row = Prisma.ClassDeclineRequestGetPayload<{ include: typeof include }>;

function toRecord(row: Row): DeclineRequestRecord {
  return {
    id: row.id,
    classId: row.classId,
    className: row.class.name,
    classStatus: row.class.status,
    courseName: row.class.course.name,
    teacherId: row.teacherId,
    teacherName: row.teacher.user.name,
    teacherEmail: row.teacher.user.email,
    reason: row.reason,
    status: row.status,
    adminName: row.admin?.user.name ?? null,
    createdAt: row.createdAt,
    reviewedAt: row.reviewedAt,
  };
}

export async function listRequests(
  where: { classId?: number; teacherId?: number; status?: RequestStatus | null },
  ctx?: DbContext,
): Promise<DeclineRequestRecord[]> {
  const rows = await conn(ctx).classDeclineRequest.findMany({
    where: {
      ...(where.classId ? { classId: where.classId } : {}),
      ...(where.teacherId ? { teacherId: where.teacherId } : {}),
      ...(where.status ? { status: where.status } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include,
  });
  return rows.map(toRecord);
}

export async function findRequest(id: number, ctx?: DbContext): Promise<DeclineRequestRecord | null> {
  const row = await conn(ctx).classDeclineRequest.findUnique({ where: { id }, include });
  return row ? toRecord(row) : null;
}

export async function lockRequest(ctx: DbContext, id: number): Promise<void> {
  await ctx.$queryRaw`SELECT request_id FROM class_decline_request WHERE request_id = ${id} FOR UPDATE`;
}

/** Chỉ mục duy nhất một phần chặn 2 đề xuất đang chờ của cùng lớp (DuplicateKeyError). */
export async function createRequest(
  ctx: DbContext,
  classId: number,
  teacherId: number,
  reason: string,
  now: Date,
) {
  await translateErrors(() =>
    ctx.classDeclineRequest.create({ data: { classId, teacherId, reason, createdAt: now } }),
  );
}

export async function reviewRequest(
  ctx: DbContext,
  id: number,
  status: RequestStatus,
  adminId: number,
  now: Date,
) {
  await ctx.classDeclineRequest.update({ where: { id }, data: { status, adminId, reviewedAt: now } });
}
