import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { PrintButton } from "@/components/print-button";
import { formatDateTime } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { describeVoucher } from "@/server/shared/pricing";
import { adminListVouchers } from "@/server/vouchers/queries";

export const metadata: Metadata = { title: "Voucher" };

/** US-54: danh sách mẫu voucher và số lượt đã tặng / đã dùng. */
export default async function VouchersPage() {
  const actor = await requireActor("ADMIN");
  const vouchers = await adminListVouchers(actor);
  const now = new Date().getTime();
  return (
    <>
      <PageHeader
        title="Voucher"
        description="Voucher cá nhân Admin tặng cho học viên; mỗi voucher dùng một lần cho một đơn trả đủ."
        actions={
          <>
            <a href={`/admin/exports/vouchers`} className={buttonVariants({ variant: "outline" })}>
              Xuất Excel
            </a>
            <PrintButton />
            <Link href="/admin/vouchers/new" className={buttonVariants()}>
              + Tạo voucher
            </Link>
          </>
        }
      />
      <DataTable aria-label="Voucher">
        <DataTableHead>
          <Th>Mã</Th>
          <Th>Tên</Th>
          <Th>Mức giảm, điều kiện</Th>
          <Th>Hiệu lực</Th>
          <Th>Đã tặng / đã dùng</Th>
          <Th>Trạng thái</Th>
        </DataTableHead>
        <DataTableBody>
          {vouchers.length === 0 ? (
            <EmptyRow colSpan={6}>Chưa có voucher nào.</EmptyRow>
          ) : (
            vouchers.map((item) => (
              <Tr key={item.id}>
                <Td label="Mã">
                  <Link href={`/admin/vouchers/${item.id}`} className="font-mono font-semibold underline">
                    {item.code}
                  </Link>
                </Td>
                <Td label="Tên">{item.name}</Td>
                <Td label="Mức giảm, điều kiện">{describeVoucher(item)}</Td>
                <Td label="Hiệu lực">
                  {formatDateTime(item.validFrom)} → {formatDateTime(item.validTo)}
                </Td>
                <Td label="Đã tặng / đã dùng">
                  {item.grantedCount} / {item.usedCount}
                </Td>
                <Td label="Trạng thái">
                  <StatusBadge
                    status={
                      item.status === "CANCELLED"
                        ? "CANCELLED"
                        : item.validTo.getTime() <= now
                          ? "EXPIRED"
                          : "VALID"
                    }
                  />
                </Td>
              </Tr>
            ))
          )}
        </DataTableBody>
      </DataTable>
    </>
  );
}
