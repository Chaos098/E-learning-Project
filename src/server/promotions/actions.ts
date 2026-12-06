"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { type ActionState, formToObject, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import {
  cancelPromotion,
  createPromotion,
  deletePromotion,
  endPromotionEarly,
  publishPromotion,
  updatePromotion,
} from "@/server/promotions/service";

function promotionInput(formData: FormData) {
  const values: Record<string, string> = {
    ...formToObject(formData),
    courseIds: formData.getAll("courseIds").map(String).join(","),
  };
  return {
    values,
    input: {
      name: values.name ?? "",
      description: values.description,
      discountType: values.discountType as "PERCENT" | "AMOUNT",
      discountValue: values.discountValue ?? "",
      maxDiscount: values.maxDiscount,
      startAt: values.startAt ?? "",
      endAt: values.endAt ?? "",
      courseIds: formData.getAll("courseIds").map(String),
    },
  };
}

function refresh(id?: number) {
  revalidatePath("/admin/promotions");
  if (id) revalidatePath(`/admin/promotions/${id}`);
  revalidatePath("/courses", "layout");
  revalidatePath("/");
}

export async function createPromotionAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const { values, input } = promotionInput(formData);
  let id: number;
  try {
    id = (await createPromotion(actor, input)).id;
  } catch (error) {
    return toActionState(error, values);
  }
  refresh();
  redirect(`/admin/promotions/${id}`);
}

export async function updatePromotionAction(
  id: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const { values, input } = promotionInput(formData);
  try {
    await updatePromotion(actor, id, input);
  } catch (error) {
    return toActionState(error, values);
  }
  refresh(id);
  return { ok: true, message: "Đã lưu chương trình.", values };
}

async function run(id: number, work: () => Promise<unknown>, message: string): Promise<ActionState> {
  try {
    await work();
  } catch (error) {
    return toActionState(error);
  }
  refresh(id);
  return { ok: true, message };
}

export async function publishPromotionAction(id: number): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  return run(id, () => publishPromotion(actor, id), "Đã công bố chương trình.");
}

export async function endPromotionEarlyAction(id: number): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  return run(id, () => endPromotionEarly(actor, id), "Đã kết thúc chương trình.");
}

export async function cancelPromotionAction(id: number): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  return run(id, () => cancelPromotion(actor, id), "Đã huỷ chương trình.");
}

export async function deletePromotionAction(id: number): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  try {
    await deletePromotion(actor, id);
  } catch (error) {
    return toActionState(error);
  }
  refresh();
  redirect("/admin/promotions");
}
