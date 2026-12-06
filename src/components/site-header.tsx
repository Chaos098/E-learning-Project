import { BookOpen, ChevronRight, Globe, House, LogOut, Search, ShoppingCart, Wallet } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { logoutAction } from "@/server/accounts/actions";
import { homePathFor } from "@/server/auth/roles";
import { getActor } from "@/server/auth/session";
import { listPublishedCourses } from "@/server/courses/queries";
import { readCart } from "@/server/enrollments/actions";

const pop =
  "absolute top-[calc(100%+10px)] z-50 grid gap-0.5 rounded-lg border border-line bg-white p-2 text-body shadow-float";
const popItem =
  "flex w-full items-center gap-2.5 rounded-md p-2.5 text-left text-[13px] hover:bg-brand-soft hover:text-brand-text";

/** Logo dùng chung cho header và footer. */
export function Logo({ dark }: { dark?: boolean }) {
  return (
    <Link
      href="/"
      className={`flex flex-none items-center gap-2 text-[22px] font-bold tracking-tight ${dark ? "text-white" : "text-brand-deep"}`}
      aria-label="E-Learning – về trang chủ"
    >
      <span className="bg-brand inline-flex size-[34px] items-center justify-center rounded-lg text-white">
        <BookOpen className="size-[18px]" aria-hidden />
      </span>
      <span className="max-sm:hidden">E-Learning</span>
    </Link>
  );
}

/** Thanh đầu trang công khai theo mẫu Udemy (Q-88, giao diện demo chuẩn Q-87). */
export async function SiteHeader() {
  const actor = await getActor();
  const [catalog, cart] = await Promise.all([
    listPublishedCourses({ page: 1 }),
    actor?.role === "STUDENT" ? readCart() : Promise.resolve([] as number[]),
  ]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2.5 bg-white px-3 shadow-[0_2px_4px_rgba(1,17,41,.08),0_4px_12px_rgba(1,17,41,.06)] md:h-[72px] md:gap-5 md:px-6">
      <Logo />
      <details className="relative flex-none max-md:hidden">
        <summary className="text-body hover:text-brand-text cursor-pointer list-none px-1 py-2 text-sm">
          Khám phá
        </summary>
        <div className={`${pop} left-0 w-80`}>
          <div className="border-line text-ink mb-1 border-b px-2.5 py-2 text-xs font-bold">
            Môn học đang mở đăng ký
          </div>
          {catalog.courses.slice(0, 6).map((course) => (
            <Link key={course.id} href={`/courses/${course.id}`} className={popItem}>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{course.name}</span>
                <span className="text-subtle block text-xs">
                  {course.openClassCount > 0 ? `${course.openClassCount} lớp đang mở` : "Chưa có lớp"}
                </span>
              </span>
              <ChevronRight className="text-subtle size-3" aria-hidden />
            </Link>
          ))}
          <Link href="/courses" className={`${popItem} text-brand-text font-bold`}>
            <BookOpen className="size-4" aria-hidden />
            Xem tất cả môn học
          </Link>
        </div>
      </details>
      <Link
        href="/#steps"
        className="text-body hover:text-brand-text flex-none px-1 py-2 text-sm max-md:hidden"
      >
        Cách đăng ký
      </Link>
      <form
        action="/courses"
        role="search"
        className="border-line-strong focus-within:border-brand flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full border bg-neutral-50 px-3 text-neutral-600 focus-within:bg-white md:h-12 md:px-[18px]"
      >
        <Search className="size-[18px] flex-none" aria-hidden />
        <input
          name="q"
          placeholder="Tìm kiếm nội dung bất kỳ"
          aria-label="Tìm kiếm môn học"
          className="text-body min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
      </form>
      <Link
        href="/#business"
        className="text-body hover:text-brand-text flex-none px-1 py-2 text-sm max-xl:hidden"
      >
        E-Learning Business
      </Link>
      <Link
        href="/#teach"
        className="text-body hover:text-brand-text flex-none px-1 py-2 text-sm max-xl:hidden"
      >
        Giảng dạy trên E-Learning
      </Link>
      {actor?.role === "STUDENT" ? (
        <Link
          href="/student/cart"
          className="text-body relative inline-flex size-10 flex-none items-center justify-center"
          aria-label={`Giỏ đăng ký${cart.length ? ` (${cart.length} lớp)` : ""}`}
          title="Giỏ đăng ký"
        >
          <ShoppingCart className="size-5" aria-hidden />
          {cart.length ? (
            <span className="bg-brand absolute top-0 right-0 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] font-bold text-white">
              {cart.length}
            </span>
          ) : null}
        </Link>
      ) : null}
      {actor ? (
        <details className="relative flex-none">
          <summary
            className="bg-ink inline-flex size-10 cursor-pointer list-none items-center justify-center rounded-full text-sm font-bold text-white"
            aria-label="Tài khoản"
          >
            {actor.name.trim().split(/\s+/).pop()!.slice(0, 2).toUpperCase()}
          </summary>
          <div className={`${pop} right-0 w-60`}>
            <div className="border-line mb-1 border-b px-2.5 py-2">
              <div className="text-ink font-bold">{actor.name}</div>
              <div className="text-subtle text-xs">{actor.email}</div>
            </div>
            <Link href={homePathFor(actor.role)} className={popItem}>
              <House className="size-4" aria-hidden />
              {actor.role === "STUDENT" ? "Học tập của tôi" : "Vào trang của tôi"}
            </Link>
            {actor.role === "STUDENT" ? (
              <Link href="/student/orders" className={popItem}>
                <Wallet className="size-4" aria-hidden />
                Đơn đăng ký
              </Link>
            ) : null}
            <form action={logoutAction}>
              <button type="submit" className={popItem}>
                <LogOut className="size-4" aria-hidden />
                Đăng xuất
              </button>
            </form>
          </div>
        </details>
      ) : (
        <>
          <Link
            href="/login"
            className={buttonVariants({
              variant: "brand",
              size: "lg",
              className: "max-sm:h-[38px] max-sm:px-2.5",
            })}
          >
            Đăng nhập
          </Link>
          <Link href="/register" className={buttonVariants({ size: "lg", className: "max-sm:hidden" })}>
            Đăng ký
          </Link>
        </>
      )}
      <details className="relative flex-none max-sm:hidden">
        <summary
          className="border-brand text-brand-text hover:bg-brand-wash inline-flex size-12 cursor-pointer list-none items-center justify-center rounded-lg border bg-white"
          aria-label="Chọn ngôn ngữ"
        >
          <Globe className="size-5" aria-hidden />
        </summary>
        <div className={`${pop} right-0 w-56`}>
          <span className={`${popItem} text-brand-text font-bold`}>✓ Tiếng Việt</span>
          <span className={`${popItem} text-subtle`}>English (sắp ra mắt)</span>
        </div>
      </details>
    </header>
  );
}
