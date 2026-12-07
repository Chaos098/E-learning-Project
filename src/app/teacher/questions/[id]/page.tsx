import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { updateQuestionAction } from "@/server/questions/actions";
import { teacherGetQuestion } from "@/server/questions/queries";

import { QuestionForm } from "../question-form";

export const metadata: Metadata = { title: "Sửa câu hỏi" };

/** Sửa câu hỏi chưa nằm trong bài làm nào (BR-23). */
export default async function EditQuestionPage({ params }: PageProps<"/teacher/questions/[id]">) {
  const actor = await requireActor("TEACHER");
  const question = await teacherGetQuestion(actor, (await params).id).catch((error: unknown) => {
    if (error instanceof NotFoundError || (error instanceof Error && error.name === "ZodError")) notFound();
    throw error;
  });
  const correct = question.options.find((option) => option.isCorrect)?.orderNo ?? null;
  return (
    <>
      <PageHeader
        title={`Sửa câu hỏi #${question.id}`}
        actions={
          <Link
            href={`/teacher/questions?course=${question.courseId}`}
            className="text-brand-text text-sm font-semibold"
          >
            ← Về ngân hàng câu hỏi
          </Link>
        }
      />
      {question.usedInAnswers > 0 ? (
        <p className="text-er text-sm">
          Câu hỏi đã có trong bài làm nên không sửa được, chỉ ẩn được (BR-23).
        </p>
      ) : (
        <div className="max-w-xl">
          <QuestionForm
            action={updateQuestionAction.bind(null, question.id)}
            courseId={question.courseId}
            initial={{
              type: question.type,
              description: question.description,
              options: question.options.map((option) => option.content),
              correct,
            }}
            submitLabel="Lưu thay đổi"
          />
        </div>
      )}
    </>
  );
}
