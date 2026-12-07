import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { toDateTimeInputValue } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { listPromotionCourseOptions } from "@/server/promotions/queries";
import { createVoucherAction } from "@/server/vouchers/actions";

import { VoucherForm } from "../_components/voucher-form";

export const metadata: Metadata = { title: "Tạo voucher" };

export default async function NewVoucherPage() {
  const actor = await requireActor("ADMIN");
  const courses = await listPromotionCourseOptions(actor);
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return (
    <>
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href="/admin/vouchers" className="hover:underline">
          Voucher
        </Link>{" "}
        / <span className="text-neutral-800">Tạo mới</span>
      </nav>
      <PageHeader
        title="Tạo voucher"
        description="Tạo xong thì tặng cho học viên ở trang chi tiết voucher."
      />
      <VoucherForm
        action={createVoucherAction}
        courses={courses}
        defaultFrom={toDateTimeInputValue(now)}
        defaultTo={toDateTimeInputValue(in30Days)}
      />
    </>
  );
}
