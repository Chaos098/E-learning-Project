import { Check, ChevronLeft, ChevronRight, Download, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { videoEmbedUrl } from "@/lib/format";
import { idParam } from "@/lib/params";
import { cn } from "@/lib/utils";
import { requireActor } from "@/server/auth/session";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { completeLessonAction } from "@/server/learning/actions";
import { studentGetLesson } from "@/server/learning/queries";

export const metadata: Metadata = { title: "Bài học" };

/**
 * US-24: học một bài — bố cục hai cột cuộn độc lập như giao diện demo: mục lục chương / bài bên trái,
 * nội dung bên phải (video, văn bản, file đính kèm), nút "Hoàn thành", bài trước / bài sau.
 */
export default async function LessonPage({ params }: PageProps<"/student/classes/[id]/lessons/[lessonId]">) {
  const actor = await requireActor("STUDENT");
  const raw = await params;
  const classId = idParam(raw.id);
  const lessonId = idParam(raw.lessonId);
  if (!classId || !lessonId) notFound();
  const lesson = await studentGetLesson(actor, classId, lessonId).catch((error) => {
    if (error instanceof ForbiddenError) redirect("/student");
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  const embed = lesson.videoUrl ? videoEmbedUrl(lesson.videoUrl) : null;
  const base = `/student/classes/${classId}`;
  const { outline } = lesson;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-ink text-xl leading-7 font-bold">
            Bài {lesson.section.orderNo}.{lesson.orderNo}: {lesson.title}
          </h1>
          <p className="text-subtle mt-1 text-[13px]">
            <Link href={base} className="hover:text-brand-text">
              {outline.klass.course.name} · Lớp {outline.klass.name}
            </Link>{" "}
            · Tiến độ {outline.courseProcess}%
          </p>
        </div>
      </div>
      <div className="grid gap-4 lg:h-[calc(100dvh-230px)] lg:grid-cols-[300px_minmax(0,1fr)]">
        <nav aria-label="Mục lục bài học" className="min-h-0 overflow-y-auto overscroll-contain pr-1">
          {outline.sections.map((section) => (
            <div key={section.id} className="border-line mb-2 overflow-hidden rounded-lg border">
              <div className="text-ink bg-neutral-50 px-3 py-2.5 text-[13px] font-bold">
                Chương {section.orderNo}: {section.name}
              </div>
              {section.lessons.map((item) => {
                const current = item.id === lesson.id;
                return (
                  <Link
                    key={item.id}
                    href={`${base}/lessons/${item.id}`}
                    aria-current={current ? "page" : undefined}
                    title={item.completed ? "Đã học" : "Chưa học"}
                    className={cn(
                      "border-line hover:bg-brand-soft flex items-center gap-2.5 border-t px-3 py-2 text-[13px]",
                      current && "text-brand-text bg-[#f2fdff] font-semibold",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex size-4 flex-none items-center justify-center rounded-full border bg-white",
                        item.completed
                          ? "border-ok bg-ok text-white"
                          : current
                            ? "border-brand border-4"
                            : "border-line-strong",
                      )}
                      aria-hidden
                    >
                      {item.completed ? <Check className="size-2.5" aria-hidden /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      Bài {section.orderNo}.{item.orderNo}: {item.title}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <article className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain pr-1">
          {lesson.description ? <p className="text-subtle">{lesson.description}</p> : null}
          {lesson.videoUrl ? (
            embed ? (
              <div className="bg-ink aspect-video flex-none overflow-hidden rounded-lg">
                <iframe
                  src={embed}
                  title={`Video bài ${lesson.title}`}
                  className="h-full w-full"
                  allow="accelerometer; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <a
                href={lesson.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="text-brand-text font-semibold underline"
              >
                Mở video bài học
              </a>
            )
          ) : null}
          {lesson.content ? (
            <div className="border-line flex-none rounded-lg border p-4 whitespace-pre-line">
              {lesson.content}
            </div>
          ) : null}
          {lesson.hasAttachment ? (
            <div className="border-line flex flex-none items-center gap-3 rounded-lg border p-3">
              <FileText className="text-brand-text size-5" aria-hidden />
              <span className="flex-1 text-[13px]">File đính kèm của bài học</span>
              <a
                href={`/api/lessons/${lesson.id}/attachment`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Download aria-hidden /> Tải file đính kèm
              </a>
            </div>
          ) : null}
          <div className="border-line mt-auto flex flex-none flex-wrap items-center gap-3 border-t pt-4">
            {lesson.completed ? (
              <span
                className="text-ok inline-flex items-center gap-1.5 text-sm font-semibold"
                data-testid="lesson-completed"
              >
                <Check className="size-4" aria-hidden /> Đã hoàn thành bài này
              </span>
            ) : (
              <ActionForm action={completeLessonAction.bind(null, classId, lesson.id)}>
                <SubmitButton pendingText="Đang lưu…">Hoàn thành</SubmitButton>
              </ActionForm>
            )}
            <span className="ml-auto flex gap-2">
              {lesson.previous ? (
                <Link
                  href={`${base}/lessons/${lesson.previous.id}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <ChevronLeft aria-hidden /> Bài trước
                </Link>
              ) : null}
              {lesson.next ? (
                <Link href={`${base}/lessons/${lesson.next.id}`} className={buttonVariants({ size: "sm" })}>
                  Bài sau <ChevronRight aria-hidden />
                </Link>
              ) : null}
            </span>
          </div>
        </article>
      </div>
    </>
  );
}
