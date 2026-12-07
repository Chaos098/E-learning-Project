import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { SubmitButton } from "@/components/submit-button";
import { formatDateTime } from "@/lib/format";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { describeVoucher } from "@/server/shared/pricing";
import { cancelVoucherAction, grantVoucherAction } from "@/server/vouchers/actions";
import { adminGetVoucher, listGrantableStudents } from "@/server/vouchers/queries";

import { GrantForm } from "../_components/grant-form";

export const metadata: Metadata = { title: "Voucher" };

/** US-54: chi tiết voucher, tặng cho học viên, huỷ mẫu chưa ai dùng. */
export default async function VoucherPage({ params }: PageProps<"/admin/vouchers/[id]">) {
  const actor = await requireActor("ADMIN");
  const id = idParam((await params).id);
  if (!id) notFound();
  const [voucher, students] = await Promise.all([
    adminGetVoucher(actor, id).catch((error) => {
      if (error instanceof NotFoundError) notFound();
      throw error;
    }),
    listGrantableStudents(actor),
  ]);
  const holding = new Set(voucher.holders.map((holder) => holder.studentId));
  const expired = voucher.validTo.getTime() <= new Date().getTime();
  const grantable = voucher.status === "ACTIVE" && !expired;

  return (
    <>
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href="/admin/vouchers" className="hover:underline">
          Voucher
        </Link>{" "}
        / <span className="text-neutral-800">{voucher.code}</span>
      </nav>
      <PageHeader
        title={`${voucher.code} · ${voucher.name}`}
        description={
          <>
            {describeVoucher(voucher)} · Hiệu lực {formatDateTime(voucher.validFrom)} →{" "}
            {formatDateTime(voucher.validTo)} · Đã tặng {voucher.grantedCount}, đã dùng {voucher.usedCount}
            {voucher.status === "CANCELLED" ? " · Đã huỷ" : expired ? " · Đã hết hạn" : ""}
          </>
        }
        actions={
          voucher.status === "ACTIVE" && voucher.usedCount === 0 ? (
            <ActionForm
              action={cancelVoucherAction.bind(null, voucher.id)}
              confirmMessage="Huỷ voucher? Học viên đã được tặng sẽ không dùng được nữa."
            >
              <SubmitButton variant="outline">Huỷ voucher</SubmitButton>
            </ActionForm>
          ) : null
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section aria-labelledby="holders-title" className="grid content-start gap-3">
          <h2 id="holders-title" className="font-semibold">
            Học viên đã nhận ({voucher.holders.length})
          </h2>
          <DataTable aria-label="Học viên đã nhận">
            <DataTableHead>
              <Th>Học viên</Th>
              <Th>Ngày tặng</Th>
              <Th>Trạng thái</Th>
            </DataTableHead>
            <DataTableBody>
              {voucher.holders.length === 0 ? (
                <EmptyRow colSpan={3}>Chưa tặng cho học viên nào.</EmptyRow>
              ) : (
                voucher.holders.map((holder) => (
                  <Tr key={holder.studentVoucherId}>
                    <Td label="Học viên">
                      {holder.name}
                      <span className="text-subtle block text-xs">{holder.email}</span>
                    </Td>
                    <Td label="Ngày tặng">{formatDateTime(holder.grantedAt)}</Td>
                    <Td label="Trạng thái">
                      <StatusBadge status={holder.status} />
                      {holder.usedEnrollmentId ? (
                        <span className="text-subtle ml-1 text-xs">đơn #{holder.usedEnrollmentId}</span>
                      ) : null}
                    </Td>
                  </Tr>
                ))
              )}
            </DataTableBody>
          </DataTable>
        </section>
        <aside className="border-line h-fit rounded-xl border bg-white p-4">
          <h2 className="mb-3 font-semibold">Tặng voucher</h2>
          {grantable ? (
            <GrantForm
              action={grantVoucherAction.bind(null, voucher.id)}
              students={students.map((student) => ({ ...student, holding: holding.has(student.id) }))}
            />
          ) : (
            <p className="text-subtle text-sm">Voucher đã huỷ hoặc hết hạn nên không tặng thêm được.</p>
          )}
        </aside>
      </div>
    </>
  );
}
