// Lớp nghiệp vụ — các thao tác đọc của phân hệ khuyến mãi.
import { type Actor, assertRole } from "@/server/auth/roles";
import { NotFoundError } from "@/server/errors";
import type { PromotionDetail, PromotionListItem, RunningPromotion } from "@/server/promotions/dto";
import * as promotions from "@/server/promotions/repository";
import { promotionPhase } from "@/server/shared/pricing";

export async function adminListPromotions(
  actor: Actor | null,
  now: Date = new Date(),
): Promise<PromotionListItem[]> {
  assertRole(actor, "ADMIN");
  const rows = await promotions.listPromotions();
  return rows.map(({ courses: _courses, ...row }) => {
    void _courses;
    return { ...row, phase: promotionPhase(row, now) };
  });
}

export async function adminGetPromotion(
  actor: Actor | null,
  promotionId: number,
  now: Date = new Date(),
): Promise<PromotionDetail> {
  assertRole(actor, "ADMIN");
  const row = await promotions.findPromotion(promotionId);
  if (!row) throw new NotFoundError("Không tìm thấy chương trình khuyến mãi.");
  return { ...row, phase: promotionPhase(row, now) };
}

/** Môn học chọn được khi tạo chương trình. */
export async function listPromotionCourseOptions(
  actor: Actor | null,
): Promise<{ id: number; name: string }[]> {
  assertRole(actor, "ADMIN");
  return promotions.listCourseOptions();
}

/** Chương trình đang diễn ra của từng môn (trang công khai, giỏ đăng ký). */
export async function runningPromotionsFor(
  courseIds: number[],
  now: Date = new Date(),
): Promise<Map<number, RunningPromotion>> {
  return promotions.findRunningPromotions(courseIds, now);
}
