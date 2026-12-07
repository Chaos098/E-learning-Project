import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { saveAnswerAction, submitAttemptAction } from "@/server/exams/actions";
import { studentGetAttempt } from "@/server/exams/queries";

import { AttemptRunner } from "@/components/attempt-runner";

export const metadata: Metadata = { title: "Làm bài thi" };

/** US-34: làm bài; sau khi nộp chỉ thấy điểm và đáp án khi giảng viên đã công bố (BR-16). */
export default async function StudentAttemptPage({ params }: PageProps<"/student/exams/[id]">) {
  const actor = await requireActor("STUDENT");
  const data = await studentGetAttempt(actor, (await params).id).catch((error: unknown) => {
    if (error instanceof NotFoundError || (error instanceof Error && error.name === "ZodError")) notFound();
    throw error;
  });
  const back = (
    <Link href={`/student/classes/${data.classId}/exam`} className="text-brand-text text-sm font-semibold">
      ← Về trang thi cuối kỳ
    </Link>
  );
  if (data.doing) {
    return (
      <>
        <PageHeader title={`${data.doing.examName} · lần ${data.doing.attemptNo}`} actions={back} />
        <AttemptRunner
          answerId={data.doing.answerId}
          deadline={data.doing.deadline.getTime()}
          questions={data.doing.questions}
          save={saveAnswerAction}
          submit={submitAttemptAction}
        />
      </>
    );
  }
  const result = data.result;
  if (!result) {
    return (
      <>
        <PageHeader title="Đã nộp bài" actions={back} />
        <p role="status" className="text-sm" data-testid="exam-submitted">
          Bài đã được nộp. Điểm và đáp án sẽ hiện khi giảng viên chấm xong và công bố.
        </p>
      </>
    );
  }
  return (
    <>
      <PageHeader
        title={`${result.examName} · lần ${result.attemptNo}`}
        description={`Điểm: ${result.score ?? "—"} / 10`}
        actions={back}
      />
      <ol className="grid gap-3">
        {result.questions.map((question) => (
          <li
            key={question.questionId}
            className="border-line rounded-lg border bg-white p-4 text-sm"
            data-testid="result-question"
          >
            <p className="mb-1 font-semibold">
              Câu {question.orderNo}: {question.pointEarned ?? 0} / {question.point} điểm{" "}
              {question.isCorrect === true ? <StatusBadge status="GRADED" /> : null}
            </p>
            <p className="mb-2 whitespace-pre-line">{question.description}</p>
            {question.type === "SINGLE" ? (
              <ul className="grid gap-1">
                {question.options.map((option, index) => (
                  <li
                    key={option.id}
                    className={
                      option.isCorrect
                        ? "text-ok font-semibold"
                        : option.id === question.chosenOptionId
                          ? "text-er"
                          : undefined
                    }
                  >
                    {String.fromCharCode(65 + index)}. {option.content}
                    {option.isCorrect ? " ✓ đáp án đúng" : ""}
                    {option.id === question.chosenOptionId ? " ← bạn chọn" : ""}
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <p className="bg-neutral-50 p-2 whitespace-pre-line">{question.answerText || "(bỏ trống)"}</p>
                {question.teacherComment ? <p className="mt-1">Nhận xét: {question.teacherComment}</p> : null}
              </>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
