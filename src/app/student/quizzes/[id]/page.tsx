import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { SubmitButton } from "@/components/submit-button";
import { formatDateTime } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { maxUploadBytes } from "@/server/files/rules";
import { startQuizAction, submitQuizFileAction } from "@/server/quizzes/actions";
import { studentGetQuiz } from "@/server/quizzes/queries";

import { SubmitFileForm } from "./submit-file-form";

export const metadata: Metadata = { title: "Quiz" };

/** US-42, US-44: làm quiz trắc nghiệm (2 lần) hoặc nộp file (1 lần); xem điểm từng lần. */
export default async function StudentQuizPage({ params }: PageProps<"/student/quizzes/[id]">) {
  const actor = await requireActor("STUDENT");
  const view = await studentGetQuiz(actor, (await params).id).catch((error: unknown) => {
    if (error instanceof NotFoundError || (error instanceof Error && error.name === "ZodError")) notFound();
    throw error;
  });
  const { quiz } = view;
  return (
    <>
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href={`/student/classes/${quiz.classId}/quizzes`} className="hover:underline">
          Quiz lớp {quiz.className}
        </Link>{" "}
        / <span className="text-neutral-800">{quiz.title}</span>
      </nav>
      <PageHeader
        title={quiz.title}
        description={`Chương ${quiz.sectionOrder}: ${quiz.sectionName} · ${
          quiz.type === "MCQ"
            ? `Trắc nghiệm ${quiz.questionCount} câu, ${quiz.timeLimit} phút mỗi lần, tối đa ${quiz.maxAttempts} lần (lấy điểm lần sau cùng)`
            : `Nộp file 1 lần, hạn ${quiz.dueAt ? formatDateTime(quiz.dueAt) : "—"}`
        }`}
      />
      {quiz.description ? <p className="text-sm whitespace-pre-line">{quiz.description}</p> : null}
      {quiz.attachmentUrl ? (
        <a href={`/api/quizzes/${quiz.id}/attachment`} className="text-brand-text text-sm font-semibold">
          Tải file đề
        </a>
      ) : null}
      {view.blockReason ? (
        <p className="text-subtle text-sm" data-testid="quiz-block">
          {view.blockReason}
        </p>
      ) : null}
      {view.inProgressId ? (
        <Link
          href={`/student/quiz-attempts/${view.inProgressId}`}
          className="bg-brand w-fit rounded-lg px-4 py-2 text-sm font-semibold text-white"
        >
          Tiếp tục làm quiz
        </Link>
      ) : view.canStart ? (
        <ActionForm action={startQuizAction.bind(null, quiz.id)}>
          <SubmitButton>{view.attempts.length === 0 ? "Bắt đầu làm quiz" : "Làm lại lần 2"}</SubmitButton>
        </ActionForm>
      ) : null}
      {view.canSubmitFile ? (
        <SubmitFileForm
          action={submitQuizFileAction.bind(null, quiz.id)}
          maxMb={Math.round(maxUploadBytes() / 1024 / 1024)}
        />
      ) : null}
      <DataTable>
        <DataTableHead>
          <Th>Lần</Th>
          <Th>Nộp lúc</Th>
          <Th>Trạng thái</Th>
          <Th>Điểm</Th>
          <Th>Nhận xét</Th>
        </DataTableHead>
        <DataTableBody>
          {view.attempts.length === 0 ? <EmptyRow colSpan={5}>Bạn chưa làm quiz này.</EmptyRow> : null}
          {view.attempts.map((attempt) => (
            <Tr key={attempt.id} data-testid="quiz-attempt">
              <Td label="Lần">{attempt.attemptNo}</Td>
              <Td label="Nộp lúc">
                {attempt.submittedAt ? formatDateTime(attempt.submittedAt) : "—"}
                {attempt.hasFile ? (
                  <a
                    href={`/api/quiz-results/${attempt.id}/file`}
                    className="text-brand-text ml-2 text-xs font-semibold"
                  >
                    Tải bài nộp
                  </a>
                ) : null}
              </Td>
              <Td label="Trạng thái">
                <StatusBadge status={attempt.status} />
              </Td>
              <Td label="Điểm">{attempt.score === null ? "—" : `${attempt.score} / ${quiz.maxScore}`}</Td>
              <Td label="Nhận xét">{attempt.teacherComment ?? "—"}</Td>
            </Tr>
          ))}
        </DataTableBody>
      </DataTable>
    </>
  );
}
