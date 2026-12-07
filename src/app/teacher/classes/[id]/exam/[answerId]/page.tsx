import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { gradeEssaysAction } from "@/server/exams/actions";
import { teacherGetAnswer } from "@/server/exams/queries";

import { GradeForm } from "./grade-form";

export const metadata: Metadata = { title: "Chấm bài" };

/** US-35, US-36: bài làm của học viên: câu trắc nghiệm đã tự chấm, giảng viên chấm câu tự luận. */
export default async function GradeAnswerPage({
  params,
}: PageProps<"/teacher/classes/[id]/exam/[answerId]">) {
  const actor = await requireActor("TEACHER");
  const { id: rawId, answerId } = await params;
  const classId = idParam(rawId);
  if (!classId) notFound();
  const result = await teacherGetAnswer(actor, answerId).catch((error: unknown) => {
    if (error instanceof NotFoundError || (error instanceof Error && error.name === "ZodError")) notFound();
    throw error;
  });
  if (result.classId !== classId) notFound();
  const essays = result.questions.filter((question) => question.type === "ESSAY");
  const singles = result.questions.filter((question) => question.type === "SINGLE");
  return (
    <>
      <PageHeader
        title={`Bài của ${result.studentName} · lần ${result.attemptNo}`}
        description={
          <span className="flex items-center gap-2">
            <StatusBadge status={result.status} /> Điểm: {result.score ?? "chưa đủ"} / 10
          </span>
        }
        actions={
          <Link href={`/teacher/classes/${classId}/exam`} className="text-brand-text text-sm font-semibold">
            ← Về danh sách bài
          </Link>
        }
      />
      <section aria-labelledby="single-heading" className="grid gap-2">
        <h2 id="single-heading" className="font-semibold">
          Trắc nghiệm (tự chấm)
        </h2>
        <ol className="grid gap-2 text-sm">
          {singles.map((question) => (
            <li key={question.questionId} className="border-line rounded-lg border bg-white p-3">
              <b>
                Câu {question.orderNo}: {question.pointEarned ?? 0} / {question.point}
              </b>{" "}
              — {question.isCorrect ? "đúng" : "sai"}
              <p className="text-subtle mt-1 whitespace-pre-line">{question.description}</p>
            </li>
          ))}
        </ol>
      </section>
      {essays.length > 0 ? (
        <section aria-labelledby="essay-heading" className="grid gap-2">
          <h2 id="essay-heading" className="font-semibold">
            Tự luận
          </h2>
          <GradeForm
            action={gradeEssaysAction.bind(null, classId, result.answerId)}
            essays={essays}
            locked={result.status === "IN_PROGRESS"}
          />
        </section>
      ) : null}
    </>
  );
}
