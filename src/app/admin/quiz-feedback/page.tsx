import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/format";
import { firstParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { adminQuizFeedbacks } from "@/server/quizzes/queries";

export const metadata: Metadata = { title: "Báo sai sót quiz" };

const FILTERS = [
  { value: "PENDING", label: "Đang chờ" },
  { value: "RESOLVED", label: "Đã xử lý" },
  { value: "REJECTED", label: "Đã từ chối" },
  { value: "ALL", label: "Tất cả" },
];

/** US-50: Admin xem báo sai sót quiz của giảng viên và xử lý (điều chỉnh điểm hoặc từ chối). */
export default async function QuizFeedbackPage({ searchParams }: PageProps<"/admin/quiz-feedback">) {
  const actor = await requireActor("ADMIN");
  const status = firstParam((await searchParams).status) ?? "PENDING";
  const rows = await adminQuizFeedbacks(actor, status === "ALL" ? undefined : status);
  return (
    <>
      <PageHeader
        title="Báo sai sót quiz"
        description="Quiz đã có bài làm thì khoá hẳn (BR-23): không sửa nội dung, chỉ điều chỉnh điểm các bài làm bị ảnh hưởng."
      />
      <nav aria-label="Lọc trạng thái" className="flex flex-wrap gap-2 text-sm">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={`/admin/quiz-feedback?status=${filter.value}`}
            aria-current={filter.value === status ? "page" : undefined}
            className="border-line aria-[current=page]:border-brand aria-[current=page]:bg-brand-wash rounded-full border px-3 py-1"
          >
            {filter.label}
          </Link>
        ))}
      </nav>
      <DataTable aria-label="Báo sai sót">
        <DataTableHead>
          <Th>Gửi lúc</Th>
          <Th>Quiz</Th>
          <Th>Giảng viên</Th>
          <Th>Nội dung</Th>
          <Th>Trạng thái</Th>
          <Th />
        </DataTableHead>
        <DataTableBody>
          {rows.length === 0 ? <EmptyRow colSpan={6}>Không có báo sai sót.</EmptyRow> : null}
          {rows.map((row) => (
            <Tr key={row.id} data-testid="quiz-feedback">
              <Td label="Gửi lúc">{formatDateTime(row.createdAt)}</Td>
              <Td label="Quiz">
                {row.quizTitle}
                <span className="text-subtle block text-xs">Lớp {row.className}</span>
              </Td>
              <Td label="Giảng viên">{row.teacherName}</Td>
              <Td label="Nội dung" className="max-w-72 whitespace-pre-line">
                {row.content}
              </Td>
              <Td label="Trạng thái">
                <StatusBadge status={row.status === "PENDING" ? "WAITING" : row.status} />
              </Td>
              <Td label="Xử lý">
                <Link href={`/admin/quiz-feedback/${row.id}`} className="text-brand-text font-semibold">
                  {row.status === "PENDING" ? "Xử lý" : "Xem"}
                </Link>
              </Td>
            </Tr>
          ))}
        </DataTableBody>
      </DataTable>
    </>
  );
}
