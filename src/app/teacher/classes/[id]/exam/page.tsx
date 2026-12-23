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
import { publishResultsAction } from "@/server/exams/actions";
import { teacherExamView } from "@/server/exams/queries";

export const metadata: Metadata = { title: "Thi cuối kỳ" };

/** US-36, US-37: danh sách bài làm của lớp, chấm tự luận, công bố đáp án và điểm. */
export default async function TeacherExamPage({ params }: PageProps<"/teacher/classes/[id]/exam">) {
  const actor = await requireActor("TEACHER");
  const id = idParam((await params).id);
  if (!id) notFound();
  const view = await teacherExamView(actor, id).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const { exam } = view;
  return (
    <>
      <nav aria-label="Đường dẫn" className="mb-2 text-sm text-neutral-500">
        <Link href={`/teacher/classes/${id}`} className="hover:underline">
          Lớp {view.className}
        </Link>{" "}
        / <span className="text-neutral-800">Thi cuối kỳ</span>
      </nav>
      <PageHeader
        title={exam.name ?? "Thi cuối kỳ"}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={view.phase} />
            {exam.openAt && exam.closeAt
              ? `${formatDateTime(exam.openAt)} – ${formatDateTime(exam.closeAt)} · ${exam.questionCount} câu · ${exam.durationMinutes} phút`
              : "Admin chưa lên lịch thi."}
            {exam.answersPublishedAt ? ` · đã công bố ${formatDateTime(exam.answersPublishedAt)}` : ""}
          </span>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/teacher/classes/${id}/exam/preview`} className="text-brand-text text-sm font-semibold">
          Xem trước đề (kèm đáp án)
        </Link>
        <p className="text-sm">
          {view.pendingCount > 0 ? `${view.pendingCount} bài chờ chấm tự luận.` : "Không có bài chờ chấm."}
        </p>
        {view.canPublish ? (
          <ActionForm
            action={publishResultsAction.bind(null, id)}
            confirmMessage="Công bố đáp án và điểm cho học viên? Sau khi công bố không chấm lại được."
          >
            <SubmitButton>Công bố đáp án và điểm</SubmitButton>
          </ActionForm>
        ) : view.publishBlockReason ? (
          <p className="text-subtle text-xs" data-testid="publish-block">
            Chưa công bố được: {view.publishBlockReason}
          </p>
        ) : null}
      </div>
      <DataTable aria-label="Bài làm">
        <DataTableHead>
          <Th>Học viên</Th>
          <Th>Lần</Th>
          <Th>Nộp lúc</Th>
          <Th>Trạng thái</Th>
          <Th>Điểm</Th>
          <Th />
        </DataTableHead>
        <DataTableBody>
          {view.answers.length === 0 ? <EmptyRow colSpan={6}>Chưa có bài làm.</EmptyRow> : null}
          {view.answers.map((answer) => (
            <Tr key={answer.id} data-testid="exam-answer">
              <Td label="Học viên">
                {answer.studentName}
                <span className="text-subtle block text-xs">{answer.studentEmail}</span>
              </Td>
              <Td label="Lần">{answer.attemptNo}</Td>
              <Td label="Nộp lúc">{answer.submittedAt ? formatDateTime(answer.submittedAt) : "—"}</Td>
              <Td label="Trạng thái">
                <StatusBadge status={answer.status} />
              </Td>
              <Td label="Điểm">{answer.score ?? "—"}</Td>
              <Td label="Chấm">
                {answer.status !== "IN_PROGRESS" ? (
                  <Link
                    href={`/teacher/classes/${id}/exam/${answer.id}`}
                    className="text-brand-text font-semibold"
                  >
                    {answer.status === "SUBMITTED" ? "Chấm bài" : "Xem bài"}
                  </Link>
                ) : null}
              </Td>
            </Tr>
          ))}
        </DataTableBody>
      </DataTable>
    </>
  );
}
