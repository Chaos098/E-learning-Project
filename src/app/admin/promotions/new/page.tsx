import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app-shell";
import { requireActor } from "@/server/auth/session";
import { createPromotionAction } from "@/server/promotions/actions";
import { listPromotionCourseOptions } from "@/server/promotions/queries";

import { PromotionForm } from "../_components/promotion-form";

export const metadata: Metadata = { title: "Tạo chương trình khuyến mãi" };

export default async function NewPromotionPage() {
  const actor = await requireActor("ADMIN");
  const courses = await listPromotionCourseOptions(actor);
  return (
    <>
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href="/admin/promotions" className="hover:underline">
          Khuyến mãi
        </Link>{" "}
        / <span className="text-neutral-800">Tạo mới</span>
      </nav>
      <PageHeader
        title="Tạo chương trình khuyến mãi"
        description="Chương trình được lưu ở trạng thái Nháp; bấm Công bố để áp dụng."
      />
      <PromotionForm action={createPromotionAction} courses={courses} submitLabel="Lưu nháp" />
    </>
  );
}
