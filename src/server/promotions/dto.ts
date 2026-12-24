// Đối tượng dữ liệu (DTO) của phân hệ khuyến mãi (E11, US-51 → US-53).
import type { DiscountType, PromotionStatus } from "@/server/shared/enums";
import type { PromotionPhase } from "@/server/shared/pricing";

export type PromotionRecord = {
  id: number;
  adminId: number;
  name: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  startAt: Date;
  endAt: Date;
  status: PromotionStatus;
  createdAt: Date;
};

export type PromotionListItem = PromotionRecord & {
  phase: PromotionPhase;
  courseIds: number[];
  courseNames: string[];
  /** Số lớp trong đơn đăng ký đã dùng chương trình (Q-92: đã có đơn dùng thì không xoá). */
  usageCount: number;
};

export type PromotionDetail = PromotionListItem & { courses: { id: number; name: string }[] };

/** Chương trình đang diễn ra của một môn, dùng để tính và hiển thị giá (US-52, US-53). */
export type RunningPromotion = {
  id: number;
  name: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  endAt: Date;
};

export type PromotionFields = {
  name: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  startAt: Date;
  endAt: Date;
};

/** Môn đang bị trùng thời gian với một chương trình khác (BR-26). */
export type PromotionOverlap = { promotionName: string; courseName: string };
