import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { firstParam, idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { teacherGradebook } from "@/server/classes/queries";
import { NotFoundError } from "@/server/errors";

export const metadata: Metadata = { title: "Tiến độ và bảng điểm" };

const SORTS = [
  { value: "name", label: "Tên" },
  { value: "progress", label: "Tiến độ" },
  { value: "middle", label: "Điểm quá trình" },
  { value: "final", label: "Điểm cuối kỳ" },
];

/** US-25, US-39: tiến độ học, điểm quá trình, điểm cuối kỳ của từng học viên; mở được bài thi; sắp xếp được. */
export default async function GradebookPage({
  params,
  searchParams,
}: PageProps<"/teacher/classes/[id]/gradebook">) {
  const actor = await requireActor("TEACHER");
  const id = idParam((await params).id);
  if (!id) notFound();
  const sort = firstParam((await searchParams).sort) ?? "name";
  const book = await teacherGradebook(actor, id, sort).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  return (
    <>
      <nav aria-label="Đường dẫn" className="mb-2 text-sm text-neutral-500">
        <Link href={`/teacher/classes/${id}`} className="hover:underline">
          Lớp {book.className}
        </Link>{" "}
        / <span className="text-neutral-800">Tiến độ và bảng điểm</span>
      </nav>
      <PageHeader
        title={`Tiến độ và bảng điểm lớp ${book.className}`}
        description={book.courseName}
        actions={
          <a
            href={`/teacher/classes/${id}/gradebook/export`}
            className={buttonVariants({ variant: "outline" })}
          >
            Xuất Excel
          </a>
        }
      />
      <nav aria-label="Sắp xếp" className="flex flex-wrap items-center gap-2 text-sm">
        Sắp xếp theo:
        {SORTS.map((item) => (
          <Link
            key={item.value}
            href={`/teacher/classes/${id}/gradebook?sort=${item.value}`}
            aria-current={item.value === book.sort ? "page" : undefined}
            className="border-line aria-[current=page]:border-brand aria-[current=page]:bg-brand-wash rounded-full border px-3 py-1"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <DataTable aria-label="Bảng điểm">
        <DataTableHead>
          <Th>Học viên</Th>
          <Th>Trạng thái</Th>
          <Th className="text-right">Tiến độ</Th>
          <Th className="text-right">Điểm quá trình</Th>
          <Th className="text-right">Điểm cuối kỳ</Th>
          <Th>Bài thi</Th>
        </DataTableHead>
        <DataTableBody>
          {book.rows.length === 0 ? <EmptyRow colSpan={6}>Lớp chưa có học viên.</EmptyRow> : null}
          {book.rows.map((row) => (
            <Tr key={row.studentId} data-testid="gradebook-row">
              <Td label="Học viên">
                {row.name}
                <span className="text-subtle block text-xs">{row.email}</span>
              </Td>
              <Td label="Trạng thái">
                <StatusBadge status={row.status} />
              </Td>
              <Td label="Tiến độ" className="text-right tabular-nums">
                {row.courseProcess}%
              </Td>
              <Td label="Điểm quá trình" className="text-right tabular-nums">
                {row.middleExamPoint ?? "—"}
              </Td>
              <Td label="Điểm cuối kỳ" className="text-right tabular-nums">
                {row.lastExamPoint ?? "—"}
              </Td>
              <Td label="Bài thi">
                {row.bestAnswerId ? (
                  <Link
                    href={`/teacher/classes/${id}/exam/${row.bestAnswerId}`}
                    className="text-brand-text font-semibold"
                  >
                    Xem bài
                  </Link>
                ) : (
                  "—"
                )}
              </Td>
            </Tr>
          ))}
        </DataTableBody>
      </DataTable>
    </>
  );
}
