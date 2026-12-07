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
import { startAttemptAction } from "@/server/exams/actions";
import { studentExamView } from "@/server/exams/queries";

export const metadata: Metadata = { title: "Thi cuối kỳ" };

/** US-33: đề thi cuối kỳ của lớp — trạng thái, lịch, các lần làm, điểm sau khi công bố (BR-16). */
export default async function StudentExamPage({ params }: PageProps<"/student/classes/[id]/exam">) {
  const actor = await requireActor("STUDENT");
  const id = idParam((await params).id);
  if (!id) notFound();
  const view = await studentExamView(actor, id).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const exam = view.exam;
  return (
    <>
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href={`/student/classes/${id}`} className="hover:underline">
          {view.courseName} · Lớp {view.className}
        </Link>{" "}
        / <span className="text-neutral-800">Thi cuối kỳ</span>
      </nav>
      <PageHeader title={exam?.name ?? "Thi cuối kỳ"} description={exam?.description ?? undefined} />
      <p className="flex items-center gap-2 text-sm" data-testid="exam-label">
        Trạng thái: <b>{view.label}</b>
      </p>
      {exam ? (
        <dl className="grid gap-2 text-sm sm:grid-cols-4">
          <div className="border-line rounded-lg border p-3">
            <dt className="text-subtle text-xs">Mở đề</dt>
            <dd className="font-semibold">{exam.openAt ? formatDateTime(exam.openAt) : "—"}</dd>
          </div>
          <div className="border-line rounded-lg border p-3">
            <dt className="text-subtle text-xs">Đóng đề</dt>
            <dd className="font-semibold">{exam.closeAt ? formatDateTime(exam.closeAt) : "—"}</dd>
          </div>
          <div className="border-line rounded-lg border p-3">
            <dt className="text-subtle text-xs">Thời gian làm</dt>
            <dd className="font-semibold">
              {exam.durationMinutes} phút · {exam.questionCount} câu
            </dd>
          </div>
          <div className="border-line rounded-lg border p-3">
            <dt className="text-subtle text-xs">Số lần làm</dt>
            <dd className="font-semibold">
              {view.attempts.length} / {exam.maxAttempts}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="text-subtle text-sm">Lớp chưa có lịch thi cuối kỳ.</p>
      )}
      {view.blockReason ? (
        <p
          role="alert"
          className="border-er-line bg-er-wash rounded-lg border px-3 py-2 text-sm"
          data-testid="exam-block"
        >
          ⚠ {view.blockReason}
        </p>
      ) : null}
      {view.inProgressId ? (
        <Link
          href={`/student/exams/${view.inProgressId}`}
          className="bg-brand w-fit rounded-lg px-4 py-2 text-sm font-semibold text-white"
        >
          Tiếp tục làm bài
        </Link>
      ) : view.canStart ? (
        <ActionForm
          action={startAttemptAction.bind(null, id)}
          confirmMessage="Bắt đầu làm bài? Đồng hồ sẽ chạy ngay và bài tự nộp khi hết giờ."
        >
          <SubmitButton>Bắt đầu làm bài</SubmitButton>
        </ActionForm>
      ) : null}
      {view.finalScore !== null ? (
        <p className="text-lg font-bold" data-testid="exam-final-score">
          Điểm cuối kỳ: {view.finalScore} / 10
        </p>
      ) : null}
      <section aria-labelledby="attempts-heading" className="grid gap-2">
        <h2 id="attempts-heading" className="font-semibold">
          Các lần làm bài
        </h2>
        <DataTable>
          <DataTableHead>
            <Th>Lần</Th>
            <Th>Bắt đầu</Th>
            <Th>Nộp lúc</Th>
            <Th>Trạng thái</Th>
            <Th>Điểm</Th>
            <Th />
          </DataTableHead>
          <DataTableBody>
            {view.attempts.length === 0 ? <EmptyRow colSpan={6}>Bạn chưa làm bài.</EmptyRow> : null}
            {view.attempts.map((attempt) => (
              <Tr key={attempt.id} data-testid="exam-attempt">
                <Td label="Lần">{attempt.attemptNo}</Td>
                <Td label="Bắt đầu">{formatDateTime(attempt.startedAt)}</Td>
                <Td label="Nộp lúc">{attempt.submittedAt ? formatDateTime(attempt.submittedAt) : "—"}</Td>
                <Td label="Trạng thái">
                  <StatusBadge status={attempt.status} />
                </Td>
                <Td label="Điểm">{attempt.score ?? (exam?.published ? "—" : "Chưa công bố")}</Td>
                <Td label="Chi tiết">
                  {attempt.status === "IN_PROGRESS" || exam?.published ? (
                    <Link href={`/student/exams/${attempt.id}`} className="text-brand-text font-semibold">
                      {attempt.status === "IN_PROGRESS" ? "Làm tiếp" : "Xem bài"}
                    </Link>
                  ) : null}
                </Td>
              </Tr>
            ))}
          </DataTableBody>
        </DataTable>
      </section>
    </>
  );
}
