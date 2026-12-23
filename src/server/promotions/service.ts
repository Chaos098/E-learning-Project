// Lớp nghiệp vụ — quản lý chương trình khuyến mãi (US-51, BR-26, Q-44, Q-47, Q-92).
import { type Actor, assertRole } from "@/server/auth/roles";
import { type DbContext, runInTransaction, withTransaction } from "@/server/data/client";
import { BusinessError, NotFoundError } from "@/server/errors";
import type { PromotionFields, PromotionRecord } from "@/server/promotions/dto";
import * as promotions from "@/server/promotions/repository";
import { promotionIdSchema, promotionSchema, type PromotionInput } from "@/server/promotions/schemas";
import { promotionPhase } from "@/server/shared/pricing";

async function assertNoOverlap(
  ctx: DbContext,
  courseIds: number[],
  startAt: Date,
  endAt: Date,
  excludeId?: number,
) {
  const overlaps = await promotions.findOverlaps(ctx, courseIds, startAt, endAt, excludeId);
  if (overlaps.length > 0) {
    const list = overlaps
      .map((item) => `"${item.courseName}" (chương trình "${item.promotionName}")`)
      .join(", ");
    throw new BusinessError(
      `Môn học đã có chương trình khác trùng thời gian: ${list}. Mỗi môn chỉ thuộc một chương trình tại một thời điểm.`,
    );
  }
}

async function getOrThrow(id: number, ctx?: DbContext) {
  const promotion = await promotions.findPromotion(id, ctx);
  if (!promotion) throw new NotFoundError("Không tìm thấy chương trình khuyến mãi.");
  return promotion;
}

function fieldsOf(data: ReturnType<typeof promotionSchema.parse>): PromotionFields {
  return {
    name: data.name,
    description: data.description,
    discountType: data.discountType,
    discountValue: data.discountValue,
    maxDiscount: data.maxDiscount,
    startAt: data.startAt,
    endAt: data.endAt,
  };
}

/** US-51: Admin tạo chương trình ở trạng thái Nháp; không giới hạn số suất (Q-47). */
export async function createPromotion(
  actor: Actor | null,
  input: PromotionInput,
  tx?: DbContext,
): Promise<PromotionRecord> {
  assertRole(actor, "ADMIN");
  const data = promotionSchema.parse(input);
  return withTransaction(tx, async (ctx) => {
    await assertNoOverlap(ctx, data.courseIds, data.startAt, data.endAt);
    return promotions.createPromotion(ctx, actor.id, fieldsOf(data), data.courseIds);
  });
}

/**
 * US-51: sửa chương trình. Chương trình đã bắt đầu thì không đổi mức giảm, thời gian bắt đầu,
 * không bỏ môn — chỉ sửa tên, mô tả, thêm môn (muốn dừng thì dùng "Kết thúc sớm"). Đã huỷ thì không sửa.
 */
export async function updatePromotion(
  actor: Actor | null,
  promotionId: number | string,
  input: PromotionInput,
  now: Date = new Date(),
  tx?: DbContext,
): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = promotionIdSchema.parse(promotionId);
  const data = promotionSchema.parse(input);
  await withTransaction(tx, async (ctx) => {
    const current = await getOrThrow(id, ctx);
    const phase = promotionPhase(current, now);
    if (phase === "CANCELLED") throw new BusinessError("Chương trình đã huỷ, không sửa được.");
    if (phase === "RUNNING" || phase === "ENDED") {
      const changedRule =
        current.discountType !== data.discountType ||
        current.discountValue !== data.discountValue ||
        current.maxDiscount !== data.maxDiscount ||
        current.startAt.getTime() !== data.startAt.getTime() ||
        current.endAt.getTime() !== data.endAt.getTime();
      if (changedRule) {
        throw new BusinessError(
          'Chương trình đã bắt đầu: không đổi được mức giảm và thời gian. Muốn dừng sớm hãy dùng nút "Kết thúc sớm".',
        );
      }
      const removed = current.courses.filter((course) => !data.courseIds.includes(course.id));
      if (removed.length > 0) {
        throw new BusinessError("Chương trình đã bắt đầu: chỉ thêm được môn học, không bỏ môn.");
      }
    }
    await assertNoOverlap(ctx, data.courseIds, data.startAt, data.endAt, id);
    await promotions.updatePromotion(ctx, id, fieldsOf(data), data.courseIds);
  });
}

/** Công bố chương trình Nháp: từ đây khách và học viên thấy khi tới giờ bắt đầu. */
export async function publishPromotion(
  actor: Actor | null,
  promotionId: number | string,
  now: Date = new Date(),
) {
  assertRole(actor, "ADMIN");
  const id = promotionIdSchema.parse(promotionId);
  await runInTransaction(async (ctx) => {
    const current = await getOrThrow(id, ctx);
    if (current.status !== "DRAFT")
      throw new BusinessError("Chỉ công bố được chương trình đang ở trạng thái Nháp.");
    if (current.endAt.getTime() <= now.getTime()) {
      throw new BusinessError("Thời gian kết thúc đã qua, hãy sửa thời gian trước khi công bố.");
    }
    await assertNoOverlap(
      ctx,
      current.courses.map((course) => course.id),
      current.startAt,
      current.endAt,
      id,
    );
    await promotions.setPromotionStatus(id, "PUBLISHED", ctx);
  });
}

/** Kết thúc sớm chương trình đang diễn ra: thời gian kết thúc = bây giờ. Đơn chưa trả sẽ về giá gốc (BR-29). */
export async function endPromotionEarly(
  actor: Actor | null,
  promotionId: number | string,
  now: Date = new Date(),
) {
  assertRole(actor, "ADMIN");
  const id = promotionIdSchema.parse(promotionId);
  const current = await getOrThrow(id);
  if (promotionPhase(current, now) !== "RUNNING") {
    throw new BusinessError("Chỉ kết thúc sớm được chương trình đang diễn ra.");
  }
  await promotions.setPromotionEnd(id, now);
}

/** Huỷ chương trình chưa bắt đầu (Nháp hoặc Sắp diễn ra). Giữ lại trong lịch sử (Q-92, BR-19). */
export async function cancelPromotion(
  actor: Actor | null,
  promotionId: number | string,
  now: Date = new Date(),
) {
  assertRole(actor, "ADMIN");
  const id = promotionIdSchema.parse(promotionId);
  const current = await getOrThrow(id);
  const phase = promotionPhase(current, now);
  if (phase !== "DRAFT" && phase !== "UPCOMING") {
    throw new BusinessError(
      "Chỉ huỷ được chương trình chưa bắt đầu. Chương trình đang diễn ra thì kết thúc sớm.",
    );
  }
  await promotions.setPromotionStatus(id, "CANCELLED");
}

/** Xoá hẳn chương trình chưa có đơn nào dùng (Q-92). Đã có đơn dùng thì chỉ huỷ hoặc kết thúc sớm. */
export async function deletePromotion(actor: Actor | null, promotionId: number | string) {
  assertRole(actor, "ADMIN");
  const id = promotionIdSchema.parse(promotionId);
  const current = await getOrThrow(id);
  if (current.usageCount > 0) {
    throw new BusinessError(
      "Chương trình đã có đơn đăng ký dùng, không xoá được. Hãy huỷ hoặc kết thúc sớm.",
    );
  }
  await promotions.deletePromotion(id);
}
