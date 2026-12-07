import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { SubmitButton } from "@/components/submit-button";
import { firstParam, idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { createQuestionAction, setQuestionStatusAction } from "@/server/questions/actions";
import { teacherListQuestions, teacherQuestionCourses } from "@/server/questions/queries";

import { QuestionForm } from "./question-form";

export const metadata: Metadata = { title: "Ngân hàng câu hỏi" };

/** US-26, US-27: ngân hàng câu hỏi của các môn giảng viên đang dạy. */
export default async function QuestionsPage({ searchParams }: PageProps<"/teacher/questions">) {
  const actor = await requireActor("TEACHER");
  const courses = await teacherQuestionCourses(actor);
  const requested = idParam(firstParam((await searchParams).course));
  const courseId = requested ?? courses[0]?.id ?? null;
  const bank =
    courseId === null
      ? null
      : await teacherListQuestions(actor, courseId).catch((error: unknown) => {
          if (error instanceof NotFoundError) notFound();
          throw error;
        });

  return (
    <>
      <PageHeader
        title="Ngân hàng câu hỏi"
        description="Câu hỏi thuộc môn học, dùng để Admin random đề thi cuối kỳ. Câu đã có trong bài làm chỉ ẩn được, không sửa (BR-23)."
      />
      {courses.length === 0 ? (
        <p className="text-subtle text-sm">Bạn chưa được phân công lớp nào nên chưa soạn câu hỏi được.</p>
      ) : (
        <nav aria-label="Môn học" className="flex flex-wrap gap-2">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/teacher/questions?course=${course.id}`}
              aria-current={course.id === courseId ? "page" : undefined}
              className="border-line aria-[current=page]:border-brand aria-[current=page]:bg-brand-wash rounded-lg border bg-white px-3 py-2 text-sm"
            >
              <b className="block">{course.name}</b>
              <span className="text-subtle text-xs">
                {course.activeSingle} trắc nghiệm · {course.activeEssay} tự luận
                {course.hidden ? ` · ${course.hidden} đã ẩn` : ""}
              </span>
            </Link>
          ))}
        </nav>
      )}
      {bank && courseId !== null ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <section aria-labelledby="question-list" className="grid content-start gap-3">
            <h2 id="question-list" className="font-semibold">
              Câu hỏi môn {bank.courseName} ({bank.questions.length})
            </h2>
            {bank.questions.length === 0 ? <p className="text-subtle text-sm">Chưa có câu hỏi nào.</p> : null}
            <ol className="grid gap-3">
              {bank.questions.map((question) => (
                <li
                  key={question.id}
                  className="border-line rounded-lg border bg-white p-3"
                  data-testid="question-item"
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold">#{question.id}</span>
                    <span>{question.type === "SINGLE" ? "Trắc nghiệm" : "Tự luận"}</span>
                    <StatusBadge status={question.status} />
                    {question.usedInAnswers > 0 ? (
                      <span className="text-subtle">· đã có trong bài làm</span>
                    ) : null}
                    {question.usedInExams > 0 ? (
                      <span className="text-subtle">· trong {question.usedInExams} đề</span>
                    ) : null}
                  </div>
                  <p className="text-sm whitespace-pre-line">{question.description}</p>
                  {question.options.length > 0 ? (
                    <ol className="mt-2 grid gap-1 text-sm">
                      {question.options.map((option) => (
                        <li
                          key={option.id}
                          className={option.isCorrect ? "text-ok font-semibold" : undefined}
                        >
                          {String.fromCharCode(64 + option.orderNo)}. {option.content}
                          {option.isCorrect ? " ✓ (đáp án đúng)" : ""}
                        </li>
                      ))}
                    </ol>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {question.usedInAnswers === 0 ? (
                      <Link
                        href={`/teacher/questions/${question.id}`}
                        className="text-brand-text text-sm font-semibold"
                      >
                        Sửa
                      </Link>
                    ) : null}
                    <ActionForm
                      action={setQuestionStatusAction.bind(
                        null,
                        question.id,
                        question.status === "ACTIVE" ? "HIDDEN" : "ACTIVE",
                      )}
                    >
                      <SubmitButton variant="outline" size="sm">
                        {question.status === "ACTIVE" ? "Ẩn" : "Hiện lại"}
                      </SubmitButton>
                    </ActionForm>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <aside className="border-line h-fit rounded-xl border bg-white p-4">
            <h2 className="mb-3 font-semibold">Thêm câu hỏi</h2>
            <QuestionForm action={createQuestionAction} courseId={courseId} submitLabel="Thêm câu hỏi" />
          </aside>
        </div>
      ) : null}
    </>
  );
}
