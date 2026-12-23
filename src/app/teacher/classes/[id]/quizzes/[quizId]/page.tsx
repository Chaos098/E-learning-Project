import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { SubmitButton } from "@/components/submit-button";
import { formatDateTime, toDateTimeInputValue } from "@/lib/format";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { maxUploadBytes } from "@/server/files/rules";
import {
  addQuizQuestionAction,
  deleteQuizQuestionAction,
  gradeQuizFileAction,
  publishQuizAction,
  reportQuizIssueAction,
  updateQuizAction,
} from "@/server/quizzes/actions";
import { teacherGetQuiz, teacherQuizFeedbacks } from "@/server/quizzes/queries";

import { QuizForm } from "../quiz-form";
import { GradeFileForm } from "./grade-file-form";
import { IssueForm } from "./issue-form";
import { QuizQuestionForm } from "./question-form";

export const metadata: Metadata = { title: "Quiz" };

/** US-41, US-43: soạn quiz (khoá khi có bài làm, BR-23), publish, xem và chấm bài làm. */
export default async function TeacherQuizPage({
  params,
}: PageProps<"/teacher/classes/[id]/quizzes/[quizId]">) {
  const actor = await requireActor("TEACHER");
  const { id: rawId, quizId: rawQuizId } = await params;
  const classId = idParam(rawId);
  const quizId = idParam(rawQuizId);
  if (!classId || !quizId) notFound();
  const quiz = await teacherGetQuiz(actor, quizId).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  if (quiz.classId !== classId) notFound();
  const feedbacks = await teacherQuizFeedbacks(actor, quiz.id);
  const locked = quiz.resultCount > 0;
  return (
    <>
      <nav aria-label="Đường dẫn" className="mb-2 text-sm text-neutral-500">
        <Link href={`/teacher/classes/${classId}/quizzes`} className="hover:underline">
          Quiz lớp {quiz.klass.name}
        </Link>{" "}
        / <span className="text-neutral-800">{quiz.title}</span>
      </nav>
      <PageHeader
        title={quiz.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={quiz.status} /> Chương {quiz.sectionOrder}: {quiz.sectionName} ·{" "}
            {quiz.type === "MCQ"
              ? `Trắc nghiệm, ${quiz.timeLimit} phút, tối đa ${quiz.maxAttempts} lần`
              : "Nộp file, 1 lần"}{" "}
            · điểm tối đa {quiz.maxScore}
          </span>
        }
        actions={
          quiz.status === "DRAFT" ? (
            <ActionForm action={publishQuizAction.bind(null, classId, quiz.id)}>
              <SubmitButton>Publish quiz</SubmitButton>
            </ActionForm>
          ) : null
        }
      />
      {locked ? (
        <p className="text-subtle text-sm" data-testid="quiz-locked">
          Quiz đã có học viên làm bài nên đã khoá: không sửa, không nhân bản (BR-23).
        </p>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="quiz-info" className="border-line h-fit rounded-xl border bg-white p-4">
          <h2 id="quiz-info" className="mb-3 font-semibold">
            Thông tin quiz
          </h2>
          {quiz.attachmentUrl ? (
            <a
              href={`/api/quizzes/${quiz.id}/attachment`}
              className="text-brand-text mb-2 block text-sm font-semibold"
            >
              Tải file đề
            </a>
          ) : null}
          {locked ? (
            <p className="text-sm whitespace-pre-line">{quiz.description ?? "—"}</p>
          ) : (
            <QuizForm
              action={updateQuizAction.bind(null, classId, quiz.id)}
              typeLocked={quiz.status !== "DRAFT"}
              initial={{
                sectionId: String(quiz.sectionId),
                title: quiz.title,
                type: quiz.type,
                description: quiz.description ?? "",
                timeLimit: quiz.timeLimit ? String(quiz.timeLimit) : "",
                dueAt: toDateTimeInputValue(quiz.dueAt),
              }}
              submitLabel="Lưu quiz"
              maxMb={Math.round(maxUploadBytes() / 1024 / 1024)}
            />
          )}
        </section>
        {quiz.type === "MCQ" ? (
          <section aria-labelledby="quiz-questions" className="grid content-start gap-3">
            <h2 id="quiz-questions" className="font-semibold">
              Câu hỏi ({quiz.questions.length})
            </h2>
            <ol className="grid gap-2">
              {quiz.questions.map((question) => (
                <li
                  key={question.id}
                  className="border-line rounded-lg border bg-white p-3 text-sm"
                  data-testid="quiz-question"
                >
                  <p className="font-semibold">
                    Câu {question.orderNo} ({question.point} điểm): {question.content}
                  </p>
                  <ul className="mt-1">
                    {question.options.map((option) => (
                      <li key={option.id} className={option.isCorrect ? "text-ok font-semibold" : undefined}>
                        {String.fromCharCode(64 + option.orderNo)}. {option.content}
                        {option.isCorrect ? " ✓" : ""}
                      </li>
                    ))}
                  </ul>
                  {locked ? null : (
                    <ActionForm
                      action={deleteQuizQuestionAction.bind(null, classId, quiz.id, question.id)}
                      className="mt-1"
                    >
                      <SubmitButton variant="outline" size="sm">
                        Xoá câu
                      </SubmitButton>
                    </ActionForm>
                  )}
                </li>
              ))}
            </ol>
            {locked ? null : (
              <div className="border-line rounded-xl border bg-white p-4">
                <QuizQuestionForm action={addQuizQuestionAction.bind(null, classId, quiz.id)} />
              </div>
            )}
          </section>
        ) : null}
      </div>
      <section aria-labelledby="quiz-results" className="grid gap-2">
        <h2 id="quiz-results" className="font-semibold">
          Bài làm ({quiz.results.length})
        </h2>
        <DataTable>
          <DataTableHead>
            <Th>Học viên</Th>
            <Th>Lần</Th>
            <Th>Nộp lúc</Th>
            <Th>Trạng thái</Th>
            <Th>Điểm</Th>
            <Th>{quiz.type === "FILE" ? "Chấm" : ""}</Th>
          </DataTableHead>
          <DataTableBody>
            {quiz.results.length === 0 ? <EmptyRow colSpan={6}>Chưa có bài làm.</EmptyRow> : null}
            {quiz.results.map((result) => (
              <Tr key={result.id} data-testid="quiz-result">
                <Td label="Học viên">
                  {result.studentName}
                  <span className="text-subtle block text-xs">{result.studentEmail}</span>
                </Td>
                <Td label="Lần">{result.attemptNo}</Td>
                <Td label="Nộp lúc">{result.submittedAt ? formatDateTime(result.submittedAt) : "—"}</Td>
                <Td label="Trạng thái">
                  <StatusBadge status={result.status} />
                </Td>
                <Td label="Điểm">{result.score ?? "—"}</Td>
                <Td label="Chấm">
                  {quiz.type === "FILE" && result.fileUrl ? (
                    <div className="grid gap-1">
                      <a
                        href={`/api/quiz-results/${result.id}/file`}
                        className="text-brand-text font-semibold"
                      >
                        Tải bài nộp
                      </a>
                      <GradeFileForm
                        action={gradeQuizFileAction.bind(null, classId, quiz.id, result.id)}
                        score={result.score}
                        comment={result.teacherComment}
                        label={result.studentName}
                      />
                    </div>
                  ) : null}
                </Td>
              </Tr>
            ))}
          </DataTableBody>
        </DataTable>
      </section>
      {quiz.status !== "DRAFT" ? (
        <section aria-labelledby="quiz-issues" className="grid gap-2">
          <h2 id="quiz-issues" className="font-semibold">
            Báo sai sót cho Admin
          </h2>
          <p className="text-subtle text-xs">
            Quiz đã khoá không sửa được nội dung; Admin sẽ điều chỉnh điểm các bài làm bị ảnh hưởng (BR-23,
            US-50).
          </p>
          {feedbacks.length > 0 ? (
            <ul className="grid gap-1 text-sm" data-testid="quiz-feedbacks">
              {feedbacks.map((feedback) => (
                <li key={feedback.id}>
                  {formatDateTime(feedback.createdAt)} ·{" "}
                  <StatusBadge status={feedback.status === "PENDING" ? "WAITING" : feedback.status} /> ·{" "}
                  {feedback.content}
                  {feedback.adminNote ? (
                    <span className="text-subtle block text-xs">
                      Admin {feedback.adminName}: {feedback.adminNote}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          <IssueForm action={reportQuizIssueAction.bind(null, classId, quiz.id)} />
        </section>
      ) : null}
    </>
  );
}
