// Lớp nghiệp vụ — các thao tác đọc của phân hệ đăng ký (US-17, US-18, Q-90).
import { todayDate } from "@/lib/format";
import { type Actor, assertRole } from "@/server/auth/roles";
import type { CartPreview, CartVoucherQuote, DebtNotice, OrderView } from "@/server/enrollments/dto";
import { buildCartLine, buildOrderView, quoteVoucher } from "@/server/enrollments/pricing";
import * as enrollments from "@/server/enrollments/repository";
import { settleClasses } from "@/server/enrollments/service";
import { NotFoundError } from "@/server/errors";
import * as promotions from "@/server/promotions/repository";
import type { Order } from "@/server/enrollments/dto";
import { describeVoucher, orderTotals, voucherUnusableReason } from "@/server/shared/pricing";
import * as vouchers from "@/server/vouchers/repository";

/** Thanh toán giả lập chỉ hiện khi máy chưa cấu hình khoá Stripe test (Q-89, TD-02). */
export function simulatedPaymentEnabled(): boolean {
  return !process.env.STRIPE_SECRET_KEY;
}

/**
 * US-17: xem trước giỏ đăng ký — giá theo hai cách trả, khuyến mãi đang chạy, lý do lớp không đăng ký được.
 * US-56: kèm các voucher dùng được trong ví; nếu học viên chọn một voucher thì tính thêm giá khi dùng voucher để so sánh.
 */
export async function getCartPreview(
  actor: Actor | null,
  classIds: number[],
  now: Date = new Date(),
  studentVoucherId: number | null = null,
): Promise<CartPreview> {
  assertRole(actor, "STUDENT");
  await settleClasses(now);
  const ids = [...new Set(classIds)];
  const classes = await enrollments.findCartClasses(ids);
  const [counts, registered, running, deposited] = await Promise.all([
    enrollments.countActiveStudents(ids),
    enrollments.findRegisteredClassIds(actor.id, ids),
    promotions.findRunningPromotions(
      classes.map((klass) => klass.course.id),
      now,
    ),
    enrollments.countDepositedEnrollments(actor.id),
  ]);
  const lines = classes.map((klass) =>
    buildCartLine(
      klass,
      Math.max(0, klass.maxStudents - (counts.get(klass.id) ?? 0)),
      registered.has(klass.id),
      running.get(klass.course.id) ?? null,
      todayDate(now),
    ),
  );
  const ok = lines.filter((line) => !line.problem);
  const wallet = (await vouchers.listWallet(actor.id)).filter(
    (item) => voucherUnusableReason(item.voucher, item, now) === null,
  );
  let voucher: CartVoucherQuote | null = null;
  if (studentVoucherId !== null && wallet.some((item) => item.studentVoucherId === studentVoucherId)) {
    const owned = await vouchers.findOwnedVoucher(studentVoucherId);
    if (owned && owned.studentId === actor.id && ok.length > 0) voucher = quoteVoucher(ok, owned);
  }
  return {
    lines,
    vouchers: wallet.map((item) => ({
      studentVoucherId: item.studentVoucherId,
      code: item.voucher.code,
      name: item.voucher.name,
      summary: describeVoucher(item.voucher),
    })),
    voucher,
    full: orderTotals(
      ok.map((line) => line.full),
      "FULL",
    ),
    deposit: orderTotals(
      ok.map((line) => line.deposit),
      "DEPOSIT",
    ),
    blockedByDebt: deposited > 0,
    canCheckout: deposited === 0 && lines.length > 0 && ok.length === lines.length,
  };
}

async function viewsOf(orders: Order[], now: Date): Promise<OrderView[]> {
  const courseIds = orders
    .filter((order) => order.status === "PENDING_PAYMENT")
    .flatMap((order) => order.lines.map((line) => line.klass.course.id));
  const running = await promotions.findRunningPromotions([...new Set(courseIds)], now);
  return orders.map((order) => buildOrderView(order, running));
}

/** US-21 (phần cần cho thanh toán): các đơn của học viên kèm số đã trả và số còn phải trả. */
export async function studentListOrders(actor: Actor | null, now: Date = new Date()): Promise<OrderView[]> {
  assertRole(actor, "STUDENT");
  await settleClasses(now);
  return viewsOf(await enrollments.listOrdersOfStudent(actor.id), now);
}

/** US-18: một đơn của chính học viên; giá đơn chưa thanh toán được tính lại theo giờ server (BR-29). */
export async function studentGetOrder(
  actor: Actor | null,
  enrollmentId: number,
  now: Date = new Date(),
): Promise<OrderView> {
  assertRole(actor, "STUDENT");
  await settleClasses(now);
  const order = await enrollments.findOrder(enrollmentId);
  if (!order || order.studentId !== actor.id) throw new NotFoundError("Không tìm thấy đơn đăng ký.");
  const [view] = await viewsOf([order], now);
  return view!;
}

/** Q-90: thông báo nợ theo từng lớp của các đơn mới đặt cọc. */
export async function studentDebtNotices(actor: Actor | null): Promise<DebtNotice[]> {
  assertRole(actor, "STUDENT");
  const orders = await enrollments.listOrdersOfStudent(actor.id);
  return orders
    .filter((order) => order.status === "DEPOSITED")
    .flatMap((order) =>
      order.lines
        .filter((line) => line.status !== "CANCELLED")
        .map((line) => ({
          enrollmentId: order.id,
          className: line.klass.name,
          courseName: line.klass.course.name,
          paid: line.depositFee,
          owing: line.finalFee - line.depositFee,
        })),
    );
}
