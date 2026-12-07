// Quy tắc tính giá (BR-27 → BR-31). Hàm thuần, không đọc CSDL: dùng được ở lớp nghiệp vụ, trang và test.
import { formatVnd } from "@/lib/format";
import type {
  DiscountSource,
  DiscountType,
  PaymentPlan,
  PromotionStatus,
  StudentVoucherStatus,
  VoucherScope,
  VoucherStatus,
} from "@/server/shared/enums";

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

// ---------- Voucher (US-56, G-7, G-8) ----------

/** Mức giảm và điều kiện của một voucher. `courseIds` chỉ dùng với voucher môn. */
export type VoucherRule = DiscountRule & {
  scope: VoucherScope;
  minOrderValue: number | null;
  courseIds: number[];
};

/**
 * G-7: chia `total` cho các phần theo tỉ lệ `weights`, làm tròn xuống tới đồng, phần lẻ dồn vào phần cuối.
 * Không phần nào vượt trọng số của nó (phần lẻ không chứa hết thì dồn ngược lên các phần trước).
 */
export function splitProportionally(total: number, weights: number[]): number[] {
  const sum = weights.reduce((acc, weight) => acc + weight, 0);
  if (sum <= 0 || total <= 0) return weights.map(() => 0);
  const amount = Math.min(total, sum);
  const shares = weights.map((weight, index) =>
    index === weights.length - 1 ? 0 : Math.floor((amount * weight) / sum),
  );
  let rest = amount - shares.reduce((acc, share) => acc + share, 0);
  for (let index = weights.length - 1; index >= 0 && rest > 0; index -= 1) {
    const room = weights[index]! - shares[index]!;
    const add = Math.min(room, rest);
    shares[index] = shares[index]! + add;
    rest -= add;
  }
  return shares;
}

/** Lý do voucher trong ví không dùng được lúc `now`; `null` nếu dùng được. */
export function voucherUnusableReason(
  voucher: { status: VoucherStatus; validFrom: Date; validTo: Date },
  owned: { status: StudentVoucherStatus },
  now: Date,
): string | null {
  if (owned.status === "USED") return "Voucher đã được dùng.";
  if (voucher.status === "CANCELLED") return "Voucher đã bị huỷ.";
  if (now.getTime() < voucher.validFrom.getTime()) return "Voucher chưa tới ngày dùng.";
  if (now.getTime() >= voucher.validTo.getTime()) return "Voucher đã hết hạn.";
  return null;
}

/** Một lớp trong giỏ khi tính giá có voucher. */
export type VoucherCartItem = {
  courseId: number;
  tuitionFee: number;
  depositAmount: number;
  promotion: (DiscountRule & { id: number }) | null;
};

/**
 * Giá các lớp của một đơn trả đủ khi dùng voucher — không cộng dồn (BR-28, G-8):
 * - Voucher hoá đơn: bỏ mọi khuyến mãi; mức giảm tính trên tổng giá gốc (cần đạt giá trị tối thiểu) rồi chia cho
 *   từng lớp theo tỉ lệ giá gốc (G-7).
 * - Voucher môn: các lớp thuộc môn áp dụng bỏ khuyến mãi, mức giảm tính trên tổng giá gốc của các lớp đó (mức tối đa
 *   hoặc số tiền tính một lần cho cả voucher) rồi chia theo tỉ lệ; các lớp khác giữ khuyến mãi của mình.
 * Trả `problem` nếu voucher không áp dụng được cho giỏ này.
 */
export function priceWithVoucher(
  items: VoucherCartItem[],
  voucher: VoucherRule,
): { lines: PriceLine[]; problem: string | null } {
  const normal = items.map((item) => priceLine(item, "FULL", item.promotion));
  const applies =
    voucher.scope === "ORDER"
      ? items.map(() => true)
      : items.map((item) => voucher.courseIds.includes(item.courseId));
  if (!applies.some(Boolean)) {
    return { lines: normal, problem: "Voucher không áp dụng cho môn nào trong giỏ." };
  }
  const originalTotal = items.reduce((sum, item) => sum + item.tuitionFee, 0);
  if (voucher.scope === "ORDER" && voucher.minOrderValue && originalTotal < voucher.minOrderValue) {
    return {
      lines: normal,
      problem: `Voucher cần đơn tối thiểu ${formatVnd(voucher.minOrderValue)} (tính theo giá gốc).`,
    };
  }
  const base = items.filter((_, index) => applies[index]).reduce((sum, item) => sum + item.tuitionFee, 0);
  const total = discountFor(base, voucher);
  const shares = splitProportionally(
    total,
    items.map((item, index) => (applies[index] ? item.tuitionFee : 0)),
  );
  const lines = items.map((item, index): PriceLine => {
    if (!applies[index]) return normal[index]!;
    const discount = shares[index]!;
    return {
      tuitionFee: item.tuitionFee,
      depositFee: Math.min(item.depositAmount, item.tuitionFee),
      discountAmount: discount,
      // Lớp thuộc phạm vi voucher luôn ghi VOUCHER, kể cả khi phần chia bằng 0, để lúc thanh toán không bị cộng khuyến mãi.
      discountSource: "VOUCHER",
      promotionId: null,
      finalFee: item.tuitionFee - discount,
    };
  });
  return { lines, problem: null };
}

/** Mô tả ngắn mức giảm và điều kiện của voucher, ví dụ "Giảm 20% (tối đa 500.000 ₫) · Đơn từ 3.000.000 ₫". */
export function describeVoucher(voucher: {
  scope: VoucherScope;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minOrderValue: number | null;
  courses: { name: string }[];
}): string {
  const amount =
    voucher.discountType === "PERCENT"
      ? `Giảm ${voucher.discountValue}%${voucher.maxDiscount ? ` (tối đa ${formatVnd(voucher.maxDiscount)})` : ""}`
      : `Giảm ${formatVnd(voucher.discountValue)}`;
  const scope =
    voucher.scope === "ORDER"
      ? `Voucher hoá đơn${voucher.minOrderValue ? ` · Đơn từ ${formatVnd(voucher.minOrderValue)}` : ""}`
      : `Voucher môn: ${voucher.courses.map((course) => course.name).join(", ")}`;
  return `${amount} · ${scope}`;
}
