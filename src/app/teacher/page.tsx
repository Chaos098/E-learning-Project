import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, formatDateTime } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { teacherListClasses, teacherOverview } from "@/server/classes/queries";

export const metadata: Metadata = { title: "Lớp của tôi" };

/** US-13: các lớp được phân công kèm môn học, thời gian, sĩ số. */
export default async function TeacherHomePage() {
  const actor = await requireActor("TEACHER");
  const [classes, overview] = await Promise.all([teacherListClasses(actor), teacherOverview(actor)]);
  return (
    <>
      <PageHeader title="Lớp của tôi" description={`${classes.length} lớp được phân công`} />
      <section
        aria-label="Tổng quan"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        data-testid="teacher-overview"
      >
        {[
          ["Lớp đang dạy", overview.activeClasses, "nhận đăng ký hoặc đang học"],
          ["Học viên", overview.students, "đã cọc hoặc trả đủ"],
          ["Bài thi chờ chấm", overview.pendingExamAnswers, "câu tự luận"],
          ["Bài nộp quiz chờ chấm", overview.pendingQuizFiles, "quiz nộp file"],
        ].map(([label, value, detail]) => (
          <div key={label} className="border-line rounded-lg border bg-white p-4">
            <p className="text-subtle text-sm">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
            <p className="text-subtle mt-1 text-xs">{detail}</p>
          </div>
        ))}
      </section>
      {overview.upcomingExams.length + overview.openQuizzes.length > 0 ? (
        <section aria-labelledby="upcoming-heading" className="grid gap-2 text-sm">
          <h2 id="upcoming-heading" className="font-semibold">
            Đề thi và quiz sắp tới
          </h2>
          <ul className="grid gap-1">
            {overview.upcomingExams.map((exam) => (
              <li key={`exam-${exam.classId}`}>
                Thi cuối kỳ lớp{" "}
                <Link
                  href={`/teacher/classes/${exam.classId}/exam`}
                  className="text-brand-text font-semibold"
                >
                  {exam.className}
                </Link>
                : {exam.openAt ? formatDateTime(exam.openAt) : "—"} –{" "}
                {exam.closeAt ? formatDateTime(exam.closeAt) : "—"}
              </li>
            ))}
            {overview.openQuizzes.map((quiz) => (
              <li key={`quiz-${quiz.id}`}>
                Quiz nộp file{" "}
                <Link
                  href={`/teacher/classes/${quiz.classId}/quizzes/${quiz.id}`}
                  className="text-brand-text font-semibold"
                >
                  {quiz.title}
                </Link>{" "}
                (lớp {quiz.className}), hạn {quiz.dueAt ? formatDateTime(quiz.dueAt) : "—"}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {classes.length === 0 ? (
        <p className="rounded-lg border border-dashed border-neutral-300 p-8 text-center text-neutral-600">
          Bạn chưa được phân công lớp nào.
        </p>
      ) : (
        <ul className="grid gap-3" aria-label="Lớp được phân công">
          {classes.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 p-4"
              data-testid="teacher-class"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {item.name} · {item.course.name}
                </p>
                <p className="text-sm text-neutral-600">
                  {formatDate(item.startDate)} – {formatDate(item.endDate)} · Sĩ số {item.studentCount} /{" "}
                  {item.maxStudents}
                </p>
              </div>
              <StatusBadge status={item.status} />
              <Link
                href={`/teacher/classes/${item.id}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Vào lớp
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
