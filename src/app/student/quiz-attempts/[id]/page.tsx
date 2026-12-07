import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { AttemptRunner } from "@/components/attempt-runner";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { saveQuizAnswerAction, submitQuizAction } from "@/server/quizzes/actions";
import { studentGetQuizAttempt } from "@/server/quizzes/queries";

export const metadata: Metadata = { title: "Làm quiz" };

/** US-42: làm quiz trắc nghiệm có giới hạn giờ; nộp xong (hoặc hết giờ) quay về trang quiz để xem điểm. */
export default async function QuizAttemptPage({ params }: PageProps<"/student/quiz-attempts/[id]">) {
  const actor = await requireActor("STUDENT");
  const attempt = await studentGetQuizAttempt(actor, (await params).id).catch((error: unknown) => {
    if (error instanceof NotFoundError || (error instanceof Error && error.name === "ZodError")) notFound();
    throw error;
  });
  if (!attempt.deadline) redirect(`/student/quizzes/${attempt.quizId}`);
  const resultId = Number((await params).id);
  return (
    <>
      <PageHeader title={`${attempt.title} · lần ${attempt.attemptNo}`} />
      <AttemptRunner
        answerId={resultId}
        deadline={attempt.deadline.getTime()}
        questions={attempt.questions}
        save={saveQuizAnswerAction}
        submit={submitQuizAction}
      />
    </>
  );
}
