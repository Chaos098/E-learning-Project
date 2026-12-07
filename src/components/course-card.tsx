import { BookOpen } from "lucide-react";
import Link from "next/link";

import { Countdown } from "@/components/countdown";
import { PriceTag } from "@/components/price-tag";
import type { CatalogCourse } from "@/server/courses/dto";

const GRADIENTS = [
  ["#0076d7", "#00bbff"],
  ["#784dc7", "#b18cf2"],
  ["#00a141", "#3fd17f"],
  ["#ff8a1e", "#ffc06b"],
  ["#005de6", "#4f9bff"],
  ["#d6336c", "#ff7fa8"],
] as const;

/** Màu ảnh bìa cố định theo môn học. */
export function courseGradient(id: number) {
  const [from, to] = GRADIENTS[id % GRADIENTS.length]!;
  return `linear-gradient(100deg, ${from}, ${to})`;
}

/** Mã ngắn hiện trên ảnh bìa: từ viết hoa trong tên (Python → PY, HTML) hoặc chữ cái đầu (Cơ sở dữ liệu → CSDL). */
export function courseCode(name: string) {
  const words = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .split(/\s+/)
    .filter(Boolean);
  const named = words.slice(1).find((word) => /^[A-Z]/.test(word));
  if (named) return /^[A-Z0-9]{2,5}$/.test(named) ? named : named.slice(0, 2).toUpperCase();
  return words
    .slice(0, 4)
    .map((word) => word[0]!.toUpperCase())
    .join("");
}

/** Thẻ môn học ở trang chủ và danh mục (US-10, US-52), theo `.ccard` của giao diện demo. */
export function CourseCard({ course, serverNow }: { course: CatalogCourse; serverNow: string }) {
  return (
    <Link
      href={`/courses/${course.id}`}
      className="border-line hover:shadow-float flex h-full flex-col overflow-hidden rounded-lg border bg-white transition hover:-translate-y-0.5"
    >
      <div
        className="relative flex h-[120px] items-end justify-between px-5 py-4 text-white"
        style={{ backgroundImage: courseGradient(course.id) }}
      >
        <b className="text-[28px] leading-9">{courseCode(course.name)}</b>
        <BookOpen className="size-6" aria-hidden />
        {course.promotion ? (
          <span className="bg-er absolute top-3 right-3 rounded px-2 py-0.5 text-xs font-semibold text-white">
            −{course.promotion.percent}%
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="text-ink text-base font-bold">{course.name}</h2>
        <p className="text-subtle line-clamp-2 text-xs">{course.description}</p>
        {course.promotion ? (
          <Countdown endAt={course.promotion.endAt.toISOString()} serverNow={serverNow} />
        ) : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <span
            className={`inline-flex min-h-6 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${course.openClassCount > 0 ? "bg-brand-wash text-brand-text" : "bg-neutral-100 text-neutral-600"}`}
          >
            {course.openClassCount > 0 ? `${course.openClassCount} lớp đang mở` : "Chưa có lớp"}
          </span>
          {course.minFee !== null ? (
            <PriceTag
              className="text-xs"
              prefix="Từ "
              price={course.minFee}
              salePrice={course.minSalePrice}
              percent={course.promotion?.percent}
            />
          ) : null}
        </div>
      </div>
    </Link>
  );
}
