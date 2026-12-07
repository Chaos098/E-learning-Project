import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { formatDateTime } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { describeVoucher } from "@/server/shared/pricing";
import type { WalletVoucher } from "@/server/vouchers/dto";
import { studentWallet } from "@/server/vouchers/queries";

export const metadata: Metadata = { title: "Ví voucher" };

function VoucherCard({
  item,
  kind,
  now,
}: {
  item: WalletVoucher;
  kind: "usable" | "used" | "expired";
  now: number;
}) {
  const { voucher } = item;
  const notYet = kind === "usable" && voucher.validFrom.getTime() > now;
  return (
    <li
      data-testid="wallet-voucher"
      className={`border-line flex flex-col gap-1 rounded-xl border bg-white p-4 text-sm ${kind === "usable" ? "" : "opacity-75"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="bg-brand-wash text-brand-text rounded-md px-2 py-0.5 font-mono text-xs font-bold">
          {voucher.code}
        </span>
        <span className="text-subtle text-xs">
          {kind === "used" && item.usedAt
            ? `Đã dùng ${formatDateTime(item.usedAt)}`
            : kind === "expired"
              ? voucher.status === "CANCELLED"
                ? "Đã bị huỷ"
                : `Hết hạn ${formatDateTime(voucher.validTo)}`
              : notYet
                ? `Dùng từ ${formatDateTime(voucher.validFrom)}`
                : `Hạn dùng ${formatDateTime(voucher.validTo)}`}
        </span>
      </div>
      <p className="text-ink font-semibold">{voucher.name}</p>
      <p className="text-body">{describeVoucher(voucher)}</p>
      {kind === "used" && item.usedEnrollmentId ? (
        <Link
          href={`/student/orders/${item.usedEnrollmentId}`}
          className="text-brand-text w-fit text-xs underline"
        >
          Xem đơn #{item.usedEnrollmentId}
        </Link>
      ) : null}
    </li>
  );
}

function Group({
  title,
  items,
  kind,
  empty,
  now,
}: {
  title: string;
  items: WalletVoucher[];
  kind: "usable" | "used" | "expired";
  empty: string;
  now: number;
}) {
  return (
    <section aria-label={title} className="grid gap-3">
      <h2 className="font-semibold">
        {title} ({items.length})
      </h2>
      {items.length === 0 ? (
        <p className="text-subtle text-sm">{empty}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <VoucherCard key={item.studentVoucherId} item={item} kind={kind} now={now} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** US-55: ví voucher của học viên, chia ba nhóm. */
export default async function WalletPage() {
  const actor = await requireActor("STUDENT");
  const now = new Date();
  const wallet = await studentWallet(actor, now);
  return (
    <>
      <PageHeader
        title="Ví voucher"
        description={
          <>
            Chọn voucher ở{" "}
            <Link href="/student/cart" className="underline">
              giỏ đăng ký
            </Link>{" "}
            khi trả đủ học phí. Mỗi đơn dùng tối đa một voucher, không cộng dồn với khuyến mãi.
          </>
        }
      />
      <div className="grid gap-8">
        <Group
          title="Còn dùng được"
          items={wallet.usable}
          kind="usable"
          empty="Bạn chưa có voucher nào dùng được."
          now={now.getTime()}
        />
        <Group
          title="Đã dùng"
          items={wallet.used}
          kind="used"
          empty="Chưa dùng voucher nào."
          now={now.getTime()}
        />
        <Group
          title="Hết hạn"
          items={wallet.expired}
          kind="expired"
          empty="Không có voucher hết hạn."
          now={now.getTime()}
        />
      </div>
    </>
  );
}
