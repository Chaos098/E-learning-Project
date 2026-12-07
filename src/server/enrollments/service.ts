// Lớp nghiệp vụ — các thao tác ghi của phân hệ đăng ký (US-16 → US-19, US-53).
import { randomUUID } from "node:crypto";

import { formatVnd, todayDate } from "@/lib/format";
import { type Actor, assertRole } from "@/server/auth/roles";
import { type DbContext, runInTransaction } from "@/server/data/client";
import type { SettlementResult } from "@/server/enrollments/dto";
import { buildCartLine, buildOrderView, quoteVoucher, repriceLines } from "@/server/enrollments/pricing";
import * as enrollments from "@/server/enrollments/repository";
import {
  createEnrollmentSchema,
  type CreateEnrollmentInput,
  enrollmentIdSchema,
  payEnrollmentSchema,
  type PayEnrollmentInput,
} from "@/server/enrollments/schemas";
import { BusinessError, NotFoundError } from "@/server/errors";
import * as promotions from "@/server/promotions/repository";
import { orderTotals, voucherUnusableReason } from "@/server/shared/pricing";
import type { OwnedVoucher } from "@/server/vouchers/dto";
import * as vouchers from "@/server/vouchers/repository";

export const DEBT_BLOCK_MESSAGE =
  "Bạn còn đơn đăng ký mới đặt cọc chưa trả đủ học phí. Hãy thanh toán phần còn lại trước khi đăng ký lớp mới.";

/**
 * US-17: học viên tạo một đơn cho một hoặc nhiều lớp, chọn trả đủ hoặc đặt cọc.
 * Chặn khi còn đơn mới đặt cọc (BR-22), lớp không nhận đăng ký, hết chỗ, đã đăng ký (BR-21).
 * Đơn trả đủ được giảm theo khuyến mãi đang chạy (US-53); đơn đặt cọc tính giá gốc (BR-27).
 * US-56: đơn trả đủ dùng được tối đa một voucher trong ví, không cộng dồn (G-8); voucher được giữ cho đơn ngay khi tạo.
 */
export async function createEnrollment(
  actor: Actor | null,
  input: CreateEnrollmentInput,
  now: Date = new Date(),
): Promise<number> {
  assertRole(actor, "STUDENT");
  const data = createEnrollmentSchema.parse(input);
  return runInTransaction(async (ctx) => {
    if ((await enrollments.countDepositedEnrollments(actor.id, ctx)) > 0)
      throw new BusinessError(DEBT_BLOCK_MESSAGE);
    await enrollments.lockClasses(ctx, data.classIds);
    const classes = await enrollments.findCartClasses(data.classIds, ctx);
    if (classes.length !== data.classIds.length)
      throw new NotFoundError("Có lớp không còn tồn tại trong giỏ.");
    // Trong transaction thì truy vấn lần lượt (một kết nối không chạy song song nhiều truy vấn).
    const counts = await enrollments.countActiveStudents(data.classIds, ctx);
    const registered = await enrollments.findRegisteredClassIds(actor.id, data.classIds, ctx);
    const running = await promotions.findRunningPromotions(
      classes.map((klass) => klass.course.id),
      now,
      ctx,
    );
    const lines = classes.map((klass) =>
      buildCartLine(
        klass,
        klass.maxStudents - (counts.get(klass.id) ?? 0),
        registered.has(klass.id),
        running.get(klass.course.id) ?? null,
        todayDate(now),
      ),
    );
    const problems = lines.filter((line) => line.problem);
    if (problems.length > 0) {
      throw new BusinessError(problems.map((line) => `${line.klass.name}: ${line.problem}`).join(" "));
    }
    let owned: OwnedVoucher | null = null;
    if (data.studentVoucherId !== null) {
      if (data.paymentPlan !== "FULL") throw new BusinessError("Chỉ đơn trả đủ mới dùng được voucher.");
      await vouchers.lockStudentVoucher(ctx, data.studentVoucherId);
      owned = await vouchers.findOwnedVoucher(data.studentVoucherId, ctx);
      if (!owned || owned.studentId !== actor.id) {
        throw new NotFoundError("Không tìm thấy voucher trong ví của bạn.");
      }
      // Khoá mẫu voucher rồi đọc lại: nếu Admin vừa huỷ mẫu thì thấy trạng thái mới, nếu Admin huỷ sau thì phải chờ đơn này.
      await vouchers.lockVoucherForShare(ctx, owned.voucher.id);
      owned = (await vouchers.findOwnedVoucher(data.studentVoucherId, ctx))!;
      const reason = voucherUnusableReason(owned.voucher, owned, now);
      if (reason) throw new BusinessError(reason);
    }
    const quote = owned ? quoteVoucher(lines, owned) : null;
    if (quote?.problem) throw new BusinessError(quote.problem);
    const prices = lines.map((line) => ({
      classId: line.klass.id,
      ...(quote ? quote.prices[line.klass.id]! : data.paymentPlan === "FULL" ? line.full : line.deposit),
    }));
    const totals = orderTotals(prices, data.paymentPlan);
    if (data.paymentPlan === "DEPOSIT" && totals.deposit <= 0) {
      throw new BusinessError("Các lớp đã chọn không có tiền cọc. Hãy chọn trả đủ.");
    }
    const enrollmentId = await enrollments.createEnrollment(ctx, {
      studentId: actor.id,
      paymentPlan: data.paymentPlan,
      totals,
      lines: prices,
    });
    if (owned) await vouchers.markVoucherUsed(ctx, owned.studentVoucherId, enrollmentId, now);
    return enrollmentId;
  });
}

