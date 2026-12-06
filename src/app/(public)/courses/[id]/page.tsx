import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Countdown } from "@/components/countdown";
import { courseCode, courseGradient } from "@/components/course-card";
import { PriceTag } from "@/components/price-tag";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, formatVnd } from "@/lib/format";
import { idParam } from "@/lib/params";
import { getActor } from "@/server/auth/session";
import { getPublishedCourseDetail } from "@/server/courses/queries";
import { addToCartAction } from "@/server/enrollments/actions";

export async function generateMetadata({ params }: PageProps<"/courses/[id]">): Promise<Metadata> {
  const id = idParam((await params).id);
  const course = id ? await getPublishedCourseDetail(id) : null;
  return { title: course?.name ?? "Môn học" };
}

/** US-11: chi tiết môn học — mô tả, chương và tên bài học (khoá nội dung), các lớp đang nhận đăng ký. */
export default async function CourseDetailPage({ params }: PageProps<"/courses/[id]">) {
  const id = idParam((await params).id);
  const course = id ? await getPublishedCourseDetail(id) : null;
  if (!course) notFound();
  const actor = await getActor();
  const serverNow = new Date().toISOString();

  return (
    <main className="grid flex-1 content-start gap-5 px-4 py-6 md:px-20 md:py-10">
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href="/courses" className="hover:text-brand-text">
          Danh mục môn học
        </Link>{" "}
        › <b className="text-ink">{course.name}</b>
      </nav>
      <div className="border-line flex flex-wrap gap-5 rounded-lg border bg-white p-6">
        <div
          className="flex h-[120px] w-[200px] flex-none items-center justify-center rounded-lg text-4xl font-bold text-white"
          style={{ backgroundImage: courseGradient(course.id) }}
        >
          {courseCode(course.name)}
        </div>
        <div className="grid min-w-[260px] flex-1 content-start gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="bg-brand-wash text-brand-text inline-flex min-h-6 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Đang mở
            </span>
            <span className="inline-flex min-h-6 items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-600">
              {course.sections.length} chương ·{" "}
              {course.sections.reduce((sum, section) => sum + section.lessons.length, 0)} bài học
            </span>
          </div>
          <h1 className="text-ink text-[28px] leading-9 font-bold">{course.name}</h1>
          {course.description ? <p className="whitespace-pre-line">{course.description}</p> : null}
          {course.promotion ? (
            <div
              className="border-er-line bg-er-wash inline-flex w-fit flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm"
              data-testid="course-promotion"
            >
              <span className="rounded bg-red-600 px-1.5 py-0.5 text-xs font-semibold text-white">
                −{course.promotion.percent}%
              </span>
              <span className="font-medium text-red-800">{course.promotion.name}</span>
              <Countdown endAt={course.promotion.endAt.toISOString()} serverNow={serverNow} />
              <span className="text-xs text-neutral-600">Áp dụng khi trả đủ học phí.</span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_480px]">
        <section aria-labelledby="content-heading" className="border-line rounded-lg border bg-white p-4">
          <h2 id="content-heading" className="text-ink mb-3 text-base font-bold">
            Nội dung môn học
          </h2>
          {course.sections.length === 0 ? (
            <p className="mt-2 text-sm text-neutral-600">Môn học chưa có chương nào.</p>
          ) : (
            <ol className="grid gap-2">
              {course.sections.map((section) => (
                <li key={section.id} className="border-line overflow-hidden rounded-lg border">
                  <h3 className="text-ink flex justify-between bg-neutral-50 px-3 py-2.5 text-[13px] font-bold">
                    <span>
                      Chương {section.orderNo}: {section.name}
                    </span>
                    <span className="text-subtle text-xs font-normal">{section.lessons.length} bài</span>
                  </h3>
                  <ul>
                    {section.lessons.map((lesson) => (
                      <li
                        key={lesson.id}
                        className="border-line flex items-center justify-between gap-2 border-t px-3 py-2 text-[13px]"
                      >
                        <span>
                          Bài {section.orderNo}.{lesson.orderNo}: {lesson.title}
                        </span>
                        <span aria-label="Chưa được mở quyền xem" title="Đăng ký lớp để xem nội dung">
                          🔒
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="classes-heading" className="border-line rounded-lg border bg-white p-4">
          <h2 id="classes-heading" className="text-ink text-base font-bold">
            Lớp đang nhận đăng ký
          </h2>
          {course.classes.length === 0 ? (
            <p className="mt-2 text-sm text-neutral-600">Hiện chưa có lớp nào nhận đăng ký.</p>
          ) : (
            <ul className="mt-3 grid gap-3" aria-label="Lớp đang nhận đăng ký">
              {course.classes.map((item) => (
                <li
                  key={item.id}
                  className="border-line grid gap-1 rounded-lg border p-3 text-[13px]"
                  data-testid="open-class"
                >
                  <p className="text-ink font-bold">
                    {item.name} · GV {item.teacherName}
                  </p>
                  <p className="text-neutral-600">
                    Khai giảng {formatDate(item.startDate)} · Kết thúc {formatDate(item.endDate)}
                  </p>
                  <p className="text-neutral-600">
                    Học phí{" "}
                    <PriceTag price={item.tuitionFee} salePrice={item.salePrice} percent={item.percent} /> ·
                    Cọc {formatVnd(item.depositAmount)}
                  </p>
                  <p className={item.seatsLeft > 0 ? "text-neutral-600" : "font-medium text-red-700"}>
                    {item.seatsLeft > 0 ? `Còn ${item.seatsLeft} / ${item.maxStudents} chỗ` : "Hết chỗ"}
                  </p>
                  {actor?.role === "STUDENT" && item.seatsLeft > 0 ? (
                    <form action={addToCartAction.bind(null, item.id)} className="mt-2">
                      <SubmitButton size="sm" variant="outline" pendingText="Đang thêm…">
                        Thêm vào giỏ đăng ký
                      </SubmitButton>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {course.classes.length > 0 ? (
            actor ? (
              actor.role === "STUDENT" ? (
                <Link
                  href="/student/cart"
                  className={buttonVariants({ variant: "secondary", className: "mt-4 w-full" })}
                >
                  Xem giỏ đăng ký
                </Link>
              ) : null
            ) : (
              <Link
                href={`/login?callbackUrl=${encodeURIComponent(`/courses/${course.id}`)}`}
                className={buttonVariants({ className: "mt-4 w-full" })}
              >
                Đăng nhập để đăng ký
              </Link>
            )
          ) : null}
        </section>
      </div>
    </main>
  );
}
