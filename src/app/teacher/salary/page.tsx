import type { Metadata } from "next";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { formatVnd } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { teacherSalaries } from "@/server/salary/queries";

export const metadata: Metadata = { title: "Bảng lương" };

/** US-47: giảng viên chỉ xem bảng lương đã duyệt / đã trả của chính mình (BR-20). */
export default async function TeacherSalaryPage() {
  const actor = await requireActor("TEACHER");
  const rows = await teacherSalaries(actor);
  return (
    <>
      <PageHeader
        title="Bảng lương"
        description="Lương = hệ số lương × số giờ dạy theo chấm công × lương theo giờ."
      />
      <DataTable aria-label="Bảng lương của tôi">
        <DataTableHead>
          <Th>Tháng</Th>
          <Th className="text-right">Hệ số</Th>
          <Th>Giờ dạy</Th>
          <Th className="text-right">Lương theo giờ</Th>
          <Th className="text-right">Lương</Th>
          <Th>Trạng thái</Th>
        </DataTableHead>
        <DataTableBody>
          {rows.length === 0 ? <EmptyRow colSpan={6}>Chưa có bảng lương đã duyệt.</EmptyRow> : null}
          {rows.map((row) => (
            <Tr key={row.id} data-testid="my-salary">
              <Td label="Tháng">{row.month.toISOString().slice(0, 7).split("-").reverse().join("/")}</Td>
              <Td label="Hệ số" className="text-right tabular-nums">
                {row.salaryCoefficient}
              </Td>
              <Td label="Giờ dạy">
                {Math.floor(row.totalMinutes / 60)} giờ {row.totalMinutes % 60} phút
              </Td>
              <Td label="Lương theo giờ" className="text-right tabular-nums">
                {formatVnd(row.hourlyRate)}
              </Td>
              <Td label="Lương" className="text-right font-semibold tabular-nums">
                {formatVnd(row.totalAmount)}
              </Td>
              <Td label="Trạng thái">{row.status === "PAID" ? "Đã trả" : "Đã duyệt"}</Td>
            </Tr>
          ))}
        </DataTableBody>
      </DataTable>
    </>
  );
}
