import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { studentDebtNotices } from "@/server/enrollments/queries";
import { studentMyCourses } from "@/server/learning/queries";

import { DebtNoticeBox } from "./_components/debt-notice";

export const metadata: Metadata = { title: "Môn học của tôi" };

/** US-23: "Môn học của tôi" — lớp, giảng viên, trạng thái, tiến độ, điểm quá trình và điểm cuối kỳ. */
export default async function StudentHomePage() {
  const actor = await requireActor("STUDENT");
  const [courses, notices] = await Promise.all([studentMyCourses(actor), studentDebtNotices(actor)]);
  return (
    <>
      <PageHeader title="Môn học của tôi" description={`Xin chào, ${actor.name}.`} />
      <DebtNoticeBox notices={notices} />
      {courses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-neutral-300 p-8 text-center">
          <p className="text-neutral-600">Bạn chưa đăng ký lớp nào.</p>
          <Link href="/courses" className={buttonVariants({ className: "mt-4" })}>
            Xem danh mục môn học
          </Link>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2" aria-label="Lớp đã đăng ký">
          {courses.map((item) => {
            const canEnter = item.status === "STUDYING" || item.status === "COMPLETED";
            return (
              <li
                key={item.detailId}
                className="rounded-lg border border-neutral-200 p-4"
                data-testid="my-course"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{item.klass.course.name}</h2>
                    <p className="text-sm text-neutral-600">
                      Lớp {item.klass.name} · GV {item.klass.teacherName}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {formatDate(item.klass.startDate)} – {formatDate(item.klass.endDate)}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-neutral-600">
                    <span>Tiến độ</span>
                    <span data-testid="course-progress">{item.courseProcess}%</span>
                  </div>
                  <div
                    className="mt-1 h-2 rounded-full bg-neutral-100"
                    role="progressbar"
                    aria-label="Tiến độ học"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.courseProcess}
                  >
                    <div
                      className="h-2 rounded-full bg-blue-600"
                      style={{ width: `${item.courseProcess}%` }}
                    />
                  </div>
                </div>
                <p className="mt-2 text-xs text-neutral-500">
                  Điểm quá trình: {item.middleExamPoint ?? "—"} · Điểm cuối kỳ: {item.lastExamPoint ?? "—"}
                </p>
                <div className="mt-3">
                  {canEnter ? (
                    <Link
                      href={`/student/classes/${item.klass.id}`}
                      className={buttonVariants({ size: "sm" })}
                    >
                      Vào lớp học
                    </Link>
                  ) : (
                    <Link
                      href={`/student/orders/${item.enrollmentId}`}
                      className={buttonVariants({ size: "sm", variant: "outline" })}
                    >
                      Thanh toán để vào lớp
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
