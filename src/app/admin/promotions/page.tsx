import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { buttonVariants } from "@/components/ui/button";
import { PrintButton } from "@/components/print-button";
import { formatDateTime, formatVnd } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { adminListPromotions } from "@/server/promotions/queries";
import { PROMOTION_PHASE_LABELS } from "@/server/shared/pricing";

import { PhaseBadge } from "./_components/phase-badge";

export const metadata: Metadata = { title: "Khuyến mãi" };

/** US-51: danh sách chương trình khuyến mãi. */
export default async function PromotionsPage() {
  const actor = await requireActor("ADMIN");
  const promotions = await adminListPromotions(actor);
  return (
    <>
      <PageHeader
        title="Chương trình khuyến mãi"
        description="Giảm giá trực tiếp cho mọi lớp của các môn được chọn; chỉ áp dụng khi học viên trả đủ học phí."
        actions={
          <>
            <a href={`/admin/exports/promotions`} className={buttonVariants({ variant: "outline" })}>
              Xuất Excel
            </a>
            <PrintButton />
            <Link href="/admin/promotions/new" className={buttonVariants()}>
              + Tạo chương trình
            </Link>
          </>
        }
      />
      <DataTable aria-label="Chương trình khuyến mãi">
        <DataTableHead>
          <Th>Tên</Th>
          <Th>Mức giảm</Th>
          <Th>Thời gian</Th>
          <Th>Môn học</Th>
          <Th>Trạng thái</Th>
        </DataTableHead>
        <DataTableBody>
          {promotions.length === 0 ? (
            <EmptyRow colSpan={5}>Chưa có chương trình nào.</EmptyRow>
          ) : (
            promotions.map((item) => (
              <Tr key={item.id}>
                <Td label="Tên">
                  <Link href={`/admin/promotions/${item.id}`} className="font-medium underline">
                    {item.name}
                  </Link>
                </Td>
                <Td label="Mức giảm">
                  {item.discountType === "PERCENT"
                    ? `${item.discountValue}%${item.maxDiscount ? `, tối đa ${formatVnd(item.maxDiscount)}` : ""}`
                    : formatVnd(item.discountValue)}
                </Td>
                <Td label="Thời gian">
                  {formatDateTime(item.startAt)} → {formatDateTime(item.endAt)}
                </Td>
                <Td label="Môn học">{item.courseNames.join(", ")}</Td>
                <Td label="Trạng thái">
                  <PhaseBadge phase={item.phase} label={PROMOTION_PHASE_LABELS[item.phase]} />
                </Td>
              </Tr>
            ))
          )}
        </DataTableBody>
      </DataTable>
    </>
  );
}
