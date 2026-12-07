import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { studentClassContent } from "@/server/learning/queries";

export const metadata: Metadata = { title: "Lớp học" };

/** US-24: mục lục lớp học — chương, bài học, bài đã hoàn thành, tiến độ. Chỉ học viên đã cọc / trả đủ (BR-10). */
export default async function StudentClassPage({ params }: PageProps<"/student/classes/[id]">) {
  const actor = await requireActor("STUDENT");
  const id = idParam((await params).id);
  if (!id) notFound();
  const content = await studentClassContent(actor, id).catch((error) => {
    if (error instanceof ForbiddenError) redirect("/student");
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  return (
    <>
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href="/student" className="hover:underline">
          Môn học của tôi
        </Link>{" "}
        / <span className="text-neutral-800">{content.klass.course.name}</span>
      </nav>
      <PageHeader
        title={content.klass.course.name}
        description={`Lớp ${content.klass.name} · GV ${content.klass.teacherName} · Tiến độ ${content.courseProcess}%`}
        actions={
          <>
            <Link href={`/student/classes/${id}/quizzes`} className={buttonVariants({ variant: "outline" })}>
              Quiz theo chương
            </Link>
            <Link href={`/student/classes/${id}/exam`} className={buttonVariants({ variant: "outline" })}>
              Thi cuối kỳ
            </Link>
          </>
        }
      />
      {content.sections.length === 0 ? (
        <p className="text-neutral-600">Môn học chưa có bài học nào.</p>
      ) : (
        <ol className="grid gap-3">
          {content.sections.map((section) => (
            <li key={section.id} className="border-line overflow-hidden rounded-lg border">
              <div className="bg-neutral-50 px-3 py-2.5">
                <h2 className="text-ink text-[13px] font-bold">
                  Chương {section.orderNo}: {section.name}
                </h2>
                {section.description ? <p className="text-subtle text-xs">{section.description}</p> : null}
              </div>
              <ul>
                {section.lessons.map((lesson) => (
                  <li
                    key={lesson.id}
                    className="border-line hover:bg-brand-soft flex items-center justify-between gap-2 border-t px-3 py-2 text-[13px]"
                  >
                    <Link
                      href={`/student/classes/${content.klass.id}/lessons/${lesson.id}`}
                      className="underline-offset-2 hover:underline"
                    >
                      Bài {section.orderNo}.{lesson.orderNo}: {lesson.title}
                    </Link>
                    <span className={lesson.completed ? "text-green-700" : "text-neutral-400"}>
                      {lesson.completed ? "✓ Đã học" : "Chưa học"}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
