import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { firstParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { adminListImports } from "@/server/imports/queries";
import { IMPORT_KINDS } from "@/server/imports/schemas";

import { ImportPanel } from "./import-panel";

export const metadata: Metadata = { title: "Nạp dữ liệu" };

const KIND_LABEL = Object.fromEntries(IMPORT_KINDS.map((info) => [info.kind, info.label]));

/** US-63: nạp Excel dữ liệu gốc (xem trước, cả file hoặc không gì). US-64: lịch sử nạp, lọc theo loại và ngày. */
export default async function ImportsPage({ searchParams }: PageProps<"/admin/imports">) {
  const actor = await requireActor("ADMIN");
  const sp = await searchParams;
  const dataType = firstParam(sp.type) ?? "";
  const from = firstParam(sp.from) ?? "";
  const to = firstParam(sp.to) ?? "";
  const logs = await adminListImports(actor, { dataType, from, to });
  return (
    <>
      <PageHeader
        title="Nạp dữ liệu từ Excel"
        description="Tải file mẫu, điền dữ liệu rồi nạp. Hệ thống kiểm tra từng dòng theo đúng quy tắc như khi nhập trên giao diện; chỉ khi cả file không còn lỗi mới được áp dụng, và mọi thay đổi ghi trong một lần."
      />
      <ImportPanel kinds={IMPORT_KINDS} />

      <section className="grid gap-3" aria-labelledby="import-history">
        <h2 id="import-history" className="text-ink text-base font-bold">
          Lịch sử nạp dữ liệu
        </h2>
        <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Lọc lịch sử nạp">
          <label className="grid gap-1 text-xs font-semibold">
            Loại dữ liệu
            <select
              name="type"
              defaultValue={dataType}
              className="border-line h-9 rounded-md border bg-white px-2 text-sm"
            >
              <option value="">Tất cả</option>
              {IMPORT_KINDS.map((info) => (
                <option key={info.kind} value={info.kind}>
                  {info.label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Từ ngày
            <input
              type="date"
              name="from"
              defaultValue={from}
              className="border-line h-9 rounded-md border bg-white px-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Đến ngày
            <input
              type="date"
              name="to"
              defaultValue={to}
              className="border-line h-9 rounded-md border bg-white px-2 text-sm"
            />
          </label>
          <button type="submit" className={buttonVariants({ variant: "outline" })}>
            Lọc
          </button>
        </form>
        <DataTable>
          <DataTableHead>
            <Th>Thời điểm</Th>
            <Th>Loại dữ liệu</Th>
            <Th>File</Th>
            <Th className="text-right">Số dòng</Th>
            <Th className="text-right">Thêm</Th>
            <Th className="text-right">Sửa</Th>
            <Th className="text-right">Lỗi</Th>
            <Th>Kết quả</Th>
            <Th>Người nạp</Th>
            <Th />
          </DataTableHead>
          <DataTableBody>
            {logs.length === 0 ? (
              <EmptyRow colSpan={10}>Chưa có lần nạp nào.</EmptyRow>
            ) : (
              logs.map((log) => (
                <Tr key={log.id} data-testid="import-log">
                  <Td label="Thời điểm" className="whitespace-nowrap">
                    {formatDateTime(log.createdAt)}
                  </Td>
                  <Td label="Loại dữ liệu">{KIND_LABEL[log.dataType] ?? log.dataType}</Td>
                  <Td label="File" className="max-w-56 truncate" title={log.fileName}>
                    {log.fileName}
                  </Td>
                  <Td label="Số dòng" className="text-right tabular-nums">
                    {log.rowCount}
                  </Td>
                  <Td label="Thêm" className="text-right tabular-nums">
                    {log.rowsAdded}
                  </Td>
                  <Td label="Sửa" className="text-right tabular-nums">
                    {log.rowsUpdated}
                  </Td>
                  <Td label="Lỗi" className="text-right tabular-nums">
                    {log.errorCount}
                  </Td>
                  <Td label="Kết quả">
                    <StatusBadge status={log.status} />
                  </Td>
                  <Td label="Người nạp">{log.adminName}</Td>
                  <Td label="Chi tiết">
                    <Link
                      href={`/admin/imports/${log.id}`}
                      className="text-brand-text font-semibold hover:underline"
                    >
                      Xem chi tiết
                    </Link>
                  </Td>
                </Tr>
              ))
            )}
          </DataTableBody>
        </DataTable>
      </section>
    </>
  );
}