/**
 * US-18, US-19: thanh toán giả lập rồi kích hoạt đơn trong cùng một transaction (NFR-03).
 * - Đơn chờ thanh toán: trả đủ (giá tính lại theo giờ server, BR-29) hoặc trả cọc → `PAID` / `DEPOSITED`,
 *   các lớp chuyển `STUDYING`, ghi `STUDY` (mở quyền vào lớp, BR-10).
 * - Đơn đã cọc: trả phần còn lại → `PAID`.
 * `expectedAmount` phải khớp số tiền tính lại; khác thì báo để học viên xem lại giá mới trước khi trả.
 */
export async function paySimulated(
  actor: Actor | null,
  input: PayEnrollmentInput,
  now: Date = new Date(),
): Promise<{ amount: number; status: "DEPOSITED" | "PAID" }> {
  assertRole(actor, "STUDENT");
  const data = payEnrollmentSchema.parse(input);
  return runInTransaction(async (ctx) => {
    await enrollments.lockEnrollment(ctx, data.enrollmentId);
    const order = await enrollments.findOrder(data.enrollmentId, ctx);
    if (!order || order.studentId !== actor.id) throw new NotFoundError("Không tìm thấy đơn đăng ký.");
    if (order.status !== "PENDING_PAYMENT" && order.status !== "DEPOSITED") {
      throw new BusinessError("Đơn này không còn khoản nào phải thanh toán.");
    }
    const openLines = order.lines.filter((line) => line.status !== "CANCELLED");
    const classIds = openLines.map((line) => line.klass.id);
    const running = await promotions.findRunningPromotions(
      openLines.map((line) => line.klass.course.id),
      now,
      ctx,
    );
    const view = buildOrderView(order, running);
    if (view.amountDue !== data.expectedAmount) {
      throw new BusinessError(
        `Số tiền phải trả đã đổi thành ${formatVnd(view.amountDue)} (chương trình khuyến mãi đã kết thúc hoặc bị huỷ). Vui lòng xem lại đơn trước khi thanh toán.`,
      );
    }

    if (order.status === "PENDING_PAYMENT") {
      if ((await enrollments.countDepositedEnrollments(actor.id, ctx)) > 0) {
        throw new BusinessError(DEBT_BLOCK_MESSAGE);
      }
      await enrollments.lockClasses(ctx, classIds);
      const classes = await enrollments.findCartClasses(classIds, ctx);
      const counts = await enrollments.countActiveStudents(classIds, ctx);
      for (const klass of classes) {
        // B3, BR-34: môn đã ngừng (hoặc về Nháp) thì không thanh toán đơn mới cho lớp của môn đó.
        if (klass.course.status !== "PUBLISHED") {
          throw new BusinessError(
            `Môn ${klass.course.name} không còn mở đăng ký, không thanh toán được đơn này. Hãy huỷ đơn.`,
          );
        }
        if (klass.status !== "UPCOMING" || klass.startDate.getTime() <= todayDate(now).getTime()) {
          throw new BusinessError(`Lớp ${klass.name} không còn nhận đăng ký, không thanh toán được đơn này.`);
        }
        if ((counts.get(klass.id) ?? 0) >= klass.maxStudents) {
          throw new BusinessError(`Lớp ${klass.name} đã hết chỗ.`);
        }
      }
      for (const [detailId, price] of repriceLines(order, running)) {
        await enrollments.updateLinePrice(ctx, detailId, price);
      }
      const status = order.paymentPlan === "FULL" ? "PAID" : "DEPOSITED";
      await enrollments.updateEnrollment(ctx, order.id, {
        status,
        tuition: view.tuition,
        deposit: view.deposit,
        originalTotal: view.originalTotal,
        discountTotal: view.discountTotal,
      });
      if (view.amountDue > 0) {
        await enrollments.createPayment(ctx, {
          enrollmentId: order.id,
          amount: view.amountDue,
          paymentType: view.dueType!,
          method: "SIMULATED",
          transactionCode: `SIM-${randomUUID()}`,
          paidAt: now,
          description: order.paymentPlan === "FULL" ? "Trả đủ học phí" : "Đặt cọc",
        });
      }
      await enrollments.setDetailStatus(
        ctx,
        openLines.map((line) => line.detailId),
        "STUDYING",
      );
      await enrollments.addStudies(ctx, actor.id, classIds);
      return { amount: view.amountDue, status };
    }

    // Đơn đã cọc: trả phần còn lại.
    if (view.amountDue > 0) {
      await enrollments.createPayment(ctx, {
        enrollmentId: order.id,
        amount: view.amountDue,
        paymentType: "REMAINDER",
        method: "SIMULATED",
        transactionCode: `SIM-${randomUUID()}`,
        paidAt: now,
        description: "Trả phần học phí còn lại",
      });
    }
    await enrollments.updateEnrollment(ctx, order.id, { status: "PAID" });
    return { amount: view.amountDue, status: "PAID" };
  });
}

