import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/format";
import { firstParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { listActiveTeachers } from "@/server/classes/queries";
import { reviewDeclineAction } from "@/server/requests/actions";
import { adminDeclineRequests } from "@/server/requests/queries";

import { ReviewForm } from "./review-form";

export const metadata: Metadata = { title: "Đề xuất không dạy" };

const FILTERS = [
  { value: "PENDING", label: "Đang chờ" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "REJECTED", label: "Đã từ chối" },
  { value: "ALL", label: "Tất cả" },
];

/** US-15: Admin duyệt (chọn giảng viên khác cho lớp) hoặc từ chối đề xuất không dạy lớp. */
export default async function DeclineRequestsPage({ searchParams }: PageProps<"/admin/requests">) {
  const actor = await requireActor("ADMIN");
  const status = firstParam((await searchParams).status) ?? "PENDING";
  const [rows, teachers] = await Promise.all([
    adminDeclineRequests(actor, status === "ALL" ? undefined : status),
    listActiveTeachers(actor),
  ]);
  return (
    <>
      <PageHeader
        title="Đề xuất không dạy lớp"
        description="Duyệt thì phải chọn giảng viên khác cho lớp (buổi học chưa chấm công chuyển sang người mới); từ chối thì giảng viên tiếp tục dạy."
      />
      <nav aria-label="Lọc trạng thái" className="flex flex-wrap gap-2 text-sm">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={`/admin/requests?status=${filter.value}`}
            aria-current={filter.value === status ? "page" : undefined}
            className="border-line aria-[current=page]:border-brand aria-[current=page]:bg-brand-wash rounded-full border px-3 py-1"
          >
            {filter.label}
          </Link>
        ))}
      </nav>
      <DataTable aria-label="Đề xuất">
        <DataTableHead>
          <Th>Gửi lúc</Th>
          <Th>Lớp</Th>
          <Th>Giảng viên</Th>
          <Th>Lý do</Th>
          <Th>Trạng thái</Th>
          <Th>Xử lý</Th>
        </DataTableHead>
        <DataTableBody>
          {rows.length === 0 ? <EmptyRow colSpan={6}>Không có đề xuất.</EmptyRow> : null}
          {rows.map((row) => (
            <Tr key={row.id} data-testid="decline-request">
              <Td label="Gửi lúc">{formatDateTime(row.createdAt)}</Td>
              <Td label="Lớp">
                <Link href={`/admin/classes/${row.classId}`} className="text-brand-text font-semibold">
                  {row.className}
                </Link>
                <span className="text-subtle block text-xs">{row.courseName}</span>
              </Td>
              <Td label="Giảng viên">
                {row.teacherName}
                <span className="text-subtle block text-xs">{row.teacherEmail}</span>
              </Td>
              <Td label="Lý do" className="max-w-72 whitespace-pre-line">
                {row.reason}
              </Td>
              <Td label="Trạng thái">
                <StatusBadge status={row.status === "PENDING" ? "WAITING" : row.status} />
                {row.reviewedAt ? (
                  <span className="text-subtle block text-xs">
                    {formatDateTime(row.reviewedAt)} · {row.adminName}
                  </span>
                ) : null}
              </Td>
              <Td label="Xử lý">
                {row.status === "PENDING" ? (
                  <ReviewForm
                    action={reviewDeclineAction.bind(null, row.id)}
                    teachers={teachers
                      .filter((teacher) => teacher.id !== row.teacherId)
                      .map((teacher) => ({ id: teacher.id, label: `${teacher.name} (${teacher.email})` }))}
                  />
                ) : null}
              </Td>
            </Tr>
          ))}
        </DataTableBody>
      </DataTable>
    </>
  );
}
