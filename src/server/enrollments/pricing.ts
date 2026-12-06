// Lớp nghiệp vụ — ghép giá cho giỏ và đơn đăng ký (BR-08, BR-21, BR-27 → BR-29).
// Dùng chung cho service (ghi) và queries (đọc); không gọi lớp trình bày.
import type { CartClass, CartLine, Order, OrderView } from "@/server/enrollments/dto";
import type { RunningPromotion } from "@/server/promotions/dto";
import type { PaymentType } from "@/server/shared/enums";
import { orderTotals, priceLine, type PriceLine } from "@/server/shared/pricing";

/** Lý do một lớp không đăng ký được; `null` nếu được. */
export function cartProblem(
  klass: CartClass,
  seatsLeft: number,
  alreadyRegistered: boolean,
  today: Date,
): string | null {
  if (klass.course.status !== "PUBLISHED") return "Môn học không còn mở đăng ký.";
  if (klass.status !== "UPCOMING") return "Lớp không còn nhận đăng ký.";
  // Lớp tới ngày khai giảng mà hệ thống chưa kịp chốt sĩ số (G-5) cũng không nhận đăng ký nữa.
  if (klass.startDate.getTime() <= today.getTime())
    return "Lớp đã tới ngày khai giảng, không nhận đăng ký nữa.";
  if (alreadyRegistered) return "Bạn đã đăng ký lớp này.";
  if (seatsLeft <= 0) return "Lớp đã hết chỗ.";
  return null;
}

export function buildCartLine(
  klass: CartClass,
  seatsLeft: number,
  alreadyRegistered: boolean,
  promotion: RunningPromotion | null,
  today: Date,
): CartLine {
  return {
    klass,
    seatsLeft,
    promotion,
    full: priceLine(klass, "FULL", promotion),
    deposit: priceLine(klass, "DEPOSIT", null),
    problem: cartProblem(klass, seatsLeft, alreadyRegistered, today),
  };
}

/**
 * Giá hiện tại của các dòng còn chờ thanh toán trong một đơn trả đủ (BR-29): khuyến mãi còn chạy thì giữ giá giảm,
 * hết hạn hoặc bị huỷ thì về giá gốc. Học phí gốc và tiền cọc giữ như lúc đăng ký.
 */
export function repriceLines(order: Order, running: Map<number, RunningPromotion>): Map<number, PriceLine> {
  const result = new Map<number, PriceLine>();
  for (const line of order.lines) {
    if (line.status === "CANCELLED") continue;
    const promotion = order.paymentPlan === "FULL" ? (running.get(line.klass.course.id) ?? null) : null;
    result.set(
      line.detailId,
      priceLine(
        { tuitionFee: line.tuitionFee, depositAmount: line.depositFee },
        order.paymentPlan,
        promotion,
      ),
    );
  }
  return result;
}

/** Số đã trả, đã hoàn, số phải trả tiếp và loại giao dịch tiếp theo của một đơn. */
export function buildOrderView(order: Order, running: Map<number, RunningPromotion>): OrderView {
  const succeeded = order.payments.filter((payment) => payment.status === "SUCCEEDED");
  const paid = succeeded.filter((p) => p.paymentType !== "REFUND").reduce((sum, p) => sum + p.amount, 0);
  const refunded = succeeded.filter((p) => p.paymentType === "REFUND").reduce((sum, p) => sum + p.amount, 0);

  let amountDue = 0;
  let dueType: PaymentType | null = null;
  let priceChanged = false;
  let view: Order = order;

  if (order.status === "PENDING_PAYMENT") {
    const prices = repriceLines(order, running);
    const lines = order.lines.map((line) => {
      const price = prices.get(line.detailId);
      if (!price) return line;
      if (price.finalFee !== line.finalFee) priceChanged = true;
      return { ...line, discountAmount: price.discountAmount, finalFee: price.finalFee };
    });
    const totals = orderTotals([...prices.values()], order.paymentPlan);
    view = { ...order, lines, ...totals };
    amountDue = order.paymentPlan === "FULL" ? totals.tuition : totals.deposit;
    dueType = order.paymentPlan === "FULL" ? "FULL" : "DEPOSIT";
  } else if (order.status === "DEPOSITED") {
    amountDue = Math.max(0, order.tuition - (paid - refunded));
    dueType = "REMAINDER";
  }
  return { ...view, paid, refunded, amountDue, dueType, priceChanged };
}
