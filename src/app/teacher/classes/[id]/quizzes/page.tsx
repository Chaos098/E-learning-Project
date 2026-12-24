import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/format";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { maxUploadBytes } from "@/server/files/rules";
import { createQuizAction } from "@/server/quizzes/actions";
import { teacherQuizOverview } from "@/server/quizzes/queries";

import { QuizForm } from "./quiz-form";

export const metadata: Metadata = { title: "Quiz theo chương" };

/** US-41: mỗi chương của môn có tối đa 1 quiz trong lớp; giảng viên đứng lớp tạo và quản lý. */
export default async function TeacherQuizzesPage({ params }: PageProps<"/teacher/classes/[id]/quizzes">) {
  const actor = await requireActor("TEACHER");
  const id = idParam((await params).id);
  if (!id) notFound();
  const view = await teacherQuizOverview(actor, id).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const free = view.sections.filter((section) => !section.quiz);
  return (
    <>
      <nav aria-label="Đường dẫn" className="mb-2 text-sm text-neutral-500">
        <Link href={`/teacher/classes/${id}`} className="hover:underline">
          Lớp {view.className}
        </Link>{" "}
        / <span className="text-neutral-800">Quiz theo chương</span>
      </nav>
      <PageHeader title="Quiz theo chương" description={`${view.courseName} · Lớp ${view.className}`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <ol className="grid content-start gap-2">
          {view.sections.map((section) => (
            <li
              key={section.id}
              className="border-line rounded-lg border bg-white p-3 text-sm"
              data-testid="section-quiz"
            >
              <p className="font-semibold">
                Chương {section.orderNo}: {section.name}
              </p>
              {section.quiz ? (
                <p className="mt-1 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/teacher/classes/${id}/quizzes/${section.quiz.id}`}
                    className="text-brand-text font-semibold"
                  >
                    {section.quiz.title}
                  </Link>
                  <span>{section.quiz.type === "MCQ" ? "Trắc nghiệm" : "Nộp file"}</span>
                  <StatusBadge status={section.quiz.status} />
                  {section.quiz.resultCount > 0 ? (
                    <span className="text-subtle">· {section.quiz.resultCount} bài làm (đã khoá)</span>
                  ) : null}
                  {section.quiz.dueAt ? (
                    <span className="text-subtle">· hạn {formatDateTime(section.quiz.dueAt)}</span>
                  ) : null}
                </p>
              ) : (
                <p className="text-subtle mt-1">Chưa có quiz.</p>
              )}
            </li>
          ))}
        </ol>
        <aside className="border-line h-fit rounded-xl border bg-white p-4">
          <h2 className="mb-3 font-semibold">Tạo quiz</h2>
          {free.length === 0 ? (
            <p className="text-subtle text-sm">Mọi chương đã có quiz.</p>
          ) : (
            <QuizForm
              action={createQuizAction.bind(null, id)}
              sections={free.map((section) => ({
                id: section.id,
                label: `Chương ${section.orderNo}: ${section.name}`,
              }))}
              initial={{ type: "MCQ", timeLimit: "15" }}
              submitLabel="Tạo quiz"
              maxMb={Math.round(maxUploadBytes() / 1024 / 1024)}
            />
          )}
        </aside>
      </div>
    </>
  );
}
