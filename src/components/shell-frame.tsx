"use client";

import {
  BookOpen,
  ChartColumn,
  ChevronDown,
  ChevronRight,
  House,
  Layers,
  LogOut,
  Menu,
  Receipt,
  ShoppingCart,
  Tag,
  Ticket,
  Upload,
  User,
  Users,
  Clock,
  FileQuestion,
  Inbox,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { cn } from "@/lib/utils";

const ICONS = {
  home: House,
  book: BookOpen,
  layers: Layers,
  wallet: Wallet,
  cart: ShoppingCart,
  user: User,
  users: Users,
  tag: Tag,
  ticket: Ticket,
  receipt: Receipt,
  chart: ChartColumn,
  upload: Upload,
  question: FileQuestion,
  clock: Clock,
  inbox: Inbox,
} as const;

export type ShellNavItem = { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean };

function isActive(pathname: string, item: ShellNavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  const picked =
    parts.length > 1 ? parts[parts.length - 2]![0]! + parts[parts.length - 1]![0]! : parts[0]!.slice(0, 2);
  return picked.toUpperCase();
}

/**
 * Khung trang sau khi đăng nhập theo giao diện demo chuẩn (Q-87): thanh trên gradient, breadcrumb,
 * sidebar cố định có nút Đăng xuất luôn hiện; trên điện thoại sidebar thành ngăn kéo mở bằng nút ☰.
 */
export function ShellFrame({
  portal,
  roleLabel,
  name,
  email,
  homeHref,
  nav,
  cartCount,
  logout,
  children,
}: {
  portal: string;
  roleLabel: string;
  name: string;
  email: string;
  homeHref: string;
  nav: ShellNavItem[];
  /** Số lớp trong giỏ (chỉ học viên); `undefined` thì không hiện nút giỏ. */
  cartCount?: number;
  logout: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = [...nav].reverse().find((item) => isActive(pathname, item));

  const sidebar = (
    <>
      <div className="border-brand-line mb-3 flex items-center gap-3 rounded border bg-[#f1fcff] p-3">
        <span className="text-brand inline-flex size-9 flex-none items-center justify-center rounded border border-[#8fe0ff]">
          <Layers className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0">
          <b className="text-ink block text-[13px]">{portal}</b>
          <span className="text-subtle block truncate text-xs">
            {roleLabel} · {email}
          </span>
        </div>
      </div>
      <nav aria-label="Menu" className="grid flex-1 content-start gap-1 overflow-y-auto">
        {nav.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(pathname, item) && item === current;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-12 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold",
                active ? "text-brand-text bg-[#f2fdff]" : "text-body hover:bg-brand-soft",
              )}
            >
              <Icon className="size-[18px] flex-none" aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <form action={logout} className="border-line mt-2 border-t pt-2">
        <button
          type="submit"
          className="text-er hover:bg-er-wash flex h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] font-semibold"
        >
          <LogOut className="size-[18px]" aria-hidden />
          Đăng xuất
        </button>
      </form>
    </>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden print:block print:h-auto print:overflow-visible">
      <header className="bg-brand-gradient relative z-40 flex h-12 flex-none items-center justify-between gap-4 px-4 text-white print:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            className="inline-flex p-1 lg:hidden"
            aria-label="Mở menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <Link href="/" className="text-xl font-bold tracking-tight whitespace-nowrap" title="Về trang chủ">
            E-Learning
          </Link>
          <span className="hidden h-7 items-center rounded-full bg-white/20 px-3 text-xs font-semibold whitespace-nowrap sm:inline-flex">
            {portal}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {cartCount !== undefined ? (
            <Link
              href="/student/cart"
              className="relative inline-flex size-8 items-center justify-center rounded-full bg-white/20"
              aria-label={`Giỏ đăng ký${cartCount ? ` (${cartCount} lớp)` : ""}`}
              title="Giỏ đăng ký"
            >
              <ShoppingCart className="size-4" aria-hidden />
              {cartCount ? (
                <span className="bg-wa absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] font-bold">
                  {cartCount}
                </span>
              ) : null}
            </Link>
          ) : null}
          <details className="relative">
            <summary className="flex h-8 cursor-pointer list-none items-center gap-2 rounded-full bg-white/20 py-1 pr-2.5 pl-1 text-xs font-semibold">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#d9e9ff] text-[11px] font-bold text-[#626f86]">
                {initials(name)}
              </span>
              <span className="hidden sm:inline" data-testid="current-user">
                {name}
              </span>
              <ChevronDown className="size-3" aria-hidden />
            </summary>
            <div className="border-line text-body shadow-float absolute top-10 right-0 z-50 w-60 rounded-lg border bg-white p-1.5">
              <div className="border-line mb-1 border-b px-2.5 pt-2 pb-2.5">
                <div className="text-ink font-bold">{name}</div>
                <div className="text-subtle text-xs">
                  {email} · {roleLabel}
                </div>
              </div>
              <Link
                href={homeHref}
                className="hover:bg-brand-soft hover:text-brand-text flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px]"
              >
                <House className="size-4" aria-hidden />
                Trang chủ của tôi
              </Link>
              <Link
                href="/profile"
                className="hover:bg-brand-soft hover:text-brand-text flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px]"
              >
                <User className="size-4" aria-hidden />
                Hồ sơ cá nhân
              </Link>
            </div>
          </details>
        </div>
      </header>

      <nav
        aria-label="Đường dẫn trang"
        className="border-line text-subtle flex min-h-[33px] flex-none items-center gap-1.5 overflow-hidden border-b bg-white px-4 py-[7px] text-xs font-semibold whitespace-nowrap print:hidden"
      >
        <Link href={homeHref} className="hover:text-brand-text">
          {portal}
        </Link>
        {current ? (
          <>
            <ChevronRight className="size-3" aria-hidden />
            <b className="text-ink truncate">{current.label}</b>
          </>
        ) : null}
      </nav>

      <div className="flex min-h-0 flex-1 print:block">
        <aside
          aria-label={`Menu ${portal}`}
          className={cn(
            "border-line flex w-[230px] flex-none flex-col border-r bg-white px-2 pt-[22px] pb-4 print:hidden",
            "max-lg:shadow-float max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-[90] max-lg:w-[290px] max-lg:transition-transform",
            open ? "max-lg:translate-x-0" : "max-lg:invisible max-lg:-translate-x-full",
          )}
        >
          <button
            type="button"
            className="text-subtle mb-2 ml-auto inline-flex size-8 items-center justify-center rounded-lg hover:bg-neutral-100 lg:hidden"
            aria-label="Đóng menu"
            onClick={() => setOpen(false)}
          >
            <X className="size-4" aria-hidden />
          </button>
          {sidebar}
        </aside>
        {open ? (
          <div
            className="fixed inset-0 z-[80] bg-[rgba(1,17,41,.36)] lg:hidden"
            onClick={() => setOpen(false)}
            aria-hidden
          />
        ) : null}
        <main className="min-w-0 flex-1 overflow-y-auto p-4 lg:px-8 lg:pt-6 lg:pb-8 print:overflow-visible print:p-0">
          <div className="border-line grid min-h-full content-start gap-5 rounded-lg border bg-white p-4 lg:rounded-xl lg:px-7 lg:pt-6 lg:pb-7 print:border-0 print:p-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