/**
 * US-20 (B4): học viên huỷ đơn chưa thanh toán. Đơn và các dòng chuyển `CANCELLED` (không xoá, BR-19),
 * nên học viên đăng ký lại được chính các lớp đó (BR-21). Đơn đã cọc / trả đủ thì không huỷ được ở đây.
 * US-58: voucher đã giữ cho đơn được trả về ví (voucher đã quá hạn thì nằm ở nhóm "Hết hạn").
 */
export async function cancelEnrollment(actor: Actor | null, enrollmentId: number | string): Promise<void> {
  assertRole(actor, "STUDENT");
  const id = enrollmentIdSchema.parse(enrollmentId);
  await runInTransaction(async (ctx) => {
    await enrollments.lockEnrollment(ctx, id);
    const order = await enrollments.findOrder(id, ctx);
    if (!order || order.studentId !== actor.id) throw new NotFoundError("Không tìm thấy đơn đăng ký.");
    const paid = order.payments.some((payment) => payment.status === "SUCCEEDED");
    if (order.status !== "PENDING_PAYMENT" || paid) {
      throw new BusinessError("Chỉ huỷ được đơn chưa thanh toán.");
    }
    await enrollments.setDetailStatus(
      ctx,
      order.lines.filter((line) => line.status !== "CANCELLED").map((line) => line.detailId),
      "CANCELLED",
    );
    await enrollments.updateEnrollment(ctx, id, { status: "CANCELLED" });
    await vouchers.releaseVoucherOfEnrollment(ctx, id);
  });
}

/**
 * Tính lại tổng tiền của đơn sau khi có lớp bị huỷ; không còn lớp nào thì huỷ đơn.
 * US-58: không còn lớp nào được giảm bằng voucher thì trả voucher về ví.
 */
