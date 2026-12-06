import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { Countdown } from "@/components/countdown";
import { PriceTag } from "@/components/price-tag";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, formatVnd } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { createEnrollmentAction, readCart, removeFromCartAction } from "@/server/enrollments/actions";
import { getCartPreview } from "@/server/enrollments/queries";
import { discountPercent } from "@/server/shared/pricing";

import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Giỏ đăng ký" };

/** US-17, US-52: giỏ đăng ký nhiều lớp, giá khuyến mãi và đếm ngược, chọn cách thanh toán. */
export default async function CartPage() {
  const actor = await requireActor("STUDENT");
  const preview = await getCartPreview(actor, await readCart());
  const serverNow = new Date().toISOString();

  return (
    <>
      <PageHeader title="Giỏ đăng ký" description="Chọn một hoặc nhiều lớp, thanh toán một lần cho cả đơn." />
      {preview.blockedByDebt ? (
        <p role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          ⚠ Bạn còn đơn mới đặt cọc chưa trả đủ học phí. Hãy{" "}
          <Link href="/student/orders" className="underline">
            thanh toán phần còn lại
          </Link>{" "}
          trước khi đăng ký lớp mới.
        </p>
      ) : null}
      {preview.lines.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 p-8 text-center">
          <p className="text-neutral-600">Giỏ đăng ký đang trống.</p>
          <Link href="/courses" className={buttonVariants({ className: "mt-4" })}>
            Chọn lớp trong danh mục môn học
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <ul className="grid gap-3" aria-label="Lớp trong giỏ">
            {preview.lines.map((line) => (
              <li
                key={line.klass.id}
                className="rounded-lg border border-neutral-200 p-4 text-sm"
                data-testid="cart-line"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{line.klass.course.name}</p>
                    <p className="text-neutral-600">
                      Lớp {line.klass.name} · GV {line.klass.teacherName} · Khai giảng{" "}
                      {formatDate(line.klass.startDate)}
                    </p>
                  </div>
                  <form action={removeFromCartAction.bind(null, line.klass.id)}>
                    <SubmitButton size="sm" variant="ghost" pendingText="…">
                      Bỏ khỏi giỏ
                    </SubmitButton>
                  </form>
                </div>
                <div className="mt-2">
                  <PriceTag
                    price={line.full.tuitionFee}
                    salePrice={line.full.discountAmount > 0 ? line.full.finalFee : null}
                    percent={discountPercent(line.full.tuitionFee, line.full.discountAmount)}
                  />
                  <span className="ml-2 text-neutral-600">· Cọc {formatVnd(line.deposit.depositFee)}</span>
                </div>
                {line.promotion && line.full.discountAmount > 0 ? (
                  <p className="mt-1 text-xs text-neutral-600">
                    {line.promotion.name} ·{" "}
                    <Countdown endAt={line.promotion.endAt.toISOString()} serverNow={serverNow} />
                  </p>
                ) : null}
                {line.problem ? (
                  <p role="alert" className="mt-2 text-sm text-red-700">
                    ⚠ {line.problem}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-neutral-500">Còn {line.seatsLeft} chỗ</p>
                )}
              </li>
            ))}
          </ul>
          <aside className="h-fit rounded-lg border border-neutral-200 p-4">
            <h2 className="mb-3 font-semibold">Đơn hàng</h2>
            <CheckoutForm
              action={createEnrollmentAction}
              full={preview.full}
              deposit={preview.deposit}
              disabled={!preview.canCheckout}
            />
            {!preview.canCheckout && !preview.blockedByDebt ? (
              <p className="mt-2 text-xs text-neutral-600">
                Hãy bỏ các lớp đang báo lỗi khỏi giỏ để tiếp tục.
              </p>
            ) : null}
          </aside>
        </div>
      )}
    </>
  );
}
