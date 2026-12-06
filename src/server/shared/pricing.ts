// Quy tắc tính giá (BR-27 → BR-31). Hàm thuần, không đọc CSDL: dùng được ở lớp nghiệp vụ, trang và test.
import type { DiscountSource, DiscountType, PaymentPlan, PromotionStatus } from "@/server/shared/enums";

/** Mức giảm của một chương trình khuyến mãi. */
export type DiscountRule = { discountType: DiscountType; discountValue: number; maxDiscount: number | null };

export type PromotionWindow = { status: PromotionStatus; startAt: Date; endAt: Date };

/** Giai đoạn của chương trình theo giờ server (US-51); "Sắp diễn ra / Đang diễn ra / Đã kết thúc" không lưu trong CSDL. */
export type PromotionPhase = "DRAFT" | "UPCOMING" | "RUNNING" | "ENDED" | "CANCELLED";

export function promotionPhase(promo: PromotionWindow, now: Date): PromotionPhase {
  if (promo.status === "CANCELLED") return "CANCELLED";
  if (promo.status === "DRAFT") return "DRAFT";
  if (now.getTime() < promo.startAt.getTime()) return "UPCOMING";
  if (now.getTime() >= promo.endAt.getTime()) return "ENDED";
  return "RUNNING";
}

export const PROMOTION_PHASE_LABELS: Record<PromotionPhase, string> = {
  DRAFT: "Nháp",
  UPCOMING: "Sắp diễn ra",
  RUNNING: "Đang diễn ra",
  ENDED: "Đã kết thúc",
  CANCELLED: "Đã huỷ",
};

/**
 * Số tiền giảm cho một lớp có học phí `fee` (BR-31): làm tròn xuống tới đồng, không vượt học phí,
 * giảm theo % thì không vượt `maxDiscount`.
 */
export function discountFor(fee: number, rule: DiscountRule): number {
  if (fee <= 0) return 0;
  const raw =
    rule.discountType === "PERCENT"
      ? Math.floor((fee * rule.discountValue) / 100)
      : Math.floor(rule.discountValue);
  const capped = rule.discountType === "PERCENT" && rule.maxDiscount ? Math.min(raw, rule.maxDiscount) : raw;
  return Math.max(0, Math.min(fee, capped));
}

/** Phần trăm giảm để hiển thị nhãn "−20%" (Q-43): giảm theo số tiền cũng quy ra %, làm tròn tới hàng đơn vị. */
export function discountPercent(fee: number, discount: number): number {
  if (fee <= 0 || discount <= 0) return 0;
  return Math.round((discount / fee) * 100);
}

/** Giá của một lớp trong đơn đăng ký. */
export type PriceLine = {
  tuitionFee: number;
  depositFee: number;
  discountAmount: number;
  discountSource: DiscountSource;
  promotionId: number | null;
  finalFee: number;
};

/**
 * Giá một lớp theo cách trả (BR-27): đặt cọc thì luôn là giá gốc; trả đủ thì trừ khuyến mãi đang chạy của môn (nếu có).
 * Không cộng dồn (BR-28): mỗi lớp tối đa một nguồn giảm.
 */
export function priceLine(
  klass: { tuitionFee: number; depositAmount: number },
  plan: PaymentPlan,
  promotion: (DiscountRule & { id: number }) | null,
): PriceLine {
  const discount = plan === "FULL" && promotion ? discountFor(klass.tuitionFee, promotion) : 0;
  return {
    tuitionFee: klass.tuitionFee,
    depositFee: Math.min(klass.depositAmount, klass.tuitionFee),
    discountAmount: discount,
    discountSource: discount > 0 ? "PROMOTION" : "NONE",
    promotionId: discount > 0 && promotion ? promotion.id : null,
    finalFee: klass.tuitionFee - discount,
  };
}

/** Tổng của các dòng còn hiệu lực trong đơn. `deposit` chỉ có ý nghĩa với đơn đặt cọc. */
export function orderTotals(
  lines: Pick<PriceLine, "tuitionFee" | "depositFee" | "discountAmount">[],
  plan: PaymentPlan,
) {
  const originalTotal = lines.reduce((sum, line) => sum + line.tuitionFee, 0);
  const discountTotal = lines.reduce((sum, line) => sum + line.discountAmount, 0);
  const tuition = originalTotal - discountTotal;
  const deposit = plan === "DEPOSIT" ? lines.reduce((sum, line) => sum + line.depositFee, 0) : 0;
  return { originalTotal, discountTotal, tuition, deposit };
}