async function recalcEnrollment(ctx: DbContext, enrollmentId: number) {
  const plan = await enrollments.findEnrollmentPlan(ctx, enrollmentId);
  const lines = await enrollments.findOpenLinesOfEnrollment(ctx, enrollmentId);
  if (!plan) return;
  if (!lines.some((line) => line.discountSource === "VOUCHER")) {
    await vouchers.releaseVoucherOfEnrollment(ctx, enrollmentId);
  }
  if (lines.length === 0) {
    await enrollments.updateEnrollment(ctx, enrollmentId, { status: "CANCELLED" });
    return;
  }
  await enrollments.updateEnrollment(ctx, enrollmentId, orderTotals(lines, plan.paymentPlan));
}

/**
 * US-16, G-5: chốt sĩ số một lần tại ngày khai giảng, không cần Admin bấm; kết thúc lớp sau ngày kết thúc.
 * - Đủ `min_students` học viên đã cọc / trả đủ → `ONGOING`; đơn chưa thanh toán của lớp bị huỷ dòng đó.
 * - Thiếu → `CANCELLED`, mỗi học viên được hoàn đúng số đã trả cho lớp (cọc, hoặc giá sau giảm nếu đã trả đủ — G-4, G-6).
 * - Lớp `ONGOING` đã qua `end_date` → `FINISHED`, các dòng đang học → `COMPLETED`.
 * Hệ thống không có tiến trình chạy nền (quyết định kiến trúc 9): hàm này được gọi khi có người mở trang liên quan.
 */
export async function settleClasses(now: Date = new Date()): Promise<SettlementResult> {
  const today = todayDate(now);
  return runInTransaction(async (ctx) => {
    const result: SettlementResult = { opened: [], cancelled: [], finished: [], refunds: 0 };
    for (const klass of await enrollments.findClassesDueToStart(today, ctx)) {
      const details = await enrollments.findOpenDetailsOfClass(ctx, klass.id);
      const active = details.filter((detail) => enrollments.ACTIVE_DETAIL_STATUSES.includes(detail.status));
      const pending = details.filter((detail) => detail.status === "PENDING");
      const touched = new Set(pending.map((detail) => detail.enrollment.id));
      const target = active.length >= klass.minStudents ? "ONGOING" : "CANCELLED";
      // "Giành" lớp bằng cập nhật có điều kiện: nếu một request khác vừa chốt lớp này thì bỏ qua,
      // không hoàn tiền lần hai và không báo lỗi cho người dùng.
      if (!(await enrollments.claimClassStatus(ctx, klass.id, "UPCOMING", target))) continue;

      if (target === "ONGOING") {
        result.opened.push(klass.id);
      } else {
        result.cancelled.push(klass.id);
        for (const detail of active) {
          const amount = detail.enrollment.status === "PAID" ? detail.finalFee : detail.depositFee;
          if (amount > 0) {
            await enrollments.createPayment(ctx, {
              enrollmentId: detail.enrollment.id,
              amount,
              paymentType: "REFUND",
              method: "SIMULATED",
              transactionCode: `REFUND-${klass.id}-${detail.id}`,
              paidAt: now,
              description: "Hoàn tiền: lớp không đủ sĩ số tối thiểu tại ngày khai giảng",
            });
            result.refunds += 1;
          }
          touched.add(detail.enrollment.id);
        }
        await enrollments.setDetailStatus(
          ctx,
          active.map((detail) => detail.id),
          "CANCELLED",
        );
      }
      await enrollments.setDetailStatus(
        ctx,
        pending.map((detail) => detail.id),
        "CANCELLED",
      );
      for (const enrollmentId of touched) await recalcEnrollment(ctx, enrollmentId);
    }

    for (const klass of await enrollments.findClassesDueToFinish(today, ctx)) {
      if (!(await enrollments.claimClassStatus(ctx, klass.id, "ONGOING", "FINISHED"))) continue;
      const details = await enrollments.findOpenDetailsOfClass(ctx, klass.id);
      await enrollments.setDetailStatus(
        ctx,
        details.filter((detail) => detail.status === "STUDYING").map((detail) => detail.id),
        "COMPLETED",
      );
      result.finished.push(klass.id);
    }
    return result;
  });
}
