import type { Metadata } from "next";

import { CourseCard } from "@/components/course-card";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { firstParam, pageParam } from "@/lib/params";
import { listPublishedCourses } from "@/server/courses/queries";

export const metadata: Metadata = { title: "Danh mục môn học" };
export const dynamic = "force-dynamic";

/** US-10: danh mục môn học đang mở, tìm theo tên, phân trang. */
export default async function CatalogPage({ searchParams }: PageProps<"/courses">) {
  const params = await searchParams;
  const q = firstParam(params.q)?.trim() ?? "";
  const { courses, page, pageCount, total } = await listPublishedCourses({ q, page: pageParam(params.page) });
  const serverNow = new Date().toISOString();

  return (
    <main className="grid flex-1 content-start gap-5 px-4 py-6 md:px-20 md:py-10">
      <div>
        <h1 className="text-ink text-xl leading-7 font-bold">Danh mục môn học</h1>
        <p className="text-subtle mt-1 text-[13px]">
          {total} môn học đang mở đăng ký · chỉ hiện môn ở trạng thái Đang mở
        </p>
      </div>
      <div className="border-brand-line bg-brand-soft rounded border p-3">
        <form role="search" className="flex w-full gap-2">
          <label htmlFor="catalog-search" className="sr-only">
            Tìm theo tên môn học
          </label>
          <Input
            id="catalog-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Tìm theo tên môn học…"
            className="flex-1"
          />
          <Button type="submit">Tìm</Button>
        </form>
      </div>

      {courses.length === 0 ? (
        <p className="border-line text-subtle rounded-lg border bg-white p-8 text-center">
          {q ? `Không có môn học nào khớp với “${q}”.` : "Chưa có môn học nào được mở."}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Danh sách môn học">
          {courses.map((course) => (
            <li key={course.id}>
              <CourseCard course={course} serverNow={serverNow} />
            </li>
          ))}
        </ul>
      )}

      <div>
        <Pagination page={page} pageCount={pageCount} basePath="/courses" params={{ q: q || undefined }} />
      </div>
    </main>
  );
}
