import type { Metadata } from "next";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime, formatVnd, parseDateInput } from "@/lib/format";
import { enumParam, firstParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { adminListPayments } from "@/server/reports/queries";
import { PAYMENT_STATUSES, PAYMENT_TYPES } from "@/server/shared/enums";

export const metadata: Metadata = { title: "Giao dịch" };

const TYPE_LABELS: Record<string, string> = {
  DEPOSIT: "Đặt cọc",
  REMAINDER: "Trả phần còn lại",
  FULL: "Trả đủ",
  REFUND: "Hoàn tiền",
};

const selectClass = "border-line h-9 rounded-md border bg-white px-2 text-sm";

/** US-22: Admin theo dõi giao dịch thanh toán và hoàn tiền (huỷ lớp, huỷ đơn), lọc theo trạng thái, loại, ngày. */
export default async function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  const actor = await requireActor("ADMIN");
  const sp = await searchParams;
  const status = enumParam(sp.status, PAYMENT_STATUSES) ?? null;
  const type = enumParam(sp.type, PAYMENT_TYPES) ?? null;
  const fromText = firstParam(sp.from) ?? "";
  const toText = firstParam(sp.to) ?? "";
  const rows = await adminListPayments(actor, {
    status,
    type,
    from: parseDateInput(fromText),
    to: parseDateInput(toText),
  });
  const succeeded = rows.filter((row) => row.status === "SUCCEEDED");
  const collected = succeeded
    .filter((row) => row.paymentType !== "REFUND")
    .reduce((sum, row) => sum + row.amount, 0);
  const refunded = succeeded
    .filter((row) => row.paymentType === "REFUND")
    .reduce((sum, row) => sum + row.amount, 0);
  const query = new URLSearchParams({ from: fromText, to: toText }).toString();
  return (
    <>
      <PageHeader
        title="Giao dịch"
        description="Mọi lượt thanh toán và hoàn tiền (hoàn tiền tự tạo khi lớp bị huỷ vì không đủ sĩ số hoặc huỷ lớp trong đơn)."
        actions={
          <a href={`/admin/exports/payments?${query}`} className={buttonVariants({ variant: "outline" })}>
            Xuất Excel
          </a>
        }
      />
      <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Lọc giao dịch">
        <label className="grid gap-1 text-xs font-semibold">
          Trạng thái
          <select name="status" defaultValue={status ?? ""} className={selectClass}>
            <option value="">Tất cả</option>
            <option value="SUCCEEDED">Thành công</option>
            <option value="PENDING">Đang chờ</option>
            <option value="FAILED">Thất bại</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold">
          Loại
          <select name="type" defaultValue={type ?? ""} className={selectClass}>
            <option value="">Tất cả</option>
            {PAYMENT_TYPES.map((value) => (
              <option key={value} value={value}>
                {TYPE_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold">
          Từ ngày
          <input type="date" name="from" defaultValue={fromText} className={selectClass} />
        </label>
        <label className="grid gap-1 text-xs font-semibold">
          Đến ngày
          <input type="date" name="to" defaultValue={toText} className={selectClass} />
        </label>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          Lọc
        </button>
      </form>
      <p className="text-sm" data-testid="payment-totals">
        {rows.length} giao dịch · đã thu {formatVnd(collected)} · đã hoàn {formatVnd(refunded)}
      </p>
      <DataTable aria-label="Giao dịch">
        <DataTableHead>
          <Th>Thời điểm</Th>
          <Th>Đơn</Th>
          <Th>Học viên</Th>
          <Th>Loại</Th>
          <Th className="text-right">Số tiền</Th>
          <Th>Cách trả</Th>
          <Th>Trạng thái</Th>
        </DataTableHead>
        <DataTableBody>
          {rows.length === 0 ? <EmptyRow colSpan={7}>Không có giao dịch.</EmptyRow> : null}
          {rows.map((row) => (
            <Tr key={row.id} data-testid="payment-row">
              <Td label="Thời điểm">{row.paidAt ? formatDateTime(row.paidAt) : "—"}</Td>
              <Td label="Đơn">#{row.enrollmentId}</Td>
              <Td label="Học viên">
                {row.studentName}
                <span className="text-subtle block text-xs">{row.studentEmail}</span>
              </Td>
              <Td label="Loại">{TYPE_LABELS[row.paymentType]}</Td>
              <Td label="Số tiền" className="text-right tabular-nums">
                {row.paymentType === "REFUND" ? `−${formatVnd(row.amount)}` : formatVnd(row.amount)}
              </Td>
              <Td label="Cách trả">{row.method === "SIMULATED" ? "Giả lập" : "Stripe"}</Td>
              <Td label="Trạng thái">
                <StatusBadge status={row.status === "PENDING" ? "WAITING" : row.status} />
              </Td>
            </Tr>
          ))}
        </DataTableBody>
      </DataTable>
    </>
  );
}
