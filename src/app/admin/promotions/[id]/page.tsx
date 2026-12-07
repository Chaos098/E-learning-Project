import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/app-shell";
import { SubmitButton } from "@/components/submit-button";
import { formatDateTime, toDateTimeInputValue } from "@/lib/format";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import {
  cancelPromotionAction,
  deletePromotionAction,
  endPromotionEarlyAction,
  publishPromotionAction,
  updatePromotionAction,
} from "@/server/promotions/actions";
import { adminGetPromotion, listPromotionCourseOptions } from "@/server/promotions/queries";
import { PROMOTION_PHASE_LABELS } from "@/server/shared/pricing";

import { PhaseBadge } from "../_components/phase-badge";
import { PromotionForm } from "../_components/promotion-form";

export const metadata: Metadata = { title: "Chương trình khuyến mãi" };

/** US-51: xem, sửa, công bố, kết thúc sớm, huỷ hoặc xoá một chương trình (Q-92). */
export default async function PromotionPage({ params }: PageProps<"/admin/promotions/[id]">) {
  const actor = await requireActor("ADMIN");
  const id = idParam((await params).id);
  if (!id) notFound();
  const [promotion, courses] = await Promise.all([
    adminGetPromotion(actor, id).catch((error) => {
      if (error instanceof NotFoundError) notFound();
      throw error;
    }),
    listPromotionCourseOptions(actor),
  ]);
  const started = promotion.phase === "RUNNING" || promotion.phase === "ENDED";
  const editable = promotion.phase !== "CANCELLED";

  return (
    <>
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href="/admin/promotions" className="hover:underline">
          Khuyến mãi
        </Link>{" "}
        / <span className="text-neutral-800">{promotion.name}</span>
      </nav>
      <PageHeader
        title={promotion.name}
        description={
          <>
            <PhaseBadge phase={promotion.phase} label={PROMOTION_PHASE_LABELS[promotion.phase]} />{" "}
            {formatDateTime(promotion.startAt)} → {formatDateTime(promotion.endAt)} · {promotion.usageCount}{" "}
            lớp trong đơn đã dùng
          </>
        }
        actions={
          <>
            {promotion.phase === "DRAFT" ? (
              <ActionForm action={publishPromotionAction.bind(null, promotion.id)}>
                <SubmitButton>Công bố</SubmitButton>
              </ActionForm>
            ) : null}
            {promotion.phase === "RUNNING" ? (
              <ActionForm
                action={endPromotionEarlyAction.bind(null, promotion.id)}
                confirmMessage="Kết thúc chương trình ngay bây giờ? Đơn chưa thanh toán sẽ về giá gốc."
              >
                <SubmitButton variant="outline">Kết thúc sớm</SubmitButton>
              </ActionForm>
            ) : null}
            {promotion.phase === "DRAFT" || promotion.phase === "UPCOMING" ? (
              <ActionForm
                action={cancelPromotionAction.bind(null, promotion.id)}
                confirmMessage="Huỷ chương trình? Chương trình vẫn được giữ trong lịch sử."
              >
                <SubmitButton variant="outline">Huỷ chương trình</SubmitButton>
              </ActionForm>
            ) : null}
            {promotion.usageCount === 0 ? (
              <ActionForm
                action={deletePromotionAction.bind(null, promotion.id)}
                confirmMessage="Xoá hẳn chương trình? Không hoàn tác được."
              >
                <SubmitButton variant="destructive">Xoá</SubmitButton>
              </ActionForm>
            ) : null}
          </>
        }
      />
      {editable ? (
        <PromotionForm
          action={updatePromotionAction.bind(null, promotion.id)}
          courses={courses}
          locked={started}
          submitLabel="Lưu thay đổi"
          initial={{
            name: promotion.name,
            description: promotion.description ?? "",
            discountType: promotion.discountType,
            discountValue: String(promotion.discountValue),
            maxDiscount: promotion.maxDiscount ? String(promotion.maxDiscount) : "",
            startAt: toDateTimeInputValue(promotion.startAt),
            endAt: toDateTimeInputValue(promotion.endAt),
            courseIds: promotion.courses.map((course) => course.id),
          }}
        />
      ) : (
        <p className="text-sm text-neutral-600">
          Chương trình đã huỷ: áp dụng cho {promotion.courseNames.join(", ")}.
        </p>
      )}
    </>
  );
}
