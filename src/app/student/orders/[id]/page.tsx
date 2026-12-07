import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { SubmitButton } from "@/components/submit-button";
import { PriceTag } from "@/components/price-tag";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatDateTime, formatVnd } from "@/lib/format";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { cancelEnrollmentAction, paySimulatedAction } from "@/server/enrollments/actions";
import { simulatedPaymentEnabled, studentGetOrder } from "@/server/enrollments/queries";
import { NotFoundError } from "@/server/errors";
import { discountPercent } from "@/server/shared/pricing";

import { PayForm } from "./pay-form";

export const metadata: Metadata = { title: "Chi tiết đơn đăng ký" };

const PAYMENT_LABELS: Record<string, string> = {
  DEPOSIT: "Đặt cọc",
  REMAINDER: "Trả phần còn lại",
  FULL: "Trả đủ",
  REFUND: "Hoàn tiền",
};

/** US-18, US-19: chi tiết đơn, từng dòng giảm giá, lịch sử giao dịch và nút thanh toán. */
export default async function OrderPage({ params }: PageProps<"/student/orders/[id]">) {
  const actor = await requireActor("STUDENT");
  const id = idParam((await params).id);
  if (!id) notFound();
  const order = await studentGetOrder(actor, id).catch((error) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const payLabel =
    order.dueType === "REMAINDER"
      ? "Trả phần còn lại"
      : order.dueType === "DEPOSIT"
        ? "Đặt cọc"
        : "Thanh toán";

  return (
    <>
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href="/student/orders" className="hover:underline">
          Đơn đăng ký
        </Link>{" "}
        / <span className="text-neutral-800">Đơn #{order.id}</span>
      </nav>
      <PageHeader
        title={`Đơn đăng ký #${order.id}`}
        description={
          <>
            <StatusBadge status={order.status} /> Tạo lúc {formatDateTime(order.dateEnroll)} ·{" "}
            {order.paymentPlan === "FULL" ? "Trả đủ học phí" : "Đặt cọc trước"}
            {order.voucher ? ` · Dùng voucher ${order.voucher.code} (${order.voucher.name})` : ""}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section aria-labelledby="lines-heading" className="rounded-lg border border-neutral-200 p-4">
          <h2 id="lines-heading" className="mb-3 font-semibold">
            Các lớp trong đơn
          </h2>
          <ul className="grid gap-3">
            {order.lines.map((line) => (
              <li key={line.detailId} className="text-sm" data-testid="order-line">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {line.klass.course.name} · Lớp {line.klass.name}
                  </span>
                  <StatusBadge status={line.status} />
                </div>
                <p className="text-neutral-600">Khai giảng {formatDate(line.klass.startDate)}</p>
                <p>
                  <PriceTag
                    price={line.tuitionFee}
                    salePrice={line.discountAmount > 0 ? line.finalFee : null}
                    percent={discountPercent(line.tuitionFee, line.discountAmount)}
                  />
                  {line.discountAmount > 0 ? (
                    <span className="ml-2 text-xs text-green-700">
                      Giảm {formatVnd(line.discountAmount)}
                      {line.discountSource === "VOUCHER" && order.voucher
                        ? ` (voucher ${order.voucher.code})`
                        : line.promotionName
                          ? ` (${line.promotionName})`
                          : ""}
                    </span>
                  ) : null}
                  {order.paymentPlan === "DEPOSIT" ? (
                    <span className="ml-2 text-xs text-neutral-600">· cọc {formatVnd(line.depositFee)}</span>
                  ) : null}
                </p>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 mb-2 text-sm font-semibold">Giao dịch</h3>
          {order.payments.length === 0 ? (
            <p className="text-sm text-neutral-600">Chưa có giao dịch nào.</p>
          ) : (
            <ul className="grid gap-1 text-sm">
              {order.payments.map((payment) => (
                <li key={payment.id} className="flex flex-wrap justify-between gap-2">
                  <span>
                    {PAYMENT_LABELS[payment.paymentType]} ·{" "}
                    {payment.method === "SIMULATED" ? "giả lập" : "Stripe"}
                    {payment.paidAt ? ` · ${formatDateTime(payment.paidAt)}` : ""}
                  </span>
                  <span className={payment.paymentType === "REFUND" ? "text-green-700" : ""}>
                    {payment.paymentType === "REFUND" ? "+" : ""}
                    {formatVnd(payment.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="h-fit rounded-lg border border-neutral-200 p-4 text-sm">
          <h2 className="mb-3 font-semibold">Hoá đơn</h2>
          <dl className="grid grid-cols-[1fr_auto] gap-y-1">
            <dt>Học phí gốc</dt>
            <dd>{formatVnd(order.originalTotal)}</dd>
            <dt>Giảm giá</dt>
            <dd className="text-green-700">−{formatVnd(order.discountTotal)}</dd>
            <dt className="font-semibold">Tổng phải trả</dt>
            <dd className="font-semibold" data-testid="order-total">
              {formatVnd(order.tuition)}
            </dd>
            <dt>Đã trả</dt>
            <dd>{formatVnd(order.paid - order.refunded)}</dd>
          </dl>
          {order.priceChanged ? (
            <p
              role="alert"
              className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-2 text-amber-900"
            >
              ⚠ Chương trình khuyến mãi đã kết thúc nên giá đã về giá gốc. Số tiền dưới đây là giá mới.
            </p>
          ) : null}
          {order.status !== "CANCELLED" ? (
            <div className="mt-4">
              {simulatedPaymentEnabled() ? (
                <PayForm
                  action={paySimulatedAction.bind(null, order.id)}
                  amount={order.amountDue}
                  label={payLabel}
                />
              ) : order.amountDue > 0 ? (
                <p className="text-neutral-600">Thanh toán qua Stripe đang được tích hợp.</p>
              ) : null}
              {order.amountDue > 0 ? (
                <p className="mt-2 text-xs text-neutral-500">
                  Thanh toán giả lập: dùng khi máy chưa cấu hình khoá Stripe test, không trừ tiền thật.
                </p>
              ) : null}
            </div>
          ) : null}
          {order.status === "PENDING_PAYMENT" && order.paid === 0 ? (
            <ActionForm
              action={cancelEnrollmentAction.bind(null, order.id)}
              confirmMessage="Huỷ đơn đăng ký này? Các lớp trong đơn sẽ được bỏ, bạn có thể đăng ký lại sau."
              className="mt-3"
            >
              <SubmitButton variant="destructive" size="sm" pendingText="Đang huỷ…">
                Huỷ đơn
              </SubmitButton>
            </ActionForm>
          ) : null}
          {order.status === "PAID" || order.status === "DEPOSITED" ? (
            <Link href="/student" className="text-brand-text mt-4 block font-semibold hover:underline">
              Vào Môn học của tôi
            </Link>
          ) : null}
        </aside>
      </div>
    </>
  );
}
