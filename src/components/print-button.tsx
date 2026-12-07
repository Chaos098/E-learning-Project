"use client";

import { Printer } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

/** US-65: in trang danh sách hoặc lưu thành PDF bằng hộp thoại in của trình duyệt (menu, bộ lọc và nút được ẩn khi in). */
export function PrintButton() {
  return (
    <button
      type="button"
      className={buttonVariants({ variant: "outline", className: "print:hidden" })}
      onClick={() => window.print()}
    >
      <Printer className="size-4" aria-hidden />
      In / Lưu PDF
    </button>
  );
}
