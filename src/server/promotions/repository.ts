// Lớp truy cập dữ liệu của phân hệ khuyến mãi: bảng `promotion`, `promotion_course`.
import type { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import type {
  PromotionFields,
  PromotionOverlap,
  PromotionRecord,
  RunningPromotion,
} from "@/server/promotions/dto";
import type { PromotionStatus } from "@/server/shared/enums";

const withCourses = {
  courses: { select: { course: { select: { id: true, name: true } } }, orderBy: { courseId: "asc" } },
  _count: { select: { details: true } },
} as const satisfies Prisma.PromotionInclude;

type Row = Prisma.PromotionGetPayload<{ include: typeof withCourses }>;

function toDetail({ courses, _count, ...promotion }: Row) {
  return {
    ...promotion,
    courses: courses.map((item) => item.course),
    courseIds: courses.map((item) => item.course.id),
    courseNames: courses.map((item) => item.course.name),
    usageCount: _count.details,
  };
}

export type PromotionWithCourses = ReturnType<typeof toDetail>;

export async function listPromotions(): Promise<PromotionWithCourses[]> {
  const rows = await conn().promotion.findMany({
    orderBy: [{ startAt: "desc" }, { id: "desc" }],
    include: withCourses,
  });
  return rows.map(toDetail);
}

export async function findPromotion(id: number, ctx?: DbContext): Promise<PromotionWithCourses | null> {
  const row = await conn(ctx).promotion.findUnique({ where: { id }, include: withCourses });
  return row ? toDetail(row) : null;
}

export async function createPromotion(
  ctx: DbContext,
  adminId: number,
  fields: PromotionFields,
  courseIds: number[],
): Promise<PromotionRecord> {
  return ctx.promotion.create({
    data: { adminId, ...fields, courses: { create: courseIds.map((courseId) => ({ courseId })) } },
  });
}

/** Sửa thông tin và thay danh sách môn của chương trình. */
export async function updatePromotion(
  ctx: DbContext,
  id: number,
  fields: Partial<PromotionFields>,
  courseIds?: number[],
): Promise<void> {
  await ctx.promotion.update({ where: { id }, data: fields });
  if (courseIds) {
    await ctx.promotionCourse.deleteMany({ where: { promotionId: id, courseId: { notIn: courseIds } } });
    await ctx.promotionCourse.createMany({
      data: courseIds.map((courseId) => ({ promotionId: id, courseId })),
      skipDuplicates: true,
    });
  }
}

export async function setPromotionStatus(
  id: number,
  status: PromotionStatus,
  ctx?: DbContext,
): Promise<void> {
  await conn(ctx).promotion.update({ where: { id }, data: { status } });
}

export async function setPromotionEnd(id: number, endAt: Date): Promise<void> {
  await conn().promotion.update({ where: { id }, data: { endAt } });
}

/** Xoá hẳn chương trình (chỉ khi chưa có đơn dùng — Q-92); danh sách môn bị xoá theo (CASCADE). */
export async function deletePromotion(id: number): Promise<void> {
  await conn().promotion.delete({ where: { id } });
}

/**
 * Các môn trong `courseIds` đã thuộc một chương trình chưa huỷ khác có thời gian giao với [startAt, endAt) (BR-26).
 */
export async function findOverlaps(
  ctx: DbContext,
  courseIds: number[],
  startAt: Date,
  endAt: Date,
  excludePromotionId?: number,
): Promise<PromotionOverlap[]> {
  const rows = await ctx.promotionCourse.findMany({
    where: {
      courseId: { in: courseIds },
      promotion: {
        status: { not: "CANCELLED" },
        startAt: { lt: endAt },
        endAt: { gt: startAt },
        ...(excludePromotionId ? { id: { not: excludePromotionId } } : {}),
      },
    },
    select: { promotion: { select: { name: true } }, course: { select: { name: true } } },
  });
  return rows.map((row) => ({ promotionName: row.promotion.name, courseName: row.course.name }));
}

/** Chương trình đang diễn ra (đã công bố, `start_at ≤ now < end_at`) của từng môn. */
export async function findRunningPromotions(
  courseIds: number[],
  now: Date,
  ctx?: DbContext,
): Promise<Map<number, RunningPromotion>> {
  if (courseIds.length === 0) return new Map();
  const rows = await conn(ctx).promotionCourse.findMany({
    where: {
      courseId: { in: courseIds },
      promotion: { status: "PUBLISHED", startAt: { lte: now }, endAt: { gt: now } },
    },
    select: {
      courseId: true,
      promotion: {
        select: {
          id: true,
          name: true,
          discountType: true,
          discountValue: true,
          maxDiscount: true,
          endAt: true,
        },
      },
    },
  });
  return new Map(rows.map((row) => [row.courseId, row.promotion]));
}

/** Môn chọn được cho chương trình: chưa ngừng (BR-34). */
export async function listCourseOptions(ctx?: DbContext): Promise<{ id: number; name: string }[]> {
  return conn(ctx).course.findMany({
    where: { status: { not: "ARCHIVED" } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
