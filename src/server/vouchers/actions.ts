"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { type ActionState, formToObject, toActionState } from "@/server/action-state";
import { requireActor } from "@/server/auth/session";
import { cancelVoucher, createVoucher, grantVoucher } from "@/server/vouchers/service";

export async function createVoucherAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const values: Record<string, string> = {
    ...formToObject(formData),
    courseIds: formData.getAll("courseIds").map(String).join(","),
  };
  let id: number;
  try {
    id = (
      await createVoucher(actor, {
        code: values.code,
        name: values.name ?? "",
        scope: values.scope as "COURSE" | "ORDER",
        discountType: values.discountType as "PERCENT" | "AMOUNT",
        discountValue: values.discountValue ?? "",
        maxDiscount: values.maxDiscount,
        minOrderValue: values.minOrderValue,
        validFrom: values.validFrom ?? "",
        validTo: values.validTo ?? "",
        courseIds: formData.getAll("courseIds").map(String),
      })
    ).id;
  } catch (error) {
    return toActionState(error, values);
  }
  revalidatePath("/admin/vouchers");
  redirect(`/admin/vouchers/${id}`);
}

export async function cancelVoucherAction(id: number): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  try {
    await cancelVoucher(actor, id);
  } catch (error) {
    return toActionState(error);
  }
  revalidatePath("/admin/vouchers");
  revalidatePath(`/admin/vouchers/${id}`);
  return { ok: true, message: "Đã huỷ voucher." };
}

export async function grantVoucherAction(
  id: number,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const actor = await requireActor("ADMIN");
  const emails = String(formData.get("emails") ?? "");
  try {
    const result = await grantVoucher(actor, id, {
      studentIds: formData.getAll("studentIds").map(String),
      emails,
    });
    revalidatePath(`/admin/vouchers/${id}`);
    revalidatePath("/admin/vouchers");
    const skipped = result.skipped.length > 0 ? ` Bỏ qua: ${result.skipped.join("; ")}.` : "";
    return { ok: result.granted > 0, message: `Đã tặng cho ${result.granted} học viên.${skipped}` };
  } catch (error) {
    return toActionState(error, { emails });
  }
}
