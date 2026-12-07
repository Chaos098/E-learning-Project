import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { adminGetImport } from "@/server/imports/queries";
import { IMPORT_KINDS } from "@/server/imports/schemas";

import { ChangeFields } from "../change-fields";

export const metadata: Metadata = { title: "Chi tiết lần nạp" };

/** US-64: chi tiết một lần nạp: lỗi theo dòng và giá trị trước / sau của từng ô bị thêm / sửa. */
export default async function ImportDetailPage({ params }: PageProps<"/admin/imports/[id]">) {
  const actor = await requireActor("ADMIN");
  const { id } = await params;
  const log = await adminGetImport(actor, id).catch((error: unknown) => {
    if (error instanceof NotFoundError || (error instanceof Error && error.name === "ZodError")) notFound();
    throw error;
  });
  const kindLabel = IMPORT_KINDS.find((info) => info.kind === log.dataType)?.label ?? log.dataType;
  return (
    <>
      <PageHeader
        title={`Lần nạp #${log.id}: ${kindLabel}`}
        description={`${log.fileName} · ${formatDateTime(log.createdAt)} · ${log.adminName}`}
        actions={
          <Link href="/admin/imports" className={buttonVariants({ variant: "outline" })}>
            Về lịch sử nạp
          </Link>
        }
      />
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className="border-line rounded-lg border bg-white p-3">
          <dt className="text-subtle text-xs font-semibold">Kết quả</dt>
          <dd className="mt-1">
            <StatusBadge status={log.status} />
          </dd>
        </div>
        {[
          ["Số dòng", log.rowCount],
          ["Thêm", log.rowsAdded],
          ["Sửa", log.rowsUpdated],
          ["Lỗi", log.errorCount],
        ].map(([label, value]) => (
          <div key={label} className="border-line rounded-lg border bg-white p-3">
            <dt className="text-subtle text-xs font-semibold">{label}</dt>
            <dd className="text-ink text-lg font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {log.status === "FAILED" ? (
        <p className="text-subtle text-sm">
          Lần nạp này bị từ chối nên không ghi dữ liệu nào (cả file hoặc không gì).
        </p>
      ) : null}

      {log.errors.length > 0 ? (
        <section className="grid gap-2" aria-labelledby="import-errors">
          <h2 id="import-errors" className="text-ink text-base font-bold">
            Lỗi
          </h2>
          <DataTable>
            <DataTableHead>
              <Th className="w-20">Dòng</Th>
              <Th>Lỗi</Th>
            </DataTableHead>
            <DataTableBody>
              {log.errors.map((item) => (
                <Tr key={`${item.line}-${item.message}`} data-testid="import-error">
                  <Td label="Dòng" className="tabular-nums">
                    {item.line === 0 ? "Cả file" : item.line}
                  </Td>
                  <Td label="Lỗi">{item.message}</Td>
                </Tr>
              ))}
            </DataTableBody>
          </DataTable>
        </section>
      ) : null}

      <section className="grid gap-2" aria-labelledby="import-changes">
        <h2 id="import-changes" className="text-ink text-base font-bold">
          {log.status === "SUCCEEDED" ? "Thay đổi đã ghi" : "Các dòng hợp lệ (chưa ghi vì file còn lỗi)"}
        </h2>
        <DataTable>
          <DataTableHead>
            <Th className="w-20">Dòng</Th>
            <Th>Thao tác</Th>
            <Th>Dữ liệu</Th>
            <Th>Giá trị trước → sau</Th>
          </DataTableHead>
          <DataTableBody>
            {log.changes.length === 0 ? (
              <EmptyRow colSpan={4}>Không có thay đổi.</EmptyRow>
            ) : (
              log.changes.map((change) => (
                <Tr key={`${change.line}-${change.key}`} data-testid="import-change">
                  <Td label="Dòng" className="tabular-nums">
                    {change.line}
                  </Td>
                  <Td label="Thao tác">{change.action === "ADD" ? "Thêm" : "Sửa"}</Td>
                  <Td label="Dữ liệu">{change.key}</Td>
                  <Td label="Giá trị trước → sau">
                    <ChangeFields fields={change.fields} />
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
